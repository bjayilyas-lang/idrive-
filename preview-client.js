/* Lot 3: isolated visual preview. Fictional data and in-memory actions only. */
(function(){
 'use strict';
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 const today=parts.year+'-'+parts.month+'-'+parts.day,day=n=>DriveCore.addDays(today,n),clone=x=>JSON.parse(JSON.stringify(x));
 const vehicles=DriveExperience.reference(DriveFleet,true),cars=vehicles.filter(v=>v.is_active&&!v.on_request),pick=q=>cars.find(v=>(v.brand+' '+v.model).includes(q))||cars[0],uid='client-demo';
 let me={id:uid,name:'Alexandre Démo',email:'client@example.invalid',role:'client'};
 const check=()=>{if(!me)throw Error('Aperçu : reconnectez-vous en rechargeant la page.')};
 let reservations=[['RS6',1,4,'confirmed',-4],['M4',5,8,'pending',-1],['RS3',-18,-15,'confirmed',-25],['Polo',12,15,'cancelled',-3]].map(([model,start,end,status,created],i)=>{
  const v=pick(model);return {id:'DEMO-'+String(i+1).padStart(3,'0'),customer_id:uid,vehicle_id:v.id,vehicle:v,start_date:day(start),end_date:day(end),daily_rate_cents:v.daily_rate_cents,option_daily_cents:0,total_cents:v.daily_rate_cents*(end-start),created_at:day(created)+'T10:00:00Z',status,options:[]};
 });
 let favorites=[...new Set(['RS3','Huracán','RS6'].map(q=>pick(q).id))];
 const requested=vehicles.find(v=>v.on_request&&v.is_active),quotes=requested?[{id:'DEMO-DEVIS-001',customer_id:uid,vehicle_id:requested.id,vehicle_label:requested.brand+' '+requested.model,city:requested.city,start_date:day(14),end_date:day(15),created_at:day(-2)+'T10:00:00Z',offered_at:day(-1)+'T10:00:00Z',expires_at:day(6)+'T10:00:00Z',status:'offered',total_cents:65000,offer_details:'Exemple fictif de prestation personnalisée.'}]:[];
 const past=reservations[2],testPayments=[{id:'demo-pay-1',reservation_id:past.id,customer_id:uid,currency:'eur',percentage:30,reservation_total_cents:past.total_cents,amount_cents:DrivePayments.depositBreakdown(past.total_cents).deposit,status:'paid',paid_at:day(-24)+'T10:00:00Z',created_at:day(-24)+'T09:00:00Z'}];
 const available=(start,end)=>cars.filter(v=>!reservations.some(r=>r.vehicle_id===v.id&&['confirmed','pending'].includes(r.status)&&r.start_date<end&&r.end_date>start)).map(v=>v.id);
 const requests=new Map();
 const estimate=p=>{check();const v=cars.find(v=>v.id===p.vehicleId);if(!v||p.start<today||p.end<=p.start||!available(p.start,p.end).includes(v.id))throw Error('Véhicule indisponible pour ces dates (simulation).');const q=DriveBackend.estimate(v,p.start,p.end,p.options,DriveCore);return {...q,dailyRate:v.daily_rate_cents,optionDaily:q.extras/q.days}};
 const api={preview:true,stripeTestEnabled:false,identity:async()=>me,onAuthChange(){},data:async()=>{check();return clone({vehicles,reservations,favorites})},manualQuotes:async()=>{check();return clone(quotes)},testPayments:async()=>{check();return clone(testPayments)},availability:async(start,end)=>available(start,end),
 quote:async p=>estimate(p),reserveQuoted:async p=>{check();if(requests.has(p.requestId))return clone(requests.get(p.requestId));const q=estimate(p);if(p.quote.total!==q.total)throw Error('Devis modifié (simulation).');const r={id:'DEMO-'+String(reservations.length+1).padStart(3,'0'),customer_id:uid,vehicle_id:p.vehicleId,vehicle:cars.find(v=>v.id===p.vehicleId),start_date:p.start,end_date:p.end,daily_rate_cents:q.dailyRate,option_daily_cents:q.optionDaily,total_cents:q.total,status:'pending',options:p.options,created_at:new Date().toISOString()};reservations.push(r);requests.set(p.requestId,r);return clone(r)},
 setFavorite:async(id,enabled)=>{check();if(!vehicles.some(v=>v.id===id))throw Error('Véhicule introuvable.');favorites=enabled?[...new Set([...favorites,id])]:favorites.filter(x=>x!==id)},
 review:async(id,status)=>{check();const r=reservations.find(r=>r.id===id);if(!r||r.status!=='pending'||status!=='cancelled')throw Error('Action non autorisée.');r.status=status},
 reservationEvents:async id=>{check();const r=reservations.find(r=>r.id===id);if(!r)throw Error('Dossier introuvable.');return [{event_type:'created',status:'pending',actor_type:'client',occurred_at:r.created_at},...(r.status==='pending'?[]:[{event_type:'status_changed',previous_status:'pending',status:r.status,actor_type:r.status==='confirmed'?'admin':'client',occurred_at:r.created_at}])]},
 requestManualQuote:async p=>{check();if(requests.has(p.requestId))return clone(requests.get(p.requestId));const v=vehicles.find(v=>v.id===p.vehicleId&&v.on_request);if(!v||p.start<today||p.start>=p.end)throw Error('Dates ou prestation invalides.');const q={id:'DEMO-DEVIS-'+String(quotes.length+1).padStart(3,'0'),customer_id:uid,vehicle_id:v.id,vehicle_label:v.brand+' '+v.model,city:v.city,start_date:p.start,end_date:p.end,details:p.details,status:'requested',total_cents:null,created_at:new Date().toISOString()};quotes.push(q);requests.set(p.requestId,q);return clone(q)},
 respondManualQuote:async({id,status,expectedTotal})=>{check();const q=quotes.find(q=>q.id===id);if(!q)throw Error('Devis introuvable.');const current=DriveManualQuotes.displayStatus(q,today);if(!(current==='requested'&&status==='withdrawn'||current==='offered'&&['accepted','declined'].includes(status)||current==='expired'&&status==='declined'))throw Error('Action non autorisée.');if(status==='accepted'&&expectedTotal!==q.total_cents)throw Error('Montant modifié.');q.status=status;q.resolved_at=new Date().toISOString()},
 signOut:async()=>{me=null},signIn:async()=>{throw Error('Aperçu isolé : rechargez la page pour revenir à la démonstration.')}
 };
 if(!location.hash||location.hash==='#login')history.replaceState(null,'','#client');
 startConnectedIDrive(api);
})();
