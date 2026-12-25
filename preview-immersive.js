/* Isolated design preview: no Supabase, no credentials, no writes. */
(function(){
 'use strict';
 function today(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}
 const guest=DriveExperience.guestController({rows:DriveExperience.reference(DriveFleet),photo:DriveMedia.photo,credit:DriveMedia.credit,today,addDays:DriveCore.addDays,onLogin:()=>{
   guest.start();
   const dialog=document.createElement('dialog');dialog.className='x-lightbox';dialog.setAttribute('aria-label','Aperçu de design');dialog.innerHTML='<button type="button" class="x-lightbox-close" aria-label="Fermer">✕</button><h2>Aperçu de design</h2><p style="color:#e1e4eb">Cet aperçu n’est pas connecté à Supabase. Vous pouvez explorer, comparer les modèles et simuler les dates, sans créer de compte ni envoyer de réservation.</p>';document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 }});
 window.addEventListener('hashchange',()=>guest.start());
 guest.start();
})();
