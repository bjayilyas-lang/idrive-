/* Phase 6 — pure fleet analytics and admin-only view helpers. No GPS, accounting or AI claims are fabricated. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveFleetIntel=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const money=v=>Number.isSafeInteger(v)?new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(v/100):'—';
 const number=v=>Number.isFinite(v)?new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(v):'—';
 const day=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return NaN;const n=Date.parse(v+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v?n/86400000:NaN};
 const iso=n=>new Date(n*86400000).toISOString().slice(0,10);
 const dateLabel=v=>Number.isFinite(day(v))?new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(day(v)*86400000)):'—';
 const short=v=>Number.isFinite(day(v))?new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day(v)*86400000)):'—';
 const cents=v=>{const n=typeof v==='string'&&/^\d+$/.test(v)?Number(v):v;return Number.isSafeInteger(n)&&n>=0?n:null};
 const categories={maintenance:'Entretien',insurance:'Assurance',fuel:'Carburant',cleaning:'Nettoyage',financing:'Financement',other:'Autres charges'};
 const name=v=>[v?.brand,v?.model].filter(Boolean).join(' ')||'Véhicule';
 const periodLength=v=>[30,90,365].includes(Number(v))?Number(v):30;
 const periodRange=(today,length=30)=>{const end=day(today)+1,days=periodLength(length);return {start:end-days,end,days,from:iso(end-days),to:iso(end-1)}};
 function parseAmount(v){const s=String(v??'').trim().replace(',','.');if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(s))return null;const [a,b='']=s.split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'));return n>=1&&n<=100000000?n:null}
 function maintenanceState(r,today){if(r.completed_on)return 'done';const d=day(r.due_on)-day(today);return !Number.isFinite(d)?'unknown':d<=0?'overdue':d<=14?'soon':'scheduled'}
 const serviceLabels={done:'Effectué',overdue:'À traiter',soon:'Sous 14 jours',scheduled:'Planifié',unknown:'Date à vérifier'};
 function validService(r,today){return typeof r.title==='string'&&r.title.trim().length>0&&r.title.trim().length<=120&&typeof r.notes==='string'&&r.notes.length<=500&&Number.isFinite(day(r.due_on))&&r.due_on>='2000-01-01'&&day(r.due_on)<=day(today)+3650}
 function validExpense(r,today){return Object.hasOwn(categories,r.category)&&typeof r.description==='string'&&r.description.trim().length>0&&r.description.trim().length<=120&&Number.isFinite(day(r.incurred_on))&&r.incurred_on>='2000-01-01'&&r.incurred_on<=today&&Number.isInteger(r.amount_cents)&&r.amount_cents>=1&&r.amount_cents<=100000000}
 function validCompletion(r,today){return Number.isFinite(day(r.completed_on))&&r.completed_on>='2000-01-01'&&r.completed_on<=today&&(r.odometer_km===null||Number.isInteger(r.odometer_km)&&r.odometer_km>=0&&r.odometer_km<=2000000)}
 function activeRentals(data,today){return (data.reservations||[]).filter(r=>r.status==='confirmed'&&Number.isFinite(day(r.start_date))&&Number.isFinite(day(r.end_date))&&r.start_date<=today&&r.end_date>today&&day(r.end_date)>day(r.start_date)&&(data.vehicles||[]).some(v=>v.id===r.vehicle_id))}
 function analytics(data,ops,today,length=30,vehicleId=''){
   const range=periodRange(today,length),vehicles=(data.vehicles||[]).filter(v=>!vehicleId||v.id===vehicleId),ids=new Set(vehicles.map(v=>v.id));
   const metrics=new Map(vehicles.map(v=>[v.id,{v,booked:0,expenses:0,occupied:new Set(),reservations:0,bad:0,expenseCount:0,maintenance:[],daily:new Map()}]));
   const daily=Array.from({length:range.days},(_,i)=>({day:iso(range.start+i),booked:0,expenses:0}));
   const seen=new Set(),costSeen=new Set(),categoryTotals=Object.fromEntries(Object.keys(categories).map(k=>[k,0]));let unknown=0,expenseUnknown=0;
   for(const r of data.reservations||[]){
     if(r.status!=='confirmed'||!ids.has(r.vehicle_id)||seen.has(r.id))continue;seen.add(r.id);
     const m=metrics.get(r.vehicle_id),a=day(r.start_date),b=day(r.end_date);
     if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a){m.bad++;unknown++;continue}
     const lo=Math.max(range.start,a),hi=Math.min(range.end,b);if(lo>=hi)continue;
     m.reservations++;
     const total=cents(r.total_cents),duration=b-a,base=total===null?null:Math.floor(total/duration),remainder=total===null?0:total%duration;
     if(total===null){m.bad++;unknown++}
     for(let d=lo;d<hi;d++){
       m.occupied.add(d);
       if(base!==null){const value=base+(d-a<remainder?1:0);m.booked+=value;daily[d-range.start].booked+=value;const key=iso(d),p=m.daily.get(key)||{booked:0,expenses:0};p.booked+=value;m.daily.set(key,p)}
     }
   }
   for(const r of ops.expenses||[]){
     if(!ids.has(r.vehicle_id)||costSeen.has(r.id))continue;costSeen.add(r.id);
     const d=day(r.incurred_on);if(!Number.isFinite(d)){expenseUnknown++;continue}if(d<range.start||d>=range.end)continue;
     const value=cents(r.amount_cents),m=metrics.get(r.vehicle_id);
     if(value===null||value<1){m.bad++;expenseUnknown++;continue}
     if(!Object.hasOwn(categories,r.category)){m.bad++;expenseUnknown++;continue}
     categoryTotals[r.category]+=value;m.expenses+=value;m.expenseCount++;daily[d-range.start].expenses+=value;const key=iso(d),p=m.daily.get(key)||{booked:0,expenses:0};p.expenses+=value;m.daily.set(key,p);
   }
   for(const r of ops.maintenance||[])if(ids.has(r.vehicle_id))metrics.get(r.vehicle_id).maintenance.push(r);
   const rows=[...metrics.values()].map(m=>({...m,days:m.occupied.size,rate:m.v.on_request?null:Math.min(100,m.occupied.size*100/range.days),margin:m.booked-m.expenses,alerts:m.maintenance.filter(r=>['overdue','soon'].includes(maintenanceState(r,today))).length})).sort((a,b)=>b.booked-a.booked||name(a.v).localeCompare(name(b.v),'fr'));
   const bookable=rows.filter(m=>!m.v.on_request&&(m.v.is_active||m.days>0)),booked=rows.reduce((n,r)=>n+r.booked,0),expenses=rows.reduce((n,r)=>n+r.expenses,0),days=bookable.reduce((n,m)=>n+m.days,0);
   const bins=[];const step=Math.ceil(range.days/12);
   for(let i=0;i<daily.length;i+=step){const slice=daily.slice(i,i+step);bins.push({index:bins.length,from:slice[0].day,to:slice.at(-1).day,booked:slice.reduce((n,d)=>n+d.booked,0),expenses:slice.reduce((n,d)=>n+d.expenses,0)})}
   return {range,rows,booked,expenses,margin:booked-expenses,days,occupation:bookable.length?days*100/(bookable.length*range.days):null,bookable:bookable.length,bins,categoryTotals,unknown,expenseUnknown,expenseCount:rows.reduce((n,r)=>n+r.expenseCount,0),alerts:rows.reduce((n,r)=>n+r.alerts,0)};
 }
 function history(data,ops,id){
   const out=[];
   for(const r of data.reservations||[])if(r.vehicle_id===id)out.push({id:r.id,type:'reservation',date:r.start_date,title:'Location · '+({confirmed:'Confirmée',pending:'En attente',cancelled:'Annulée'}[r.status]||'État inconnu'),detail:dateLabel(r.start_date)+' → '+dateLabel(r.end_date),amount:cents(r.total_cents),status:r.status});
   for(const r of ops.maintenance||[])if(r.vehicle_id===id)out.push({id:r.id,type:'maintenance',date:r.completed_on||r.due_on,title:r.title,detail:r.completed_on?'Entretien effectué'+(r.odometer_km!=null?' · '+number(r.odometer_km)+' km':''):'Échéance '+dateLabel(r.due_on),status:r.completed_on?'done':'scheduled'});
   for(const r of ops.expenses||[])if(r.vehicle_id===id)out.push({id:r.id,type:'expense',date:r.incurred_on,title:r.description,detail:categories[r.category]||'Dépense',amount:cents(r.amount_cents),status:'expense'});
   return out.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(a.id).localeCompare(String(b.id)));
 }
 function gpsFixes(raw,data,today,now=Date.now()){
   const rentals=activeRentals(data,today),rows=new Map();
   for(const f of Array.isArray(raw)?raw:[]){
     const r=rentals.find(r=>r.id===f.reservation_id&&r.vehicle_id===f.vehicle_id),v=(data.vehicles||[]).find(v=>v.id===f.vehicle_id);
     if(!r||!v||!Number.isFinite(f.latitude)||Math.abs(f.latitude)>85||!Number.isFinite(f.longitude)||Math.abs(f.longitude)>180||!Number.isFinite(f.accuracy_m)||f.accuracy_m<=0||f.accuracy_m>50000)continue;
     const stamp=Date.parse(f.observed_at),age=Math.max(0,now-stamp);
     if(!Number.isFinite(stamp)||stamp>now+30000||age>900000)continue;
     const old=rows.get(v.id);if(old&&old.stamp>=stamp)continue;
     const speed=Number.isFinite(f.speed_kmh)&&f.speed_kmh>=0&&f.speed_kmh<=400?f.speed_kmh:null;
     rows.set(v.id,{vehicle:v,reservation:r,lat:f.latitude,lon:f.longitude,accuracy:f.accuracy_m,speed,stamp,age,state:age>60000?'stale':speed!==null&&speed<3?'stop':'fresh'});
   }
   return [...rows.values()];
 }
 const tone=r=>r.margin<0?'negative':r.margin>0?'positive':'neutral';
 const status=(state,text)=>`<span class="fi-badge ${esc(state)}"><i></i>${esc(text)}</span>`;
 const action=(a,id,label,cls='studio-button')=>`<button class="${cls}" data-action="${esc(a)}" data-id="${esc(id||'')}">${label}</button>`;
 const panel=(title,sub,body,extra='')=>`<section class="studio-panel fi-panel"><header class="fi-panel-head"><div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>${extra}</header>${body}</section>`;
 function chart(a,index,error){
   const b=a.bins,sel=b.find(x=>x.index===index)||b.at(-1),max=Math.max(1,...b.map(x=>Math.max(x.booked,x.expenses)));
   return `<div class="fi-chart-key"><span><i class="booked"></i> Valeur des locations confirmées</span><span><i class="expense"></i> Dépenses enregistrées</span></div><div class="fi-chart" role="group" aria-label="Évolution des montants par période"><div class="fi-chart-axis"><span>${money(max)}</span><span>${money(Math.round(max/2))}</span><span>0 €</span></div><div class="fi-chart-bars" style="--bins:${b.length}">${b.map(x=>`<button class="fi-chart-bin" data-action="fiChart" data-id="${x.index}" aria-pressed="${sel?.index===x.index}" aria-label="${esc(short(x.from)+' au '+short(x.to)+' : '+money(x.booked)+' de locations, '+(error?'dépenses indisponibles':money(x.expenses))+' de dépenses')}" title="${esc(short(x.from)+' → '+short(x.to))}"><span class="fi-bars"><i class="booked" style="--h:${x.booked/max*100}%"></i>${error?'':`<i class="expense" style="--h:${x.expenses/max*100}%"></i>`}</span><small>${esc(short(x.from))}</small></button>`).join('')}</div></div><div class="fi-chart-detail"><span>${esc(short(sel.from)+' – '+short(sel.to))}</span><strong>${money(sel.booked)}</strong><strong class="negative">${error?'—':money(sel.expenses)}</strong><span>Écart : <b class="${sel.booked-sel.expenses<0?'negative':'positive'}">${error?'—':money(sel.booked-sel.expenses)}</b></span></div>`;
 }
 function expenseMix(a,error){
   if(error||a.expenseUnknown)return '<p class="fi-empty">Ventilation des charges indisponible.</p>';
   if(!a.expenses)return '<p class="fi-empty">Aucune dépense saisie sur cette période.</p>';
   const colors=['#d9b981','#68bda0','#e38888','#79a9e3','#ad96e8','#83909a'];let offset=0;
   const items=Object.entries(categories).map(([k,label],i)=>{const amount=a.categoryTotals[k],start=offset;offset+=amount/a.expenses*100;return {label,amount,start,end:offset,color:colors[i]}}).filter(x=>x.amount>0);
   const gradient=items.map(x=>x.color+' '+x.start.toFixed(5)+'% '+x.end.toFixed(5)+'%').join(',');
   return `<div class="fi-mix"><div class="fi-donut" role="img" aria-label="Répartition des dépenses saisies" style="--mix:conic-gradient(${gradient})"><div><small>Total</small><strong>${money(a.expenses)}</strong></div></div><div class="fi-mix-legend">${items.map(x=>`<div><i style="background:${x.color}"></i><span>${esc(x.label)}<small>${number(x.amount/a.expenses*100)} %</small></span><b>${money(x.amount)}</b></div>`).join('')}</div></div>`;
 }
 function kpi(label,value,detail,cls=''){return `<article class="studio-panel fi-kpi ${cls}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(detail)}</small></article>`}
 function alerts(data,ops,today,vehicleId=''){
   const rows=(ops.maintenance||[]).filter(r=>(!vehicleId||r.vehicle_id===vehicleId)&&['overdue','soon'].includes(maintenanceState(r,today))).sort((a,b)=>a.due_on.localeCompare(b.due_on));
   return rows.length?rows.slice(0,12).map(r=>{const v=data.vehicles.find(v=>v.id===r.vehicle_id),state=maintenanceState(r,today);return `<button class="fi-alert" data-action="fiVehicle" data-id="${esc(r.vehicle_id)}"><div><strong>${esc(r.title)}</strong><small>${esc(name(v))} · ${esc(dateLabel(r.due_on))}</small></div>${status(state,serviceLabels[state])}</button>`}).join(''):'<p class="fi-empty">Aucune échéance enregistrée à traiter dans les 14 prochains jours.</p>';
 }
 function copilot(a,data,error){
   const best=a.rows.find(m=>m.days>0&&m.rate!==null&&m.rate>=60),negative=a.rows.filter(m=>m.expenseCount>0&&m.margin<0).sort((a,b)=>a.margin-b.margin)[0],items=[];
   if(!error&&a.alerts)items.push(['warning',a.alerts+' entretien(s) à organiser','Consultez les échéances dépassées ou proches.','fiTab','maintenance','Voir les entretiens']);
   if(best)items.push(['positive','Occupation élevée : '+name(best.v),number(best.rate)+' % de jours confirmés sur la période. Étudiez la demande avant d’ajouter une unité.','fiVehicle',best.v.id,'Examiner la fiche']);
   if(!error&&negative)items.push(['negative','Coûts supérieurs à la valeur réservée : '+name(negative.v),money(negative.margin)+' d’écart indicatif sur la période, hors charges non saisies.','fiVehicle',negative.v.id,'Vérifier les dépenses']);
   if(!error&&a.expenseCount===0)items.push(['neutral','Compléter les dépenses','Aucune charge enregistrée pour la période. Les marges ne sont pas un bénéfice réel.','fiTab','expenses','Saisir une dépense']);
   items.push(['neutral','Développer votre garage','Ajoutez une unité au catalogue avec sa photographie, son tarif et ses caractéristiques.','fiAdd','','Ajouter un véhicule']);
   return `<div class="fi-copilot">${items.map(([t,h,desc,act,id,label])=>`<article class="${t}"><span aria-hidden="true">✦</span><div><h3>${esc(h)}</h3><p>${esc(desc)}</p>${action(act,id,label)}</div></article>`).join('')}</div>`;
 }
 function vehiclePicker(data,selected){return `<div class="fi-picker"><label for="fiVehicleSelect">Véhicule</label><select id="fiVehicleSelect">${data.vehicles.map(v=>`<option value="${esc(v.id)}" ${selected===v.id?'selected':''}>${esc(name(v)+' · '+(v.city||''))}</option>`).join('')}</select></div>`}
 function maintenanceList(data,ops,today,id){
   const rows=(ops.maintenance||[]).filter(r=>!id||r.vehicle_id===id).sort((a,b)=>Number(!!a.completed_on)-Number(!!b.completed_on)||a.due_on.localeCompare(b.due_on));
   return rows.length?`<div class="fi-list">${rows.map(r=>{const v=data.vehicles.find(v=>v.id===r.vehicle_id),state=maintenanceState(r,today);return `<article><div><strong>${esc(r.title)}</strong><small>${esc(name(v))} · Échéance ${esc(dateLabel(r.due_on))}</small>${r.completed_on?`<small>Effectué le ${esc(dateLabel(r.completed_on))}${r.odometer_km!=null?' · '+number(r.odometer_km)+' km':''}</small>`:''}${r.notes?`<p>${esc(r.notes)}</p>`:''}</div><div class="fi-list-actions">${status(state,serviceLabels[state])}${!r.completed_on?action('fiComplete',r.id,'Clôturer'):''}</div></article>`}).join('')}</div>`:'<p class="fi-empty">Aucun entretien enregistré.</p>';
 }
 function expenseList(data,ops,id){
   const rows=(ops.expenses||[]).filter(r=>!id||r.vehicle_id===id).sort((a,b)=>b.incurred_on.localeCompare(a.incurred_on));
   return rows.length?`<div class="fi-list">${rows.map(r=>`<article><div><strong>${esc(r.description)}</strong><small>${esc(name(data.vehicles.find(v=>v.id===r.vehicle_id)))} · ${esc(categories[r.category]||'Dépense')} · ${esc(dateLabel(r.incurred_on))}</small></div><strong class="negative">${money(-Number(r.amount_cents))}</strong></article>`).join('')}</div>`:'<p class="fi-empty">Aucune dépense enregistrée. Ce n’est pas une preuve d’absence de charges.</p>';
 }
 function formVehicles(data,id){return `<label for="fiFormVehicle">Véhicule</label><select id="fiFormVehicle" name="vehicleId" required>${data.vehicles.map(v=>`<option value="${esc(v.id)}" ${id===v.id?'selected':''}>${esc(name(v))}</option>`).join('')}</select>`}
 function entryForm(data,today,mode,id,record){
   const f=(label,input)=>`<div class="fi-field">${label}${input}</div>`;
   if(mode==='complete')return record?`<form id="fiCompleteForm" class="fi-entry" data-id="${esc(record.id)}"><h3>Clôturer : ${esc(record.title)}</h3><div class="fi-form-grid">${f('<label for="fiCompleted">Date de réalisation</label>',`<input id="fiCompleted" name="completed" type="date" min="2000-01-01" max="${today}" value="${today}" required>`)}${f('<label for="fiKm">Kilométrage relevé (facultatif)</label>','<input id="fiKm" name="km" type="number" min="0" max="2000000" step="1" placeholder="Ex. 25000">')}</div><div class="fi-form-actions">${action('fiCloseForm','','Annuler')}<button class="studio-primary" type="submit">Enregistrer la réalisation</button></div></form>`:'';
   if(mode==='maintenance')return `<form id="fiMaintenanceForm" class="fi-entry"><h3>Planifier un entretien</h3><div class="fi-form-grid">${f('',formVehicles(data,id))}${f('<label for="fiTitle">Intervention</label>','<input id="fiTitle" name="title" maxlength="120" placeholder="Vidange, pneus, révision…" required>')}${f('<label for="fiDue">Échéance</label>',`<input id="fiDue" name="due" type="date" min="2000-01-01" value="${today}" required>`)}${f('<label for="fiNotes">Notes (facultatif)</label>','<input id="fiNotes" name="notes" maxlength="500" placeholder="Atelier, intervention à prévoir…">')}</div><p>Le rappel ne bloque pas automatiquement les réservations ; vérifiez la disponibilité avant d’immobiliser le véhicule.</p><div class="fi-form-actions">${action('fiCloseForm','','Annuler')}<button class="studio-primary" type="submit">Planifier</button></div></form>`;
   if(mode==='expense')return `<form id="fiExpenseForm" class="fi-entry"><h3>Enregistrer une dépense</h3><div class="fi-form-grid">${f('',formVehicles(data,id))}${f('<label for="fiCategory">Catégorie</label>',`<select id="fiCategory" name="category">${Object.entries(categories).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select>`)}${f('<label for="fiDesc">Libellé</label>','<input id="fiDesc" name="description" maxlength="120" required placeholder="Ex. Changement des pneus">')}${f('<label for="fiDate">Date de la dépense</label>',`<input id="fiDate" name="date" type="date" min="2000-01-01" max="${today}" value="${today}" required>`)}${f('<label for="fiAmount">Montant TTC enregistré (€)</label>','<input id="fiAmount" name="amount" inputmode="decimal" maxlength="12" placeholder="0,00" required>')}</div><p>Ne saisissez chaque dépense qu’une fois, y compris les frais d’entretien.</p><div class="fi-form-actions">${action('fiCloseForm','','Annuler')}<button class="studio-primary" type="submit">Enregistrer</button></div></form>`;
   return '';
 }
 function page(data,ops,{today,length=30,tab='overview',vehicleId='',bin=-1,form='',completeId='',error='',photo}){
   const selected=data.vehicles.find(v=>v.id===vehicleId)||data.vehicles[0],id=selected?.id||'',a=analytics(data,ops,today,length),per=selected?analytics(data,ops,today,length,id):null;
   const nav=`<nav class="fi-tabs" aria-label="Flotte intelligente">${[['overview','Vue globale'],['vehicle','Dossiers véhicules'],['maintenance','Entretien'],['expenses','Dépenses'],['copilot','Copilote']].map(([key,title])=>`<button data-action="fiTab" data-id="${key}" aria-pressed="${tab===key}">${title}</button>`).join('')}</nav>`;
   const period=`<div class="fi-period" role="group" aria-label="Période d’analyse">${[30,90,365].map(n=>`<button data-action="fiPeriod" data-id="${n}" aria-pressed="${length===n}">${n} j</button>`).join('')}</div>`;
   const notice=error?`<div class="fi-notice" role="status">${esc(error)} Les données opérationnelles ne sont pas affichées comme nulles. ${action('refresh','','Réessayer')}</div>`:'';
   const stats=x=>`<div class="fi-kpis">${kpi('Valeur réservée',x.unknown?'—':money(x.booked),'Locations confirmées, hors encaissement','positive')}${kpi('Dépenses saisies',error||x.expenseUnknown?'—':money(x.expenses),error?'Données indisponibles':x.expenseCount+' dépense(s) enregistrée(s)','negative')}${kpi('Marge indicative',error||x.unknown||x.expenseUnknown||!x.expenseCount?'—':money(x.margin),'Valeur réservée − dépenses saisies',error?'neutral':tone(x))}${kpi('Occupation selon dates',x.occupation==null?'—':number(x.occupation)+' %',x.days+' jour(s) confirmés / '+x.range.days+' j'+(x.bookable>1?' × '+x.bookable+' véhicules':''))}</div>`;
   const caveat='<p class="fi-caption">'+(a.unknown||a.expenseUnknown?'Certaines données sont incohérentes : graphique partiel. ':'')+'Valeur répartie sur les jours de location confirmés dans la période, jour de retour exclu. Écart indicatif, non un bénéfice comptable : charges non saisies, taxes, amortissements et encaissements réels non déduits. Occupation calculée sur la période civile, pas sur l’historique de disponibilité.</p>';
   const ranking=`<div class="fi-ranking">${a.rows.slice(0,8).map(m=>`<button class="fi-rank" data-action="fiVehicle" data-id="${esc(m.v.id)}"><div class="fi-rank-photo">${photo(m.v)}</div><div class="fi-rank-name"><strong>${esc(name(m.v))}</strong><small>${esc(m.v.city||'')} · ${m.days} j confirmés</small><span class="fi-meter"><i style="width:${m.rate||0}%"></i></span></div><div class="fi-rank-amount"><strong>${m.bad?'—':money(m.booked)}</strong><small class="${tone(m)}">${error||m.bad||!m.expenseCount?'Marge non renseignée':money(m.margin)+' indicatif'}</small></div></button>`).join('')||'<p class="fi-empty">Aucun véhicule.</p>'}</div>`;
   const overview=stats(a)+`<div class="fi-two">${panel('Évolution des montants','Cliquez sur une période pour afficher le détail.',chart(a,bin,error||a.expenseUnknown))}${panel('Alertes entretien','Échéances dépassées et sous 14 jours.',error?'<p class="fi-empty">Données indisponibles.</p>':alerts(data,ops,today),action('fiTab','maintenance','Gérer'))}</div>`+panel('Répartition des dépenses','Montants saisis par catégorie pour la période choisie.',expenseMix(a,error))+panel('Performances par véhicule','Les 8 premiers dossiers par valeur confirmée. Tous les véhicules restent accessibles.',ranking,action('fiTab','vehicle','Tous les dossiers'))+caveat;
   const record=ops.maintenance.find(r=>r.id===completeId);
   const formHtml=!error&&form?entryForm(data,today,form,id,record):'';
   const vehicle=selected?`<div class="fi-vehicle-hero studio-panel"><div class="fi-hero-photo">${photo(selected)}</div><div><p class="fi-kicker">DOSSIER VÉHICULE</p><h2>${esc(name(selected))}</h2><p>${esc(selected.city)} · ${esc(selected.category||'')}</p><div class="fi-hero-facts"><span>Tarif / jour<strong>${selected.on_request?'Sur devis':money(cents(selected.daily_rate_cents))}</strong></span><span>Entretien à suivre<strong>${error?'—':per.alerts}</strong></span><span>Dernier kilométrage relevé<strong>${(()=>{const m=(ops.maintenance||[]).filter(m=>m.vehicle_id===id&&m.completed_on&&m.odometer_km!=null).sort((a,b)=>b.completed_on.localeCompare(a.completed_on))[0];return error||!m?'—':number(m.odometer_km)+' km'})()}</strong></span></div><div class="fi-hero-actions">${action('fiEdit',id,'Modifier la fiche')}${error?'':action('fiForm','maintenance','+ Entretien')+action('fiForm','expense','+ Dépense')}</div></div></div>${vehiclePicker(data,id)}${formHtml}${stats(per)}${panel('Performance du véhicule','Valeur des locations confirmées et dépenses saisies.',chart(per,bin,error||per.expenseUnknown))}${panel('Répartition des dépenses du véhicule','Charges saisies sur la période.',expenseMix(per,error))}${caveat}<div class="fi-two">${panel('Entretien du véhicule','Historique et échéances.',error?'<p>Données indisponibles.</p>':maintenanceList(data,ops,today,id))}${panel('Dépenses du véhicule','Toutes les dépenses saisies.',error?'<p>Données indisponibles.</p>':expenseList(data,ops,id))}</div>${panel('Historique consolidé','Réservations, entretien et dépenses.',`<div class="fi-history">${history(data,error?{maintenance:[],expenses:[]}:ops,id).map(h=>`<article><span class="fi-hist-icon ${esc(h.type)}">${h.type==='reservation'?'◉':h.type==='maintenance'?'⚙':'€'}</span><div><strong>${esc(h.title)}</strong><small>${esc(dateLabel(h.date))} · ${esc(h.detail)}</small></div>${h.amount!=null?`<b class="${h.type==='expense'?'negative':''}">${money(h.type==='expense'?-h.amount:h.amount)}</b>`:''}</article>`).join('')||'<p class="fi-empty">Aucun historique.</p>'}</div>`)}`:'<p class="fi-empty">Ajoutez un véhicule pour créer son dossier.</p>';
   const maint=panel('Registre des entretiens','Toutes les interventions, planifiées ou effectuées.',formHtml+(error?'<p class="fi-empty">Données indisponibles.</p>':maintenanceList(data,ops,today,'')),error||!selected?'':action('fiForm','maintenance','+ Planifier','studio-primary'));
   const exp=panel('Registre des dépenses','Les frais ne sont pas un paiement bancaire ni une facture.',formHtml+(error?'<p class="fi-empty">Données indisponibles.</p>':expenseList(data,ops,'')),error||!selected?'':action('fiForm','expense','+ Nouvelle dépense','studio-primary'));
   return `<div class="fleetIntel"><header class="fi-page-head"><div><p class="fi-kicker">iDRIVE · FLEET INTELLIGENCE</p><h2>Pilotez votre garage.</h2><p>Locations, maintenance et coûts au même endroit.</p></div><div>${action('fiAdd','','+ Ajouter un véhicule','studio-primary')}<button class="studio-button" data-go="fleetLive">Carte GPS ↗</button></div></header>${nav}${notice}<div class="fi-period-line"><span>${esc(dateLabel(a.range.from)+' — '+dateLabel(a.range.to))}</span>${period}</div>${tab==='vehicle'?vehicle:tab==='maintenance'?maint:tab==='expenses'?exp:tab==='copilot'?panel('Copilote flotte','Suggestions calculées à partir des données enregistrées. Aucune action automatique.',copilot(a,data,error)):overview}</div>`;
 }
 return {categories,cents,money,number,day,dateLabel,short,periodRange,parseAmount,maintenanceState,validService,validExpense,validCompletion,activeRentals,analytics,history,gpsFixes,page};
});
