/* Phase 3.3: pure rendering helpers. Authorization and transitions live in SQL. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveManualQuotes=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const money=c=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(Number(c)/100);
  const ts=v=>{const d=new Date(v);return v&&Number.isFinite(d.getTime())?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(d):'—'};
  const labels={requested:'À traiter',offered:'Offre disponible',accepted:'Intérêt confirmé',declined:'Offre refusée',withdrawn:'Demande retirée',rejected:'Clôturée par iDrive',expired:'Offre expirée'};
  function parseAmount(v){
    const t=String(v??'').trim().replace(',','.');
    if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(t))return null;
    const [whole,fraction='']=t.split('.'), cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
    return cents>=100&&cents<=100000000?cents:null;
  }
  function displayStatus(q,today,now=Date.now()){
    return q.status==='offered'&&(!(Date.parse(q.expires_at)>now)||q.start_date<today)?'expired':q.status;
  }
  function actionCount(rows,admin,today,now=Date.now()){
    return rows.filter(q=>displayStatus(q,today,now)===(admin?'requested':'offered')).length;
  }
  function action(q,verb,label,primary=false){
    return '<button class="'+(primary?'primary grad':'ghost')+' clickable" data-action="manualRespond" data-id="'+esc(q.id)+'" data-verb="'+verb+'">'+label+'</button>';
  }
  function requestForm(v,{today,start,end,error,attempt}){
    if(!v||!v.is_active||!v.on_request)return '<div class="glass bookCard"><h2>Prestation indisponible</h2><button class="ghost clickable" data-go="fleet">Retour à la flotte</button></div>';
    if(error)return '<div class="glass bookCard"><h2>Demandes de devis indisponibles</h2><p>'+esc(error)+'</p><button class="ghost clickable" data-action="refresh">Réessayer</button></div>';
    const frozen=!!attempt;
    return `<div class="glass bookCard manual-request"><h2>Demander un devis personnalisé</h2><h3>${esc(v.brand)} ${esc(v.model)}</h3><p>${esc(v.city)} · L’administration vous répondra dans Mes devis. Aucun créneau n’est bloqué et aucun paiement n’est demandé.</p>
      <form class="connectedForm" id="manualRequestForm"><div class="formGrid"><div class="field"><label for="mqStart">Départ souhaité</label><input id="mqStart" type="date" name="start" min="${esc(today)}" required value="${esc(attempt?.start||start)}" ${frozen?'disabled':''}></div>
      <div class="field"><label for="mqEnd">Retour souhaité</label><input id="mqEnd" type="date" name="end" min="${esc(today)}" required value="${esc(attempt?.end||end)}" ${frozen?'disabled':''}></div></div>
      <div class="field"><label for="mqDetails">Précisions sur la prestation (facultatif)</label><textarea id="mqDetails" name="details" maxlength="500" rows="4" placeholder="Ex. durée de l’événement, prestation souhaitée" ${frozen?'disabled':''}>${esc(attempt?.details||'')}</textarea><small>Ne joignez aucun document d’identité, numéro de carte ni donnée sensible.</small></div>
      ${frozen?'<p role="status">Une demande a peut-être déjà été enregistrée. Réessayez exactement la même demande pour éviter un doublon.</p>':''}
      <div class="bookNav"><button type="button" class="ghost clickable" data-go="quotes">Mes devis</button><button type="submit" class="primary grad clickable">${frozen?'Réessayer la même demande':'Envoyer la demande'}</button></div></form></div>`;
  }
  function row(q,admin,today,now){
    const status=displayStatus(q,today,now);
    const offer=q.total_cents!==null&&q.total_cents!==undefined;
    const actions=admin?(['requested','offered'].includes(q.status)?action(q,'rejected','Clôturer la demande'):''):
      status==='requested'?action(q,'withdrawn','Retirer ma demande'):status==='offered'?action(q,'accepted','Confirmer mon intérêt',true)+action(q,'declined','Refuser'):status==='expired'?action(q,'declined','Clôturer'):'';
    const form=admin&&status==='requested'&&q.start_date>=today?`<form class="connectedForm manual-offer" id="manualOfferForm-${esc(q.id)}" data-quote-id="${esc(q.id)}"><div class="formGrid"><div class="field"><label for="amount-${esc(q.id)}">Montant total (€)</label><input id="amount-${esc(q.id)}" name="amount" type="text" inputmode="decimal" placeholder="ex. 450,00" required maxlength="12"></div><div class="field"><label for="offer-${esc(q.id)}">Détail de la prestation</label><textarea id="offer-${esc(q.id)}" name="details" maxlength="500" rows="2"></textarea></div></div><p class="reservationMeta">Offre indicative valable jusqu’à 7 jours et jusqu’au jour de départ. Pas de réservation automatique.</p><button type="submit" class="primary grad clickable">Envoyer la proposition</button></form>`:'';
    return `<article class="glass manual-card"><div class="manual-cardhead"><div><h3>${esc(q.vehicle_label)}</h3><p>${esc(q.city)} · ${esc(q.start_date)} → ${esc(q.end_date)}</p><small>${admin?esc(q.customer?.display_name||'Client')+' · ':''}Réf. ${esc(q.id)}</small></div><span class="statusPill ${status==='accepted'?'ok':['declined','rejected','withdrawn','expired'].includes(status)?'cancel':'pend'}">${esc(labels[status]||'Inconnu')}</span></div>
      ${q.details?'<p class="manual-note"><strong>Demande :</strong> '+esc(q.details)+'</p>':''}
      <div class="manual-history"><small>Demande reçue le ${esc(ts(q.created_at))}</small>${offer?`<small>Offre envoyée le ${esc(ts(q.offered_at))}</small><strong class="manual-total">${money(q.total_cents)}</strong><small>Validité : ${esc(ts(q.expires_at))}, et dates demandées</small>${q.offer_details?'<p class="manual-note">'+esc(q.offer_details)+'</p>':''}`:''}${q.resolved_at?'<small>Réponse le '+esc(ts(q.resolved_at))+'</small>':''}</div>
      ${form}<div class="connectedResActions">${actions}${offer?'<button class="ghost clickable" data-go="quoteDocument" data-id="'+esc(q.id)+'">Voir le récapitulatif</button>':''}</div>
      ${status==='accepted'?'<p class="reservationMeta">Votre intérêt est enregistré. La prestation doit encore être confirmée par iDrive. Aucun contrat, aucun paiement, aucun blocage de dates.</p>':''}</article>`;
  }
  function list(rows,{admin=false,today,now=Date.now(),error='',filter=''}){
    const count=actionCount(rows,admin,today,now), sorted=[...rows].filter(q=>!filter||displayStatus(q,today,now)===filter).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
    return `<div class="sectionHead"><div><h2>${admin?'Demandes de devis':'Mes devis'}</h2><p>${admin?'Traitez les demandes de prestations sur mesure.':'Retrouvez les propositions d’iDrive et leur état.'}</p></div>${admin?'':'<button class="primary grad clickable" data-go="fleet">Explorer la flotte</button>'}</div>
      ${error?`<div class="glass bookCard"><p role="status">${esc(error)}</p><button class="ghost clickable" data-action="refresh">Réessayer</button></div>`:`<div class="glass manual-summary"><div><strong>${count}</strong><span>${admin?'demande(s) à traiter':'nouvelle(s) offre(s) à consulter'}</span></div><div><strong>${rows.length}</strong><span>devis au total</span></div></div>
      <form id="manualFilter" class="glass reservationFilters"><div class="field"><label for="mqStatus">Statut</label><select id="mqStatus" name="status"><option value="">Tous les statuts</option>${Object.entries(labels).map(([v,l])=>`<option value="${v}" ${filter===v?'selected':''}>${l}</option>`).join('')}</select></div><button class="primary clickable" type="submit">Filtrer</button></form>
      <div class="connectedList">${sorted.length?sorted.map(q=>row(q,admin,today,now)).join(''):'<p>Aucune demande pour ces critères.</p>'}</div>`}`;
  }
  function documentView(kind,data,{today='',admin=false}={}){
    if(!data)return '<div class="glass bookCard"><h2>Document indisponible</h2><p>Le document ne correspond pas à un enregistrement accessible.</p></div>';
    const quote=kind==='quote', title=quote?'Récapitulatif de proposition':'Récapitulatif de réservation',label=quote?data.vehicle_label:`${data.vehicle?.brand||'Véhicule'} ${data.vehicle?.model||''}`;
    const status=quote?labels[displayStatus(data,today)]:({pending:'En attente',confirmed:'Confirmée',cancelled:'Annulée'})[data.status];
    const fields=[['Référence',data.id],['Véhicule',label],['Ville',quote?data.city:data.vehicle?.city],['Période',data.start_date+' → '+data.end_date],['Statut',status||'Inconnu'],['Enregistré le',ts(data.created_at)],['Montant enregistré',money(data.total_cents)]];
    if(quote)fields.push(['Offre valable jusqu’au',ts(data.expires_at)]);
    return `<div class="sectionHead document-toolbar"><button class="ghost clickable" data-go="${quote?'quotes':admin?'reservations':'client'}">← Retour</button><button class="primary grad clickable" data-action="printDocument">Imprimer / enregistrer en PDF</button></div>
      <article class="glass printDocument"><header><span>DRIVE/RENT · iDrive</span><h2>${title}</h2><p>Document informatif · ni facture, ni contrat, ni justificatif de paiement</p></header>
      <dl>${fields.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v||'—')+'</dd></div>').join('')}</dl>
      ${quote&&data.offer_details?'<h3>Détail de la proposition</h3><p class="manual-note">'+esc(data.offer_details)+'</p>':''}
      <p>${quote?'Cette proposition ne réserve pas de véhicule ; elle doit être confirmée par iDrive.':'Le statut affiché est celui de la demande au moment de la consultation.'} Aucun paiement n’est attesté par ce document.</p></article>`;
  }
  return {parseAmount,displayStatus,actionCount,labels,requestForm,list,documentView};
});
