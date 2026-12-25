const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../client-signature.js'),M=require('../manual-quotes.js'),fs=require('node:fs'),path=require('node:path');
const today='2026-12-25',now=new Date('2026-12-25T10:00:00Z'),v={id:'v1',brand:'Audi',model:'RS6',city:'Rennes'};
const r=(fields={})=>({id:'r1',vehicle_id:'v1',customer_id:'u1',start_date:'2026-12-26',end_date:'2026-12-29',status:'confirmed',total_cents:10001,vehicle:v,...fields});
const paid=(fields={})=>({reservation_id:'r1',customer_id:'u1',percentage:30,reservation_total_cents:10001,amount_cents:3000,currency:'eur',status:'paid',...fields});
test('date boundaries do not represent physical delivery; pending and cancelled stay separate',()=>{
 assert.equal(C.tripState(r(),today),'upcoming');
 assert.equal(C.tripState(r({start_date:today}),today),'active');
 assert.equal(C.tripState(r({start_date:'2026-12-22',end_date:today}),today),'history');
 assert.equal(C.tripState(r({status:'pending',start_date:'2026-12-15',end_date:'2026-12-16'}),today),'pending');
 assert.equal(C.tripState(r({status:'cancelled'}),today),'cancelled');
 assert.equal(C.tripState(r({end_date:'2026-02-31'}),today),'unknown');
 assert.equal(C.tripState(r({status:'other'}),today),'unknown');
 assert.match(C.progress(r(),today),/sans confirmation de remise ni de retour/);
 const rows=[r(),r({id:'r2',status:'pending'}),r({id:'r3',status:'cancelled'})];
 assert.deepEqual(C.filterTrips(rows,today,'history').map(x=>x.id),['r3']);
 assert.deepEqual(C.filterTrips(rows,today,'future').map(x=>x.id),['r1']);
 assert.equal(C.tripGroups(rows,today).pending.length,1);
});
test('30 percent is indicative; only a matching canonical test ledger can establish paid test status',()=>{
 assert.deepEqual(C.paymentInfo(r(),[],null,now.getTime()),{state:'none',total:10001,deposit:3000,balance:7001,label:'Acompte test non initié',tone:'neutral'});
 assert.equal(C.paymentInfo(r(),[paid()],null,now.getTime()).state,'paid');
 for(const p of [paid({currency:'usd'}),paid({percentage:31}),paid({amount_cents:3001}),paid({reservation_total_cents:10000})])assert.equal(C.paymentInfo(r(),[p],null,now.getTime()).state,'unknown');
 assert.equal(C.paymentInfo(r(),[paid(),paid()],null,now.getTime()).state,'unknown');
 assert.equal(C.paymentInfo(r(),[paid()],'offline',now.getTime()).state,'unknown');
 assert.equal(C.paymentInfo(r(),[paid({status:'open',expires_at:'2026-12-25T09:00:00Z'})],null,now.getTime()).state,'expired');
 assert.equal(C.paymentInfo(r({total_cents:null}),[],null).total,null);
 assert.match(C.paymentPanel(r({status:'pending'}),[],null),/Acompte indicatif/);
});
test('only actual dates, statuses, quotes and test payment availability generate reminders',()=>{
 const rows=[r(),r({id:'r2',status:'pending'}),r({id:'past',start_date:'2026-12-20',end_date:today}),r({id:'cancelled',status:'cancelled'})];
 const quotes=[{id:'q1',status:'offered',start_date:'2026-12-28',expires_at:'2026-12-27T23:59:00Z'},{id:'q2',status:'offered',start_date:'2026-12-28',expires_at:'2026-12-24T10:00:00Z'}];
 const args={rows,quotes,today,now:now.getTime(),quoteStatus:M.displayStatus};
 const alerts=C.reminders(args);assert.deepEqual(alerts.map(a=>a.id).sort(),['q1','r1','r2']);
 assert.equal(C.reminders({...args,stripeEnabled:true}).filter(a=>a.kind==='payment').length,1);
 assert.equal(C.reminders({...args,stripeEnabled:true,paymentError:'offline',quoteError:'offline'}).filter(a=>['payment','quote'].includes(a.kind)).length,0);
 assert.equal(C.reminders({...args,stripeEnabled:true,ledger:[paid()]}).filter(a=>a.kind==='payment').length,0);
});
test('calendar is confirmed only, safely escaped and folded with exclusive end date and no identity or invented time',()=>{
 const record=r({customer:{display_name:'Secret Name'},email:'secret@example.invalid',vehicle:{...v,model:'É'.repeat(80)+';x,\nBEGIN:VEVENT'}});
 const ics=C.calendar(record,[v],now);
 assert.match(ics,/DTSTART;VALUE=DATE:20261226\r\nDTEND;VALUE=DATE:20261229/);
 assert.equal((ics.match(/\r\nBEGIN:VEVENT\r\n/g)||[]).length,1);
 assert.doesNotMatch(ics,/Secret Name|secret@example/);
 assert.ok(ics.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75));
 assert.match(ics.replace(/\r\n /g,''),/\\;x\\,\\nBEGIN:VEVENT/);
 assert.equal(C.calendar(r({status:'pending'}),[v],now),null);
 assert.equal(C.calendar(r({end_date:'2026-12-25'}),[v],now),null);
});
test('customer shell escapes identity, uses trusted supplied vehicle media and makes preview constraints visible',()=>{
 const html=C.hero(r({vehicle:{...v,model:'<script>bad</script>'}}),{today,vehicles:[v],photo:x=>'<span>photo '+x.id+'</span>',ledger:[]});
 assert.match(html,/photo v1/);assert.match(html,/&lt;script&gt;bad/);assert.doesNotMatch(html,/<script>/);
 assert.match(C.shell('account',{name:'<x>'},[],C.account({name:'<x>'},true),true),/Aucune|aucune connexion à Supabase/);
 assert.match(C.account({},true),/data-action="clientResetPassword" disabled/);
 const preview=fs.readFileSync(path.join(__dirname,'../preview-client.html'),'utf8'),js=fs.readFileSync(path.join(__dirname,'../preview-client.js'),'utf8');
 assert.match(preview,/noindex,nofollow/);assert.doesNotMatch(preview,/config\.js|boot\.js|supabase\.js/);
 assert.doesNotMatch(js,/fetch\(|localStorage|resetPassword|createClient\(/);
});
