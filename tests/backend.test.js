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
 const client={auth:{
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
