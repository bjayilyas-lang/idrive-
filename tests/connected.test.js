const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const core=require('../core.js'),backend=require('../backend.js'),media=require('../vehicle-media.js');
const source=fs.readFileSync(path.join(__dirname,'../connected.js'),'utf8');
function harness(role='client',fail=false){
 const nodes=new Map(),events={},winEvents={};let authEvent;
 const el=sel=>{if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',textContent:'',hidden:false,disabled:false,isConnected:true,value:'',classList:{add(){},remove(){}},querySelector:()=>el('submit')});return nodes.get(sel)};
 const location={hash:'#home',origin:'https://test.example',pathname:'/index.html'};
 const today=require('../connected.js').parisToday();
 const unit={id:'v1',brand:'<script>test</script>',model:'Test',city:'Rennes',category:'Citadine',fuel:'Essence',transmission:'Manuelle',seats:5,daily_rate_cents:5500,color:'#000000',is_active:true};
 let me={id:'u1',name:'<Client>',email:'test@example.invalid',role},res=[];const calls=[];
 const api={identity:async()=>{if(fail)throw Error('offline');return me},data:async()=>({vehicles:[unit],favorites:[],reservations:res}),
  onAuthChange(fn){authEvent=fn},availability:async()=>['v1'],
  reserve:async p=>{calls.push(p);const r={id:'r1',vehicle_id:'v1',customer_id:'u1',start_date:p.start,end_date:p.end,total_cents:20100,status:'pending',vehicle:{brand:'Test',model:'Test',city:'Rennes'}};res=[r];return r}
 };
 const ctx={DriveCore:core,DriveBackend:backend,DriveMedia:media,document:{querySelector:el,body:{classList:{add(){}}},addEventListener:(k,fn)=>events[k]=fn},
 location,history:{replaceState:(s,t,h)=>location.hash=h},addEventListener:(k,fn)=>winEvents[k]=fn,setTimeout,clearTimeout,Intl,Date,crypto:{randomUUID:()=> 'nonce-1'},confirm:()=>true,
 FormData:class{constructor(form){this.v=form.values||{}}get(k){return this.v[k]??null}has(k){return k in this.v}}};
 ctx.window=ctx;vm.createContext(ctx);new vm.Script(source).runInContext(ctx);
 const click=async dataset=>events.click({target:{closest:()=>({dataset})}});
 const submit=async (id,values)=>events.submit({target:{id,values,querySelector:()=>el('submit')},preventDefault(){}});
 return {ctx,el,location,winEvents,calls,click,submit,today,api,signOut:()=>{me=null;authEvent('SIGNED_OUT',false)}};
}
test('connected client cannot open admin routes and untrusted fields are escaped',async()=>{
 const h=harness();h.location.hash='#admin';await h.ctx.startConnectedIDrive(h.api);
 assert.equal(h.location.hash,'#home');
 const html=h.el('#app').innerHTML;
 assert.match(html,/&lt;script&gt;test&lt;\/script&gt;/);
 assert.doesNotMatch(html,/<script>test<\/script>/);
 assert.doesNotMatch(html,/data-go="admin"/);
 h.signOut();assert.equal(h.el('#app').innerHTML,'');assert.match(h.el('#loginGate').innerHTML,/Connexion/);
 assert.doesNotMatch(h.el('#loginGate').innerHTML,/admin\/admin/);
});
test('connected auth failure never renders the demo or cached data',async()=>{
 const h=harness('client',true);await h.ctx.startConnectedIDrive(h.api);
 assert.equal(h.el('#app').innerHTML,'');assert.match(h.el('#loginGate').innerHTML,/aucun accès démo/);
 assert.doesNotMatch(h.el('#loginGate').innerHTML,/client\/client/);
});
test('connected admin can render admin, planning and vehicle management, but not client checkout',async()=>{
 const h=harness('admin');h.location.hash='#admin';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/Vue d’ensemble/);
 h.location.hash='#planning';h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/Semaine suivante/);
 h.location.hash='#fleetAdmin';h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/Ajouter un véhicule/);
 h.location.hash='#booking/v1';h.winEvents.hashchange();assert.equal(h.location.hash,'#admin');
});
test('connected booking sends a pending request and displays DB-returned total without taking payment',async()=>{
 const h=harness();h.location.hash='#booking/v1';await h.ctx.startConnectedIDrive(h.api);
 await h.submit('bookingDates',{vehicleId:'v1',start:h.today,end:core.addDays(h.today,3)});
 assert.match(h.el('#app').innerHTML,/Options/);
 await h.click({action:'bookReview'});assert.match(h.el('#app').innerHTML,/Vérifiez votre demande/);
 await h.click({action:'bookSubmit'});
 assert.equal(h.calls.length,1);assert.equal(h.calls[0].requestId,'nonce-1');
 assert.match(h.el('#app').innerHTML,/Demande enregistrée/);assert.match(h.el('#app').innerHTML,/En attente/);
 assert.match(h.el('#app').innerHTML,/Aucun paiement effectué/);
 h.location.hash='#client';h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/r1/);
});
test('connected catalogue renders the database photo and disables bookings for event-only offers',async()=>{
 const h=harness();
 const photo='https://example.test/actual-car.webp';
 h.api.data=async()=>({vehicles:[{id:'event',brand:'Mercedes-Benz',model:'Classe G Brabus',city:'Rennes',category:'Événement',fuel:'Essence',transmission:'Automatique',seats:5,daily_rate_cents:24900,is_active:true,on_request:true,image_url:photo}],favorites:[],reservations:[]});
 h.location.hash='#fleet';await h.ctx.startConnectedIDrive(h.api);
 const html=h.el('#app').innerHTML;
 assert.match(html,/https:\/\/example\.test\/actual-car\.webp/);
 assert.match(html,/Sur devis/);
 assert.match(html,/data-go="booking" data-id="event" disabled/);
 h.location.hash='#booking/event';h.winEvents.hashchange();assert.doesNotMatch(h.el('#app').innerHTML,/<option value="event"/);
 await h.submit('bookingDates',{vehicleId:'event',start:h.today,end:core.addDays(h.today,2)});
 assert.equal(h.calls.length,0);assert.match(h.el('#connectedNotice').textContent,/Choisissez un véhicule/);
});
