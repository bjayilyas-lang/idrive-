const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../match.js'),X=require('../experience.js'),fleet=require('../fleet-data.js'),cars=X.reference(fleet,true);
test('strict budget, seats and active catalogue, price unknown is not a cheap offer',()=>{
 const rows=[...cars,{...cars[0],id:'inactive',is_active:false},{...cars[0],id:'unknown',daily_rate_cents:null},{...cars[0],id:'unknown-seats',seats:null}];
 const ranked=M.rank(rows,{style:'sport',seats:5,budget:300,fuel:'essence',gear:'automatique'});
 assert.ok(ranked.length>0);assert.ok(ranked.every(({v})=>v.is_active!==false&&v.seats>=5&&Number(v.daily_rate_cents)<=30000&&v.daily_rate_cents>0&&!v.on_request&&!['unknown','unknown-seats'].includes(v.id)));
 assert.equal(M.rank(rows,{seats:8,budget:1}).length,0);
 assert.ok(M.rank(rows,{seats:2,budget:0}).some(r=>r.v.on_request));
 assert.ok(!M.rank(rows,{seats:2,budget:100000}).some(r=>r.v.on_request));
});
test('weighted compatibility uses declared category, exact energy and gearbox; unknowns never get points',()=>{
 const car={id:'a',model:'Example',category:'Sportive',fuel:'Essence',transmission:'Automatique',seats:4,daily_rate_cents:20000};
 assert.equal(M.rank([car],{style:'sport',fuel:'essence',gear:'automatique'})[0].score,100);
 assert.equal(M.rank([car],{style:'sport',fuel:'diesel',gear:'automatique'})[0].score,75);
 assert.equal(M.rank([{...car,category:'Inconnue',fuel:'À confirmer',transmission:'À confirmer'}],{style:'sport',fuel:'essence',gear:'automatique'})[0].score,0);
 assert.equal(M.rank([car],{style:'any',fuel:'essence',gear:'any'})[0].score,100);
 assert.equal(M.rank([car],{style:'any'})[0].score,null);
});
test('same score sorted by real rate and ties stable; deduplicates vehicle IDs',()=>{
 const a={id:'a',model:'A',category:'Sportive',fuel:'Essence',seats:5,daily_rate_cents:29900};
 const b={...a,id:'b',model:'B',daily_rate_cents:19900},c={...a,id:'c',model:'C',daily_rate_cents:5000,on_request:true};
 const rows=M.rank([c,a,b,b],{style:'sport',seats:5});
 assert.deepEqual(rows.map(x=>x.v.id),['b','a','c']);
 assert.equal(M.cheapestForSeats([c,a,b],{seats:5}).id,'b');
});
test('no relaxed limits: minimum eight seats never recommends a two-seat car',()=>{
 const list=M.rank(cars,{style:'city',seats:8,budget:0});
 assert.ok(list.length);assert.ok(list.every(r=>r.v.seats>=8));assert.equal(M.rank(cars,{seats:8,budget:10}).length,0)
});
test('input sanitization and explicit no-preference state',()=>{
 assert.deepEqual(M.clean({style:'<img>',seats:-2,budget:NaN,fuel:'fake',gear:'fake'}),{style:'any',seats:2,budget:0,fuel:'any',gear:'any'});
 assert.equal(M.clean({budget:-1}).budget,0);assert.equal(M.clean({budget:100001}).budget,0)
});
test('teaser action routes into correct guest, demo and connected navigation',()=>{
 for(const [mode,attr] of [['guest','data-x-go'],['connected','data-go'],['demo','data-route']]){
 assert.match(M.teaser(cars,()=>'',mode),new RegExp(attr+'="match"'));const html=M.create().page(cars,{photo:()=>'',mode});assert.match(html,/data-match-instance/);assert.match(html,/Quelle ambiance vous attire/);assert.doesNotMatch(html,/<script>/)
 }
});
