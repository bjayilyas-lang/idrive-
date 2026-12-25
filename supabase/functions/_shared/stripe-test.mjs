/* Sandbox-only Stripe REST adapter. All inputs are server-side or validated here. */
const enc=new TextEncoder();
export const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const sessionId=v=>typeof v==='string'&&/^cs_test_[A-Za-z0-9]+$/.test(v);
const intentId=v=>typeof v==='string'&&/^pi_[A-Za-z0-9]+$/.test(v);
export function checkoutUrl(v,expected){
  try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='checkout.stripe.com'&&!u.port&&!u.username&&!u.password&&(/^\/c\/pay\/cs_test_[A-Za-z0-9]+$/.test(u.pathname))&&(!expected||u.pathname==='/c/pay/'+expected)?u.href:null}catch{return null}
}
function origin(v){try{const u=new URL(v);return u.protocol==='https:'&&u.origin===v&&!u.port&&/^[a-zA-Z0-9.-]+$/.test(u.hostname)?u.origin:null}catch{return null}}
export function sandboxConfig(env){
  if(env.IDRIVE_STRIPE_TEST_ENABLED!=='true'||!/^([sr]k)_test_[A-Za-z0-9]+$/.test(env.STRIPE_TEST_SECRET_KEY||'')||!/^whsec_[A-Za-z0-9]+$/.test(env.STRIPE_TEST_WEBHOOK_SECRET||'')||env.IDRIVE_TEST_PAYMENT_PERCENT!=='30') return null;
  const origins=String(env.IDRIVE_TEST_ALLOWED_ORIGINS||'').split(',').map(s=>s.trim());
  if(!origins.length||origins.some(x=>!origin(x)))return null;
  return {key:env.STRIPE_TEST_SECRET_KEY,webhookSecret:env.STRIPE_TEST_WEBHOOK_SECRET,percent:30,origins};
}
function validDeposit(p){
  const total=typeof p?.reservation_total_cents==='string'&&/^\d+$/.test(p.reservation_total_cents)?Number(p.reservation_total_cents):p?.reservation_total_cents;
  return p?.percentage===30&&Number.isSafeInteger(total)&&total>0&&Number.isSafeInteger(total*30+50)&&p.amount_cents===Math.floor((total*30+50)/100);
}
export function checkoutParams(p){
  if(!validDeposit(p)||!uuid(p?.id)||!Number.isSafeInteger(p.amount_cents)||p.amount_cents<50||p.amount_cents>99999999||p.currency!=='eur'||!origin(p.return_origin))throw Error('invalid payment row');
  const expires=Math.floor(Date.parse(p.expires_at)/1000);
  if(!Number.isSafeInteger(expires))throw Error('invalid expiry');
  return new URLSearchParams({
    mode:'payment','payment_method_types[0]':'card','line_items[0][price_data][currency]':'eur',
    'line_items[0][price_data][product_data][name]':'iDrive — acompte 30 % (ESSAI uniquement)',
    'line_items[0][price_data][unit_amount]':String(p.amount_cents),'line_items[0][quantity]':'1',
    'metadata[idrive_test_payment_id]':p.id,'metadata[idrive_mode]':'sandbox_v1',
    success_url:p.return_origin+'/#payments',cancel_url:p.return_origin+'/#payments',
    expires_at:String(expires),locale:'fr'
  });
}
export async function stripeRequest(config,path,{params,idempotencyKey,fetcher=fetch}={}){
  if(!/^([sr]k)_test_[A-Za-z0-9]+$/.test(config?.key||'')||!(/^\/v1\/checkout\/sessions(?:\/cs_test_[A-Za-z0-9]+)?$/.test(path)))throw Error('invalid sandbox endpoint');
  const headers={Authorization:'Bearer '+config.key,'Stripe-Version':'2026-12-16.endive'};
  if(params){headers['Content-Type']='application/x-www-form-urlencoded';headers['Idempotency-Key']=idempotencyKey}
  const response=await fetcher('https://api.stripe.com'+path,{method:params?'POST':'GET',headers,body:params,redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('stripe request failed');
  const result=await response.json();
  if(!sessionId(result?.id)||result.livemode!==false||result.mode!=='payment')throw Error('not a sandbox checkout');
  return result;
}
export function validateSession(session,p){
  if(!validDeposit(p)||!sessionId(session?.id)||session.livemode!==false||session.mode!=='payment'||session.metadata?.idrive_mode!=='sandbox_v1'||session.metadata?.idrive_test_payment_id!==p?.id||session.amount_total!==p.amount_cents||session.currency!==p.currency||(p.stripe_session_id&&p.stripe_session_id!==session.id))throw Error('checkout mismatch');
  return session;
}
export async function getOrCreateSession(config,p,fetcher=fetch){
  const existing=p.stripe_session_id;
  if(existing&&!sessionId(existing))throw Error('wrong session');
  let session;
  if(existing){session=await stripeRequest(config,'/v1/checkout/sessions/'+existing,{fetcher})}
  else{
    // Do not retry Stripe idempotency keys beyond the short server-side window.
    const age=Date.now()-Date.parse(p.created_at);
    if(!Number.isFinite(age)||age< -60000||age>600000||Date.parse(p.expires_at)-Date.now()<1800000)throw Error('checkout requires review');
    session=await stripeRequest(config,'/v1/checkout/sessions',{params:checkoutParams(p),idempotencyKey:'idrive-test-'+p.id,fetcher});
  }
  return validateSession(session,p);
}
// Verify exact signed bytes, timestamp tolerance, and all advertised v1 HMACs.
export async function verifyStripeSignature(raw,header,secret,now=Date.now()){
  if(!(raw instanceof Uint8Array)||raw.length>262144||typeof header!=='string'||header.length>4096||!/^whsec_[A-Za-z0-9]+$/.test(secret||''))return false;
  const parts=header.split(',').map(x=>x.trim().split('='));
  const stamps=parts.filter(([k])=>k==='t').map(([,v])=>v);
  if(stamps.length!==1||!/^\d{1,12}$/.test(stamps[0])||Math.abs(now/1000-Number(stamps[0]))>300)return false;
  const prefix=enc.encode(stamps[0]+'.'),payload=new Uint8Array(prefix.length+raw.length);
  payload.set(prefix);payload.set(raw,prefix.length);
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  for(const [,hex] of parts.filter(([k,x])=>k==='v1'&&/^[0-9a-f]{64}$/i.test(x||''))){
    const bytes=Uint8Array.from(hex.match(/../g),v=>parseInt(v,16));
    if(await crypto.subtle.verify('HMAC',key,bytes,payload))return true;
  }
  return false;
}
export function eventInput(event,canonical){
  if(event?.livemode!==false||!/^evt_[A-Za-z0-9]+$/.test(event.id||'')||!['checkout.session.completed','checkout.session.expired'].includes(event.type))return null;
  const snapshot=event.data?.object;
  if(snapshot?.metadata?.idrive_mode!=='sandbox_v1')return null; // unrelated Stripe session
  if(snapshot?.id!==canonical?.id||!sessionId(canonical?.id)||canonical.livemode!==false||canonical.mode!=='payment'||canonical.metadata?.idrive_mode!=='sandbox_v1'||!uuid(canonical.metadata.idrive_test_payment_id)||snapshot.metadata?.idrive_test_payment_id!==canonical.metadata.idrive_test_payment_id||!Number.isSafeInteger(canonical.amount_total)||canonical.amount_total<50||canonical.amount_total>99999999||canonical.currency!=='eur')throw Error('event mismatch');
  if(event.type==='checkout.session.completed'&&(canonical.status!=='complete'||canonical.payment_status!=='paid'||!intentId(canonical.payment_intent)))throw Error('not paid');
  if(event.type==='checkout.session.expired'&&(canonical.status!=='expired'||canonical.payment_status!=='unpaid'))throw Error('not expired');
  return {p_event_id:event.id,p_event_type:event.type,p_payment_id:canonical.metadata.idrive_test_payment_id,p_session_id:canonical.id,p_intent_id:event.type==='checkout.session.completed'?canonical.payment_intent:null,p_amount_cents:canonical.amount_total,p_currency:canonical.currency};
}
