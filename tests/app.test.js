const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const core=require('../core.js'),fleet=require('../fleet-data.js'),media=require('../vehicle-media.js');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
function harness(local={},role='client'){
 const nodes=new Map(), listeners={};
 const el=sel=>{if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',value:'',textContent:'',classList:{add(){},remove(){},toggle(){},contains(){return false}},style:{},setAttribute(){},addEventListener(){}});return nodes.get(sel)};
 const storage=values=>({getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v});
 const location={hash:'#home'};
 const sandbox={DriveCore:core,DriveFleet:fleet,DriveMedia:media,document:{querySelector:el,querySelectorAll:()=>[],addEventListener:(k,fn)=>listeners[k]=fn},
 window:{localStorage:storage(local),sessionStorage:storage({'dr-v5-role':JSON.stringify(role)}),addEventListener(){},scrollTo(){}},
 location,history:{replaceState:(s,t,h)=>location.hash=h},matchMedia:()=>({matches:true}),setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},console};
 vm.createContext(sandbox);new vm.Script(source).runInContext(sandbox);
 return {run:s=>vm.runInContext(s,sandbox),el,local,location,listeners};
}
test('every client and admin view generates HTML without runtime error',()=>{
 for(const [role,routes] of [['client',['home','fleet','vehicle/bcl-25','compare','booking/bcl-25','client']],['admin',['home','fleet','vehicle/bcl-25','compare','admin','overview','planning','live','analytics','finance','fleetAdmin']]]){
  const h=harness({},role);
  for(const r of routes){h.location.hash='#'+r;h.run('app()');assert.ok(h.el('#app').innerHTML.length>100,r)}
 }
});
test('corrupt local data falls back and client cannot open admin route',()=>{
 const h=harness({'dr-v5-fleet-v2-favorites':'bad JSON','dr-v5-fleet-v2-reservations':'null','dr-v5-fleet-v2-compare':'{}'});
 h.location.hash='#admin';h.run('app()');
 assert.equal(h.location.hash,'#home');
 assert.equal(h.run('reservations.length'),6);
 assert.equal(h.run('state.favorites.size'),0);
 assert.doesNotMatch(h.el('#app').innerHTML,/data-route="admin"/);
});
test('homepage city/date filters carry into fleet',()=>{
 const h=harness();h.el('#hsCity').value='Rennes';h.el('#hsStart').value=core.addDays(core.dateKey(),20);h.el('#hsEnd').value=core.addDays(core.dateKey(),23);
 h.listeners.click({target:{id:'hsGo',closest:()=>null}});
 assert.equal(h.location.hash,'#fleet');h.run('app()');assert.equal(h.run('state.city'),'Rennes');
 assert.ok(h.run('filteredCars().length')>0);assert.equal(h.run('filteredCars().every(c=>c.city==="Rennes")'),true);
});
test('booking persists validated simulation, rejects blank driver, stores no email/phone, prevents overlap',()=>{
 const local={},h=harness(local);
 h.location.hash='#booking/bcl-25';h.run('app()');
 const start=core.addDays(core.dateKey(),30),end=core.addDays(start,7);
 Object.assign(h.el('#bCar'),{value:'bcl-25'});h.el('#bCity').value=h.run('findCar("bcl-25").city');h.el('#bStart').value=start;h.el('#bEnd').value=end;
 h.run('bookingNext()');assert.equal(h.run('state.bookingStep'),2);assert.match(h.el('#app').innerHTML,/637 €/);
 h.run('state.draft.options.optDriver=true;bookingPrevious()');assert.equal(h.run('state.draft.start'),start);assert.equal(h.run('state.draft.options.optDriver'),true);
 h.run('bookingNext();bookingNext();bookingNext()');assert.equal(h.run('state.bookingStep'),3);
 assert.match(h.el('#bookingError').textContent,/Renseignez/);
 h.el('#bFirst').value='Test';h.el('#bLast').value='<Nom>';h.el('#bEmail').value='test@example.com';h.el('#bPhone').value='0600000000';
 h.run('bookingNext()');assert.equal(h.run('state.bookingStep'),4);
 assert.equal(h.run('reservations.length'),7);assert.equal(h.run('state.confirmation.total'),679);
 assert.match(h.el('#app').innerHTML,/Réservation démo enregistrée/);
 assert.doesNotMatch(local['dr-v5-fleet-v2-reservations'],/test@example.com|0600000000/);
 const id=h.run('state.confirmation.id');h.run('app()');assert.equal(h.run('state.confirmation.id'),id);
 const reload=harness(local);reload.location.hash='#client';reload.run('app()');assert.ok(reload.el('#app').innerHTML.includes(id));
 assert.equal(reload.run('availableOn(findCar("bcl-25"),"'+start+'","'+end+'")'),false);
});
test('admin planning uses records and analytics chart is populated; finance input is escaped',()=>{
 const h=harness({},'admin');
 h.location.hash='#overview';h.run('app()');assert.match(h.el('#app').innerHTML,/Vue d'ensemble/);
 h.location.hash='#planning';h.run('app()');assert.equal((h.el('#app').innerHTML.match(/class="tlCar"/g)||[]).length,38);
 h.location.hash='#analytics';h.run('app()');assert.match(h.el('#analyticsDonut').innerHTML,/<svg/);
 assert.match(h.run('aiAnswer("budget")'),/2.?661/);
 h.run('transactions.unshift({id:"test",type:"out",cat:"<Cat>",label:"<Label>",date:dateKey(),amount:10})');
 h.location.hash='#finance';h.run('app()');assert.match(h.el('#app').innerHTML,/&lt;Label&gt;/);assert.doesNotMatch(h.el('#app').innerHTML,/<Label>/);
});
test('admin transaction validation and persistence on reload',()=>{
 const local={},h=harness(local,'admin');
 h.location.hash='#finance';h.run('app()');
 h.el('#txCat').value='Test';h.el('#txLabel').value='<Test op>';h.el('#txType').value='out';h.el('#txAmt').value='-5';
 const event={target:{id:'txSave',closest:()=>null}};
 h.listeners.click(event);assert.equal(h.run('transactions.length'),10);
 h.el('#txAmt').value='12.34';h.listeners.click(event);assert.equal(h.run('transactions.length'),11);
 const reload=harness(local,'admin');assert.equal(reload.run('transactions.length'),11);assert.equal(reload.run('transactions[0].amount'),12.34);
});
test('admin creates a priced reservation and rejects an overlapping reservation',()=>{
 const local={},h=harness(local,'admin');
 h.location.hash='#planning';h.run('app()');
 const start=core.addDays(core.dateKey(),20),end=core.addDays(start,3);
 h.el('#rClient').value='Nom fictif';h.el('#rCar').value='bcl-25';h.el('#rStart').value=start;h.el('#rEnd').value=end;h.el('#rStatus').value='Confirmée';
 const event={target:{id:'rSave',closest:()=>null}};
 h.listeners.click(event);assert.equal(h.run('reservations.length'),7);assert.equal(h.run('reservations[0].total'),237);
 h.listeners.click(event);assert.equal(h.run('reservations.length'),7);
 assert.match(h.el('#toast').textContent,/déjà réservé/);
 const reload=harness(local,'admin');assert.equal(reload.run('reservations.length'),7);
 reload.run('state.planningDate="'+start+'";app()');reload.location.hash='#planning';reload.run('app()');
 assert.match(reload.el('#app').innerHTML,/data-editid="DR-/);
});
test('catalogue and details use the matching photo and keep legacy demo storage untouched',()=>{
 const legacy={'dr-v5-reservations':'[{"id":"legacy"}]','dr-v5-transactions':'[{"id":"legacy"}]','dr-fav':'["clio"]'};
 const h=harness({...legacy});h.location.hash='#fleet';h.run('app()');h.run('renderFleet()');
 const html=h.el('#fleetGrid').innerHTML;
 assert.equal((html.match(/class="vehicle-photo"/g)||[]).length,38);
 assert.match(html,/RS3 Sportback — bleu/);assert.match(html,/Classe G Brabus/);
 h.location.hash='#vehicle/bcl-07';h.run('app()');const detail=h.el('#app').innerHTML;
 assert.match(detail,/RS3 Sportback — bleu/);assert.match(detail,/https:\/\/breizhcarlocation\.fr\/assets\/img\/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-1-scaled-aedbef\.webp/);
 assert.match(detail,/5.?000 €/);
 assert.doesNotMatch(detail,/data-color=|data-thumb=|Illustration générique/);
 for(const [key,val] of Object.entries(legacy))assert.equal(h.local[key],val);
});
