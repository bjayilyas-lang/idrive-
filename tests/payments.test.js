const test=require('node:test');
const assert=require('node:assert/strict');
const pay=require('../payments.js');
const {randomUUID,createHmac}=require('node:crypto');
const env={IDRIVE_STRIPE_TEST_ENABLED:'true',STRIPE_TEST_SECRET_KEY:'sk_test_fixture',STRIPE_TEST_WEBHOOK_SECRET:'whsec_fixture',IDRIVE_TEST_PAYMENT_PERCENT:'30',IDRIVE_TEST_ALLOWED_ORIGINS:'https://sandbox.example'};
const row=()=>({id:randomUUID(),amount_cents:15000,percentage:30,reservation_total_cents:50000,currency:'eur',return_origin:'https://sandbox.example',created_at:new Date().toISOString(),expires_at:new Date(Date.now()+2700000).toISOString()});
const session=p=>({id:'cs_test_fixture',livemode:false,mode:'payment',metadata:{idrive_mode:'sandbox_v1',idrive_test_payment_id:p.id},amount_total:p.amount_cents,currency:'eur',status:'open',payment_status:'unpaid',url:'https://checkout.stripe.com/c/pay/cs_test_fixture'});
test('checkout sandbox is fail-closed and accepts only exact HTTPS test URL and origins',async()=>{
 const s=await import('../supabase/functions/_shared/stripe-test.mjs');
 assert.equal(s.sandboxConfig(env).percent,30);
 for(const edit of [{IDRIVE_STRIPE_TEST_ENABLED:'false'},{STRIPE_TEST_SECRET_KEY:'sk_live_fixture'},{STRIPE_TEST_WEBHOOK_SECRET:''},{IDRIVE_TEST_PAYMENT_PERCENT:'0'},{IDRIVE_TEST_PAYMENT_PERCENT:'100'},{IDRIVE_TEST_ALLOWED_ORIGINS:'*'},{IDRIVE_TEST_ALLOWED_ORIGINS:'https://sandbox.example/path'},{IDRIVE_TEST_PAYMENT_PERCENT:''}])assert.equal(s.sandboxConfig({...env,...edit}),null);
 for(const u of ['https://checkout.stripe.com.evil.example/c/pay/cs_test_x','javascript:alert(1)','https://checkout.stripe.com/c/pay/cs_live_x','https://checkout.stripe.com@evil.example/c/pay/cs_test_x']){assert.equal(pay.safeCheckout(u),null);assert.equal(s.checkoutUrl(u),null)}
});
test('session create sends only server amount, no client metadata or customer email, stable idempotency key and retry params',async()=>{
 const s=await import('../supabase/functions/_shared/stripe-test.mjs'),p=row(),cfg=s.sandboxConfig(env),calls=[];
 const fetcher=async(url,init)=>{calls.push({url,init});return Response.json(session(p))};
 await s.getOrCreateSession(cfg,p,fetcher);await s.getOrCreateSession(cfg,p,fetcher);
 assert.equal(calls[0].init.headers['Idempotency-Key'],'idrive-test-'+p.id);
 assert.equal(calls[0].init.body.toString(),calls[1].init.body.toString());
 assert.equal(calls[0].init.body.get('line_items[0][price_data][unit_amount]'),'15000');
 assert.equal(calls[0].init.body.get('success_url'),'https://sandbox.example/#payments');
 assert.equal(calls[0].init.body.get('customer_email'),null);
 assert.equal(calls[0].init.body.get('payment_method_types[0]'),'card');
 assert.throws(()=>s.checkoutParams({...p,percentage:100,amount_cents:50000}));
 assert.throws(()=>s.checkoutParams({...p,amount_cents:15001}));
 await assert.rejects(s.getOrCreateSession(cfg,{...p,created_at:new Date(Date.now()-1100000).toISOString()},fetcher));
 const existing={...p,stripe_session_id:'cs_test_fixture'};await s.getOrCreateSession(cfg,existing,fetcher);assert.equal(calls.at(-1).init.method,'GET');
});
test('webhook accepts signed, fresh unmodified raw bytes and ignores wrong timestamps or hashes',async()=>{
 const s=await import('../supabase/functions/_shared/stripe-test.mjs'),raw=new TextEncoder().encode('{"description":"é"}'),now=Date.now(),stamp=Math.floor(now/1000).toString();
 const sig=createHmac('sha256',env.STRIPE_TEST_WEBHOOK_SECRET).update(stamp+'.').update(raw).digest('hex');
 assert.equal(await s.verifyStripeSignature(raw,'t='+stamp+',v1='+sig,env.STRIPE_TEST_WEBHOOK_SECRET,now),true);
 assert.equal(await s.verifyStripeSignature(raw,'t='+stamp+',v1='+sig,env.STRIPE_TEST_WEBHOOK_SECRET,now+301000),false);
 assert.equal(await s.verifyStripeSignature(new TextEncoder().encode('{"description":"x"}'),'t='+stamp+',v1='+sig,env.STRIPE_TEST_WEBHOOK_SECRET,now),false);
 assert.equal(await s.verifyStripeSignature(raw,'t='+stamp+',v1='+'0'.repeat(64),env.STRIPE_TEST_WEBHOOK_SECRET,now),false);
 assert.equal(await s.verifyStripeSignature(raw,'t='+stamp+',t='+stamp+',v1='+sig,env.STRIPE_TEST_WEBHOOK_SECRET,now),false);
});
test('only canonical sandbox completion with paid status and matching metadata becomes a payment',async()=>{
 const s=await import('../supabase/functions/_shared/stripe-test.mjs'),p=row(),c={...session(p),status:'complete',payment_status:'paid',payment_intent:'pi_fixture'};
 const event={id:'evt_fixture',livemode:false,type:'checkout.session.completed',data:{object:session(p)}};
 assert.equal(s.eventInput(event,c).p_amount_cents,15000);
 assert.equal(s.eventInput({...event,livemode:true},c),null);
 for(const patch of [{livemode:true},{payment_status:'unpaid'},{status:'open'},{currency:'usd'},{metadata:{idrive_mode:'sandbox_v1',idrive_test_payment_id:randomUUID()}},{payment_intent:null}])assert.throws(()=>s.eventInput(event,{...c,...patch}));
 assert.throws(()=>s.validateSession({...c,amount_total:1},p));
 assert.equal(s.eventInput({...event,type:'checkout.session.expired'},{...c,status:'expired',payment_status:'unpaid'}).p_intent_id,null);
 assert.equal(s.eventInput({...event,data:{object:{...c,metadata:{}}}},c),null);
});
test('sandbox metrics count paid test amounts only and state never follows a redirect',()=>{
 const r={id:'r',status:'confirmed',total_cents:50000,start_date:'2027-01-03',end_date:'2027-01-05',vehicle:{brand:'<script>bad</script>',model:'RS3'}};
 const p={reservation_id:'r',status:'paid',amount_cents:15000,percentage:30,reservation_total_cents:50000};
 assert.deepEqual(pay.metrics([p,{status:'open',amount_cents:50000}]),{count:1,total:15000,pending:1});
 assert.equal(pay.eligible({...r,status:'cancelled'},null,'2027-01-01'),false);
 assert.equal(pay.eligible(r,p,'2027-01-01'),false);
 assert.match(pay.list([r],[p],{today:'2027-01-01',enabled:true}),/Paiement test confirmé/);
 assert.doesNotMatch(pay.list([r],[p],{today:'2027-01-01',enabled:true}),/Payer l’acompte|<script>/);
 assert.doesNotMatch(pay.list([r],[],{today:'2027-01-01',enabled:true,admin:true}),/Payer l’acompte/);
});
test('fixed 30% deposit and remainder are exact in cents even on rounding, with no fake status when ledger is unavailable',()=>{
 assert.deepEqual(pay.depositBreakdown(95100),{total:95100,deposit:28530,balance:66570});
 assert.deepEqual(pay.depositBreakdown('10005'),{total:10005,deposit:3002,balance:7003});
 assert.equal(pay.depositBreakdown('invalid'),null);
 const r={id:'r',status:'confirmed',start_date:'2027-01-03',end_date:'2027-01-04',total_cents:95100};
 const fake={reservation_id:'r',status:'open',percentage:100,reservation_total_cents:95100,amount_cents:95100,expires_at:'2027-01-04T00:00:00Z'};
 assert.equal(pay.eligible(r,fake,'2027-01-01',Date.parse('2027-01-01')),false);
 const html=pay.list([r],[],{today:'2027-01-01',enabled:false,error:'Migration requise'});
 assert.match(html,/285,30/);assert.match(html,/665,70/);assert.match(html,/Suivi indisponible/);
 assert.doesNotMatch(html,/Payer l’acompte|paiement\(s\) test confirmé\(s\)/);
});
