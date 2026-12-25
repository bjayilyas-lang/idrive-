const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../photo-showroom.js'), X=require('../experience.js'),fleet=require('../fleet-data.js'),cars=X.reference(fleet,true);
const vehicle=pattern=>cars.find(v=>pattern.test(v.model));
const groups=v=>S.partition(X.galleryFrames(v,fleet));
test('verified photographs from one exact model only; RS3 angles, interior and details',()=>{
 const rs=vehicle(/RS3.*bleu/),g=groups(rs),c=S.coverage(g);
 assert.deepEqual(c,{exterior:4,interior:1,detail:3,total:8});
 assert.equal(g.exterior[0].src,rs.image_url);assert.ok(g.exterior.some(f=>f.view==='rear-left'));
 assert.ok(g.exterior.some(f=>f.view==='rear'));assert.ok(g.exterior.some(f=>f.view==='front-right'));
 assert.ok(g.detail.some(f=>f.label==='Gros plan avant droit'));
 assert.ok([...g.exterior,...g.interior,...g.detail].every(f=>f.src.includes('AUDI-RS3-')));
});
test('RS6 has its own exact media; cannot borrow RS3 frames or imply full rotation',()=>{
 const rs6=vehicle(/RS6/),g=groups(rs6);
 assert.deepEqual(S.coverage(g),{exterior:3,interior:1,detail:2,total:6});
 assert.ok([...g.exterior,...g.interior,...g.detail].every(f=>f.src.includes('AUDI-RS6-')));
 const mismatch=groups({...rs6,image_url:vehicle(/RS3.*bleu/).image_url});
 assert.equal(S.coverage(mismatch).total,1);
});
test('single-angle vehicles expose no fabricated interior, details or alternate angles',()=>{
 const g=groups(vehicle(/Polo/));assert.deepEqual(S.coverage(g),{exterior:1,interior:0,detail:0,total:1});
 assert.equal(S.stepIndex(0,1,1),0);assert.equal(S.stepIndex(0,-1,4),3);assert.equal(S.stepIndex(3,1,4),0);
});
test('reject invalid URLs and deduplicate, keep original first photograph',()=>{
 const src='https://example.com/car.jpg';const g=S.partition([{src,kind:'exterior',view:'rear'},{src,kind:'exterior'},{src:'javascript:bad()',kind:'interior'},{src:'https://example.com/front.jpg',kind:'exterior',view:'front'}]);
 assert.equal(g.exterior.length,2);assert.equal(g.exterior[0].src,src);assert.equal(g.interior.length,0);
});
