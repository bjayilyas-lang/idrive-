const test=require('node:test');
const assert=require('node:assert/strict');
const m=require('../manual-quotes.js');
const q={id:'q',vehicle_label:'Audi <img onerror=alert(1)>',city:'Rennes',status:'offered',total_cents:12345,offer_details:'<script>bad</script>',start_date:'2027-01-02',end_date:'2027-01-04',created_at:'2026-12-24T11:00:00Z',offered_at:'2026-12-24T12:00:00Z',expires_at:'2026-12-31T12:00:00Z'};
test('manual amounts parse exact euro cents without rounding, exponent or negative values',()=>{
 assert.equal(m.parseAmount('123,45'),12345);assert.equal(m.parseAmount('12.3'),1230);assert.equal(m.parseAmount('1000000'),100000000);
 for(const x of ['','0','0.99','1.345','1e2','-100','1000000.01','NaN','10 000'])assert.equal(m.parseAmount(x),null);
});
test('expired offer cannot display acceptance, notifications use actual current status',()=>{
 const now=Date.parse('2026-12-25T00:00:00Z');
 assert.equal(m.displayStatus(q,'2026-12-25',now),'offered');assert.equal(m.actionCount([q],false,'2026-12-25',now),1);
 const later=Date.parse('2027-01-01T00:00:00Z');
 assert.equal(m.displayStatus(q,'2027-01-01',later),'expired');assert.equal(m.actionCount([q],false,'2027-01-01',later),0);
 assert.doesNotMatch(m.list([q],{today:'2027-01-01',now:later}),/Confirmer mon intérêt/);
 assert.equal(m.displayStatus(q,'2027-01-03',now),'expired');
});
test('manual quote forms and documents safely render stored snapshots and disclaim payment and reservation',()=>{
 const html=m.list([q],{today:'2026-12-25',now:Date.parse('2026-12-25')});
 assert.match(html,/&lt;img/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<img onerror|<script>/);assert.match(html,/123,45/);
 const doc=m.documentView('quote',q,{today:'2026-12-25'});assert.match(doc,/ni facture, ni contrat, ni justificatif/);assert.match(doc,/ne réserve pas de véhicule/);assert.doesNotMatch(doc,/<script>|<img onerror/);
 assert.match(m.documentView('quote',null),/Document indisponible/);
});
