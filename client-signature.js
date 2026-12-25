/* Lot 3: customer workspace. Pure view/data helpers; all persistence and access remain in the connected adapter. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveClient=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const money=v=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(v/100);
 const dayValue=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return NaN;const n=Date.parse(v+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v?n:NaN};
 const dayDiff=(a,b)=>(dayValue(b)-dayValue(a))/86400000;
 const dayLabel=(day,full=false)=>Number.isFinite(dayValue(day))?new Intl.DateTimeFormat('fr-FR',{weekday:full?'long':undefined,day:'numeric',month:full?'long':'short',year:full?'numeric':undefined,timeZone:'UTC'}).format(new Date(day+'T12:00:00Z')):'Date indisponible';
 const validAmount=v=>{const n=typeof v==='string'&&/^\d+$/.test(v)?Number(v):v;return Number.isSafeInteger(n)&&n>=0?n:null};
 const vehicle=(r,vehicles)=>vehicles.find(v=>v.id===r.vehicle_id)||r.vehicle||{};
 const vehicleLabel=(r,vehicles)=>{const v=r.vehicle||vehicle(r,vehicles);return [v.brand,v.model].filter(Boolean).join(' ')||'Véhicule'};
 const statusLabels={active:'En cours selon les dates',upcoming:'À venir',pending:'En validation',history:'Historique',cancelled:'Annulée',unknown:'État à vérifier'};
 function tripState(r,today){
   if(r.status==='cancelled')return 'cancelled';
   if(!Number.isFinite(dayValue(r.start_date))||!Number.isFinite(dayValue(r.end_date))||r.start_date>=r.end_date)return 'unknown';
   if(r.status==='pending')return 'pending';
   if(r.status!=='confirmed')return 'unknown';
   if(r.end_date<=today)return 'history';
   return r.start_date<=today?'active':'upcoming';
 }
 function tripGroups(rows,today){
   const groups={active:[],upcoming:[],pending:[],history:[],cancelled:[],unknown:[]};
   for(const r of rows)groups[tripState(r,today)].push(r);
   const asc=(a,b)=>String(a.start_date||'').localeCompare(String(b.start_date||''))||String(a.id).localeCompare(String(b.id));
   for(const k of ['active','upcoming','pending','unknown'])groups[k].sort(asc);
   for(const k of ['history','cancelled'])groups[k].sort((a,b)=>asc(b,a));
   return groups;
 }
 function filterTrips(rows,today,filter='all'){
   if(filter==='all')return rows;
   if(filter==='future')return rows.filter(r=>['active','upcoming'].includes(tripState(r,today)));
   if(filter==='history')return rows.filter(r=>['history','cancelled'].includes(tripState(r,today)));
   return rows.filter(r=>tripState(r,today)===filter);
 }
 function paymentInfo(r,ledger,error,now=Date.now()){
   const total=validAmount(r.total_cents);
   if(total===null||!Number.isSafeInteger(total*30+50))return {state:'unknown',total:null,deposit:null,balance:null,label:'Montant à vérifier',tone:'neutral'};
   const deposit=Math.floor((total*30+50)/100),balance=total-deposit,b={total,deposit,balance};
   if(error)return {...b,state:'unknown',label:'Suivi des paiements indisponible',tone:'neutral'};
   const rows=(ledger||[]).filter(p=>p.reservation_id===r.id);
   if(rows.length>1)return {...b,state:'unknown',label:'Suivi à vérifier',tone:'neutral'};
   const p=rows[0];
   if(p&&(p.percentage!==30||validAmount(p.reservation_total_cents)!==total||validAmount(p.amount_cents)!==deposit||p.currency&&p.currency!=='eur'))return {...b,state:'unknown',label:'Montant de test à vérifier',tone:'neutral'};
   if(p?.status==='paid')return {...b,state:'paid',label:'Acompte test confirmé',tone:'good'};
   if(p?.status==='expired'||p?.status==='open'&&!(Date.parse(p.expires_at)>now))return {...b,state:'expired',label:'Session test expirée',tone:'warning'};
   if(p?.status==='open'||p?.status==='creating')return {...b,state:'open',label:'Session test en cours',tone:'warning'};
   if(p)return {...b,state:'unknown',label:'Suivi à vérifier',tone:'neutral'};
   return {...b,state:'none',label:r.status==='confirmed'?'Acompte test non initié':'Aucun paiement test initié',tone:'neutral'};
 }
 function reminders({rows=[],quotes=[],ledger=[],today,quoteError='',paymentError='',stripeEnabled=false,quoteStatus,now=Date.now()}){
   const out=[];
   for(const r of rows){
     const key=tripState(r,today),diff=dayDiff(today,r.start_date);
     if(key==='pending')out.push({kind:'trip',id:r.id,tone:'warning',title:'Demande en validation',detail:diff<0?'Date demandée dépassée ; vérifiez le statut.':'En attente de validation par iDrive.',when:r.start_date});
     if(key==='upcoming'&&diff<=7)out.push({kind:'trip',id:r.id,tone:'good',title:diff===1?'Départ demain':'Départ proche',detail:'Consultez votre réservation confirmée.',when:r.start_date});
     if(key==='active')out.push({kind:'trip',id:r.id,tone:'good',title:'Location en cours',detail:'Retour prévu le '+dayLabel(r.end_date)+'.',when:r.end_date});
     if(key==='upcoming'||key==='active'){
       const p=paymentInfo(r,ledger,paymentError,now);
       if(stripeEnabled&&r.status==='confirmed'&&r.start_date>=today&&p.deposit>=50&&p.deposit<=99999999&&['none','open'].includes(p.state))out.push({kind:'payment',id:r.id,tone:'warning',title:'Acompte de test à suivre',detail:p.label+' · aucun encaissement réel.',when:r.start_date});
       if(p.state==='expired')out.push({kind:'payment',id:r.id,tone:'warning',title:'Session de test expirée',detail:'Consultez le suivi avant toute nouvelle étape.',when:r.start_date});
     }
   }
   if(!quoteError)for(const q of quotes){if(quoteStatus(q,today,now)==='offered')out.push({kind:'quote',id:q.id,tone:'good',title:'Proposition disponible',detail:q.vehicle_label||'Consultez votre devis personnalisé.',when:q.start_date});}
   return out.sort((a,b)=>String(a.when||'').localeCompare(String(b.when||''))||a.kind.localeCompare(b.kind));
 }
 function calendar(r,vehicles,now=new Date()){
   if(r.status!=='confirmed'||!Number.isFinite(dayValue(r.start_date))||!Number.isFinite(dayValue(r.end_date))||r.start_date>=r.end_date||!Number.isFinite(now.getTime()))return null;
   // RFC 5545 text escaping and UTF-8 line folding. DTEND is an exclusive civil date.
   const clean=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
   const fold=line=>{let result='',segment='',size=0;for(const c of line){const n=new TextEncoder().encode(c).length;if(size+n>75){result+=segment+'\r\n';segment=' ';size=1}segment+=c;size+=n}return result+segment};
   const stamp=now.toISOString().replace(/[-:]|\.\d{3}/g,''),id=String(r.id||'reservation').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,100)||'reservation',model=vehicleLabel(r,vehicles);
   return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//iDrive//Location//FR','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+id+'@idrive.local','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+r.start_date.replace(/-/g,''),'DTEND;VALUE=DATE:'+r.end_date.replace(/-/g,''),'SUMMARY:'+clean('Location iDrive — '+model),'LOCATION:'+clean((r.vehicle||vehicle(r,vehicles)).city||''),'DESCRIPTION:'+clean('Dates de location confirmées. Retour prévu le '+r.end_date+'. Aucun horaire ni adresse de remise enregistré. Vérifiez le dossier iDrive avant le départ.'),'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
 }
 const labels={overview:'Vue d’ensemble',trips:'Mes locations',favorites:'Favoris',docs:'Documents',alerts:'À suivre',account:'Mon compte'};
 const icons={overview:'▦',trips:'◉',favorites:'♡',docs:'▤',alerts:'◷',account:'◎'};
 const statusTone={active:'good',upcoming:'good',pending:'warning',history:'neutral',cancelled:'bad',unknown:'neutral'};
 function nav(tab,alertCount){return `<nav class="c-signature-nav" aria-label="Mon espace client">${Object.entries(labels).map(([id,label])=>`<button data-action="clientTab" data-id="${id}" aria-pressed="${tab===id}"><span aria-hidden="true">${icons[id]}</span><span>${label}</span>${id==='alerts'&&alertCount?`<b>${alertCount}</b>`:''}</button>`).join('')}</nav>`;}
 function progress(r,today){
   const state=tripState(r,today);
   if(state==='cancelled')return '<ol class="c-journey" aria-label="Suivi"><li class="done"><span>✓</span> Demande reçue</li><li class="bad"><span>×</span> Annulée</li></ol>';
   const stages=[['Demande reçue',true],['Validation',r.status==='confirmed'],['Date de départ',state==='active'||state==='history'],['Date de retour',state==='history']];
   const current=stages.findIndex(x=>!x[1]);
   return `<ol class="c-journey" aria-label="Suivi selon statut et dates">${stages.map(([label,done],i)=>`<li class="${done?'done':i===current?'current':''}" ${i===current?'aria-current="step"':''}><span>${done?'✓':i+1}</span>${i===1&&state==='pending'?'En validation':label}</li>`).join('')}</ol><p class="c-caption">Étapes selon le statut et les dates, sans confirmation de remise ni de retour.</p>`;
 }
 function hero(r,{today,vehicles,photo,ledger,paymentError}){
   if(!r)return '<section class="c-hero c-hero-empty"><div><p class="c-kicker">VOTRE PROCHAIN VOYAGE</p><h2>La route vous attend.</h2><p>Choisissez le véhicule qui vous ressemble et réservez vos prochaines dates.</p><button class="c-primary" data-go="fleet">Explorer le catalogue →</button></div><div class="c-empty-mark" aria-hidden="true">iD<span>·</span></div></section>';
   const state=tripState(r,today),v=vehicle(r,vehicles),days=dayDiff(today,state==='active'?r.end_date:r.start_date),p=paymentInfo(r,ledger,paymentError);
   const countdown=state==='active'?(days===1?'Retour demain':days>1?'Retour dans '+days+' jours':'Retour prévu'):state==='upcoming'?(days===0?'Départ aujourd’hui':days===1?'Départ demain':'Départ dans '+days+' jours'):state==='pending'?'Demande en attente':'Votre réservation';
   return `<section class="c-hero"><div class="c-hero-visual">${photo(v)}<span class="c-photo-label">VOTRE VÉHICULE</span></div><div class="c-hero-copy"><div class="c-hero-top"><span class="c-status ${statusTone[state]}">${statusLabels[state]}</span><span class="c-countdown">${esc(countdown)}</span></div><p class="c-kicker">${state==='active'?'LOCATION EN COURS':state==='pending'?'DEMANDE À SUIVRE':'PROCHAINE LOCATION'}</p><h2>${esc(vehicleLabel(r,vehicles))}</h2><p>${esc((r.vehicle||v).city||'Ville non renseignée')}</p><div class="c-hero-dates"><div><small>Départ</small><strong>${esc(dayLabel(r.start_date))}</strong></div><span aria-hidden="true">→</span><div><small>Retour</small><strong>${esc(dayLabel(r.end_date))}</strong></div><div><small>Durée</small><strong>${Number.isFinite(dayDiff(r.start_date,r.end_date))?dayDiff(r.start_date,r.end_date)+' j':'—'}</strong></div></div>${progress(r,today)}<div class="c-hero-actions"><button class="c-primary" data-action="clientOpenTrip" data-id="${esc(r.id)}">Voir mon dossier →</button>${r.status==='confirmed'?`<button class="c-secondary" data-action="clientCalendar" data-id="${esc(r.id)}">Ajouter au calendrier</button>`:''}</div><div class="c-hero-money"><span>Montant enregistré <strong>${p.total===null?'—':money(p.total)}</strong></span><span class="c-status ${p.tone}">${esc(p.label)}</span></div></div></section>`;
 }
 function quick(groups,favorites,quotes,alerts,quoteError){return `<div class="c-quick-grid">${[['future',groups.active.length+groups.upcoming.length,'Locations en cours / à venir','good'],['pending',groups.pending.length,'Demandes à suivre','warning'],['favorites',favorites.length,'Véhicules favoris','neutral'],['quotes',quoteError?'—':quotes,'Offres à consulter','good'],['alerts',alerts.length,'Actions et rappels','warning']].map(([key,n,label,tone])=>`<button class="c-quick ${tone}" ${key==='future'||key==='pending'?`data-action="clientTripFilter" data-id="${key}"`:key==='quotes'?'data-go="quotes"':`data-action="clientTab" data-id="${key}"`}><strong>${n}</strong><span>${label}</span><i aria-hidden="true">↗</i></button>`).join('')}</div>`;}
 function tripFilters(filter,groups){
   const counts={all:Object.values(groups).reduce((n,a)=>n+a.length,0),future:groups.active.length+groups.upcoming.length,pending:groups.pending.length,history:groups.history.length+groups.cancelled.length};
   return `<div class="c-trip-filters" role="group" aria-label="Période de location">${[['all','Toutes'],['future','À venir / en cours'],['pending','En validation'],['history','Historique']].map(([key,label])=>`<button data-action="clientTripFilter" data-id="${key}" aria-pressed="${key===filter}">${label} <b>${counts[key]}</b></button>`).join('')}</div>`;
 }
 function alertList(alerts,vehicles,rows,limit=null){
   const items=limit===null?alerts:alerts.slice(0,limit);
   return items.length?`<div class="c-alert-list">${items.map(a=>{const r=rows.find(x=>x.id===a.id);return `<button class="c-alert ${a.tone}" ${a.kind==='trip'?`data-action="clientOpenTrip" data-id="${esc(a.id)}"`:a.kind==='quote'?'data-go="quotes"':'data-go="payments"'}><span class="c-alert-icon" aria-hidden="true">${a.tone==='good'?'✓':'◷'}</span><span><strong>${esc(a.title)}</strong><small>${r?esc(vehicleLabel(r,vehicles))+' · ':''}${esc(a.detail)}</small></span><span class="c-alert-date">${esc(dayLabel(a.when))} ↗</span></button>`}).join('')}</div>`:'<div class="c-empty"><h3>Rien à signaler</h3><p>Vos prochaines actions apparaîtront ici selon vos dossiers.</p></div>';
 }
 function documentList(rows,quotes,vehicles,quoteError){
   const docs=[...rows.map(r=>({id:r.id,route:'reservationDocument',title:vehicleLabel(r,vehicles),type:'Récapitulatif de réservation',at:r.created_at,status:tripState(r,'0000-01-01')})),...(quoteError?[]:quotes.filter(q=>validAmount(q.total_cents)!==null).map(q=>({id:q.id,route:'quoteDocument',title:q.vehicle_label,type:'Récapitulatif de proposition',at:q.offered_at||q.created_at})))].sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
   return `<section class="c-panel"><header class="c-panel-head"><div><h2>Mes documents</h2><p>Récapitulatifs imprimables. Ils ne constituent ni facture, ni contrat, ni justificatif de paiement.</p></div></header>${quoteError?`<p class="c-notice">${esc(quoteError)}</p>`:''}${docs.length?`<div class="c-doc-list">${docs.map(d=>`<article><span class="c-doc-icon" aria-hidden="true">▤</span><div><strong>${esc(d.title)}</strong><small>${esc(d.type)} · Réf. ${esc(d.id)}</small></div><button class="c-secondary" data-go="${d.route}" data-id="${esc(d.id)}">Ouvrir / PDF ↗</button></article>`).join('')}</div>`:'<div class="c-empty"><h3>Aucun document disponible</h3><p>Les récapitulatifs apparaîtront après l’enregistrement de vos demandes.</p></div>'}</section>`;
 }
 function account(me,preview){
   return `<section class="c-panel c-account"><header class="c-panel-head"><div><h2>Mon compte</h2><p>Identité du compte connecté et sécurité.</p></div></header><div class="c-account-profile"><div class="c-account-avatar">${esc(String(me.name||'C').trim().slice(0,1).toUpperCase())}</div><div><h3>${esc(me.name||'Client')}</h3><p>${esc(me.email||'Adresse non renseignée')}</p><span class="c-status good">${preview?'Compte fictif':'Compte authentifié'}</span></div></div><div class="c-account-action"><div><strong>Mot de passe</strong><p>${preview?'Aucun email ne sera envoyé depuis cet aperçu.':'Recevez un lien de réinitialisation sur l’adresse associée au compte.'}</p></div><button class="c-secondary" data-action="clientResetPassword" ${preview?'disabled':''}>Réinitialiser</button></div><div class="c-account-action"><div><strong>Session</strong><p>Déconnectez-vous si vous utilisez un appareil partagé.</p></div><button class="c-secondary" data-action="logout">Déconnexion</button></div><p class="c-caption">La modification des informations de profil nécessite une évolution sécurisée du serveur. Aucun document d’identité n’est demandé ici.</p></section>`;
 }
 function paymentPanel(r,ledger,error){
   const p=paymentInfo(r,ledger,error);
   if(p.total===null)return '<div class="c-payment-line"><span>Montant à vérifier</span></div>';
   return `<div class="c-payment-line"><div><small>Acompte indicatif 30 % (test)</small><b>${money(p.deposit)}</b></div><div><small>Solde indicatif 70 %</small><b>${money(p.balance)}</b></div><div class="c-payment-state"><span class="c-status ${p.tone}">${esc(p.label)}</span>${r.status==='confirmed'||p.state==='paid'?'<button class="c-text-action" data-go="payments">Suivi des paiements ↗</button>':''}</div></div>`;
 }
 function shell(tab,me,alerts,content,preview){
   return `<div class="clientSignature">${preview?'<div class="c-preview">APERÇU · Données fictives, aucune connexion à Supabase ni action réelle.</div>':''}<header class="c-page-head"><div><span class="c-kicker">iDRIVE · MON ESPACE</span><h1>Bonjour, ${esc(me.name||'Client')}.</h1><p>Vos locations, vos véhicules favoris et vos documents.</p></div><button class="c-primary" data-go="fleet">Nouvelle réservation →</button></header>${nav(tab,alerts.length)}${content}</div>`;
 }
 return {labels,dayDiff,dayLabel,tripState,tripGroups,filterTrips,vehicle,vehicleLabel,paymentInfo,reminders,calendar,progress,hero,quick,tripFilters,alertList,documentList,account,paymentPanel,shell};
});
