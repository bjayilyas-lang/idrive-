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
