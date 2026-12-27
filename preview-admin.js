/* Isolated visual and interaction preview. No backend instance, secrets, or network mutations.
   All synthetic operations are discarded on reload. */
(function(){
 'use strict';
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 const today=p.year+'-'+p.month+'-'+p.day, day=n=>DriveCore.addDays(today,n);
 let vehicles=DriveExperience.reference(DriveFleet,true);
 const cars=vehicles.filter(v=>!v.on_request),pick=q=>cars.find(v=>(v.brand+' '+v.model).includes(q))||cars[0];
 const names=['Client Démo A','Client Démo B','Client Démo C','Client Démo D','Client Démo E','Client Démo F','Client Démo G','Client Démo H','Client Démo I','Client Démo J'];
 const samples=[['RS3',0,3,'confirmed',-4],['RS6',1,4,'pending',0],['Huracán',2,5,'confirmed',-2],['A 45',-2,1,'confirmed',-6],['M4',3,6,'pending',-1],['Polo',5,9,'pending',-2],['RS3',4,7,'cancelled',-2],['Golf',6,9,'confirmed',-3],['Huracán',-12,-5,'confirmed',-13],['RS6',-11,-7,'confirmed',-12],['RS6',-2,1,'confirmed',-6],['Huracán',-2,2,'confirmed',-7],['M4',-1,2,'confirmed',-5],['RS3',-23,-19,'confirmed',-28],['RS6',-29,-25,'confirmed',-32],['M4',-16,-12,'confirmed',-20],['A 45',-25,-21,'confirmed',-32],['Polo',-14,-10,'confirmed',-18],['RS3',-70,-63,'confirmed',-75],['RS6',-62,-58,'confirmed',-65]];
 let reservations=samples.map(([q,start,end,status,created],i)=>{
  const v=pick(q),id='DEMO-'+String(i+1).padStart(3,'0');
  return {id,vehicle_id:v.id,customer_id:'demo-customer-'+i,start_date:day(start),end_date:day(end),daily_rate_cents:v.daily_rate_cents,option_daily_cents:0,total_cents:v.daily_rate_cents*(end-start),created_at:day(created)+'T10:00:00Z',status,options:[],vehicle:v,customer:{display_name:names[i]||'Client Démo '+String.fromCharCode(65+i)}};
 });
 const testPayments=reservations.filter(r=>r.status==='confirmed').slice(0,3).map((r,i)=>({id:'demo-pay-'+i,reservation_id:r.id,percentage:30,reservation_total_cents:r.total_cents,amount_cents:DrivePayments.depositBreakdown(r.total_cents).deposit,status:i===2?'open':'paid',created_at:new Date().toISOString(),expires_at:new Date(Date.now()+3600000).toISOString()}));
 // Every record and coordinate below is fictional. Photos match reference catalogue entries.
 let maintenance=[['RS3','Vidange et filtres',-2,null,null,'Révision à organiser'],['RS6','Contrôle pneumatiques',5,null,null,''],['M4','Contrôle des freins',10,null,null,''],['A 45','Révision annuelle',-20,-18,36500,'Exemple fictif'],['Huracán','Entretien constructeur',-34,-33,22480,''],['Polo','Contrôle annuel',45,null,null,''],['RS3','Contrôle des pneus',-28,-27,41300,'']].map(([q,title,due,done,km,notes],i)=>({id:'demo-maint-'+i,vehicle_id:pick(q).id,title,due_on:day(due),completed_on:done===null?null:day(done),odometer_km:km,notes,created_at:day(-35)+'T09:00:00Z'}));
 let expenses=[['RS3','maintenance','Pneus et montage',-27,64000],['RS6','insurance','Assurance mensuelle',-3,49000],['M4','maintenance','Freinage',-13,116000],['Huracán','maintenance','Entretien constructeur',-13,215000],['Polo','cleaning','Préparation',-11,4900],['A 45','fuel','Carburant',-17,7200],['RS6','cleaning','Nettoyage intérieur',-6,8500],['RS3','insurance','Assurance mensuelle',-4,35000],['Polo','insurance','Assurance mensuelle',-4,29000],['RS3','financing','Charge mensuelle',-45,70000],['RS6','maintenance','Révision précédente',-60,99000],['Golf','insurance','Assurance mensuelle',-5,31000]].map(([q,category,description,d,amount_cents],i)=>({id:'demo-cost-'+i,vehicle_id:pick(q).id,category,description,incurred_on:day(d),amount_cents,created_at:day(d)+'T10:00:00Z'}));
 // Business Center synthetic bank reconciliations, not the Stripe test ledger.
 let bEntries=[],bInvoices=[],bGoals=[];
 const businessMonth=today.slice(0,7);
 if(window.DriveBusiness){
  let seq=0;
  const entry=(kind,r,amount,when,category,description,original_id=null)=>{const id='demo-cash-'+(++seq);const o={id,kind,reservation_id:r?.id||null,original_id,category,amount_cents:amount,movement_on:when,reference:'DEMO-REC-'+String(seq).padStart(3,'0'),description,method:'bank',created_at:when+'T10:00:00Z'};bEntries.push(o);return o};
  for(const [idx,r] of reservations.filter(r=>r.status==='confirmed').entries()){
   const a=DriveBusiness.allocation(r.total_cents),d=r.created_at.slice(0,10),paid=r.start_date<today? r.start_date:today;
   if(a.deposit&&idx!==4)entry('deposit',r,a.deposit,d,'rental','Acompte · '+r.vehicle.model);
   if(a.balance&&r.start_date<=today&&idx%3!==0)entry('balance',r,a.balance,paid,'rental','Solde · '+r.vehicle.model);
   if(idx<3&&r.start_date<=today){entry('guarantee',r,150000,paid,'guarantee','Caution · '+r.vehicle.model);}
   if(r.end_date<=today&&idx%2===0)bInvoices.push({id:'demo-bill-'+idx,reservation_id:r.id,invoice_number:'DEMO-FAC-'+String(idx+1).padStart(3,'0'),issued_on:r.end_date,amount_cents:r.total_cents});
  }
  for(const e of expenses.filter((_,idx)=>idx%3!==1))entry('expense',null,e.amount_cents,e.incurred_on,'fleet',e.description);
  for(const [cat,desc,days,value] of [['rent','Loyer agence',-23,128000],['marketing','Campagne locale',-18,48500],['utilities','Abonnements professionnels',-12,18900],['fees','Frais de règlement',-3,6500],['staff','Prestations de préparation',-9,68000],['rent','Loyer mois précédent',-55,128000],['marketing','Campagne précédente',-48,24000],['rent','Loyer précédent',-85,128000]])entry('expense',null,value,day(days),cat,desc);
  const target=reservations.find(r=>r.id==='DEMO-012'),original=bEntries.find(e=>e.reservation_id===target?.id&&e.kind==='deposit');if(original&&original.amount_cents>5000)entry('deposit_refund',target,5000,today,'rental','Remboursement partiel',original.id);
  bGoals=[{month_on:businessMonth+'-01',amount_cents:2200000,request_id:'demo-goal'}];
 }
 const businessApi={
  businessOperations:async()=>{if(!me)throw Error('Non connecté');return clone({entries:bEntries,invoices:bInvoices,goals:bGoals})},
  recordBusinessCash:async p=>{if(!me)throw Error('Non connecté');const old=bEntries.find(e=>e.id===p.id);if(old)return clone(old);if(bEntries.some(e=>e.reference.toLowerCase()===p.reference.toLowerCase()))throw Object.assign(Error('Référence déjà utilisée'),{code:'23505'});const r={...p,created_at:new Date().toISOString()};bEntries.push(r);return clone(r)},
  recordBusinessInvoice:async p=>{if(!me)throw Error('Non connecté');const old=bInvoices.find(i=>i.id===p.id);if(old)return clone(old);if(bInvoices.some(i=>i.reservation_id===p.reservation_id||i.invoice_number.toLowerCase()===p.invoice_number.toLowerCase()))throw Object.assign(Error('Doublon'),{code:'23505'});const r=reservations.find(r=>r.id===p.reservation_id&&r.status==='confirmed');if(!r)throw Error('Réservation inconnue');const i={...p,amount_cents:r.total_cents};bInvoices.push(i);return clone(i)},
  setBusinessGoal:async p=>{if(!me)throw Error('Non connecté');const old=bGoals.find(g=>g.month_on===p.month_on);const g={month_on:p.month_on,amount_cents:p.amount_cents,request_id:p.id};if(old)Object.assign(old,g);else bGoals.push(g);return clone(g)}
 };
 const samplePositions=[['RS3',48.116,-1.681,12,39],['A 45',48.100,-1.657,8,0],['RS6',48.106,-1.708,25,24],['Huracán',48.124,-1.644,15,51]];
 const startMs=Date.now();
 const getPositions=()=>{const t=Date.now(),step=(t-startMs)/1000;return samplePositions.flatMap(([q,lat,lon,accuracy,speed],i)=>{const v=pick(q),r=reservations.find(r=>r.vehicle_id===v.id&&r.status==='confirmed'&&r.start_date<=today&&r.end_date>today);if(!r)return [];const stale=i===2,sec=stale?0:step;return [{vehicle_id:v.id,reservation_id:r.id,latitude:lat+(speed>0?.002*Math.sin(sec/42+i):0),longitude:lon+(speed>0?.003*Math.cos(sec/44+i):0),accuracy_m:accuracy,speed_kmh:speed,observed_at:new Date(stale?startMs-180000:t-3500).toISOString()}]})};
 const clone=x=>JSON.parse(JSON.stringify(x));
 let me={id:'demo-admin',name:'Administrateur Démo',email:'admin@example.invalid',role:'admin'};
 // Private, in-memory simulation: synthetic photo cards are explicitly not real evidence.
 const scRecords=window.DriveChecking?DriveChecking.demoRecords(reservations):[];
 const checkingApi={
  checkingList:async()=>{if(!me)throw Error('Non connecté');return clone(scRecords.map(DriveChecking.summary))},
  checkingRead:async id=>{if(!me)throw Error('Non connecté');const r=scRecords.find(r=>r.id===id);if(!r)throw Error('Dossier inconnu');return clone(r)},
  checkingSave:async p=>{if(!me)throw Object.assign(Error('Accès refusé'),{code:'42501'});const old=scRecords.find(x=>x.id===p.id);if(old){if(JSON.stringify(p)!==JSON.stringify(Object.fromEntries(Object.keys(p).map(k=>[k,old[k]]))))throw Object.assign(Error('Contrôle déjà enregistré'),{code:'22023'});return old.id}
   const r=reservations.find(r=>r.id===p.reservation_id&&r.status==='confirmed'),pair=DriveChecking.pair(scRecords,p.reservation_id);
   if(!r||DriveChecking.validate(p,pair.departure))throw Object.assign(Error('Inspection invalide'),{code:'22023'});
   if(pair[p.stage])throw Object.assign(Error('Inspection déjà signée'),{code:'23505'});
   scRecords.push(clone({...p,vehicle_id:r.vehicle_id,created_by:me.id,created_at:new Date().toISOString(),damage_count:p.damages.length}));return p.id}
 };
 const api={...businessApi,...checkingApi,...(window.DriveExclusiveDemo?DriveExclusiveDemo.demo(vehicles,()=>me,today,true):{}),preview:true,stripeTestEnabled:false,identity:async()=>me,data:async()=>clone({vehicles,reservations,favorites:[]}),manualQuotes:async()=>[],fleetOperations:async()=>{if(!me)throw Error('Non connecté');return clone({maintenance,expenses})},fleetPositions:async()=>{if(!me)throw Error('Non connecté');return clone({rentals:DriveFleetIntel.activeRentals({vehicles,reservations},today),positions:getPositions()})},
 recordFleetMaintenance:async p=>{if(!me||!vehicles.some(v=>v.id===p.vehicle_id)||!DriveFleetIntel.validService(p,today))throw Error('Saisie invalide');const old=maintenance.find(r=>r.id===p.id);if(old)return clone(old);const r={...p,completed_on:null,odometer_km:null,created_at:new Date().toISOString()};maintenance.push(r);return clone(r)},
 completeFleetMaintenance:async p=>{if(!me||!DriveFleetIntel.validCompletion(p,today))throw Error('Saisie invalide');const r=maintenance.find(r=>r.id===p.id);if(!r)throw Error('Entretien inconnu');if(r.completed_on&&(r.completed_on!==p.completed_on||r.odometer_km!==p.odometer_km))throw Error('Déjà clôturé');Object.assign(r,p);return clone(r)},
 recordFleetExpense:async p=>{if(!me||!vehicles.some(v=>v.id===p.vehicle_id)||!DriveFleetIntel.validExpense(p,today))throw Error('Saisie invalide');const old=expenses.find(r=>r.id===p.id);if(old)return clone(old);const r={...p,created_at:new Date().toISOString()};expenses.push(r);return clone(r)},testPayments:async()=>clone(testPayments),onAuthChange(){},reservationEvents:async()=>[],availability:async()=>cars.map(v=>v.id),
 review:async(id,status)=>{const r=reservations.find(x=>x.id===id);if(!me||!r||!['confirmed','cancelled'].includes(status))throw Error('Action non simulée');r.status=status},
 saveVehicle:async(fields,id)=>{if(!me)throw Error('Action non simulée');if(id)vehicles=vehicles.map(v=>v.id===id?{...v,...fields}:v);else vehicles.push({...fields,id:'demo-vehicle-'+Date.now()})},
 signOut:async()=>{me=null},signIn:async()=>{throw Error('Aperçu isolé : rechargez la page pour revenir à la démonstration')},setFavorite:async()=>{throw Error('Action non simulée')}};
 if(!location.hash||location.hash==='#login')history.replaceState(null,'',location.pathname.includes('preview-command')?'#commandCenter':location.pathname.includes('preview-exclusive-admin')?'#exclusiveAdmin':location.pathname.includes('preview-checking')?'#smartChecking':location.pathname.includes('preview-business')?'#business':location.pathname.includes('preview-fleet')?'#fleetIntel':'#admin');
 startConnectedIDrive(api);
})();
