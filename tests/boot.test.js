const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../boot.js'),'utf8');
const backend=require('../backend.js');
function run(config,failSdk=false){
 const scripts=[],nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',classList:{add(){},remove(){}}});return nodes.get(id)};
 const ctx={document:{getElementById:node,createElement:()=>({}),head:{appendChild(el){if(el.src){scripts.push(el.src);queueMicrotask(()=>failSdk&&el.src.includes('supabase-js')?el.onerror():el.onload())}}}},location:{reload(){}},DriveBackend:backend,IDRIVE_CONFIG:config};
 ctx.window=ctx;vm.createContext(ctx);new vm.Script(source).runInContext(ctx);return {scripts,node};
}
test('demo mode loads phase 1 app, not SDK',async()=>{
 const x=run({mode:'demo'});await new Promise(r=>setImmediate(r));
 assert.ok(x.scripts.includes('app.js'));assert.ok(x.scripts.indexOf('fleet-data.js')<x.scripts.indexOf('app.js')&&x.scripts.includes('fleet-data.js'));assert.ok(!x.scripts.some(s=>s.includes('supabase-js')));
});
test('invalid configured remote mode stops without loading demo',async()=>{
 const x=run({mode:'supabase',supabaseUrl:'https://demo-ref.supabase.co',publishableKey:'sb_secret_fake'});await new Promise(r=>setImmediate(r));
 assert.deepEqual(x.scripts,[]);assert.match(x.node('loginGate').innerHTML,/indisponible/);
});
test('SDK network failure does not load demo',async()=>{
 const x=run({mode:'supabase',supabaseUrl:'https://demo-ref.supabase.co',publishableKey:'sb_publishable_fake'},true);await new Promise(r=>setImmediate(r));
 assert.equal(x.scripts.length,1);assert.match(x.scripts[0],/supabase-js@2\.121\.0/);assert.match(x.node('loginGate').innerHTML,/indisponible/);
});
