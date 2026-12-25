const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../admin-dashboard.js');
const today='2026-12-25',v={id:'v1',brand:'Audi',model:'RS3 bleue',is_active:true,city:'Rennes'};
const r=(id,status,start,end,total=100000)=>({id,status,start_date:start,end_date:end,vehicle_id:v.id,total_cents:total,customer:{display_name:'Élodie Démo'}});
const data={vehicles:[v],reservations:[r('r1','confirmed',today,'2026-12-28'),r('r2','pending','2026-12-26','2026-12-27'),r('r3','cancelled',today,'2026-12-26'),r('r4','confirmed','2026-12-31','2027-01-02')]};
const payment=(reservation_id,overrides={})=>({reservation_id,status:'paid',percentage:30,reservation_total_cents:100000,amount_cents:30000,...overrides});
test('agenda separates confirmed movements from pending and cancelled, including year boundary',()=>{
 const o=A.operations(data,today,{quoteCount:2});
 assert.equal(o.agenda.length,7);assert.equal(o.agenda[0].departures.length,1);assert.equal(o.agenda[1].departures.length,0);assert.equal(o.agenda[3].returns.length,1);assert.equal(o.agenda[6].departures[0].id,'r4');assert.equal(o.pending[0].id,'r2');assert.equal(o.urgent,1);assert.equal(o.quoteCount,2);
});
test('verified sandbox ledger rejects mismatched, orphan and duplicate amounts',()=>{
 const o=A.operations(data,today,{testPayments:[payment('r1'),payment('r1'),payment('missing'),payment('r4',{amount_cents:30001}),payment('r2',{status:'open'})]});
 assert.deepEqual(o.payments,{available:true,total:30000,count:1,open:1,invalid:3});
 assert.equal(A.operations(data,today,{paymentError:'indisponible',testPayments:[payment('r1')]}).payments.total,null);
});
test('admin search normalizes accents and matches vehicle or reference without injecting HTML',()=>{
 assert.deepEqual(A.search(data,'audi rS3').vehicles,[v]);assert.equal(A.search(data,'elodie demo').reservations.length,4);assert.equal(A.search(data,'r2').reservations[0].id,'r2');assert.equal(A.search(data,'  ').reservations.length,0);
 const malicious={vehicles:[{id:'evil" onmouseover="evil',brand:'<script>',model:'test'}],reservations:[]};
 const out=A.searchResults(malicious,'test');assert.doesNotMatch(out,/<script>/);assert.match(out,/&lt;script&gt;/);
});
test('CSV uses explicit filtered rows, omits names, escapes quotes and formula prefixes',()=>{
 const out=A.reservationCsv([r('=2+2','pending',today,'2026-12-26')],[v]);
 assert.match(out,/Référence/);assert.match(out,/"'=2\+2"/);assert.match(out,/"1000,00"/);assert.doesNotMatch(out,/Élodie/);
});
test('admin demo has isolated scripts and clear theme and preview distinctions',()=>{
 const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'preview-admin.html'),'utf8'),js=fs.readFileSync(path.join(root,'preview-admin.js'),'utf8');
 assert.match(html,/noindex,nofollow/);assert.doesNotMatch(html,/src="(?:config|boot)\.js"/);assert.doesNotMatch(js,/createClient\(|fetch\(/);assert.match(js,/preview:true/);
 assert.match(A.shell('',{route:'admin',name:'Demo',notice:'',theme:'light',preview:true}),/data-studio-theme="light".*APERÇU/s);
 assert.doesNotMatch(A.shell('',{route:'admin',name:'Real',notice:''}),/APERÇU/);
});
test('activity trends compare equal Paris cohorts and exclude future/missing dates',()=>{
 const rows=[
  {...r('now','confirmed',today,'2026-12-26',40000),created_at:'2026-12-25T09:00:00Z'},
  {...r('boundary','cancelled',today,'2026-12-26'),created_at:'2026-12-18T23:30:00Z'},
  {...r('prev','confirmed',today,'2026-12-26',80000),created_at:'2026-12-18T12:00:00Z'},
  {...r('future','pending',today,'2026-12-26'),created_at:'2026-12-26T00:00:00Z'},
  {...r('missing','confirmed',today,'2026-12-26'),created_at:null}
 ];
 const a=A.activityDetails({reservations:rows},today,7);
 assert.equal(a.current.total,2);assert.equal(a.previous.total,1);assert.equal(a.current.cancelled,1);assert.equal(a.current.confirmedCents,40000);assert.equal(a.previous.confirmedCents,80000);
 assert.equal(a.days[0].day,'2026-12-19');assert.equal(a.days[0].cancelled,1);
 assert.equal(A.deltaLabel(2,1).tone,'positive');assert.equal(A.deltaLabel(40000,80000,{money:true}).tone,'negative');assert.equal(A.deltaLabel(1,0,{lowerBetter:true}).tone,'negative');assert.equal(A.deltaLabel(0,0).tone,'neutral');
});
test('planning distinguishes departure, return, ongoing and pending on the exclusive end date',()=>{
 const rows=[r('a','confirmed',today,'2026-12-27'),r('b','confirmed','2026-12-24',today),r('c','pending',today,'2026-12-26'),r('d','cancelled',today,'2026-12-27')];
 const days=A.plan({vehicles:[v],reservations:rows},today);
 assert.deepEqual(days[0].departures.map(x=>x.id),['a']);assert.deepEqual(days[0].returns.map(x=>x.id),['b']);assert.deepEqual(days[0].pending.map(x=>x.id),['c']);
 assert.deepEqual(days[1].inProgress.map(x=>x.id),['a']);assert.equal(days[1].pending.length,0);assert.equal(days[2].returns.length,1);assert.equal(days[2].inProgress.length,0);
 assert.equal(A.plan({vehicles:[v],reservations:rows},today,{query:'elodie audi',status:'pending'})[0].pending.length,1);
 assert.equal(A.plan({vehicles:[v],reservations:rows},today,{query:'BMW'})[0].departures.length,0);
});
test('garage classifications use actual active dates, exclude ended rentals and preserve on-request units',()=>{
 const vehicles=[v,{...v,id:'v2',brand:'BMW',model:'M2'},{...v,id:'v3',on_request:true},{...v,id:'v4',is_active:false},{...v,id:'v5'}];
 const rows=[r('a','confirmed',today,'2026-12-26'),{...r('b','confirmed','2026-12-23',today),vehicle_id:'v2'},{...r('c','pending',today,'2026-12-26'),vehicle_id:'v5'},{...r('next','confirmed','2026-12-28','2026-12-30'),vehicle_id:'v2'}];
 const all=A.fleetGallery({vehicles,reservations:rows},today),index=Object.fromEntries(all.map(x=>[x.v.id,x]));
 assert.deepEqual(['v1','v2','v3','v4','v5'].map(id=>index[id].key),['occupied','available','quote','inactive','pending']);
 assert.equal(index.v2.next.id,'next');assert.equal(A.fleetGallery({vehicles,reservations:rows},today,{state:'available',brand:'BMW'}).length,1);
});
