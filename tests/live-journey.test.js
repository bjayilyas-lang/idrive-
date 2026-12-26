const test=require('node:test'),a=require('node:assert/strict'),J=require('../live-journey.js');
const today='2026-12-26',base={id:'a',customer_id:'me',vehicle_id:'v',start_date:'2026-12-25',end_date:'2026-12-28',status:'confirmed'},vehicle={v:{},name:'Audi <RS6>',city:'Rennes'};
test('only valid confirmed date windows get progress; no fictional pickup/return',()=>{
 a.deepEqual(J.trip(base,today),{key:'active',label:'En cours selon les dates',tone:'good',days:3,pct:33,metric:'J2 / 3',detail:'Retour prévu dans 2 jours',elapsed:1,remaining:2});
 a.equal(J.trip(base,'2026-12-28').pct,100);a.match(J.trip(base,'2026-12-28').detail,/ne sont pas attestés/);
 a.equal(J.trip({...base,status:'pending'},today).pct,null);a.equal(J.trip({...base,status:'cancelled'},today).key,'cancelled');a.equal(J.trip({...base,start_date:'2026-02-30'},today).key,'unknown');
 a.equal(J.trip({...base,start_date:'2026-12-27'},today).metric,'Demain');
});
test('own rows strictly account scoped and prioritised active upcoming pending then past',()=>{
 const rows=[{...base,id:'other',customer_id:'other'},{...base,id:'old',start_date:'2026-12-20',end_date:'2026-12-21'},{...base,id:'pending',status:'pending'},{...base,id:'future',start_date:'2026-12-27'},base];
 a.deepEqual(J.ordered(J.own(rows,'me'),today).map(r=>r.id),['a','future','pending','old']);a.deepEqual(J.own(rows,''),[]);
});
test('local journal storage isolates reservations, users, and preview namespace',()=>{
 const st=J.memoryStorage(),x=J.storageAdapter(st,'account','uid-a'),y=J.storageAdapter(st,'account','uid-b'),z=J.storageAdapter(st,'preview','uid-a');
 const book={version:1,checks:['licence','alien','licence'],entries:[{id:'one',day:today,kind:'note',title:'Mon souvenir',note:'Note',place:'',photo:'data:image/svg+xml,<svg>'}]};
 a.equal(x.write('r1',book).saved,true);a.deepEqual(x.read('r1').book.checks,['licence']);a.equal(x.read('r1').book.entries[0].photo,'');
 for(const record of [x.read('r2'),y.read('r1'),z.read('r1')])a.equal(record.book.entries.length,0);
 a.equal(J.storageAdapter(st,'account','uid-a').read('r1').book.entries.length,1);a.equal(x.clear('r1').book.entries.length,0);
});
test('storage quota failures remain in memory and explicitly unsaved',()=>{
 const storage={getItem:()=>null,setItem(){throw Error('quota')},removeItem(){throw Error('quota')}},x=J.storageAdapter(storage,'account','uid');
 a.equal(x.write('a',{version:1,checks:['route'],entries:[]}).saved,false);a.deepEqual(x.read('a').book.checks,['route']);a.equal(x.clear('a').saved,false);a.equal(x.read('a').book.checks.length,0)
});
test('valid entry cannot be future or outside the rental dates; content is bounded',()=>{
 const d={day:today,kind:'memory',title:'a'.repeat(100),note:'b'.repeat(1000),photo:'data:image/jpeg;base64,AAAA',place:'Rennes'};
 a.equal(J.validEntry(d,base,today).entry.title.length,80);a.equal(J.validEntry(d,base,today).entry.note.length,900);
 a.ok(J.validEntry({...d,day:'2026-12-27'},base,today).error);a.ok(J.validEntry({...d,day:'2026-12-24'},base,today).error);
 a.ok(J.validEntry({...d,title:'',note:'',photo:''},base,today).error);
});
test('event list never fabricates transitions; export sanitises text and photo',()=>{
 const history=J.events([{event_type:'snapshot',status:'confirmed',occurred_at:'2026-12-25T10:00:00Z'},{event_type:'forged',status:'confirmed'}]);a.equal(history.length,1);a.equal(history[0].label,'État enregistré');
 const html=J.exportHTML(base,vehicle,{version:1,checks:['licence'],entries:[{id:'1',day:today,kind:'memory',title:'<script>bad</script>',note:'\u003cimg src=x onerror=alert(1)>',photo:'javascript:alert(1)'}]},today);
 a.ok(html.includes('Audi &lt;RS6&gt;'));a.ok(html.includes('&lt;script&gt;bad'));a.ok(!html.includes('<script>'));a.ok(!html.includes('src="javascript:'));a.match(html,/non contractuel/);
});
