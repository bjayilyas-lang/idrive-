/* Phase 3.2 — operational indicators, no simulated revenues or tracking. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveAdmin=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const fmt=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2});
  const amount=c=>fmt.format(c/100);
  const statuses={pending:'En attente',confirmed:'Confirmée',cancelled:'Annulée'};
  function dateKey(value){
    const d=new Date(value);
    if(!value||!Number.isFinite(d.getTime()))return '';
    const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));
    return p.year+'-'+p.month+'-'+p.day;
  }
  function shift(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
  function dateLabel(d){const date=new Date(d+'T12:00:00Z');return d&&Number.isFinite(date.getTime())?new Intl.DateTimeFormat('fr-FR',{day:'2-digit',month:'short',timeZone:'UTC'}).format(date):'—'}
  function metrics(data,today,period=7){
    const vehicles=data.vehicles||[],rows=data.reservations||[],days=[7,14,30].includes(period)?period:7;
    const active=vehicles.filter(v=>v.is_active),bookable=active.filter(v=>!v.on_request);
    const busy=new Set(rows.filter(r=>['confirmed','pending'].includes(r.status)&&r.start_date<=today&&today<r.end_date).map(r=>r.vehicle_id));
    const occupied=bookable.filter(v=>busy.has(v.id)).length;
    const counts={pending:0,confirmed:0,cancelled:0};let total=0;
    const dates=Array.from({length:days},(_,i)=>shift(today,i-days+1)),activity=new Map(dates.map(d=>[d,0]));
    for(const r of rows){
      if(Object.hasOwn(counts,r.status))counts[r.status]++;
      const cents=Number(r.total_cents);
      if(r.status==='confirmed'&&Number.isSafeInteger(cents)&&cents>=0)total+=cents;
      const key=dateKey(r.created_at);if(activity.has(key))activity.set(key,activity.get(key)+1);
    }
    const cities=new Map();
    for(const v of active){const name=v.city||'Non renseignée';cities.set(name,(cities.get(name)||0)+1)}
    const locations=[...cities].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr'));
    const recent=[...rows].sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||String(a.id).localeCompare(String(b.id))).slice(0,6);
    return {active:active.length,bookable:bookable.length,occupied,available:bookable.length-occupied,onRequest:active.length-bookable.length,counts,total,activity:[...activity],locations,recent,totalReservations:rows.length};
  }
  const safeCents=value=>{const n=typeof value==='string'&&/^\d+$/.test(value)?Number(value):value;return Number.isSafeInteger(n)&&n>=0?n:null};
  const normalize=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
  const vehicleName=(r,vehicles)=>{const v=r.vehicle||vehicles.find(v=>v.id===r.vehicle_id);return v?[v.brand,v.model].filter(Boolean).join(' '):'Véhicule'};
  // Compare cohorts by Paris creation date and current status. No cost or profit data.
  function activityDetails(data,today,period=7){
    const n=[7,14,30].includes(period)?period:7;
    const days=Array.from({length:n},(_,i)=>({day:shift(today,i-n+1),pending:0,confirmed:0,cancelled:0,other:0,total:0,confirmedCents:0}));
    const prev={pending:0,confirmed:0,cancelled:0,other:0,total:0,confirmedCents:0},current={...prev};
    const byDay=new Map(days.map(d=>[d.day,d])),from=shift(today,1-2*n),split=days[0].day;
    for(const r of data.reservations||[]){
      const key=dateKey(r.created_at),bucket=byDay.get(key),target=bucket?current:key>=from&&key<split?prev:null;
      if(!target)continue;
      const status=Object.hasOwn(statuses,r.status)?r.status:'other',cents=r.status==='confirmed'?safeCents(r.total_cents):null;
      for(const row of bucket?[target,bucket]:[target]){row.total++;row[status]++;if(cents!==null)row.confirmedCents+=cents}
    }
    return {days,current,previous:prev,period:n,from:split,previousFrom:from,previousTo:shift(split,-1)};
  }
  function deltaLabel(now,before,{money=false,lowerBetter=false}={}){
    const delta=now-before,tone=delta===0?'neutral':(lowerBetter?delta<0:delta>0)?'positive':'negative';
    return {tone,label:delta===0?'Stable':(delta>0?'↑ +':'↓ −')+(money?amount(Math.abs(delta)):String(Math.abs(delta)))};
  }
  function plan(data,start,{query='',status='',vehicleId=''}={}){
    const vehicles=data.vehicles||[],rows=data.reservations||[],tokens=normalize(query).split(/\s+/).filter(Boolean);
    const matches=(r)=>{const v=vehicles.find(c=>c.id===r.vehicle_id),hay=normalize([vehicleName(r,vehicles),v?.city,r.customer?.display_name,r.id].join(' '));return tokens.every(t=>hay.includes(t))};
    const valid=rows.filter(r=>['confirmed','pending'].includes(r.status)&&(!status||r.status===status)&&(!vehicleId||r.vehicle_id===vehicleId)&&matches(r)&&r.start_date&&r.end_date&&r.start_date<r.end_date);
    const days=Array.from({length:7},(_,i)=>{const day=shift(start,i),confirmed=valid.filter(r=>r.status==='confirmed'),sort=(a,b)=>String(a.start_date).localeCompare(String(b.start_date))||String(a.id).localeCompare(String(b.id));return {day,
      departures:confirmed.filter(r=>r.start_date===day).sort(sort),returns:confirmed.filter(r=>r.end_date===day).sort(sort),
      inProgress:confirmed.filter(r=>r.start_date<day&&day<r.end_date).sort(sort),
      pending:valid.filter(r=>r.status==='pending'&&r.start_date<=day&&day<r.end_date).sort(sort)};});
    return days;
  }
  function fleetGallery(data,today,{query='',state='',brand=''}={}){
    const tokens=normalize(query).split(/\s+/).filter(Boolean),rows=data.reservations||[];
    return (data.vehicles||[]).map(v=>{
      const active=rows.filter(r=>r.vehicle_id===v.id&&['confirmed','pending'].includes(r.status)&&r.start_date<=today&&today<r.end_date);
      const next=rows.filter(r=>r.vehicle_id===v.id&&['confirmed','pending'].includes(r.status)&&r.start_date>today).sort((a,b)=>a.start_date.localeCompare(b.start_date))[0];
      const key=!v.is_active?'inactive':v.on_request?'quote':active.some(r=>r.status==='confirmed')?'occupied':active.length?'pending':'available';
      return {v,key,active,next};
    }).filter(({v,key})=>(!state||state===key)&&(!brand||brand===v.brand)&&tokens.every(t=>normalize([v.brand,v.model,v.city,v.category,v.fuel].join(' ')).includes(t))).sort((a,b)=>String(a.v.brand+' '+a.v.model).localeCompare(b.v.brand+' '+b.v.model,'fr'));
  }
  function operations(data,today,{testPayments=[],paymentError='',quoteCount=null}={}){
    const vehicles=data.vehicles||[],rows=data.reservations||[],days=Array.from({length:7},(_,i)=>shift(today,i)),confirmed=rows.filter(r=>r.status==='confirmed');
    const agenda=days.map(day=>({day,departures:confirmed.filter(r=>r.start_date===day),returns:confirmed.filter(r=>r.end_date===day)}));
    const pending=rows.filter(r=>r.status==='pending').sort((a,b)=>String(a.start_date||'').localeCompare(String(b.start_date||''))||String(a.created_at||'').localeCompare(String(b.created_at||'')));
    const urgent=pending.filter(r=>r.start_date&&r.start_date<=shift(today,1)).length;
    const validPaid=[],seen=new Set();let invalid=0,open=0;
    if(!paymentError)for(const p of testPayments){
      const r=rows.find(x=>x.id===p.reservation_id),total=safeCents(r?.total_cents),expected=total!==null&&Number.isSafeInteger(total*30+50)?Math.floor((total*30+50)/100):null;
      if(p.status==='paid'){
        if(!r||p.percentage!==30||expected===null||safeCents(p.reservation_total_cents)!==total||safeCents(p.amount_cents)!==expected||seen.has(p.reservation_id)){invalid++;continue}
        seen.add(p.reservation_id);validPaid.push(p);
      }else if(['creating','open'].includes(p.status))open++;
    }
    const testTotal=validPaid.reduce((n,x)=>n+safeCents(x.amount_cents),0);
    return {agenda,pending,urgent,quoteCount:quoteCount===null?null:Math.max(0,Number(quoteCount)||0),
      payments:{available:!paymentError,total:paymentError?null:testTotal,count:paymentError?null:validPaid.length,open:paymentError?null:open,invalid},offFleet:vehicles.filter(v=>!v.is_active).length};
  }
  function search(data,query){
    const tokens=normalize(query).split(/\s+/).filter(Boolean);if(!tokens.length)return {vehicles:[],reservations:[]};
    const matches=values=>tokens.every(t=>normalize(values.join(' ')).includes(t)),vehicles=data.vehicles||[],rows=data.reservations||[];
    return {vehicles:vehicles.filter(v=>matches([v.brand,v.model,v.city,v.id])).slice(0,5),reservations:rows.filter(r=>matches([r.id,vehicleName(r,vehicles),r.customer?.display_name,r.start_date,r.end_date,statuses[r.status]])).slice(0,5)};
  }
  function searchResults(data,query){
    if(!String(query||'').trim())return '';
    const x=search(data,query);if(!x.vehicles.length&&!x.reservations.length)return '<p class="studio-search-empty">Aucun véhicule ni réservation correspondant à cette recherche.</p>';
    return `<div class="studio-search-results">${x.vehicles.map(v=>`<button data-action="dashboardEdit" data-id="${esc(v.id)}"><span><small>Véhicule</small><strong>${esc(v.brand+' '+v.model)}</strong></span><i>↗</i></button>`).join('')}${x.reservations.map(r=>`<button data-action="dashboardReservation" data-id="${esc(r.id)}"><span><small>Réservation · ${esc(statuses[r.status]||'Inconnu')}</small><strong>${esc(vehicleName(r,data.vehicles||[]))} · ${esc(r.customer?.display_name||'Client')}</strong></span><i>↗</i></button>`).join('')}</div>`;
  }
  function reservationCsv(rows,vehicles=[]){
    const cell=value=>{let v=String(value??'');if(/^[\s]*[=+@-]/.test(v)||/^[\t\r\n]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
    const header=['Référence','Véhicule','Départ','Retour','Statut','Montant EUR'];
    return '\ufeff'+[header,...rows.map(r=>[r.id,vehicleName(r,vehicles),r.start_date,r.end_date,statuses[r.status]||'Inconnu',safeCents(r.total_cents)!==null?(safeCents(r.total_cents)/100).toFixed(2).replace('.',','):''])].map(row=>row.map(cell).join(';')).join('\r\n');
  }
  function navButton(route,label,icon,current){return '<button class="studio-navitem" data-go="'+route+'" aria-label="'+esc(label)+'" '+(current===route?'aria-current="page"':'')+'><span class="studio-icon" aria-hidden="true">'+icon+'</span><span>'+label+'</span></button>'}
  function shell(content,{route,name,notice,theme="dark",preview=false,lastSync=""}){
    const titles={admin:'Vue d’ensemble',reservations:'Réservations',planning:'Planning',fleetAdmin:'Gestion de la flotte',fleetIntel:'Flotte intelligente',fleetLive:'Localisation GPS',business:'Business Center',smartChecking:'Smart Checking',exclusiveAdmin:'iDrive Exclusif',commandCenter:'Command Center',dynamicPricing:'Dynamic Pricing',intelligence:'iDrive Intelligence',deliveryAdmin:'iDrive Delivery',passVerify:'Vérification Digital Pass',v6Desk:'Signature Services',quotes:'Devis',payments:'Paiements test',quoteDocument:'Proposition',reservationDocument:'Récapitulatif'};
    return `<div class="adminStudio adminSignature" data-studio-theme="${theme==='light'?'light':'dark'}"><aside class="studio-side"><a class="studio-brand" href="#admin"><span class="studio-mark">iD<span>·</span></span><span>iDrive<small>Signature Studio</small></span></a>
      <nav class="studio-nav" aria-label="Administration">${typeof window!=='undefined'&&window.DriveV6?navButton('v6Desk','Signature Services','✧',route):''}${typeof window!=='undefined'&&window.DriveCommand?navButton('commandCenter','Command Center','◉',route):''}${typeof window!=='undefined'&&window.DriveNext?navButton('intelligence','Intelligence','✦',route)+navButton('dynamicPricing','Dynamic Pricing','↗',route)+navButton('deliveryAdmin','Livraisons','▣',route)+navButton('passVerify','Digital Pass','◈',route):''}${navButton('admin','Vue d’ensemble','▦',route)}${navButton('reservations','Réservations','▤',route)}${navButton('quotes','Devis','≡',route)}${navButton('payments','Paiements test','€',route)}${navButton('planning','Planning','▧',route)}${navButton('fleetAdmin','Gestion flotte','◈',route)}${navButton('fleetIntel','Flotte intelligente','✦',route)}${navButton('fleetLive','Carte GPS','⌖',route)}${navButton('business','Business Center','▥',route)}${typeof window!=='undefined'&&window.DriveChecking?navButton('smartChecking','Smart Checking','◉',route):''}${typeof window!=='undefined'&&window.DriveExclusive?navButton('exclusiveAdmin','iDrive Exclusif','◇',route):''}</nav>
      <div class="studio-sidenav-bottom"><button class="studio-navitem" data-go="fleet" aria-label="Voir le catalogue"><span class="studio-icon" aria-hidden="true">↗</span><span>Voir le catalogue</span></button><button class="studio-navitem" data-action="logout" aria-label="Déconnexion"><span class="studio-icon" aria-hidden="true">↪</span><span>Déconnexion</span></button></div></aside>
      <main class="studio-main"><header class="studio-top"><div><p class="studio-breadcrumb">iDrive / ${esc(titles[route])}</p><h1>${esc(titles[route])}</h1></div><div class="studio-account"><span class="studio-connected"><i></i> ${preview?'Démo isolée':'Données Supabase'}${lastSync?`<small class="studio-sync">Actualisé : ${esc(lastSync)}</small>`:''}</span><button class="studio-button studio-theme" data-action="studioTheme" aria-label="Changer le thème administrateur">${theme==='light'?'☾ Sombre':'☀ Clair'}</button><button class="studio-button" data-action="refresh" aria-label="Actualiser les données">↻ <span>Actualiser</span></button><div class="studio-avatar" aria-hidden="true">${esc(String(name||'A').trim().slice(0,1).toUpperCase())}</div><div class="studio-user"><strong>${esc(name||'Administrateur')}</strong><small>Administrateur</small></div></div></header>
      <p class="studio-notice" id="connectedNotice" role="status" aria-live="polite">${esc(notice)}</p>${preview?'<div class="studio-preview-banner">APERÇU · Données fictives, aucune connexion à Supabase ni action réelle.</div>':''}${content}</main></div>`;
  }
  function kpi(label,value,detail,icon,tone=''){
    return `<section class="studio-panel studio-kpi ${tone}"><div class="studio-kpihead"><span>${label}</span><span class="studio-kpiicon" aria-hidden="true">${icon}</span></div><strong ${Number.isSafeInteger(value)&&value>=0?`data-studio-count="${value}" aria-label="${value}"`:''}>${value}</strong><small>${detail}</small></section>`;
  }
  function fleetState(v,data,today){
    if(!v.is_active)return ['Hors catalogue','muted'];
    if(v.on_request)return ['Sur devis','pending'];
    if(data.reservations.some(r=>r.vehicle_id===v.id&&['confirmed','pending'].includes(r.status)&&r.start_date<=today&&today<r.end_date))return ['Créneau bloqué','pending'];
    return ['Disponible aujourd’hui','confirmed'];
  }
  function showroom(v,vehicles,data,today,mode,photo,credit){
    if(!v)return '<section class="studio-panel studio-showroom"><h2>Véhicule à la loupe</h2><p>Aucun véhicule enregistré.</p><button class="studio-primary" data-action="dashboardAdd">Ajouter un véhicule</button></section>';
    const [label,tone]=fleetState(v,data,today);
    return `<section class="studio-panel studio-showroom"><header class="studio-panelhead"><div><h2>Véhicule à la loupe</h2><p>Explorer la flotte</p></div><div class="studio-select"><label for="studioVehicle" class="studio-sr">Sélectionner un véhicule</label><select id="studioVehicle">${vehicles.map(c=>`<option value="${esc(c.id)}" ${c.id===v.id?'selected':''}>${esc(c.brand)} ${esc(c.model)} · ${esc(c.city)}</option>`).join('')}</select></div></header>
    <div class="studio-vehicle-title"><div><h3>${esc(v.brand)} ${esc(v.model)}</h3><span>${esc(v.city)} · ${esc(v.category)}</span></div><span class="studio-status ${tone}">${label}</span></div>
    <div class="studio-photo"><span class="studio-sr">Photo réelle</span>${photo(v)}<div class="studio-photo-chip">FLOTTE iDRIVE</div></div><div class="studio-caption">${credit(v)||'Photo de la fiche du véhicule'}</div>
    <div class="studio-specs"><div><small>Tarif / jour</small><strong>${v.on_request?'Sur devis':amount(Number(v.daily_rate_cents)||0)}</strong></div><div><small>Énergie</small><strong>${esc(v.fuel)}</strong></div><div><small>Boîte</small><strong>${esc(v.transmission)}</strong></div><div><small>Places</small><strong>${esc(v.seats)}</strong></div></div>
    <div class="studio-vehicle-actions"><button class="studio-button studio-manage" data-action="dashboardEdit" data-id="${esc(v.id)}">Modifier la fiche ↗</button><button class="studio-button" data-action="dashboardPlanningVehicle" data-id="${esc(v.id)}">Planning du véhicule</button>${v.is_active?`<button class="studio-button" data-x-studio data-vehicle-id="${esc(v.id)}">Showroom photo</button>`:''}</div></section>`;
  }
  function activityChart(detail,selectedDay){
    const {days,current,previous,period}=detail,selected=days.find(d=>d.day===selectedDay)||days.at(-1),max=Math.max(1,...days.map(d=>d.total));
    const tones=['confirmed','pending','cancelled','other'],labels={confirmed:'Confirmées',pending:'En attente',cancelled:'Annulées',other:'Autres'};
    const bars=days.map((d,i)=>`<button type="button" class="signature-chart-day ${d.day===selected.day?'selected':''}" data-action="studioChartDay" data-id="${esc(d.day)}" aria-pressed="${d.day===selected.day}" aria-label="${esc(dateLabel(d.day))} : ${d.total} demande(s), ${d.confirmed} confirmée(s), ${d.pending} en attente, ${d.cancelled} annulée(s)"><div class="signature-chart-track"><div class="signature-chart-stack" style="height:${d.total/max*100}%">${tones.filter(k=>d[k]).map(k=>`<i class="${k}" style="flex:${d[k]}" title="${labels[k]} : ${d[k]}"></i>`).join('')}</div></div><span>${period<=14||i%5===0||i===period-1?esc(d.day.slice(-2)):'·'}</span></button>`).join('');
    const comparison=(label,value,prior,options={})=>{const delta=deltaLabel(value,prior,options);return `<div class="signature-trend"><span>${label}</span><strong>${options.money?amount(value):value}</strong><small class="signature-delta ${delta.tone}">${delta.label}</small><small class="signature-trend-prior">Précédent : ${options.money?amount(prior):prior}</small></div>`};
    return `<section class="studio-panel studio-activity signature-analytics"><header class="studio-panelhead"><div><h2>Performance des demandes</h2><p>Demandes sur ${period} jours · comparées à la période précédente</p></div><div class="studio-period" role="group" aria-label="Période d’activité">${[7,14,30].map(n=>`<button data-action="studioPeriod" data-id="${n}" aria-pressed="${period===n}">${n}j</button>`).join('')}</div></header>
      <div class="signature-trends">${comparison('Demandes reçues',current.total,previous.total)}${comparison('Confirmées',current.confirmed,previous.confirmed)}${comparison('Annulées',current.cancelled,previous.cancelled,{lowerBetter:true})}${comparison('Montant des dossiers confirmés',current.confirmedCents,previous.confirmedCents,{money:true})}</div>
      <div class="signature-chart-legend">${tones.map(k=>`<span><i class="${k}"></i>${labels[k]}</span>`).join('')}</div>
      <div class="signature-chart" role="group" aria-label="Choisir un jour pour explorer son activité">${bars}</div>
      <div class="signature-chart-detail"><div><label class="studio-sr" for="signatureChartDate">Jour d’activité</label><select id="signatureChartDate">${days.map(d=>`<option value="${esc(d.day)}" ${d.day===selected.day?'selected':''}>${esc(dateLabel(d.day))}</option>`).join('')}</select><small>${selected.total} demande(s) reçue(s)</small></div><span class="positive">${selected.confirmed} confirmée(s)</span><span class="signature-amber">${selected.pending} en attente</span><span class="negative">${selected.cancelled} annulée(s)</span><strong>${amount(selected.confirmedCents)}<small>Montant confirmé</small></strong></div>
      <p class="studio-caption">${esc(dateLabel(detail.from))} – ${esc(dateLabel(days.at(-1).day))} comparés au ${esc(dateLabel(detail.previousFrom))} – ${esc(dateLabel(detail.previousTo))}. Vert/rouge : évolution favorable/défavorable (hausse des demandes/confirmations, baisse des annulations). Statut actuel des dossiers, pas de bénéfice ni de chiffre d’affaires encaissé.</p></section>`;
  }
  function donut(counts){
    const total=Object.values(counts).reduce((n,x)=>n+x,0),p=total?counts.confirmed/total*100:0,q=total?p+counts.pending/total*100:0;
    return `<section class="studio-panel studio-distribution"><header class="studio-panelhead"><div><h2>Statuts des réservations</h2><p>Toutes les demandes</p></div></header><div class="studio-donutrow"><div class="studio-donut ${total?'':'empty'}" style="--confirmed:${p}%;--pending:${q}%" role="img" aria-label="${total} réservations : ${counts.confirmed} confirmées, ${counts.pending} en attente, ${counts.cancelled} annulées"><div><strong>${total}</strong><small>Demandes</small></div></div><div class="studio-legend">${['confirmed','pending','cancelled'].map(k=>`<button data-action="studioFilterStatus" data-id="${k}" aria-label="Voir les réservations : ${statuses[k]}"><i class="${k}"></i><span>${statuses[k]}</span><b>${counts[k]}</b></button>`).join('')}</div></div></section>`;
  }
  function geography(rows){
    const max=Math.max(1,...rows.map(x=>x[1]));
    return `<section class="studio-panel studio-location"><header class="studio-panelhead"><div><h2>Flotte par ville</h2><p>Localisation déclarée au catalogue</p></div></header><div class="studio-locationrows">${rows.length?rows.slice(0,5).map(([name,n])=>`<div class="studio-locationrow"><div><span>${esc(name)}</span><b>${n}</b></div><div class="studio-progress"><i style="width:${n/max*100}%"></i></div></div>`).join(''):'<p>Aucun véhicule actif.</p>'}</div>${rows.length>5?`<p class="studio-caption">+ ${rows.length-5} autre(s) ville(s)</p>`:''}</section>`;
  }
  function reservations(rows,photo,vehicles){
    const body=rows.map(r=>{
      const v=vehicles.find(x=>x.id===r.vehicle_id);
      return `<tr><td><div class="studio-tablevehicle">${v?`<div class="studio-thumb">${photo(v)}</div>`:''}<div><strong>${esc(r.vehicle?.brand||v?.brand||'Véhicule')} ${esc(r.vehicle?.model||v?.model||'')}</strong><small>${esc(r.vehicle?.city||v?.city||'')}</small></div></div></td><td>${esc(r.customer?.display_name||'Client')}</td><td>${esc(dateLabel(r.start_date))} → ${esc(dateLabel(r.end_date))}</td><td><span class="studio-status ${Object.hasOwn(statuses,r.status)?r.status:'muted'}">${esc(statuses[r.status]||'Inconnu')}</span></td><td class="studio-tableprice">${amount(Number(r.total_cents)||0)}</td><td><button class="studio-button studio-small" data-action="dashboardReservation" data-id="${esc(r.id)}" aria-label="Voir la réservation de ${esc(r.customer?.display_name||'ce client')}">Voir ↗</button></td></tr>`;
    }).join('');
    return `<section class="studio-panel studio-recent"><header class="studio-panelhead"><div><h2>Dernières réservations</h2><p>Demandes classées par date de création</p></div><button class="studio-button" data-go="reservations">Toutes les réservations →</button></header>${rows.length?`<div class="studio-tablewrap"><table><thead><tr><th>Véhicule</th><th>Client</th><th>Période</th><th>Statut</th><th>Montant</th><th><span class="studio-sr">Action</span></th></tr></thead><tbody>${body}</tbody></table></div>`:'<div class="studio-empty"><span aria-hidden="true">▤</span><h3>Aucune réservation pour le moment</h3><p>Les nouvelles demandes apparaîtront automatiquement après actualisation.</p><button class="studio-button" data-go="fleet">Consulter le catalogue</button></div>'}</section>`;
  }
  function actionable(o,quoteError,paymentError){
    const item=(n,label,desc,action)=>`<button type="button" class="signature-action" ${action}><span class="signature-action-count">${n}</span><span><b>${label}</b><small>${desc}</small></span><span aria-hidden="true">↗</span></button>`;
    return `<section class="studio-panel signature-actions"><header class="studio-panelhead"><div><h2>Centre d’actions</h2><p>Ce qui nécessite votre attention</p></div></header>
    ${item(o.pending.length,'Réservations à valider',o.urgent?o.urgent+' départ(s) prévu(s) au plus tard demain':'Consulter les demandes en attente','data-action="adminPending"')}
    ${item(o.quoteCount??'—','Demandes de devis',o.quoteCount===null?esc(quoteError||'Données indisponibles'):'Propositions à préparer','data-go="quotes"')}
    ${item(o.payments.open??'—','Sessions d’acompte test',o.payments.available?'Non finalisées · Stripe sandbox':esc(paymentError||'Suivi indisponible'),'data-go="payments"')}
    <div class="signature-payment"><div><span>Acomptes de test confirmés</span><strong>${o.payments.available?amount(o.payments.total):'—'}</strong><small>${o.payments.available?o.payments.count+' paiement(s) test · aucun encaissement réel':'Données non disponibles'}</small>${o.payments.invalid?`<small class="signature-warning">${o.payments.invalid} ligne(s) à vérifier</small>`:''}</div><button class="studio-button" data-go="payments" aria-label="Consulter le suivi des acomptes test">↗</button></div></section>`;
  }
  function agenda(o,today,vehicles){
    const days=o.agenda,events=days.flatMap(d=>[...d.departures.map(r=>({day:d.day,type:'Départ',r})),...d.returns.map(r=>({day:d.day,type:'Retour',r}))]),todayEvents=events.filter(e=>e.day===today);
    return `<section class="studio-panel signature-agenda"><header class="studio-panelhead"><div><h2>Agenda opérationnel</h2><p>Départs et retours des réservations confirmées · 7 jours</p></div><button class="studio-button" data-go="planning">Planning complet ↗</button></header><div class="signature-agenda-grid">${days.map((d,i)=>`<button type="button" class="signature-day ${i===0?'today':''}" data-action="studioAgenda" data-id="${esc(d.day)}" aria-label="Voir le planning du ${esc(dateLabel(d.day))}, ${d.departures.length} départs, ${d.returns.length} retours"><span>${esc(new Intl.DateTimeFormat('fr-FR',{weekday:'short',timeZone:'UTC'}).format(new Date(d.day+'T12:00:00Z')))}</span><strong>${esc(d.day.slice(-2))}</strong><small><i class="depart"></i>${d.departures.length} <i class="return"></i>${d.returns.length}</small></button>`).join('')}</div><div class="signature-agenda-legend"><span><i class="depart"></i> Départs</span><span><i class="return"></i> Retours</span><span>${todayEvents.length} mouvement(s) prévu(s) aujourd’hui</span></div>
    <div class="signature-agenda-events">${events.length?events.slice(0,6).map(e=>`<button class="signature-event" data-action="dashboardReservation" data-id="${esc(e.r.id)}"><span class="signature-event-type ${e.type==='Départ'?'depart':'return'}">${esc(e.type)}</span><span><b>${esc(vehicleName(e.r,vehicles))}</b><small>${esc(e.r.customer?.display_name||'Client')}</small></span><span>${esc(dateLabel(e.day))} ↗</span></button>`).join(''):'<p class="studio-caption">Aucun départ ni retour confirmé dans les sept prochains jours.</p>'}</div></section>`;
  }
  function pendingQueue(o,vehicles){
    return `<section class="studio-panel signature-queue"><header class="studio-panelhead"><div><h2>Demandes prioritaires</h2><p>Triées par date de départ prévue</p></div><button class="studio-button" data-action="adminPending">Tout traiter ↗</button></header>${o.pending.length?o.pending.slice(0,5).map(r=>`<div class="signature-queue-row"><span><strong>${esc(vehicleName(r,vehicles))}</strong><small>${esc(r.customer?.display_name||'Client')} · ${esc(dateLabel(r.start_date))}</small></span><b>${safeCents(r.total_cents)===null?'—':amount(safeCents(r.total_cents))}</b><button class="studio-button" data-action="dashboardReservation" data-id="${esc(r.id)}" aria-label="Voir la demande de ${esc(r.customer?.display_name||'ce client')}">Voir ↗</button></div>`).join(''):'<div class="studio-empty"><h3>Aucune demande en attente</h3><p>Les nouvelles demandes apparaîtront ici.</p></div>'}</section>`;
  }
  function overview(data,{today,period=7,chartDay="",vehicleId,photo,credit,quoteCount=null,quoteError='',testPayments=[],paymentError='',syncLabel='',preview=false}){
    const m=metrics(data,today,period),o=operations(data,today,{quoteCount,testPayments,paymentError}),vehicles=[...(data.vehicles||[])].sort((a,b)=>Number(b.is_active)-Number(a.is_active)||String(a.brand+' '+a.model).localeCompare(b.brand+' '+b.model,'fr'));
    const v=vehicles.find(c=>c.id===vehicleId)||vehicles.find(c=>c.is_active&&c.image_url)||vehicles[0],occupancy=m.bookable?Math.round(m.occupied/m.bookable*100):0;
    return `<div class="signature-welcome"><div><span class="signature-kicker">PILOTAGE DE L’ACTIVITÉ</span><h2>Votre centre de contrôle.</h2><p>${esc(dateLabel(today))} ${today.slice(0,4)} · Europe/Paris ${syncLabel?' · Actualisé : '+esc(syncLabel):''}</p></div><button class="studio-primary" data-action="dashboardAdd">+ Ajouter un véhicule</button></div>
    <section class="signature-search"><div class="signature-searchbar"><span aria-hidden="true">⌕</span><label for="studioSearch" class="studio-sr">Rechercher dans l’administration</label><input id="studioSearch" type="search" maxlength="120" placeholder="Rechercher un véhicule, un client ou une réservation…"><span>Recherche rapide</span></div><div id="studioSearchResults" role="status" aria-live="polite"></div></section>
    <div class="studio-kpis">${kpi('Flotte active',m.active,m.onRequest+' sur devis · '+o.offFleet+' hors catalogue','◈','accent')}${kpi('Disponibles aujourd’hui',m.available,m.occupied+' créneau(x) bloqué(s)','◉')}${kpi('Demandes en attente',m.counts.pending,'À traiter dans les réservations','◷')}${kpi('Montant confirmé',amount(m.total),m.counts.confirmed+' réservation(s) · hors paiements','€')}</div>
    <div class="signature-performance-grid">${activityChart(activityDetails(data,today,period),chartDay)}<div class="signature-performance-side">${donut(m.counts)}<section class="studio-panel studio-occupancy"><header class="studio-panelhead"><div><h2>Occupation aujourd’hui</h2><p>Véhicules réservables actifs</p></div><strong class="studio-occupancyval">${occupancy}%</strong></header><div class="studio-progress"><i style="width:${occupancy}%"></i></div><div class="studio-occupancylabels"><span><i></i> ${m.occupied} bloqué(s)</span><span>${m.available} disponible(s)</span></div><button class="studio-button" data-go="planning">Ouvrir le planning →</button><div class="signature-fleet-cities"><h3>Flotte par ville</h3>${m.locations.slice(0,3).map(([name,n])=>`<div><span>${esc(name)}</span><b>${n}</b></div>`).join('')||'<p>Aucun véhicule actif.</p>'}</div></section></div></div>
    <div class="signature-top-grid">${showroom(v,vehicles,data,today,'photo',photo,credit)}${actionable(o,quoteError,paymentError)}</div>
    <div class="signature-work-grid">${agenda(o,today,vehicles)}${pendingQueue(o,vehicles)}</div>
    ${reservations(m.recent,photo,vehicles)}`;
  }
  return {metrics,operations,activityDetails,deltaLabel,plan,fleetGallery,search,searchResults,reservationCsv,dateKey,overview,shell,fleetState};
});
