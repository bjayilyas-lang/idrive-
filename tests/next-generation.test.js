const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../next-generation'),X=require('../experience'),fleet=require('../fleet-data'),Q=require('../qr-local'),D=require('../next-demo');
const all=X.reference(fleet,true),v=all.find(v=>/RS3.*bleu/i.test(v.model)),date='2026-12-27',day=n=>N.shift(date,n);
test('concierge parses strict daily budget, places and model; uses only real active eligible cars',()=>{
 const c=N.interpret('Une Audi RS3 à moins de 350 € par jour pour 5 places');
 assert.deepEqual(c,{category:'any',model:'RS3',budget_eur:350,seats:5});
 const rows=N.recommend(all,c,new Set([v.id]));assert.deepEqual(rows,[v]);
 assert.deepEqual(N.recommend([{...v,is_active:false}],c),[]);assert.deepEqual(N.recommend(all,{...c,budget_eur:1}),[]);
 assert.equal(N.cleanCriteria({...c,budget_eur:-1}),null);assert.equal(N.interpret('Budget total 900 €').budget_eur,0);
});
test('pricing suggestion is bounded; rules require entire date window and duration, latest active wins',()=>{
 const r=[{vehicle_id:v.id,status:'confirmed',start_date:day(-20),end_date:date}];
 const s=N.pricingSuggestion(v,r,date,date,day(14),7);assert.equal(s.past,20);assert.equal(s.duration,-10);assert.ok(s.adjustment>=-20&&s.adjustment<=25);
 const rules=[{id:'one',vehicle_id:v.id,start_on:date,end_on:day(14),min_days:3,adjustment_pct:10,active:true,created_at:'1'},{id:'two',vehicle_id:v.id,start_on:date,end_on:day(14),min_days:3,adjustment_pct:-10,active:true,created_at:'2'}];
 assert.equal(N.selectedRate(v,rules,date,day(3)),N.effectiveRate(v.daily_rate_cents,-10));
 assert.equal(N.selectedRate(v,rules,date,day(2)),v.daily_rate_cents);assert.equal(N.selectedRate(v,rules,date,day(15)),v.daily_rate_cents);
 rules[1].active=false;assert.equal(N.selectedRate(v,rules,date,day(3)),N.effectiveRate(v.daily_rate_cents,10));
 assert.equal(N.effectiveRate(100, -20),100);assert.equal(N.effectiveRate(1000000,25),1000000);
});
test('intelligence counts unique active occupancy, distinguishes cost unavailable and contract value',()=>{
 const a={vehicle_id:v.id,status:'confirmed',start_date:day(-5),end_date:date,daily_rate_cents:10000};
 const b={...a,start_date:day(-3),end_date:day(-1)};
 assert.equal(N.vehicleDays([a,b,{...a,status:'cancelled'}],v.id,day(-30),date),5);
 const m=N.intelligence({vehicles:[v],reservations:[a]},[{vehicle_id:v.id,incurred_on:day(-1),amount_cents:4000}],date,30,true);
 assert.equal(m.occupied,5);assert.equal(m.revenue,50000);assert.equal(m.cost,4000);assert.equal(m.ranking[0].contribution,46000);assert.equal(m.bins.reduce((s,b)=>s+b.total,0),5);
 assert.equal(N.intelligence({vehicles:[v],reservations:[a]},[],date,30,false).cost,null);
});
test('delivery estimates are cents only and bounded, pass eligibility is status + dates',()=>{
 assert.equal(N.deliveryFee(10),3700);assert.equal(N.deliveryFee(200),26500);assert.equal(N.deliveryFee(-1),null);assert.equal(N.deliveryFee(1.5),null);
 assert.ok(N.passEligible({status:'confirmed',start_date:day(1),end_date:day(3)},date));
 assert.ok(!N.passEligible({status:'confirmed',start_date:day(2),end_date:day(3)},date));assert.ok(!N.passEligible({status:'cancelled',start_date:date,end_date:day(3)},date));
 assert.ok(!N.validPeriod('2026-02-31',day(3),date));assert.ok(!N.validPeriod(date,day(366),date));
});
test('QR matrix produced locally, demo scopes private requests and pass by account',async()=>{
 const qr=Q.matrix('IDRIVE:'+'a'.repeat(64));assert.equal(qr.length,37);assert.ok(qr.every(r=>r.length===37));assert.equal(qr[0][0],true);
 let me={id:'client',role:'client'};
 const r={id:'r',customer_id:'client',vehicle_id:v.id,start_date:date,end_date:day(3),status:'confirmed'},rs=[r],d=D.create({me:()=>me,vehicles:()=>[v],reservations:()=>rs,today:()=>date,logic:N}),api=d.api;
 const pass=(await api.issuePass('r'))[0];assert.match(pass.token,/^[a-f0-9]{64}$/);await assert.rejects(api.verifyPass(pass.token));
 await api.requestDelivery({id:'d',reservation_id:'r',kind:'departure',slot:'morning',address:'Adresse fictive',distance_km:10});
 me={id:'other',role:'client'};assert.deepEqual(await api.deliveries(),[]);await assert.rejects(api.issuePass('r'));
 me={id:'adm',role:'admin'};assert.equal((await api.verifyPass(pass.token))[0].reservation_id,'r');await api.advanceDelivery({id:'d',action:'offered',distance_km:20});assert.equal((await api.deliveries())[0].fee_cents,4900);
 me={id:'client',role:'client'};await assert.rejects(api.advanceDelivery({id:'d',action:'accepted',expected_fee:1}));await api.advanceDelivery({id:'d',action:'accepted',expected_fee:4900});const fresh=(await api.issuePass('r'))[0];
 me={id:'adm',role:'admin'};assert.deepEqual(await api.verifyPass(pass.token),[]);assert.ok((await api.verifyPass(fresh.token)).length);await api.advanceDelivery({id:'d',action:'en_route'});await api.advanceDelivery({id:'d',action:'completed'});assert.equal((await api.deliveries())[0].status,'completed');r.status='cancelled';assert.deepEqual(await api.verifyPass(fresh.token),[]);
});
test('optional AI handler authenticates, enforces quota and validates structured criteria without leaking provider errors',async()=>{
 const {handler}=await import('../supabase/functions/_shared/concierge.mjs');let count=0,quota=true;
 const env={OPENAI_API_KEY:'fake-test-key',IDRIVE_CONCIERGE_MODEL:'test-model',SUPABASE_URL:'https://test.invalid',SUPABASE_ANON_KEY:'test'};
 const h=handler({readEnv:()=>env,createClient:()=>({auth:{getUser:async()=>({data:{user:{email_confirmed_at:'now'}}})},rpc:async()=>({data:quota})}),fetchImpl:async(url,params)=>{count++;assert.equal(url,'https://api.openai.com/v1/responses');const b=JSON.parse(params.body);assert.equal(b.store,false);assert.equal(b.text.format.strict,true);return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({category:'sportive',budget_eur:350,seats:5,model:'RS3'})}]}]}))}});
 const create=(prompt='Audi RS3 moins de 350 euros/jour',auth=true,consent=true)=>new Request('https://test.invalid/ai',{method:'POST',headers:auth?{Authorization:'Bearer a.b.c'}:{},body:JSON.stringify({prompt,consent})});
 assert.equal((await h(create('test',false))).status,401);assert.equal((await h(create('test@example.invalid'))).status,400);assert.equal((await h(create('Audi',true,false))).status,400);assert.equal(count,0);
 let r=await h(create());assert.equal(r.status,200);assert.equal((await r.json()).criteria.model,'RS3');assert.equal(count,1);
 quota=false;assert.equal((await h(create())).status,429);assert.equal(count,1);
});
