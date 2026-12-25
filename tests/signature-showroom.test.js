const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../signature-showroom.js');
test('original showroom mesh has finite geometry, camera and rich wheel/door sections',()=>{
 const state=S.defaultState(),vertices=S.mesh(state,'#526d91');assert.ok(vertices.length>150000);assert.equal(vertices.length%30,0);assert.ok(vertices.every(Number.isFinite));
 assert.ok(S.camera(state,1.9).viewProjection.every(Number.isFinite));assert.ok(S.camera(state,.9).eye.every(Number.isFinite));
});
test('doors, cutaway, lights and paint modify actual geometry and material',()=>{
 const state=S.defaultState(),original=S.mesh(state,'#526d91');
 const opened=S.applyAction(state,'all');assert.deepEqual(opened.doors,[true,true,true,true]);assert.notDeepEqual(S.mesh(opened,'#526d91'),original);
 assert.notDeepEqual(S.mesh(S.applyAction(state,'interior'),'#526d91'),original);
 assert.notDeepEqual(S.mesh(S.applyAction(state,'lights'),'#526d91'),original);
 assert.notDeepEqual(S.mesh(state,'#756044'),original);
 assert.deepEqual(S.applyAction(opened,'reset'),state);
});
test('360-degree renderer creates different visible views with depth in software fallback',()=>{
 const state=S.defaultState(),width=320,height=200,render=s=>S.softwareFrame(S.mesh(s,'#526d91'),S.camera(s,width/height),width,height);
 const front=render(S.applyAction(state,'front')),rear=render(S.applyAction(state,'rear'));
 assert.equal(front.length,width*height*4);assert.ok(front.some((v,i)=>i%4===3&&v===255));assert.notDeepEqual(front,rear);
});
