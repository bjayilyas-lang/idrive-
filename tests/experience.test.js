const test=require('node:test'),assert=require('node:assert/strict');
const X=require('../experience.js'),fleet=require('../fleet-data.js');
const cars=X.reference(fleet,true);
test('public projection uses only bundled reference fleet, IDs map to DB seed, never private records',()=>{assert.equal(cars.length,38);assert.equal(new Set(cars.map(v=>v.id)).size,38);assert.ok(cars.every(v=>v.id&&v.image_url.startsWith('https://')&&!('customer_id' in v)&&!('availability' in v)));assert.equal(X.reference(fleet)[0].id,fleet[0].id);});
test('search is accent insensitive and supports multiple tokens, brand, fuel and price sort',()=>{assert.ok(X.filter(cars,{query:'audi rs3'}).length>=1);const rows=X.filter(cars,{brand:'Audi',sort:'priceAsc'});assert.ok(rows.every(v=>v.brand==='Audi'));const priced=rows.filter(v=>!v.on_request);assert.ok(priced.every((v,i)=>!i||priced[i-1].daily_rate_cents<=v.daily_rate_cents));assert.equal(X.filter(cars,{query:'not-a-car'}).length,0)});
test('availability cannot be asserted without server set, on-request excluded when verified',()=>{assert.equal(X.filter(cars,{onlyAvailable:true}).length,0);const v=cars.find(c=>!c.on_request);assert.deepEqual(X.filter(cars,{onlyAvailable:true},new Set([v.id])).map(v=>v.id),[v.id]);assert.equal(X.filter(cars,{favorites:true},null,[v.id]).length,1)});
test('comparison escapes untrusted text and shows matching aligned rows',()=>{const html=X.comparison([{...cars[0],model:'<script>bad</script>'},cars[1]],{photo:()=>'',detail:()=>'',remove:()=>'',book:()=>''});assert.match(html,/&lt;script&gt;bad&lt;\/script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/scope="row">Énergie/);assert.match(html,/scope="row">Tarif/)});
test('30% estimates round cents and remaining balance is exact; no payment action',()=>{const html=X.deposit(10001);assert.match(html,/30,00/);assert.match(html,/70,01/);assert.match(html,/Aucun paiement/);assert.equal(X.deposit(-1),'');assert.equal(X.deposit(NaN),'')});
test('timeline reflects verified state only, cancelled reservations never marked validated',()=>{assert.match(X.timeline('pending'),/En validation/);assert.match(X.timeline('confirmed'),/Validée/);assert.match(X.timeline('cancelled'),/Annulée/);assert.doesNotMatch(X.timeline('cancelled'),/Validée/)});
test('showroom sources only exact matching reference record and URLs, not a lookalike or arbitrary source',()=>{
 const rs=cars.find(v=>/RS3.*bleu/.test(v.model));const frames=X.galleryFrames(rs,fleet);
 assert.equal(frames.length,8);assert.ok(frames.some(f=>f.kind==='interior'));assert.ok(frames.some(f=>f.kind==='detail'));
 assert.ok(frames.every(f=>f.src.startsWith('https://breizhcarlocation.fr/assets/img/')));
 assert.equal(X.galleryFrames({...rs,id:'made-up'},fleet).length,1);
 assert.equal(X.galleryFrames({...rs,image_url:'https://example.com/other.jpg'},fleet).length,1);
 assert.equal(X.galleryFrames({...rs,source_url:'https://breizhcarlocation.fr/v-39'},fleet).length,1);
 assert.equal(X.galleryFrames({...rs,image_url:'javascript:alert(1)'},fleet).length,0);
 assert.equal(X.galleryFrames({...rs,source_url:rs.source_url+'.html'},fleet).length,8);
 const polo=cars.find(v=>/Polo/.test(v.model));assert.equal(X.galleryFrames(polo,fleet).length,1);
});
test('all fleet images are associated with one vehicle, 37 multi-angle galleries; curated cinema uses actual cars',()=>{
 const galleries=cars.map(v=>X.galleryFrames(v,fleet));assert.equal(galleries.filter(v=>v.length>1).length,37);
 const all=galleries.flat();assert.equal(all.length,268);assert.equal(new Set(all.map(f=>f.src)).size,all.length);
 const cinema=X.spotlight(cars);assert.equal(cinema.length,4);assert.match(cinema[0].model,/RS3.*bleu/);assert.equal(new Set(cinema.map(v=>v.id)).size,4);
});
test('Immersive Universe ambience is closed, no synthetic photo or unsafe palette injection',()=>{
 const rs=cars.find(v=>/RS3.*bleu/.test(v.model)),hur=cars.find(v=>/Hurac.*blanc/.test(v.model));
 assert.equal(X.atmosphere(rs),'ice');assert.equal(X.atmosphere(hur),'silver');assert.equal(X.atmosphere({model:'<script>unsafe</script>'}),'amber');
 const hero=X.hero(cars,{photo:()=>'',action:'',detail:()=>''});
 assert.match(hero,/data-iu-accent="ice"/);assert.match(hero,/data-x-cinema-index="3"/);assert.match(hero,/Immersive Universe/);assert.doesNotMatch(hero,/canvas|<script>/);
 const studio=X.studioFeature(cars,()=> '');assert.match(studio,/data-iu-vehicle/);assert.match(X.studioPanel(rs,()=>'',fleet),/data-iu-angle="7"/);assert.match(studio,/sans modèle 3D générique/);
 const polo=cars.find(v=>/Polo/.test(v.model));const only=X.studioPanel(polo,()=> '');assert.match(only,/data-iu-angle="0"/);assert.doesNotMatch(only,/data-iu-step/);
});
