const test=require('node:test'),assert=require('node:assert/strict');
const X=require('../experience.js'),fleet=require('../fleet-data.js');
const cars=X.reference(fleet,true);
test('Premium Signature selects real, distinct active vehicles',()=>{
 const selected=X.signatureSelection(cars);
 assert.equal(selected.length,3);assert.equal(new Set(selected.map(v=>v.id)).size,3);
 assert.match(selected[0].model,/RS6.*gris/);assert.match(selected[1].model,/Huracán/);assert.match(selected[2].model,/M4.*noir/);
 assert.ok(selected.every(v=>cars.includes(v)&&v.image_url));
 assert.ok(!X.signatureSelection(cars.map(v=>({...v,is_active:false}))).length);
 assert.deepEqual(X.signatureSelection([{id:'one',model:'New model',is_active:true}]).map(v=>v.id),['one']);
});
test('collection works with a small fleet and does not invent cars',()=>{
 const html=X.signatureCollection(cars.slice(0,1),v=>'<article>'+v.id+'</article>','<button>Toute la flotte</button>');
 assert.match(html,/Les signatures/);assert.match(html,/Toute la flotte/);assert.equal((html.match(/<article>/g)||[]).length,1);assert.equal(X.signatureCollection([],()=>'', ''),'');
});
test('public footer links stay in the storefront and reference inventory is disclosed',()=>{
 const guest=X.signatureFooter('guest',{match:true,journey:true,reference:true});
 assert.match(guest,/href="#fleet"/);assert.match(guest,/href="#match"/);assert.match(guest,/href="#journeyExperience"/);assert.match(guest,/Catalogue de référence/);
 const connected=X.signatureFooter('connected');assert.match(connected,/data-go="fleet"/);assert.doesNotMatch(connected,/data-go="match"|data-go="journeyExperience"/);
});
