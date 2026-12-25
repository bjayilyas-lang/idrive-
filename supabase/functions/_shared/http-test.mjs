/* Request handlers for the test environment. Dependencies are injected to allow
 * integration tests without keys, network access or real payment operations. */
import {sandboxConfig,uuid,getOrCreateSession,checkoutUrl,verifyStripeSignature,stripeRequest,eventInput} from './stripe-test.mjs';

// A Content-Length header alone is not a size bound (chunked or forged requests).
// Never hold more than the maximum payload in memory. Reject malformed UTF-8/JSON.
export async function boundedBody(req,limit){
  const advertised=req.headers.get('content-length');
  if(advertised!==null&&(!/^\d+$/.test(advertised)||Number(advertised)>limit))return null;
  if(!req.body)return new Uint8Array();
  const reader=req.body.getReader(),out=new Uint8Array(limit);let size=0;
  try{while(true){const {value,done}=await reader.read();if(done)break;if(!(value instanceof Uint8Array)||value.byteLength>limit-size){void reader.cancel().catch(()=>{});return null}out.set(value,size);size+=value.byteLength}return out.slice(0,size)}
  finally{reader.releaseLock()}
}
function json(raw){return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}
const opts={auth:{persistSession:false,autoRefreshToken:false}};
export function checkoutHandler({readEnv,createClient,fetcher=fetch,corsHeaders={}}){return async req=>{
  const env=readEnv(),cfg=sandboxConfig(env),origin=req.headers.get('origin')||'',allowed=!!cfg?.origins.includes(origin);
  const headers={...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':allowed?origin:'null','Vary':'Origin','Access-Control-Allow-Methods':'POST, OPTIONS'};
  const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
  if(!cfg||!allowed)return reply(403,{error:'sandbox_unavailable'});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply(405,{error:'method_not_allowed'});
  const auth=req.headers.get('authorization')||'';
  if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return reply(401,{error:'authentication_required'});
  try{
    const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:secret,SUPABASE_ANON_KEY:anon}=env;
    if(!url||!secret||!anon)return reply(503,{error:'sandbox_unavailable'});
    const raw=await boundedBody(req,1024);if(raw===null)return reply(413,{error:'invalid_request'});
    let body;try{body=json(raw)}catch{return reply(400,{error:'invalid_request'})}
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||!uuid(body.reservationId))return reply(400,{error:'invalid_request'});
    const {data,error:authError}=await createClient(url,anon,opts).auth.getUser(auth.slice(7));
    const user=data?.user;if(authError||!user?.email_confirmed_at||!uuid(user.id))return reply(401,{error:'authentication_required'});
    const service=createClient(url,secret,opts);
    const {data:p,error}=await service.rpc('prepare_test_payment',{p_customer_id:user.id,p_reservation_id:body.reservationId,p_percentage:cfg.percent,p_origin:origin});
    if(error||!p)return reply(error?.code==='42501'?403:409,{error:'checkout_unavailable'});
    if(p.return_origin!==origin)return reply(409,{error:'use_original_checkout_origin'});
    const session=await getOrCreateSession(cfg,p,fetcher),to=checkoutUrl(session.url,session.id);
    if(session.status!=='open'||session.payment_status!=='unpaid'||!to)return reply(409,{error:'checkout_unavailable'});
    const {data:bound,error:bindError}=await service.rpc('bind_test_checkout',{p_payment_id:p.id,p_session_id:session.id,p_amount_cents:session.amount_total,p_currency:session.currency});
    if(bindError||bound?.status!=='open'||bound.id!==p.id||bound.stripe_session_id!==session.id)return reply(409,{error:'checkout_unavailable'});
    return reply(200,{url:to,test:true});
  }catch{return reply(503,{error:'checkout_unavailable'})}
}}
export function webhookHandler({readEnv,createClient,fetcher=fetch,now=Date.now}){return async req=>{
  const env=readEnv(),cfg=sandboxConfig(env),reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
  if(!cfg)return reply(503,{error:'sandbox_unavailable'});
  if(req.method!=='POST')return reply(405,{error:'method_not_allowed'});
  try{
    const raw=await boundedBody(req,262144);if(raw===null)return reply(413,{error:'body_too_large'});
    if(!await verifyStripeSignature(raw,req.headers.get('stripe-signature')||'',cfg.webhookSecret,now()))return reply(400,{error:'invalid_signature'});
    let event;try{event=json(raw)}catch{return reply(400,{error:'invalid_event'})}
    if(!event||event.livemode!==false)return reply(400,{error:'not_test_mode'});
    if(!['checkout.session.completed','checkout.session.expired'].includes(event.type)||event.data?.object?.metadata?.idrive_mode!=='sandbox_v1')return reply(200,{ignored:true});
    const id=event.data?.object?.id;
    if(typeof id!=='string'||!/^cs_test_[A-Za-z0-9]+$/.test(id))return reply(400,{error:'invalid_checkout'});
    const canonical=await stripeRequest(cfg,'/v1/checkout/sessions/'+id,{fetcher}),params=eventInput(event,canonical);
    if(!params)return reply(400,{error:'invalid_event'});
    const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:secret}=env;
    if(!url||!secret)return reply(503,{error:'sandbox_unavailable'});
    const {error}=await createClient(url,secret,opts).rpc('record_test_payment_event',params);
    if(error)return reply(503,{error:'event_not_committed'});
    return reply(200,{recorded:true});
  }catch{return reply(503,{error:'event_not_committed'})}
}}
