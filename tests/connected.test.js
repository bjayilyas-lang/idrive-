const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const core=require('../core.js'),backend=require('../backend.js'),media=require('../vehicle-media.js');
const experience=require('../experience.js');
const intel=require('../fleet-intelligence.js'),client=require('../client-signature.js'),admin=require('../admin-dashboard.js'),manual=require('../manual-quotes.js'),payments=require('../payments.js');
const source=fs.readFileSync(path.join(__dirname,'../connected.js'),'utf8');
function harness(role='client',fail=false){
 const nodes=new Map(),events={},winEvents={};let authEvent;
 const el=sel=>{if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',textContent:'',hidden:false,disabled:false,isConnected:true,value:'',classList:{add(){},remove(){}},querySelector:()=>el('submit')});return nodes.get(sel)};
 const location={hash:'#home',origin:'https://test.example',pathname:'/index.html',assigned:null,assign(v){this.assigned=v}};
 const today=require('../connected.js').parisToday();
 const unit={id:'v1',brand:'<script>test</script>',model:'Test',city:'Rennes',category:'Citadine',fuel:'Essence',transmission:'Manuelle',seats:5,daily_rate_cents:5500,color:'#000000',is_active:true};
 let me={id:'u1',name:'<Client>',email:'test@example.invalid',role},res=[];const calls=[];
 const api={identity:async()=>{if(fail)throw Error('offline');return me},data:async()=>({vehicles:[unit],favorites:[],reservations:res}),
  manualQuotes:async()=>[],fleetOperations:async()=>({maintenance:[],expenses:[]}),fleetPositions:async()=>({rentals:[],positions:[]}),testPayments:async()=>[],onAuthChange(fn){authEvent=fn},availability:async()=>['v1'],
  quote:async p=>{const q=backend.estimate(unit,p.start,p.end,p.options,core);return {...q,dailyRate:unit.daily_rate_cents,optionDaily:q.extras/q.days}},
  reserveQuoted:async p=>{calls.push(p);const r={id:'r1',vehicle_id:'v1',customer_id:'u1',start_date:p.start,end_date:p.end,daily_rate_cents:p.quote.dailyRate,option_daily_cents:p.quote.optionDaily,total_cents:p.quote.total,status:'pending',options:p.options,created_at:'2026-12-24T08:00:00Z',vehicle:{brand:'Test',model:'Test',city:'Rennes'}};res=[r];return r},
  reservationEvents:async id=>[{id:'e1',reservation_id:id,event_type:'created',status:'pending',actor_type:'client',occurred_at:'2026-12-24T08:00:00Z'}]
 };
 const ctx={DriveExperience:experience,DriveCore:core,DriveBackend:backend,DriveMedia:media,DriveAdmin:admin,DriveClient:client,DriveFleetIntel:intel,DriveFleetMap:{page:()=>'<div class="fleetLive">GPS admin</div>',mount(){return ()=>{}}},DriveManualQuotes:manual,DrivePayments:payments,DriveShowroom:{mount(){return ()=>{}}},document:{querySelector:el,body:{classList:{add(){}}},addEventListener:(k,fn)=>events[k]=fn},
 location,history:{replaceState:(s,t,h)=>location.hash=h},addEventListener:(k,fn)=>winEvents[k]=fn,setTimeout,clearTimeout,Intl,Date,crypto:{randomUUID:()=> 'nonce-1'},confirm:()=>true,
 FormData:class{constructor(form){this.v=form.values||{}}get(k){return this.v[k]??null}has(k){return k in this.v}}};
 ctx.window=ctx;vm.createContext(ctx);new vm.Script(source).runInContext(ctx);
 const click=async dataset=>events.click({target:{closest:()=>({dataset})}});
 const submit=async (id,values)=>events.submit({target:{id,values,dataset:{quoteId:values.quoteId,id:values.recordId},querySelector:()=>el('submit')},preventDefault(){}});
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
 assert.match(html,/data-go="quoteRequest" data-id="event"/);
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
test('admin studio retains photos, routes to reservations and vehicle editor, and does not expose the generic 3D',async()=>{
 const h=harness('admin');
 let mounted=0,unmounted=0;h.ctx.DriveShowroom={mount(_,v){assert.equal(v.id,'v2');mounted++;return ()=>{unmounted++}}};
 const unit=(id,model)=>({id,brand:'Audi',model,city:'Rennes',category:'Sport',fuel:'Essence',transmission:'Automatique',seats:5,is_active:true,daily_rate_cents:15000,image_url:'https://example.test/'+id+'.webp'});
 h.api.data=async()=>({vehicles:[unit('v1','RS3'),unit('v2','RS6')],favorites:[],reservations:[{id:'reservation-x',vehicle_id:'v1',status:'pending',start_date:h.today,end_date:core.addDays(h.today,2),created_at:h.today+'T08:00:00Z',total_cents:30000,customer:{display_name:'Émile'},vehicle:{brand:'Audi',model:'RS3',city:'Rennes'}}]});
 h.location.hash='#admin';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/adminStudio/);assert.match(h.el('#app').innerHTML,/Dernières réservations/);
 await h.click({action:'studioPeriod',id:'14'});assert.match(h.el('#app').innerHTML,/sur 14 jours/);
 await h.change('studioVehicle','v2');assert.match(h.el('#app').innerHTML,/https:\/\/example\.test\/v2\.webp/);
 await h.click({action:'studio3d'});assert.equal(mounted,0);assert.doesNotMatch(h.el('#app').innerHTML,/Maquette interactive générique|Vue 3D prototype/);
 await h.click({action:'dashboardReservation',id:'reservation-x'});assert.equal(h.location.hash,'#reservations');h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/value="reservation-x"/);assert.match(h.el('#app').innerHTML,/Valider/);
 await h.click({go:'admin'});h.winEvents.hashchange();await h.click({action:'dashboardEdit',id:'v2'});assert.equal(h.location.hash,'#fleetAdmin');h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/value="RS6"/);
 await h.click({go:'admin'});h.winEvents.hashchange();await h.click({action:'studio3d'});assert.equal(mounted,0);h.signOut();assert.equal(unmounted,0);assert.equal(h.el('#app').innerHTML,'');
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
 assert.match(h.el('#app').innerHTML,/x-hero/);assert.match(h.el('#app').innerHTML,/À chacun son style/);
 await h.click({go:'fleet',cat:'Sportive'});h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/1 véhicule\(s\)/);assert.match(h.el('#app').innerHTML,/data-cat="Sportive"/);
 await h.click({go:'fleet',cat:''});assert.match(h.el('#app').innerHTML,/2 véhicule\(s\)/);
});
test('client can submit an on-request service, preserves retry UUID, then sees the saved quote',async()=>{
 const h=harness();let saved=[],calls=[];
 h.api.data=async()=>({vehicles:[{id:'event',brand:'Mercedes',model:'G',city:'Rennes',on_request:true,is_active:true}],reservations:[],favorites:[]});
 h.api.manualQuotes=async()=>saved;
 h.api.requestManualQuote=async body=>{calls.push(body);if(calls.length===1)throw Error('offline');const q={id:'q1',customer_id:'u1',vehicle_id:'event',vehicle_label:'Mercedes G',start_date:body.start,end_date:body.end,status:'requested',created_at:new Date().toISOString(),details:body.details};saved=[q];return q};
 h.location.hash='#quoteRequest/event';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/Demander un devis personnalisé/);
 await h.submit('manualRequestForm',{start:h.today,end:core.addDays(h.today,2),details:'Événement'});
 assert.match(h.el('#app').innerHTML,/Réessayer la même demande/);
 await h.submit('manualRequestForm',{});
 assert.deepEqual(calls[0],calls[1]);assert.equal(h.location.hash,'#quotes');h.winEvents.hashchange();
 assert.match(h.el('#app').innerHTML,/Mercedes G/);assert.match(h.el('#app').innerHTML,/À traiter/);
 assert.equal(h.calls.length,0);
});
test('client sees offered amount, sends expected price and cannot submit the admin offer form',async()=>{
 const h=harness();const q={id:'q1',customer_id:'u1',vehicle_label:'Mercedes G',city:'Rennes',status:'offered',total_cents:45000,expires_at:new Date(Date.now()+86400000).toISOString(),start_date:h.today,end_date:core.addDays(h.today,2)};
 let responded=[],offered=0;h.api.manualQuotes=async()=>[q];h.api.respondManualQuote=async p=>{responded.push(p);q.status='accepted';return q};h.api.offerManualQuote=async()=>offered++;
 h.location.hash='#quotes';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/Confirmer mon intérêt/);assert.match(h.el('#app').innerHTML,/450,00/);
 await h.submit('manualOfferForm-q1',{quoteId:'q1',amount:'1'});assert.equal(offered,0);
 await h.click({action:'manualRespond',id:'other',verb:'accepted'});assert.equal(responded.length,0);
 await h.click({action:'manualRespond',id:'q1',verb:'accepted'});assert.equal(responded[0].expectedTotal,45000);assert.equal(responded[0].status,'accepted');
 assert.match(h.el('#app').innerHTML,/Aucun contrat, aucun paiement/);
 await h.click({go:'quoteDocument',id:'q1'});h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/ni facture, ni contrat/);
 h.location.hash='#quoteDocument/other';h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/Document indisponible/);
});
test('admin can propose a manual price but cannot accept its own proposal',async()=>{
 const h=harness('admin'),q={id:'q1',vehicle_label:'Mercedes G',city:'Rennes',status:'requested',total_cents:null,start_date:h.today,end_date:core.addDays(h.today,2)};
 let offers=[],responses=0;h.api.manualQuotes=async()=>[q];h.api.offerManualQuote=async p=>{offers.push(p);Object.assign(q,{status:'offered',total_cents:p.totalCents,expires_at:new Date(Date.now()+86400000).toISOString()});return q};h.api.respondManualQuote=async()=>responses++;
 h.location.hash='#quotes';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/Envoyer la proposition/);
 await h.submit('manualOfferForm-q1',{quoteId:'q1',amount:'12.345'});assert.equal(offers.length,0);
 await h.submit('manualOfferForm-q1',{quoteId:'q1',amount:'530,95',details:'Prestation 2 jours'});assert.equal(offers[0].totalCents,53095);
 await h.click({action:'manualRespond',id:'q1',verb:'accepted'});assert.equal(responses,0);
 h.location.hash='#quoteRequest/v1';h.winEvents.hashchange();assert.equal(h.location.hash,'#admin');
});
test('missing quote migration leaves existing reservations and dashboard usable',async()=>{
 const h=harness('admin');h.api.manualQuotes=async()=>{throw Object.assign(Error('no table'),{code:'PGRST205'})};
 h.location.hash='#admin';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/Flotte active/);assert.match(h.el('#app').innerHTML,/migration Supabase phase 3.3/);
 await h.click({go:'quotes'});h.winEvents.hashchange();assert.match(h.el('#app').innerHTML,/migration Supabase phase 3.3/);
 assert.doesNotMatch(h.el('#app').innerHTML,/Aucune demande pour ces critères/);
});
test('Stripe test checkout redirects only for the signed-in customer with explicit enabled mode and a trusted test URL',async()=>{
 const h=harness(),r={id:'r1',customer_id:'u1',status:'confirmed',start_date:h.today,end_date:core.addDays(h.today,2),total_cents:50000,vehicle:{brand:'Audi',model:'RS3',city:'Rennes'}};
 h.api.data=async()=>({vehicles:[],favorites:[],reservations:[r]});
 let calls=0;h.api.startTestCheckout=async()=>{calls++;return {test:true,url:'https://checkout.stripe.com/c/pay/cs_test_fixture'}};
 h.location.hash='#payments';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/Paiement test non activé/);await h.click({action:'testCheckout',id:'r1'});assert.equal(calls,0);
 h.api.stripeTestEnabled=true;await h.click({action:'refresh'});
 assert.match(h.el('#app').innerHTML,/Payer l’acompte de 30 % \(test\)/);await h.click({action:'testCheckout',id:'other'});assert.equal(calls,0);
 await h.click({action:'testCheckout',id:'r1'});assert.equal(calls,1);assert.equal(h.location.assigned,'https://checkout.stripe.com/c/pay/cs_test_fixture');
 h.location.assigned=null;h.api.startTestCheckout=async()=>({test:true,url:'https://evil.example/c/pay/cs_test_fixture'});
 await h.click({action:'testCheckout',id:'r1'});assert.equal(h.location.assigned,null);
 h.api.testPayments=async()=>[{id:'p',customer_id:'u1',reservation_id:'r1',status:'paid',amount_cents:15000,percentage:30,reservation_total_cents:50000,paid_at:new Date().toISOString()}];await h.click({action:'refresh'});
 assert.match(h.el('#app').innerHTML,/Paiement test confirmé/);assert.doesNotMatch(h.el('#app').innerHTML,/Payer l’acompte/);
});
test('admin ledger cannot initiate checkout and missing migration is explicit',async()=>{
 const h=harness('admin');h.api.stripeTestEnabled=true;h.api.startTestCheckout=async()=>{throw Error('must not call')};h.api.testPayments=async()=>{throw Object.assign(Error('no table'),{code:'PGRST205'})};
 h.location.hash='#payments';await h.ctx.startConnectedIDrive(h.api);
 assert.match(h.el('#app').innerHTML,/migration des paiements de test/);assert.doesNotMatch(h.el('#app').innerHTML,/Payer l’acompte/);
 await h.click({action:'testCheckout',id:'r1'});assert.equal(h.location.assigned,null);
});

test('phase 4 compare is capped at three and supports removing a vehicle',async()=>{
 const h=harness();h.location.hash='#fleet';const cars=['a','b','c','d'].map((id,i)=>({id,brand:'Audi',model:'Modèle '+id,category:'Sportive',fuel:'Essence',city:'Rennes',transmission:'Automatique',seats:5,daily_rate_cents:10000+i,is_active:true}));h.api.data=async()=>({vehicles:cars,reservations:[],favorites:[]});await h.ctx.startConnectedIDrive(h.api);for(const id of ['a','b','c','d'])await h.click({compare:id});await h.click({go:'compare'});h.winEvents.hashchange();const html=h.el('#app').innerHTML;assert.match(html,/x-compare/);assert.match(html,/Modèle a/);assert.match(html,/Modèle c/);assert.doesNotMatch(html,/Modèle d/);await h.click({compare:'b'});assert.doesNotMatch(h.el('#app').innerHTML,/Modèle b/);
});
test('phase 4 admin planning filter never modifies reservation data',async()=>{
 const h=harness('admin');h.location.hash='#planning';h.api.data=async()=>({vehicles:[{id:'a',brand:'Audi',model:'RS3',city:'Rennes',is_active:true},{id:'b',brand:'BMW',model:'M2',city:'Rennes',is_active:true}],reservations:[],favorites:[]});await h.ctx.startConnectedIDrive(h.api);assert.match(h.el('#app').innerHTML,/BMW M2/);await h.submit('planningFilter',{query:'Audi'});assert.match(h.el('#app').innerHTML,/Audi RS3/);assert.doesNotMatch(h.el('#app').innerHTML,/BMW M2/);assert.equal(h.calls.length,0);await h.click({action:'planningReset'});assert.match(h.el('#app').innerHTML,/BMW M2/);
});

test('signature portal shows only the verified customer records and opens real dossier, documents and rebooking without a write',async()=>{
 const h=harness(),today=h.today,day=n=>core.addDays(today,n),unit={id:'v1',brand:'Audi',model:'RS6',city:'Rennes',category:'Sportive',fuel:'Essence',transmission:'Automatique',seats:5,daily_rate_cents:10000,is_active:true,image_url:'https://example.invalid/rs6.jpg'};
 const row=(id,owner,start,end,status='confirmed')=>({id,customer_id:owner,vehicle_id:'v1',vehicle:unit,start_date:day(start),end_date:day(end),created_at:day(-20)+'T09:00:00Z',status,total_cents:30000,daily_rate_cents:10000,option_daily_cents:0,options:[]});
 h.api.data=async()=>({vehicles:[unit],favorites:['v1'],reservations:[row('future-own','u1',1,4),row('past-own','u1',-8,-5),row('secret-other','other',2,5)]});
 h.api.manualQuotes=async()=>[{id:'q-secret',customer_id:'other',status:'offered',vehicle_label:'SECRET QUOTE',total_cents:50000,start_date:day(3),expires_at:day(2)+'T12:00:00Z'}];
 h.api.reservationEvents=async id=>{assert.equal(id,'future-own');return []};
 h.location.hash='#client';await h.ctx.startConnectedIDrive(h.api);
 const html=()=>h.el('#app').innerHTML;
 assert.match(html(),/clientSignature/);assert.match(html(),/future-own/);assert.match(html(),/past-own/);assert.doesNotMatch(html(),/secret-other|SECRET QUOTE/);
 await h.click({action:'clientTripFilter',id:'history'});assert.match(html(),/past-own/);assert.doesNotMatch(html(),/future-own|secret-other/);
 await h.click({action:'clientTab',id:'docs'});assert.match(html(),/Récapitulatifs imprimables/);assert.doesNotMatch(html(),/q-secret|secret-other/);
 await h.click({action:'clientTab',id:'overview'});await h.click({action:'clientOpenTrip',id:'future-own'});assert.match(html(),/Détail du montant enregistré/);
 await h.click({action:'clientOpenTrip',id:'secret-other'});assert.doesNotMatch(html(),/secret-other/);
 h.location.hash='#reservationDocument/secret-other';h.winEvents.hashchange();assert.match(html(),/Document indisponible/);
 h.location.hash='#quoteDocument/q-secret';h.winEvents.hashchange();assert.match(html(),/Document indisponible/);
 h.location.hash='#client';h.winEvents.hashchange();await h.click({action:'clientTab',id:'favorites'});assert.match(html(),/Mes favoris/);
 await h.click({action:'clientTab',id:'account'});assert.match(html(),/test@example.invalid/);
 await h.click({action:'clientTab',id:'trips'});await h.click({action:'clientRebook',id:'past-own'});assert.equal(h.location.hash,'#booking/v1');assert.equal(h.calls.length,0);
});

test('fleet Intelligence adds and completes service, expense, switches periods, and uses the existing vehicle editor',async()=>{
 const h=harness('admin'),m=[],e=[];let calls=0;
 h.api.fleetOperations=async()=>({maintenance:m,expenses:e});
 h.api.recordFleetMaintenance=async p=>{calls++;m.push({...p,id:'m1',completed_on:null,odometer_km:null})};
 h.api.completeFleetMaintenance=async p=>{calls++;Object.assign(m[0],p)};
 h.api.recordFleetExpense=async p=>{calls++;e.push({...p,id:'e1'})};
 h.location.hash='#fleetIntel';await h.ctx.startConnectedIDrive(h.api);
 const html=()=>h.el('#app').innerHTML;
 assert.match(html(),/Pilotez votre garage/);
 await h.click({action:'fiPeriod',id:'90'});assert.match(html(),/data-id="90" aria-pressed="true"/);
 await h.click({action:'fiTab',id:'maintenance'});await h.click({action:'fiForm',id:'maintenance'});
 await h.submit('fiMaintenanceForm',{vehicleId:'v1',title:'Vidange',due:h.today,notes:'Atelier'});assert.equal(calls,1);assert.match(html(),/Vidange/);
 await h.click({action:'fiComplete',id:'m1'});await h.submit('fiCompleteForm',{recordId:'m1',completed:h.today,km:'12345'});assert.equal(calls,2);assert.match(html(),/Effectué/);
 await h.click({action:'fiTab',id:'expenses'});await h.click({action:'fiForm',id:'expense'});
 await h.submit('fiExpenseForm',{vehicleId:'v1',category:'maintenance',description:'Huile',date:h.today,amount:'12,50'});assert.equal(calls,3);assert.equal(e[0].amount_cents,1250);
 await h.click({action:'fiTab',id:'copilot'});assert.match(html(),/Copilote flotte/);
 await h.click({action:'fiAdd',id:''});assert.equal(h.location.hash,'#fleetAdmin');h.winEvents.hashchange();assert.match(html(),/Ajouter une unité réservable/);
});
test('fleet write retry retains operation ID; malicious client cannot open admin routes or invoke operations',async()=>{
 const a=harness('admin');a.location.hash='#fleetIntel';a.api.fleetOperations=async()=>({maintenance:[],expenses:[]});
 const attempts=[];a.api.recordFleetExpense=async p=>{attempts.push(p);throw Error('offline')};
 await a.ctx.startConnectedIDrive(a.api);await a.click({action:'fiTab',id:'expenses'});await a.click({action:'fiForm',id:'expense'});
 const values={vehicleId:'v1',category:'other',description:'Dépense',date:a.today,amount:'20'};
 await a.submit('fiExpenseForm',values);await a.submit('fiExpenseForm',{...values,amount:'30'});await a.submit('fiExpenseForm',values);assert.equal(attempts.length,2);assert.deepEqual(attempts[0],attempts[1]);
 const h=harness();let unauthorized=0;h.api.fleetOperations=async()=>{unauthorized++;return {maintenance:[],expenses:[]}};h.api.fleetPositions=async()=>{unauthorized++};h.api.recordFleetExpense=async()=>{unauthorized++};
 h.location.hash='#fleetLive';await h.ctx.startConnectedIDrive(h.api);assert.equal(h.location.hash,'#home');
 h.location.hash='#fleetIntel';h.winEvents.hashchange();assert.equal(h.location.hash,'#home');
 await h.click({action:'fiForm',id:'expense'});await h.submit('fiExpenseForm',values);assert.equal(unauthorized,0);
});
