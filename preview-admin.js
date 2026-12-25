/* Isolated visual and interaction preview. No backend instance, secrets, or network mutations.
   All synthetic operations are discarded on reload. */
(function(){
 'use strict';
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 const today=p.year+'-'+p.month+'-'+p.day, day=n=>DriveCore.addDays(today,n);
 let vehicles=DriveExperience.reference(DriveFleet,true);
 const cars=vehicles.filter(v=>!v.on_request),pick=q=>cars.find(v=>(v.brand+' '+v.model).includes(q))||cars[0];
 const names=['Client Démo A','Client Démo B','Client Démo C','Client Démo D','Client Démo E','Client Démo F','Client Démo G','Client Démo H','Client Démo I','Client Démo J'];
 const samples=[['RS3',0,3,'confirmed',-4],['RS6',1,4,'pending',0],['Huracán',2,5,'confirmed',-2],['A 45',-2,1,'confirmed',-6],['M4',3,6,'pending',-1],['Polo',5,9,'pending',-2],['RS3',4,7,'cancelled',-2],['Golf',6,9,'confirmed',-3],['Huracán',-12,-5,'confirmed',-13],['RS6',-11,-7,'confirmed',-12]];
 let reservations=samples.map(([q,start,end,status,created],i)=>{
  const v=pick(q),id='DEMO-'+String(i+1).padStart(3,'0');
  return {id,vehicle_id:v.id,customer_id:'demo-customer-'+i,start_date:day(start),end_date:day(end),daily_rate_cents:v.daily_rate_cents,option_daily_cents:0,total_cents:v.daily_rate_cents*(end-start),created_at:day(created)+'T10:00:00Z',status,options:[],vehicle:v,customer:{display_name:names[i]}};
 });
 const testPayments=reservations.filter(r=>r.status==='confirmed').slice(0,3).map((r,i)=>({id:'demo-pay-'+i,reservation_id:r.id,percentage:30,reservation_total_cents:r.total_cents,amount_cents:DrivePayments.depositBreakdown(r.total_cents).deposit,status:i===2?'open':'paid',created_at:new Date().toISOString(),expires_at:new Date(Date.now()+3600000).toISOString()}));
 const clone=x=>JSON.parse(JSON.stringify(x));
 let me={id:'demo-admin',name:'Administrateur Démo',email:'admin@example.invalid',role:'admin'};
 const api={preview:true,stripeTestEnabled:false,identity:async()=>me,data:async()=>clone({vehicles,reservations,favorites:[]}),manualQuotes:async()=>[],testPayments:async()=>clone(testPayments),onAuthChange(){},reservationEvents:async()=>[],availability:async()=>cars.map(v=>v.id),
 review:async(id,status)=>{const r=reservations.find(x=>x.id===id);if(!me||!r||!['confirmed','cancelled'].includes(status))throw Error('Action non simulée');r.status=status},
 saveVehicle:async(fields,id)=>{if(!me)throw Error('Action non simulée');if(id)vehicles=vehicles.map(v=>v.id===id?{...v,...fields}:v);else vehicles.push({...fields,id:'demo-vehicle-'+Date.now()})},
 signOut:async()=>{me=null},signIn:async()=>{throw Error('Aperçu isolé : rechargez la page pour revenir à la démonstration')},setFavorite:async()=>{throw Error('Action non simulée')}};
 if(!location.hash||location.hash==='#login')history.replaceState(null,'','#admin');
 startConnectedIDrive(api);
})();
