/* Sandbox payment UI: status is received from the protected payment ledger only. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DrivePayments=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const money=c=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(Number(c)/100);
  const ts=v=>{const d=new Date(v);return v&&Number.isFinite(d.getTime())?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(d):'—'};
  function safeCheckout(v){try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='checkout.stripe.com'&&!u.port&&!u.username&&!u.password&&/^\/c\/pay\/cs_test_[A-Za-z0-9]+$/.test(u.pathname)?u.href:null}catch{return null}}
  function cents(v){
    const n=typeof v==='string'&&/^\d+$/.test(v)?Number(v):v;
    return Number.isSafeInteger(n)&&n>0?n:null;
  }
  function depositBreakdown(value){
    const total=cents(value);
    if(total===null||!Number.isSafeInteger(total*30+50))return null;
    const deposit=Math.floor((total*30+50)/100);
    return {total,deposit,balance:total-deposit};
  }
  function matchingDeposit(r,p){
    const b=depositBreakdown(r?.total_cents);
    if(!b)return null;
    if(p&&(p.percentage!==30||cents(p.reservation_total_cents)!==b.total||cents(p.amount_cents)!==b.deposit))return null;
    return b;
  }
  function eligible(r,p,today,now=Date.now()){
    const b=matchingDeposit(r,p);
    return !!b&&b.deposit>=50&&b.deposit<=99999999&&r.status==='confirmed'&&r.start_date>=today&&(!p||(p.status==='open'&&Date.parse(p.expires_at)>now)||(p.status==='creating'&&now-Date.parse(p.created_at)<=600000&&Date.parse(p.expires_at)>now));
  }
  function metrics(rows){return {count:rows.filter(p=>p.status==='paid').length,total:rows.filter(p=>p.status==='paid').reduce((n,p)=>n+Number(p.amount_cents||0),0),pending:rows.filter(p=>['creating','open'].includes(p.status)).length}}
  function status(p,now){
    if(!p)return ['Non initié','pend'];
    if(p.status==='paid')return ['Paiement test confirmé','ok'];
    if(p.status==='expired'||p.status==='open'&&Date.parse(p.expires_at)<=now)return ['Session expirée','cancel'];
    if(p.status==='creating'&&now-Date.parse(p.created_at)>600000)return ['Vérification requise','pend'];
    return [p.status==='open'?'Session test ouverte':'Initialisation à vérifier','pend'];
  }
  function list(reservations,rows,{admin=false,enabled=false,error='',today,now=Date.now()}){
    const map=new Map((error?[]:rows).map(p=>[p.reservation_id,p])),m=metrics(rows);
    const list=reservations.filter(r=>r.status==='confirmed'||map.has(r.id));
    return `<div class="sectionHead"><div><h2>${admin?'Suivi des paiements de test':'Mes paiements de test'}</h2><p>Stripe sandbox · aucune somme réelle n’est encaissée.</p></div><button class="ghost clickable" data-action="refresh">Actualiser les statuts</button></div>
      <section class="glass payment-notice"><strong>${enabled?'Mode test uniquement':'Paiement test non activé'}</strong><p>${enabled?'Utilisez uniquement les cartes de test Stripe. Le retour de Stripe ne constitue pas un reçu : seul le statut confirmé par webhook est enregistré.':'L’ouverture des sessions de paiement sera disponible après configuration du serveur et activation explicite de la recette.'}</p><p><strong>Acompte de 30 %</strong> · solde de 70 % après acompte (non prélevé par ce module).</p></section>
      ${error?'<div class="glass bookCard"><p role="status">'+esc(error)+'</p><button class="ghost clickable" data-action="refresh">Réessayer</button></div>':''}
      ${error?'':`<div class="glass manual-summary payment-summary"><div><strong>${money(m.total)}</strong><span>Montant de test confirmé · pas de chiffre d’affaires</span></div><div><strong>${m.count}</strong><span>paiement(s) test confirmé(s)</span></div><div><strong>${m.pending}</strong><span>session(s) non finalisée(s)</span></div></div>`}
      <div class="connectedList">${list.length?list.map(r=>{
        const p=map.get(r.id),b=matchingDeposit(r,p),[label,tone]=error?['Suivi indisponible','pend']:b?status(p,now):['Montant à vérifier','pend'];
        const canPay=!admin&&enabled&&!error&&eligible(r,p,today,now);
        return `<article class="glass manual-card payment-card"><div class="manual-cardhead"><div><h3>${esc(r.vehicle?.brand||'Véhicule')} ${esc(r.vehicle?.model||'')}</h3><p>${esc(r.start_date)} → ${esc(r.end_date)} · ${esc(r.vehicle?.city||'')}</p><small>${admin?esc(r.customer?.display_name||'Client')+' · ':''}Réf. ${esc(r.id)}</small></div><span class="statusPill ${tone}">${label}</span></div>${b?`<div class="payment-amounts"><div><small>Total de la réservation</small><strong>${money(b.total)}</strong></div><div><small>${p?.status==='paid'?'Acompte test confirmé (30 %)':'Acompte prévu (30 %)'}</small><strong>${money(b.deposit)}</strong></div><div><small>Solde après acompte (70 %)</small><strong>${money(b.balance)}</strong></div></div>`:'<p class="payment-warning">Le montant de l’acompte doit être vérifié avant toute session de test.</p>'}${p?.paid_at?'<p>Confirmation du paiement de test : '+esc(ts(p.paid_at))+'</p>':''}${p&&r.status==='cancelled'?'<p class="payment-warning">Réservation annulée : vérifier l’état de la session et, si nécessaire, traiter le remboursement de test dans Stripe. Aucun remboursement automatique.</p>':''}
        ${p?.status==='expired'?'<p>Cette première version ne crée pas une nouvelle session après expiration. Contactez l’administration pour la recette.</p>':''}
        ${canPay?`<button class="primary grad clickable" data-action="testCheckout" data-id="${esc(r.id)}">${p?'Reprendre le paiement test':'Payer l’acompte de 30 % (test)'}</button>`:''}</article>`;
      }).join(''):'<p>Aucune réservation confirmée ou paiement test à afficher.</p>'}</div>`;
  }
  return {safeCheckout,depositBreakdown,eligible,metrics,list};
});
