const test=require('node:test'),assert=require('node:assert/strict');
const I=require('../fleet-intelligence.js'),MapUI=require('../fleet-map.js');
const today='2026-12-25';
const v=(id='v1',extra={})=>({id,brand:'Audi',model:'RS6',city:'Rennes',category:'Sportive',is_active:true,on_request:false,daily_rate_cents:50000,...extra});
const r=(extra={})=>({id:'r1',vehicle_id:'v1',customer_id:'private-client',status:'confirmed',start_date:'2026-12-24',end_date:'2026-12-27',total_cents:10001,...extra});
const ops={maintenance:[{id:'m1',vehicle_id:'v1',title:'Pneus',due_on:today,completed_on:null,notes:''}],expenses:[{id:'e1',vehicle_id:'v1',category:'maintenance',description:'Pneus',incurred_on:today,amount_cents:8000}]};
test('confirmed values prorate exactly using civil dates and exclusive end; pending/cancelled excluded',()=>{
 const data={vehicles:[v(),v('v2')],reservations:[r(),r({id:'r2',status:'pending'}),r({id:'r3',status:'cancelled'}),r({id:'r4',vehicle_id:'v2',start_date:'2026-12-01',end_date:'2026-12-03',total_cents:40000})]};
 const a=I.analytics(data,ops,today,30);
 assert.equal(a.booked,46668);assert.equal(a.expenses,8000);assert.equal(a.margin,38668);assert.equal(a.days,4);assert.equal(a.bookable,2);assert.equal(a.bins.reduce((n,b)=>n+b.booked,0),a.booked);
 const b=I.analytics(data,ops,today,30,'v1');assert.equal(b.booked,6668);assert.equal(b.margin,-1332);assert.equal(b.rows[0].days,2);assert.equal(b.alerts,1);
 const later=I.analytics(data,ops,'2026-12-27',30,'v1');assert.equal(later.booked,10001);
 assert.equal(I.analytics(data,ops,today,90).booked,a.booked);
});
test('period boundaries, duplicate records and out-of-scope costs cannot inflate amounts',()=>{
 const data={vehicles:[v(),v('quote',{on_request:true})],reservations:[r(),r(),r({id:'old',start_date:'2026-11-20',end_date:'2026-11-22',total_cents:50000}),r({id:'bad',total_cents:null})]};
 const a=I.analytics(data,{maintenance:[],expenses:[...ops.expenses,...ops.expenses,{...ops.expenses[0],id:'earlier',incurred_on:'2026-11-20'}]},today,30);
 assert.equal(a.booked,6668);assert.equal(a.expenses,8000);assert.equal(a.unknown,1);assert.equal(a.bookable,1);assert.equal(a.rows.find(r=>r.v.id==='quote').rate,null);
 assert.equal(I.periodRange(today,30).from,'2026-11-26');
 assert.equal(I.parseAmount('12,50'),1250);assert.equal(I.parseAmount('1.001'),null);assert.equal(I.parseAmount('-1'),null);
});
test('maintenance alerts and input validation are based on recorded dates and exact cents',()=>{
 assert.equal(I.maintenanceState({due_on:today},today),'overdue');assert.equal(I.maintenanceState({due_on:'2027-01-08'},today),'soon');assert.equal(I.maintenanceState({due_on:'2027-01-09'},today),'scheduled');assert.equal(I.maintenanceState({due_on:today,completed_on:today},today),'done');
 assert.equal(I.validService(ops.maintenance[0],today),true);assert.equal(I.validService({...ops.maintenance[0],due_on:'2026-02-31'},today),false);
 assert.equal(I.validExpense(ops.expenses[0],today),true);assert.equal(I.validExpense({...ops.expenses[0],amount_cents:0},today),false);
 assert.equal(I.validCompletion({completed_on:today,odometer_km:1234},today),true);assert.equal(I.validCompletion({completed_on:today,odometer_km:-1},today),false);
 assert.deepEqual(I.history({vehicles:[v()],reservations:[r()]},ops,'v1').map(r=>r.type).sort(),['expense','maintenance','reservation']);
});
test('GPS fixes require matching active confirmed rental, valid coordinates/time and only latest fix; stale is never fresh',()=>{
 const now=Date.parse('2026-12-25T10:00:00Z'),f=(extra={})=>({vehicle_id:'v1',reservation_id:'r1',latitude:48.11,longitude:-1.68,accuracy_m:15,speed_kmh:40,observed_at:new Date(now-3000).toISOString(),...extra});
 const d={vehicles:[v(),v('v2')],reservations:[r(),r({id:'r2',vehicle_id:'v2',status:'pending'})]};
 assert.equal(I.gpsFixes([f()],d,today,now)[0].state,'fresh');
 assert.equal(I.gpsFixes([f({speed_kmh:0})],d,today,now)[0].state,'stop');
 assert.equal(I.gpsFixes([f({observed_at:new Date(now-120000).toISOString()})],d,today,now)[0].state,'stale');
 assert.equal(I.gpsFixes([f({observed_at:new Date(now-901000).toISOString()}),f({observed_at:new Date(now+31000).toISOString()}),f({latitude:92}),f({accuracy_m:null}),f({reservation_id:'r2',vehicle_id:'v2'}),f({reservation_id:'not-authorized'}),f({longitude:'-1.6'})],d,today,now).length,0);
 assert.equal(I.gpsFixes([f({latitude:48.2,observed_at:new Date(now-100000).toISOString()}),f()],d,today,now)[0].lat,48.11);
 assert.equal(I.gpsFixes([f()],{...d,reservations:[r({end_date:today})]},today,now).length,0);
});
test('admin views escape records, explain indicative margins, and keep the GPS demo visibly separate',()=>{
 const html=I.page({vehicles:[v('v1',{model:'<script>bad</script>'})],reservations:[r()]},ops,{today,photo:()=>'<span>photo</span>'});
 assert.match(html,/&lt;script&gt;bad/);assert.doesNotMatch(html,/<script>/);assert.match(html,/non un bénéfice comptable/);assert.match(html,/fiChart/);
 const unavailable=I.page({vehicles:[v()],reservations:[r()]},{maintenance:[],expenses:[]},{today,photo:()=>'',error:'Migration indisponible'});
 assert.match(unavailable,/Migration indisponible/);assert.match(unavailable,/Données indisponibles/);
 assert.match(MapUI.page(true),/SIMULATION GPS/);assert.doesNotMatch(MapUI.page(false),/SIMULATION GPS/);assert.match(MapUI.TILE,/data\.geopf\.fr\/wmts/);
 const detail=MapUI.detail(v(),r(),null,()=>'',false);assert.match(detail,/Aucune position disponible ou autorisée/);assert.doesNotMatch(detail,/private-client/);
});
