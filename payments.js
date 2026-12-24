/* Sandbox payment UI: status is received from the protected payment ledger only. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DrivePayments=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const money=c=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(Number(c)/100);
  const ts=v=>{const d=new Date(v);return v&&Number.isFinite(d.getTime())?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(d):'—'};
  function safeCheckout(v){try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='checkout.stripe.com'&&!u.port&&!u.username&&!u.password&&u.pathname.startsWith('/c/pay/cs_test_')?u.href:null}catch{return null}}
  function eligible(r,p,today,now=Date.now()){
    return !!r&&r.status==='confirmed'&&r.start_date>=today&&(!p||(p.status==='open'&&Date.parse(p.expires_at)>now)||(p.status==='creating'&&now-Date.parse(p.created_at)<=600000&&Date.parse(p.expires_at)>now));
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
    const map=new Map(rows.map(p=>[p.reservation_id,p])),m=metrics(rows);
    const list=reservations.filter(r=>r.status==='confirmed'||map.has(r.id));
    return `<div class="sectionHead"><div><h2>${admin?'Suivi des paiements de test':'Mes paiements de test'}</h2><p>Stripe sandbox · aucune somme réelle n’est encaissée.</p></div><button class="ghost clickable" data-action="refresh">Actualiser les statuts</button></div>
      <section class="glass payment-notice"><strong>${enabled?'Mode test uniquement':'Paiement test non activé'}</strong><p>${enabled?'Utilisez uniquement les cartes de test Stripe. Le retour de Stripe ne constitue pas un reçu : seul le statut confirmé par webhook est enregistré.':'L’ouverture des sessions de paiement sera disponible après configuration du serveur et activation explicite de la recette.'}</p></section>
      ${error?'<div class="glass bookCard"><p role="status">'+esc(error)+'</p><button class="ghost clickable" data-action="refresh">Réessayer</button></div>':`
      <div class="glass manual-summary payment-summary"><div><strong>${money(m.total)}</strong><span>Montant de test confirmé · pas de chiffre d’affaires</span></div><div><strong>${m.count}</strong><span>paiement(s) test confirmé(s)</span></div><div><strong>${m.pending}</strong><span>session(s) non finalisée(s)</span></div></div>
      <div class="connectedList">${list.length?list.map(r=>{
        const p=map.get(r.id),[label,tone]=status(p,now);
        const canPay=!admin&&enabled&&eligible(r,p,today,now);
        return `<article class="glass manual-card payment-card"><div class="manual-cardhead"><div><h3>${esc(r.vehicle?.brand||'Véhicule')} ${esc(r.vehicle?.model||'')}</h3><p>${esc(r.start_date)} → ${esc(r.end_date)} · ${esc(r.vehicle?.city||'')}</p><small>${admin?esc(r.customer?.display_name||'Client')+' · ':''}Réf. ${esc(r.id)}</small></div><span class="statusPill ${tone}">${label}</span></div><div class="payment-amounts"><div><small>Montant de la réservation</small><strong>${money(r.total_cents)}</strong></div>${p?`<div><small>Montant test · ${p.percentage===100?'total':esc(p.percentage)+' %'}</small><strong>${money(p.amount_cents)}</strong></div>`:''}</div>${p?.paid_at?'<p>Confirmation du paiement de test : '+esc(ts(p.paid_at))+'</p>':''}${p&&r.status==='cancelled'?'<p class="payment-warning">Réservation annulée : vérifier l’état de la session et, si nécessaire, traiter le remboursement de test dans Stripe. Aucun remboursement automatique.</p>':''}
        ${p?.status==='expired'?'<p>Cette première version ne crée pas une nouvelle session après expiration. Contactez l’administration pour la recette.</p>':''}
        ${canPay?`<button class="primary grad clickable" data-action="testCheckout" data-id="${esc(r.id)}">${p?'Reprendre le paiement test':'Ouvrir Stripe Checkout (test)'}</button>`:''}</article>`;
      }).join(''):'<p>Aucune réservation confirmée ou paiement test à afficher.</p>'}</div>`}`;
  }
  return {safeCheckout,eligible,metrics,list};
});
