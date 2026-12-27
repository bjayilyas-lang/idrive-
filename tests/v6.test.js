const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v6-core.js'),Demo=require('../v6-demo.js');
const today='2026-12-27',v=(id,rate)=>({id,daily_rate_cents:rate,is_active:true,on_request:false}),vehicles=[v('a',10000),v('b',20000),v('c',30000)],reservation={id:'r',vehicle_id:'a',customer_id:'client',status:'confirmed',start_date:'2026-12-28',end_date:'2026-12-30',daily_rate_cents:10000,option_daily_cents:1000};
const p=(kind,extra)=>({id:kind,kind,vehicle_ids:['a'],...extra});
test('Radar dates, half-open intervals, contiguous stays and future horizon',()=>{
 assert.equal(C.date('2026-02-30'),null);assert.equal(C.period(today,today,today),false);assert.equal(C.period('2026-12-26',today,today),false);
 const cells=C.calendar([...vehicles,{...v('d',10000),on_request:true}],[reservation],today,7);
 assert.equal(cells.length,21);assert.deepEqual(cells.filter(x=>x.vehicle_id==='a').map(x=>x.available),[true,false,false,true,true,true,true]);
 assert.deepEqual(C.consecutive(cells,'a',today,7,3),['2026-12-30','2026-12-31']);assert.equal(C.available([{...reservation,status:'cancelled'}],'a',today,'2026-12-30'),true);
});
test('Group, flex and gift validate exact choices and estimate costs',()=>{
 const r=[reservation],norm=x=>C.request(x,vehicles,r,today,'client');
 assert.equal(norm(p('convoy',{vehicle_ids:['a','a'],start_on:today,end_on:'2026-12-29',variant:'weekend'})),null);
 const convoy=norm(p('convoy',{vehicle_ids:['b','c'],start_on:today,end_on:'2026-12-29',variant:'weekend'}));assert.equal(C.estimate(convoy,vehicles,r),100000);
 const ext=norm(p('extension',{reservation_id:'r',start_on:'2026-12-30',end_on:'2027-01-01'}));assert.equal(C.estimate(ext,vehicles,r),22000);
 assert.equal(C.request({...ext},vehicles,r,today,'other'),null);
 const up=norm(p('upgrade',{vehicle_ids:['b'],reservation_id:'r',start_on:reservation.start_date,end_on:reservation.end_date}));assert.equal(C.estimate(up,vehicles,r),20000);
 assert.equal(norm({...up,vehicle_ids:['a']}),null);
 assert.equal(C.estimate(norm(p('gift',{variant:'signature',units:3})),vehicles,r),30000);
 assert.equal(norm(p('gift',{variant:'signature',units:4})),null);
});
test('Private links and preferences are constrained',()=>{
 assert.equal(C.meeting('https://meet.google.com/abc-defg-hij'),'https://meet.google.com/abc-defg-hij');
 assert.equal(C.meeting('https://zoom.us/j/123456789?pwd=Ab_12'),'https://zoom.us/j/123456789?pwd=Ab_12');
 for(const url of ['http://meet.google.com/abc-defg-hij','https://meet.google.com.evil.test/abc-defg-hij','https://foo@meet.google.com/abc-defg-hij','https://zoom.us/j/123456789?next=https://evil.test','https://meet.google.com/abc-defg-hij#secret'])assert.equal(C.meeting(url),'');
 assert.equal(C.canOffer({kind:'viewing'},100,'https://meet.google.com/abc-defg-hij'),false);
 assert.equal(C.ambient('auto',23),'night');assert.equal(C.ambient('auto',8),'glacier');assert.equal(C.ambient('auto',12),'champagne');assert.equal(C.ambient('night',12),'night');
});
test('V6 simulation isolates roles, watches, accepted amounts and appointment slots',async()=>{
 let me={id:'client',role:'client'},d=today,rows=[{...reservation}];const {api,clear}=Demo.create({me:()=>me,vehicles:()=>vehicles,reservations:()=>rows,today:()=>d,logic:C});
 const w=await api.v6Watch({id:'watch',vehicle_id:'a',start_on:reservation.start_date,end_on:reservation.end_date});assert.equal(w.customer_id,'client');assert.equal((await api.v6Watches())[0].available,false);
 const x=await api.v6Create(p('convoy',{vehicle_ids:['b','c'],start_on:today,end_on:'2026-12-29',variant:'weekend'}));assert.equal(x.estimate_cents,100000);
 await assert.rejects(api.v6Advance({id:x.id,action:'offered',amount:100000}));
 const a=await api.v6Create(p('viewing',{start_on:'2026-12-28',slot:'morning'}));
 me={id:'other',role:'client'};assert.deepEqual(await api.v6Requests(),[]);assert.deepEqual(await api.v6Watches(),[]);await assert.rejects(api.v6Unwatch(w.id));
 const b=await api.v6Create(p('viewing',{id:'other-viewing',start_on:'2026-12-28',slot:'morning'}));
 me={id:'admin',role:'admin'};assert.equal((await api.v6Requests()).length,3);await api.v6Advance({id:x.id,action:'offered',amount:101000});
 const link='https://meet.google.com/abc-defg-hij';await api.v6Advance({id:a.id,action:'offered',amount:0,meeting:link});await assert.rejects(api.v6Advance({id:b.id,action:'offered',amount:0,meeting:link}));
 me={id:'client',role:'client'};await assert.rejects(api.v6Advance({id:x.id,action:'accepted',amount:100000}));assert.equal((await api.v6Advance({id:x.id,action:'accepted',amount:101000})).status,'accepted');
 assert.deepEqual(rows,[reservation]);rows[0].status='cancelled';assert.equal((await api.v6Watches())[0].available,true);
 d='2026-12-29';await assert.rejects(api.v6Advance({id:a.id,action:'accepted',amount:0}));clear();assert.deepEqual(await api.v6Requests(),[]);
});
