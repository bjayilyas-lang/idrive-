const test=require('node:test');
const assert=require('node:assert/strict');
const {validateConfig,createAdapter,estimate}=require('../backend.js');
const {esc,parisToday,safeColor,reservationResult}=require('../connected.js');
const core=require('../core.js');
const cfg={mode:'supabase',supabaseUrl:'https://demo-ref.supabase.co',publishableKey:'sb_publishable_fake_test_key'};
test('configuration accepts only explicit Supabase mode and a publishable key',()=>{
 assert.deepEqual(validateConfig(cfg),{url:cfg.supabaseUrl,key:cfg.publishableKey});
 for(const change of [{mode:'demo'},{supabaseUrl:'http://example.com'},{supabaseUrl:'https://example.com/path'},{supabaseUrl:'https://example.com?secret=x'},{publishableKey:'sb_secret_fake'},{publishableKey:'service_role'}]){
  assert.throws(()=>validateConfig({...cfg,...change}));
 }
});
function stub({profile={id:'u1',display_name:'Test',role:'client'},verified=true,signedIn=true}={}){
 const calls=[];
 const client={functions:{invoke:async(name,params)=>{calls.push(['invoke',name,params]);return {data:{test:true,url:'https://checkout.stripe.com/c/pay/cs_test_fixture'},error:null}}},auth:{
  getSession:async()=>({data:{session:signedIn?{user:{id:'u1',user_metadata:{role:'admin'}}}:null},error:null}),
  getUser:async()=>({data:{user:{id:'u1',email:'test@example.invalid',email_confirmed_at:verified?'now':null,user_metadata:{role:'admin'}}},error:null}),
  signInWithPassword:async p=>{calls.push(['login',p]);return {data:{},error:null}},
  signUp:async p=>{calls.push(['signup',p]);return {data:{},error:null}},
  onAuthStateChange:fn=>({data:{subscription:{unsubscribe(){}}}}),
  signOut:async()=>({data:{},error:null})
 },rpc:async(name,params)=>{calls.push([name,params]);return {data:name==='available_vehicle_ids'?[{vehicle_id:'v'}]:{id:'r'},error:null}},
 from(table){const out={
    select(cols){calls.push(['select',table,cols]);return out},
    eq(key,value){calls.push(['eq',key,value]);return out},
    single:async()=>({data:table==='profiles'?profile:{id:'v'},error:null}),
    order(){return out},range:async()=>({data:[],error:null}),
    insert(data){calls.push(['insert',table,data]);return out},
    update(data){calls.push(['update',table,data]);return out},
    delete(){calls.push(['delete',table]);return out}
  };return out
 }};
 return {calls,sdk:{createClient:(...args)=>{calls.push(['client',...args]);return client}}};
}
test('identity uses verified user and protected profile rather than editable metadata',async()=>{
 const x=stub(),a=createAdapter(x.sdk,cfg);
 assert.deepEqual(await a.identity(),{id:'u1',email:'test@example.invalid',role:'client',name:'Test'});
 assert.equal(x.calls[0][3].auth.flowType,'pkce');
 assert.ok(x.calls.some(c=>c[0]==='eq'&&c[1]==='id'&&c[2]==='u1'));
 const bad=stub({profile:{id:'other',role:'admin'}});await assert.rejects(createAdapter(bad.sdk,cfg).identity());
 const unverified=stub({verified:false});await assert.rejects(createAdapter(unverified.sdk,cfg).identity());
 const out=stub({signedIn:false});assert.equal(await createAdapter(out.sdk,cfg).identity(),null);
});
test('booking request never accepts client-supplied price, user ID, role or status',async()=>{
 const x=stub(),a=createAdapter(x.sdk,cfg);
 await a.reserve({vehicleId:'v',start:'2027-01-01',end:'2027-01-03',options:['optInsurance'],requestId:'nonce',customerId:'other',total_cents:1,role:'admin',status:'confirmed'});
 assert.deepEqual(x.calls.find(c=>c[0]==='create_reservation'),['create_reservation',{p_vehicle_id:'v',p_start:'2027-01-01',p_end:'2027-01-03',p_options:['optInsurance'],p_request_id:'nonce'}]);
 assert.deepEqual(await a.availability('2027-01-01','2027-01-03','Paris'),['v']);
});
test('vehicle adapter whitelists editable fields',async()=>{
 const x=stub(),a=createAdapter(x.sdk,cfg);
 await a.saveVehicle({brand:'Test',daily_rate_cents:5500,id:'spoof',role:'admin',created_at:'spoof'},'v');
 assert.deepEqual(x.calls.find(c=>c[0]==='update'),['update','vehicles',{brand:'Test',daily_rate_cents:5500}]);
});
test('quote is a cents-based estimate from phase 1 rules, rendering safely escapes fields',()=>{
 assert.deepEqual(estimate({daily_rate_cents:5500},'2027-01-01','2027-01-08',['optInsurance','optDriver','optDriver'],core),{days:7,base:38500,extras:12600,total:51100});
 assert.equal(estimate({daily_rate_cents:5500},'2027-01-01','2028-01-03',[],core),null);
 assert.equal(esc('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');
 assert.equal(safeColor('red;display:none'),'#7c8189');
 assert.equal(parisToday(new Date('2026-07-01T22:30:00Z')),'2026-07-02');
 assert.deepEqual(reservationResult([{id:'r'}]),{id:'r'});
});
test('server quote accepts only well-formed cents and arithmetic, not untrusted price strings',()=>{
 const {normalizeQuote}=require('../backend.js');
 const q={days:3,daily_rate_cents:5500,option_daily_cents:1200,base_cents:'16500',options_cents:'3600',total_cents:'20100'};
 assert.deepEqual(normalizeQuote([q]),{days:3,dailyRate:5500,optionDaily:1200,base:16500,extras:3600,total:20100});
 for(const invalid of [{...q,total_cents:1},{...q,days:0},{...q,option_daily_cents:2701},{...q,base_cents:null},{...q,options_cents:'3.6e3'},{...q,daily_rate_cents:'abc'},null,[],[q,q]])assert.throws(()=>normalizeQuote(invalid));
});
test('quoted booking sends only authorized inputs and expected figures, no ownership or status override',async()=>{
 const x=stub(),a=createAdapter(x.sdk,cfg),quote={days:3,dailyRate:5500,optionDaily:1200,base:16500,extras:3600,total:20100};
 await a.reserveQuoted({vehicleId:'v',start:'2027-01-01',end:'2027-01-04',options:['optInsurance'],requestId:'nonce',quote,customerId:'someone',role:'admin',status:'confirmed'});
 assert.deepEqual(x.calls.find(c=>c[0]==='create_reservation_quoted'),['create_reservation_quoted',{p_vehicle_id:'v',p_start:'2027-01-01',p_end:'2027-01-04',p_options:['optInsurance'],p_request_id:'nonce',p_expected_daily_rate_cents:5500,p_expected_option_daily_cents:1200,p_expected_total_cents:20100}]);
 await assert.rejects(a.reserveQuoted({vehicleId:'v',quote:null}));
 await a.reservationEvents('r');assert.ok(x.calls.some(c=>c[0]==='eq'&&c[1]==='reservation_id'&&c[2]==='r'));
});
test('manual quote RPC adapter only sends authorized whitelisted fields',async()=>{
 const x=stub(),a=createAdapter(x.sdk,cfg);
 await a.requestManualQuote({vehicleId:'v',start:'2027-01-01',end:'2027-01-02',details:'Event',requestId:'n',customerId:'spoof',totalCents:1});
 assert.deepEqual(x.calls.find(c=>c[0]==='request_manual_quote'),['request_manual_quote',{p_vehicle_id:'v',p_start:'2027-01-01',p_end:'2027-01-02',p_details:'Event',p_request_id:'n'}]);
 await a.offerManualQuote({id:'q',totalCents:45000,details:'Service',status:'accepted'});assert.deepEqual(x.calls.find(c=>c[0]==='offer_manual_quote'),['offer_manual_quote',{p_quote_id:'q',p_total_cents:45000,p_details:'Service'}]);
 await a.respondManualQuote({id:'q',status:'accepted',expectedTotal:45000,role:'admin'});assert.deepEqual(x.calls.find(c=>c[0]==='respond_manual_quote'),['respond_manual_quote',{p_quote_id:'q',p_status:'accepted',p_expected_total_cents:45000}]);
 await a.manualQuotes();assert.ok(x.calls.some(c=>c[0]==='select'&&c[1]==='manual_quotes'));
});
test('sandbox adapter is explicitly disabled by default, does not expose provider IDs or accept the price',async()=>{
 const x=stub(),a=createAdapter(x.sdk,cfg);
 await assert.rejects(a.startTestCheckout('r'));
 assert.equal(x.calls.filter(c=>c[0]==='invoke').length,0);
 const b=createAdapter(x.sdk,{...cfg,stripeTestEnabled:true});await b.startTestCheckout('r');
 assert.deepEqual(x.calls.find(c=>c[0]==='invoke'),['invoke','idrive-test-checkout',{body:{reservationId:'r'}}]);
 await b.testPayments();
 const fields=x.calls.find(c=>c[0]==='select'&&c[1]==='test_payments')[2];
 assert.doesNotMatch(fields,/stripe_session_id|stripe_intent_id|return_origin/);
});
