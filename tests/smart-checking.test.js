const test=require('node:test'),assert=require('node:assert/strict'),S=require('../smart-checking.js'),P=require('../smart-checking-pdf.js'),jpeg=require('./checking-fixture.cjs');
const photo={image:jpeg,width:64,height:40},photos=Object.fromEntries(S.zones.map(z=>[z[0],photo]));
const damage={zone:'left',type:'scratch',severity:'minor',status:'existing',note:'Test',x:30,y:50};
const base={id:'a',reservation_id:'r',stage:'departure',photos,damages:[damage],odometer_km:42820,fuel_pct:100,notes:'Exemple · test',signer_name:'Client Démo',acknowledged:true,signature:jpeg,created_at:'2026-12-26T08:00:00Z'};
test('six photo angles, valid signature and readings required; invalid image and out-of-bounds markers rejected',()=>{
 assert.equal(S.validate(base),'');
 for(const p of [{...base,photos:{front:photo}},{...base,signature:''},{...base,acknowledged:false},{...base,signer_name:' '},{...base,odometer_km:1.5},{...base,fuel_pct:101},{...base,damages:[{...damage,x:101}]},{...base,damages:[{...damage,status:'new'}]},{...base,photos:{...photos,front:{...photo,image:'data:text/html;base64,abc'}}}])assert.notEqual(S.validate(p),'');
});
test('return requires departure and consistent odometer; delta based on manually marked damages',()=>{
 const after={...base,id:'b',stage:'return',odometer_km:43168,fuel_pct:65,damages:[{...damage,status:'new'},{...damage,status:'unassessed'}]};
 assert.equal(S.validate(after,base),'');assert.notEqual(S.validate(after,null),'');assert.notEqual(S.validate({...after,odometer_km:42819},base),'');
 assert.deepEqual(S.compare(base,after),{km:348,fuel:-35,newDamage:1,unassessed:1});
 assert.deepEqual(S.pair([base,after],'r'),{departure:base,return:after});
});
test('native PDF includes JPEG evidence and correct xref / multiple pages; report handles long notes',()=>{
 const bytes=P.build({...base,notes:'Observation à vérifier. '.repeat(60)},{vehicle:'Audi RS3',customer:'Client Démo',start:'2026-12-26',end:'2026-12-29',preview:true});
 const raw=Buffer.from(bytes).toString('latin1');assert.ok(raw.startsWith('%PDF-1.4'));assert.match(raw,/\/Type \/Pages \/Kids /);assert.equal((raw.match(/\/Subtype \/Image/g)||[]).length,7);assert.match(raw,/%%EOF/);
 const offset=Number(raw.match(/startxref\n(\d+)/)[1]);assert.equal(raw.slice(offset,offset+4),'xref');
 const refs=raw.slice(offset).split('\n').slice(3).filter(l=>/^\d{10} 00000 n/.test(l));for(const [i,l] of refs.entries())assert.ok(raw.slice(Number(l.slice(0,10))).startsWith((i+1)+' 0 obj'));
});
