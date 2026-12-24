const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const fleet=require('../fleet-data.js'),media=require('../vehicle-media.js'),core=require('../core.js'),backend=require('../backend.js');
const seed=fs.readFileSync(path.join(__dirname,'../supabase/seed.sql'),'utf8');
test('38 distinct reference listings, individually linked to actual gallery URLs',()=>{
 assert.equal(fleet.length,38);
 for(const key of ['id','dbId','sourceUrl','imageUrl'])assert.equal(new Set(fleet.map(c=>c[key])).size,38,key);
 for(const c of fleet){
  assert.match(c.sourceUrl,/^https:\/\/breizhcarlocation\.fr\/v-\d\d$/);
  assert.match(c.imageUrl,/^https:\/\/breizhcarlocation\.fr\/assets\/img\/.+\.webp$/);
  assert.equal(c.city,'Rennes');assert.ok(c.price>0);assert.ok(c.seats>0);
  assert.match(media.photo(c),/class="vehicle-photo"/);
  assert.ok(media.photo(c).includes(c.imageUrl));
  assert.ok(seed.includes(c.dbId)&&seed.includes(c.imageUrl)&&seed.includes(c.sourceUrl));
  const line=seed.split('\n').find(l=>l.includes(c.dbId));
  assert.ok(line.includes(String(c.price*100)),c.id);
 }
 assert.equal(fleet.find(c=>c.id==='bcl-07').name,'RS3 Sportback — bleu');
 assert.equal(fleet.find(c=>c.id==='bcl-07').price,299);
 assert.equal(fleet.filter(c=>c.name.includes('RS3 Sportback')).length,4);
 assert.equal(fleet.filter(c=>c.onRequest).length,1);
});
test('photo renderer cannot use unsafe URLs or injected attributes, no inaccurate silhouette fallback',()=>{
 for(const bad of ['javascript:alert(1)','data:image/svg+xml,<svg>','http://example.test/a.jpg','https://user:pass@example.test/car.jpg','//example.test/a.jpg',''])assert.equal(media.safeUrl(bad),'');
 const missing=media.photo({brand:'Test',name:'A',imageUrl:'javascript:alert(1)'});
 assert.match(missing,/Photo indisponible/);assert.doesNotMatch(missing,/<img|<svg|javascript:/);
 const ok=media.photo({brand:'<script>',name:'"foo"',imageUrl:'https://example.test/photo.webp'});
 assert.match(ok,/&lt;script&gt; &quot;foo&quot;/);assert.doesNotMatch(ok,/<script>/);
 assert.match(ok,/referrerpolicy="no-referrer"/);
 assert.equal(media.credit({sourceUrl:'javascript:alert(1)'}),'');
});
test('the event-only Brabus cannot use automatic price estimation or ordinary booking',()=>{
 const car=fleet.find(c=>c.id==='bcl-24'),start=core.dateKey(),end=core.addDays(start,1);
 assert.equal(core.quote(car,start,end),null);
 assert.match(core.canBook(car,car.city,start,end,[]),/devis/);
 assert.equal(backend.estimate({daily_rate_cents:24900,on_request:true},start,end,[],core),null);
});
