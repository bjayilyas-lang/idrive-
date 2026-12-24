const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const core=require('../core.js'),backend=require('../backend.js'),media=require('../vehicle-media.js');
const admin=require('../admin-dashboard.js');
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
  quote:async p=>{const q=backend.estimate(unit,p.start,p.end,p.options,core);return {...q,dailyRate:unit.daily_rate_cents,optionDaily:q.extras/q.days}},
  reserveQuoted:async p=>{calls.push(p);const r={id:'r1',vehicle_id:'v1',customer_id:'u1',start_date:p.start,end_date:p.end,daily_rate_cents:p.quote.dailyRate,option_daily_cents:p.quote.optionDaily,total_cents:p.quote.total,status:'pending',options:p.options,created_at:'2026-12-24T08:00:00Z',vehicle:{brand:'Test',model:'Test',city:'Rennes'}};res=[r];return r},
  reservationEvents:async id=>[{id:'e1',reservation_id:id,event_type:'created',status:'pending',actor_type:'client',occurred_at:'2026-12-24T08:00:00Z'}]
 };
 const ctx={DriveCore:core,DriveBackend:backend,DriveMedia:media,DriveAdmin:admin,DriveShowroom:{mount(){return ()=>{}}},document:{querySelector:el,body:{classList:{add(){}}},addEventListener:(k,fn)=>events[k]=fn},
 location,history:{replaceState:(s,t,h)=>location.hash=h},addEventListener:(k,fn)=>winEvents[k]=fn,setTimeout,clearTimeout,Intl,Date,crypto:{randomUUID:()=> 'nonce-1'},confirm:()=>true,
 FormData:class{constructor(form){this.v=form.values||{}}get(k){return this.v[k]??null}has(k){return k in this.v}}};
 ctx.window=ctx;vm.createContext(ctx);new vm.Script(source).runInContext(ctx);
 const click=async dataset=>events.click({target:{closest:()=>({dataset})}});
 const submit=async (id,values)=>events.submit({target:{id,values,querySelector:()=>el('submit')},preventDefault(){}});
 return {ctx,el,location,winEvents,calls,click,submit,today,api,change:async (id,value)=>events.change({target:{id,value}}),signOut:()=>{me=null;authEvent('SIGNED_OUT',false)}};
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
 await h.click({action:'bookReview'});assert.match(h.el('#app').innerHTML,/Vérifiez votre demande/);assert.match(h.el('#app').innerHTML,/Devis serveur/);
 await h.click({action:'bookSubmit'});
 assert.equal(h.calls.length,1);assert.equal(h.calls[0].requestId,'nonce-1');assert.equal(h.calls[0].quote.total,20100);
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
async function advanceToReview(h){
 h.location.hash='#booking/v1';await h.ctx.startConnectedIDrive(h.api);
 await h.submit('bookingDates',{vehicleId:'v1',start:h.today,end:core.addDays(h.today,3)});
 await h.click({action:'bookReview'});
}
test('price change invalidates acceptance, requires a new quote, and never silently books a new price',async()=>{
 const h=harness();await advanceToReview(h);const originalReserve=h.api.reserveQuoted;
 h.api.reserveQuoted=async p=>{h.calls.push(p);throw Object.assign(Error('changed'),{code:'P3001'})};
 await h.click({action:'bookSubmit'});assert.match(h.el('#app').innerHTML,/tarif a changé/);
 assert.match(h.el('#app').innerHTML,/Obtenir mon devis/);assert.doesNotMatch(h.el('#app').innerHTML,/Demande enregistrée/);
 await h.click({action:'bookSubmit'});assert.equal(h.calls.length,1);
 h.api.quote=async()=>({days:3,dailyRate:6500,optionDaily:1200,base:19500,extras:3600,total:23100});
 h.api.reserveQuoted=originalReserve;await h.click({action:'bookReview'});await h.click({action:'bookSubmit'});
 assert.equal(h.calls.length,2);assert.equal(h.calls[1].quote.total,23100);
 assert.match(h.el('#app').innerHTML,/Demande enregistrée/);
});
test('uncertain network response keeps identical accepted quote and request ID on retry',async()=>{
 const h=harness();await advanceToReview(h);const real=h.api.reserveQuoted;
 h.api.reserveQuoted=async p=>{h.calls.push(p);throw Error('offline')};await h.click({action:'bookSubmit'});
 assert.match(h.el('#app').innerHTML,/Réessayer la même demande/);
 await h.click({action:'bookPrev'});assert.match(h.el('#app').innerHTML,/Réessayer la même demande/);
 h.api.reserveQuoted=real;await h.click({action:'bookSubmit'});assert.equal(h.calls.length,2);
 assert.deepEqual(h.calls[0],h.calls[1]);
});
test('missing database migration fails closed: estimate cannot become a booking',async()=>{
 const h=harness();h.api.quote=async()=>{throw Object.assign(Error('missing'),{code:'PGRST202'})};
 await advanceToReview(h);assert.match(h.el('#app').innerHTML,/Migration réservation phase 3 requise/);
 assert.doesNotMatch(h.el('#app').innerHTML,/Accepter le devis/);
 await h.click({action:'bookSubmit'});assert.equal(h.calls.length,0);
});
test('customer can filter, open and close a reservation event history; unrelated IDs never fetched',async()=>{
 const h=harness();await advanceToReview(h);await h.click({action:'bookSubmit'});h.location.hash='#client';h.winEvents.hashchange();
 let historyCalls=0;h.api.reservationEvents=async id=>{historyCalls++;assert.equal(id,'r1');return [{event_type:'status_changed',previous_status:'pending',status:'confirmed',actor_type:'admin',occurred_at:'2026-12-25T09:00:00Z'}]};
 await h.click({action:'resDetail',id:'other'});assert.equal(historyCalls,0);
 await h.click({action:'resDetail',id:'r1'});assert.equal(historyCalls,1);
 assert.match(h.el('#app').innerHTML,/Détail du montant enregistré/);assert.match(h.el('#app').innerHTML,/En attente → Confirmée/);
 assert.match(h.el('#app').innerHTML,/Aucun paiement enregistré/);
 await h.submit('reservationFilter',{status:'confirmed',query:''});assert.match(h.el('#app').innerHTML,/0 sur 1/);
 await h.click({action:'resClear'});assert.match(h.el('#app').innerHTML,/1 sur 1/);assert.doesNotMatch(h.el('#app').innerHTML,/Détail du montant enregistré/);
});
test('admin search uses status, vehicle and visible customer name, and sorts by actual creation date',()=>{
 const {reservationFilter}=require('../connected.js');
 const rows=[{id:'a',status:'pending',created_at:'2026-12-20',vehicle:{brand:'Audi',model:'RS3',city:'Rennes'},customer:{display_name:'Émile'}},{id:'z',status:'confirmed',created_at:'2026-12-24',vehicle:{brand:'Audi',model:'S3'},customer:{display_name:'Alice'}}];
 assert.deepEqual(reservationFilter(rows,{},true).map(r=>r.id),['z','a']);
 assert.deepEqual(reservationFilter(rows,{query:'emile',status:'pending'},true).map(r=>r.id),['a']);
 assert.deepEqual(reservationFilter(rows,{query:'emile'},false),[]);
 assert.deepEqual(reservationFilter(rows,{query:'Audi',status:'confirmed'},true).map(r=>r.id),['z']);
});
test('admin studio routes to reservation workflow and vehicle editor, changes real selection and 3D mode',async()=>{
 const h=harness('admin');
 let mounted=0,unmounted=0;h.ctx.DriveShowroom={mount(_,v){assert.equal(v.id,'v2');mounted++;return ()=>{unmounted++}}};
 const unit=(id,model)=>({id,brand:'Audi',model,city:'Rennes',category:'Sport',fuel:'Essence',transmission:'Automatique',seats:5,is_active:true,daily_rate_cents:15000,image_url:'https://example.test/'+id+'.webp'});
 h.api.data=async()=>({vehicles:[unit('v1','RS3'),unit('v2','RS6')],favorites:[],reservations:[{id:'reservation-x',vehicle_id:'v1',status:'pending',start_date:h.today,end_date:core.addDays(h.today,2),created_at:h.today+'T08:00:00Z',total_cents:30000,customer:{display_name:'Émile'},vehicle:{brand:'Audi',model:'RS3',city:'Rennes'}}]});
 h.location.hash='#admin';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/adminStudio/);assert.match(h.el('#app').innerHTML,/Dernières réservations/);
 await h.click({action:'studioPeriod',id:'14'});assert.match(h.el('#app').innerHTML,/sur 14 jours/);
 await h.change('studioVehicle','v2');assert.match(h.el('#app').innerHTML,/https:\/\/example\.test\/v2\.webp/);
 await h.click({action:'studio3d'});assert.equal(mounted,1);assert.match(h.el('#app').innerHTML,/Maquette interactive générique/);
 await h.click({action:'studioPhoto'});assert.equal(unmounted,1);
 await h.click({action:'dashboardReservation',id:'reservation-x'});assert.equal(h.location.hash,'#reservations');h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/value="reservation-x"/);assert.match(h.el('#app').innerHTML,/Valider/);
 await h.click({go:'admin'});h.winEvents.hashchange();await h.click({action:'dashboardEdit',id:'v2'});assert.equal(h.location.hash,'#fleetAdmin');h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/value="RS6"/);
 await h.click({go:'admin'});h.winEvents.hashchange();await h.click({action:'studio3d'});assert.equal(mounted,2);h.signOut();assert.equal(unmounted,2);assert.equal(h.el('#app').innerHTML,'');
});
test('client cannot open admin reservation route or invoke admin studio commands',async()=>{
 const h=harness();h.location.hash='#reservations';await h.ctx.startConnectedIDrive(h.api);assert.equal(h.location.hash,'#home');
 await h.click({action:'studio3d'});await h.click({action:'dashboardAdd'});await h.click({go:'fleetAdmin'});
 assert.doesNotMatch(h.el('#app').innerHTML,/adminStudio|studio3dHost/);assert.equal(h.location.hash,'#home');
});
test('showroom homepage and catalogue category controls from main survive the admin integration',async()=>{
 const h=harness('client');h.location.hash='#home';
 const car=(id,model,category)=>({id,brand:'Audi',model,city:'Rennes',category,is_active:true,daily_rate_cents:9000,seats:5,fuel:'Essence',transmission:'Automatique',image_url:'https://example.test/'+id+'.webp'});
 h.api.data=async()=>({vehicles:[car('sport','Sport','Sportive'),car('city','Citadine','Citadine')],reservations:[],favorites:[]});
 await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/showHero/);assert.match(h.el('#app').innerHTML,/Choisissez votre style/);
 await h.click({go:'fleet',cat:'Sportive'});h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/1 résultat\(s\)/);assert.match(h.el('#app').innerHTML,/data-cat="Sportive"/);
 await h.click({go:'fleet',cat:''});assert.match(h.el('#app').innerHTML,/2 résultat\(s\)/);
});
