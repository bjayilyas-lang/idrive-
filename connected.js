/* Connected workspace: exclusively Supabase data; shared V5 design and rules. */
(function(root){
  'use strict';
  function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])}
  const money=cents=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(Number(cents)/100);
  const statuses={pending:'En attente',confirmed:'Confirmée',cancelled:'Annulée'};
  const optionLabels={optInsurance:'Assurance sérénité',optDriver:'Conducteur additionnel',optSeat:'Siège enfant',optGps:'GPS et Wi-Fi'};
  const eventLabels={created:'Demande enregistrée',status_changed:'Statut modifié',snapshot:'État repris lors de la migration'};
  const actorLabels={client:'Client',admin:'Administration',system:'Système'};
  function reservationFilter(rows,filter={},admin=false){
    const search=String(filter.query||'').trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
    return rows.filter(r=>{
      if(filter.status&&r.status!==filter.status)return false;
      const hay=[r.id,r.vehicle?.brand,r.vehicle?.model,r.vehicle?.city,r.start_date,r.end_date,admin?r.customer?.display_name:''].join(' ').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
      return !search||hay.includes(search);
    }).sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||String(a.id).localeCompare(String(b.id)));
  }
  function formatTimestamp(value){
    const date=new Date(value);
    return value&&Number.isFinite(date.getTime())?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(date):'Date indisponible';
  }

  function parisToday(now=new Date()){
    const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
    return p.year+'-'+p.month+'-'+p.day;
  }
  function safeColor(value){return /^#[0-9a-f]{6}$/i.test(value)?value:'#7c8189'}
  function reservationResult(result){return Array.isArray(result)?result[0]:result}
  // Photo belongs to the individual model/colour record. Missing images stay explicitly missing.
  function carArt(car){return root.DriveMedia.photo(car)}
  function priceText(v){return v.on_request?'Sur devis':money(v.daily_rate_cents)+' / jour'}
  function startConnectedIDrive(api){
    const $=s=>document.querySelector(s),core=root.DriveCore,backend=root.DriveBackend,manual=root.DriveManualQuotes,payments=root.DrivePayments,C=root.DriveClient,X=root.DriveExperience;
    const empty=()=>({vehicles:[],reservations:[],favorites:[]});
    const match=root.DriveMatch?.create(),journey=root.DriveJourneyExperience?.create(),liveJourney=root.DriveLiveJourney?.create(),exclusive=root.DriveExclusive?.create(),command=root.DriveCommand?.create(),ng=root.DriveNext?.create(),journeySeeded=new Set();
    let initialTheme='dark';try{if(localStorage.getItem('idrive-admin-signature-theme')==='light')initialTheme='light'}catch{}
    const I=root.DriveFleetIntel,M=root.DriveFleetMap,B=root.DriveBusiness,S=root.DriveChecking;let stopFleetMap=null;
    const s={scState:S?.state(),bcState:B?.state(),bcBook:B?.empty(),bcError:'Chargement du journal…',fiTab:'overview',fiPeriod:30,fiVehicle:'',fiBin:-1,fiForm:'',fiComplete:'',fiOps:{maintenance:[],expenses:[]},fiError:'Chargement du registre…',fiAttempt:null,clientTab:'overview',clientTripFilter:'all',studioTheme:initialTheme,studioChartDay:'',reservationView:'list',planningDay:parisToday(),planningStatus:'',planningVehicle:'',fleetAdminState:'',fleetAdminBrand:'',me:null,data:empty(),route:'home',routeId:'',authMode:'login',authNotice:'',authBusy:false,notice:'',busy:false,
      filter:{query:'',city:'',start:parisToday(),end:core.addDays(parisToday(),3),onlyAvailable:false,favorites:false},
      availability:null,compare:[],draft:null,week:parisToday(),editVehicle:null,generation:0,recovery:false,reservationFilter:{query:'',status:''},reservationDetail:null,studioVehicle:'',studioPeriod:7,manualQuotes:[],manualError:'Chargement des devis…',manualFilter:'',manualAttempts:new Map(),testPayments:[],paymentError:'Chargement des paiements…'};
    const studioAnimatedCounts=new Map();
    let guest=null,guestIntent=null,filterSeq=0,lastSync='',planningQuery='',fleetAdminQuery='';
    if(X&&root.DriveFleet)guest=X.guestController({rows:X.reference(root.DriveFleet,true),photo:carArt,credit:root.DriveMedia.credit,today:parisToday,addDays:core.addDays,onLogin:intent=>{guestIntent=intent;s.authMode='login';history.replaceState(null,'','#login');renderAuth()}});
    function openGuest(){if(!guest||s.recovery)return false;const route=(location.hash||'#home').slice(1).split('/')[0]||'home';if(!['home','fleet','vehicle','compare',...(match?['match']:[]),...(journey?['journeyExperience']:[]),...(ng?root.DriveNext.publicRoutes:[])].includes(route)){history.replaceState(null,'','#login');return false}guest.start();return true}
    const studioRoutes=['admin','reservations','planning','fleetAdmin','fleetIntel','fleetLive','business','smartChecking',...(exclusive?['exclusiveAdmin']:[]),...(command?['commandCenter']:[]),...(ng?root.DriveNext.adminRoutes:[]),'quotes','quoteDocument','reservationDocument','payments'];
    const getCar=id=>s.data.vehicles.find(v=>v.id===id);
    function selectedStudioCar(){
      const ordered=[...s.data.vehicles].sort((a,b)=>Number(b.is_active)-Number(a.is_active)||String(a.brand+' '+a.model).localeCompare(b.brand+' '+b.model,'fr'));
      return getCar(s.studioVehicle)||ordered.find(v=>v.is_active&&v.image_url&&/^https:\/\/breizhcarlocation\.fr\/v-07(?:\.html)?\/?$/i.test(v.source_url||''))||ordered.find(v=>v.is_active&&v.image_url)||ordered[0];
    }
    const activeCars=()=>s.data.vehicles.filter(v=>v.is_active);
    const bookableCars=()=>activeCars().filter(v=>!v.on_request);
    const isAdmin=()=>s.me?.role==='admin';
    const ownRows=()=>s.me?.role==='client'?s.data.reservations.filter(r=>r.customer_id===s.me.id):[];
    const ownQuotes=()=>s.me?.role==='client'?s.manualQuotes.filter(q=>q.customer_id===s.me.id):[];
    const ownLedger=()=>s.me?.role==='client'?s.testPayments.filter(p=>ownRows().some(r=>r.id===p.reservation_id)&&p.customer_id===s.me.id):[];
    const clientTrip=id=>ownRows().find(r=>r.id===id);
    const routeAllowed=route=>s.me&&(isAdmin()?['home','fleet','vehicle','compare',...(match?['match']:[]),...(journey?['journeyExperience']:[]),...(ng?[...root.DriveNext.publicRoutes,...root.DriveNext.adminRoutes]:[]),'admin','reservations','planning','fleetAdmin','fleetIntel','fleetLive','business','smartChecking',...(exclusive?['exclusiveAdmin']:[]),...(command?['commandCenter']:[]),'quotes','quoteDocument','reservationDocument','payments'].includes(route):['home','fleet','vehicle','compare',...(match?['match']:[]),...(journey?['journeyExperience']:[]),...(ng?root.DriveNext.publicRoutes:[]),'booking','client',...(liveJourney?['liveJourney']:[]),...(exclusive?['exclusive']:[]),'quoteRequest','quotes','quoteDocument','reservationDocument','payments'].includes(route));
    const errorText=e=>e?.code==='23P01'?'Ce véhicule est déjà réservé sur ces dates. Choisissez une autre période.':
      e?.code==='42501'?'Cette opération n’est pas autorisée pour votre compte.':
      e?.code==='P3301'?'Cette proposition a changé ou n’est plus disponible. Actualisez les devis.':
      e?.code==='P3001'?'Le tarif a changé. Vérifiez le nouveau devis avant de confirmer.':
      e?.code==='PGRST202'||e?.code==='42P01'||e?.code==='PGRST205'?'Migration réservation phase 3 requise sur le projet de test.':
      e?.code==='22023'?'Les dates, options ou disponibilités ne sont plus valides. Vérifiez votre demande.':
      'L’opération n’a pas pu être confirmée. Vérifiez la connexion et réessayez.';
    function clearSession(){
      stopFleetMap?.();stopFleetMap=null;s.scState=S?.state();s.bcState=B?.state();s.bcBook=B?.empty();s.bcError='Chargement du journal…';s.fiTab='overview';s.fiPeriod=30;s.fiVehicle='';s.fiBin=-1;s.fiForm='';s.fiComplete='';s.fiOps={maintenance:[],expenses:[]};s.fiError='Chargement du registre…';s.fiAttempt=null;
      guestIntent=null;guest?.stop();ng?.stop();match?.reset();journey?.reset();liveJourney?.reset();exclusive?.reset();command?.reset();journeySeeded.clear();studioAnimatedCounts.clear();lastSync='';planningQuery='';fleetAdminQuery='';s.filter={query:'',city:'',start:parisToday(),end:core.addDays(parisToday(),3),onlyAvailable:false,favorites:false};s.studioVehicle='';s.studioPeriod=7;s.clientTab='overview';s.clientTripFilter='all';s.studioChartDay='';s.reservationView='list';s.week=parisToday();s.planningDay=s.week;s.planningStatus='';s.planningVehicle='';s.fleetAdminState='';s.fleetAdminBrand='';s.manualQuotes=[];s.manualError='Chargement des devis…';s.manualFilter='';s.manualAttempts.clear();s.testPayments=[];s.paymentError='Chargement des paiements…';s.generation++;s.me=null;s.data=empty();s.compare=[];s.draft=null;s.availability=null;s.editVehicle=null;s.notice='';s.busy=false;s.reservationFilter={query:'',status:''};s.reservationDetail=null;
      $('#app').innerHTML='';$('#chatPanel').innerHTML='';
    }
    function toast(message){s.notice=message;const el=$('#connectedNotice');if(el)el.textContent=message}
    function authNotice(message){s.authNotice=message;const el=$('#authNotice');if(el)el.textContent=message}
    function currentRoute(){
      const [route,id]=(location.hash||'').slice(1).split('/');
      return {route:route==='overview'?'admin':route==='live'&&isAdmin()?'fleetLive':route==='analytics'&&isAdmin()?'fleetIntel':route|| (isAdmin()?'admin':'home'),id:id||''};
    }
    function navigate(route,id=''){
      if(!routeAllowed(route))return;
      const hash='#'+route+(id?'/'+encodeURIComponent(id):'');
      if(location.hash===hash)render();
      else location.hash=hash;
    }
    async function refresh({clearOnError=true}={}){
      const token=++s.generation;let verified=false;
      try{
        const me=await api.identity();
        if(token!==s.generation||s.recovery)return;
        if(!me){const intent=guestIntent;clearSession();guestIntent=intent;if(location.hash!=='#login'&&openGuest())return;renderAuth();return}
        if(s.me&&(s.me.id!==me.id||s.me.role!==me.role)){clearSession();return refresh()}
        verified=true;
        const values=await api.data();
        let quotes=[],quoteError='';
        try{quotes=await api.manualQuotes();if(!Array.isArray(quotes))throw Error('invalid quotes')}
        catch(e){quotes=[];quoteError=['42P01','PGRST205','PGRST202'].includes(e?.code)?'La migration Supabase phase 3.3 doit encore être activée.':'Devis temporairement indisponibles. Actualisez pour réessayer.'}
        let ops={maintenance:[],expenses:[]},opsError='';
        if(me.role==='admin'&&I){try{ops=await api.fleetOperations();if(!Array.isArray(ops.maintenance)||!Array.isArray(ops.expenses))throw Error('invalid fleet operations')}catch(e){ops={maintenance:[],expenses:[]};opsError=['42P01','PGRST205','PGRST202'].includes(e?.code)?'Migration Flotte intelligente à appliquer sur Supabase.':'Registre entretien / dépenses indisponible.'}}
        let businessBook=B?.empty(),businessError='';
        if(me.role==='admin'&&B){try{businessBook=await api.businessOperations();if(!['entries','invoices','goals'].every(k=>Array.isArray(businessBook[k])))throw Error('invalid business register')}catch(e){businessBook=B.empty();businessError=['42P01','PGRST205','PGRST202'].includes(e?.code)?'Migration Business Center à appliquer sur Supabase.':'Journal financier temporairement indisponible.'}}
        let paymentRows=[],paymentError='';
        try{paymentRows=await api.testPayments();if(!Array.isArray(paymentRows))throw Error('invalid payments')}
        catch(e){paymentRows=[];paymentError=['42P01','PGRST205','PGRST202'].includes(e?.code)?'La migration des paiements de test doit encore être activée.':'Suivi des paiements temporairement indisponible.'}
        if(token!==s.generation||s.recovery)return;
        const wasFiltered=s.availability!==null||s.filter.onlyAvailable;
        let availability=null;
        if(wasFiltered){try{availability=new Set(await api.availability(s.filter.start,s.filter.end,s.filter.city))}catch{s.notice='Disponibilité à revérifier.'}}
        if(token!==s.generation||s.recovery)return;
        guest?.stop();s.me=me;s.data=values;lastSync=new Date().toISOString();if(guestIntent){const intent=guestIntent;guestIntent=null;const car=values.vehicles.find(v=>v.id===intent.id&&v.is_active);if(me.role==='client'&&car){s.filter.start=intent.start;s.filter.end=intent.end;history.replaceState(null,'','#'+(car.on_request?'quoteRequest':'booking')+'/'+car.id)}else history.replaceState(null,'',me.role==='admin'?'#admin':'#fleet')}else if(location.hash==='#login')history.replaceState(null,'',me.role==='admin'?'#admin':'#home');s.bcBook=businessBook;s.bcError=businessError;if(s.bcState?.attempt&&!businessError){const a=s.bcState.attempt;const found=a.mode==='cash'?businessBook.entries.some(r=>r.id===a.payload.id):a.mode==='invoice'?businessBook.invoices.some(r=>r.id===a.payload.id):businessBook.goals.some(r=>r.request_id===a.payload.id);if(found){s.bcState.attempt=null;s.bcState.form='';s.bcState.formValues=null;s.bcState.message='Écriture précédente retrouvée dans le registre.'}}s.fiOps=ops;s.fiError=opsError;if(s.fiAttempt&&!opsError){const a=s.fiAttempt,rows=a.mode==='expense'?ops.expenses:ops.maintenance;if(rows.some(r=>r.id===a.payload.id&&(a.mode!=='complete'||r.completed_on===a.payload.completed_on&&r.odometer_km===a.payload.odometer_km)))s.fiAttempt=null;}s.manualQuotes=quotes;s.manualError=quoteError;s.testPayments=paymentRows;s.paymentError=paymentError;s.availability=availability;s.reservationDetail=null;s.compare=s.compare.filter(id=>getCar(id));render();
      }catch(e){
        if(token!==s.generation)return;
        if(clearOnError||!verified||!s.me){clearSession();s.authNotice='Connexion ou profil indisponible. Réessayez ; aucun accès démo n’est ouvert.';renderAuth()}
        else toast(errorText(e));
      }
    }
    function renderAuth(){
      stopFleetMap?.();stopFleetMap=null;command?.stop();
      $('#loader').classList.add('hide');$('#loginGate').classList.remove('hide');$('#app').innerHTML='';
      const signUp=s.authMode==='signup',reset=s.authMode==='reset',recovery=s.recovery;const demoClient=api.preview===true&&api.demoClientTest===true;
      $('#loginGate').innerHTML=`<div class="loginCard">
      <div class="loginTop"><div class="loginBrandmark"><span></span></div><div class="loginBrandTxt">DRIVE<span style="color:var(--orange)">/</span>RENT</div></div>
      <h2 style="margin-bottom:14px">${recovery?'Nouveau mot de passe':reset?'Mot de passe oublié':signUp?'Créer un compte':'Connexion'}</h2>
      ${demoClient?'<p class="formError">COMPTE PUBLIC DE DÉMONSTRATION · aucun paiement réel.<br>Email : client-test@example.invalid<br>Mot de passe : iDriveDemo2026!</p>':''}
      <form id="connectedAuth">
      ${signUp&&!recovery?'<div class="loginField"><label for="authName">Nom affiché</label><input id="authName" name="name" maxlength="80" autocomplete="name" required></div>':''}
      ${!recovery?'<div class="loginField"><label for="authEmail">Email</label><input id="authEmail" name="email" type="email" autocomplete="email" required></div>':''}
      ${!reset||recovery?`<div class="loginField"><label for="authPassword">Mot de passe</label><input id="authPassword" name="password" type="password" autocomplete="${signUp||recovery?'new-password':'current-password'}" ${signUp||recovery?'minlength="12"':''} required></div>`:''}
      <p class="formError" id="authNotice" role="status">${esc(s.authNotice)}</p>
      <button class="loginSubmit clickable" type="submit" ${s.authBusy?'disabled':''}>${s.authBusy?'Veuillez patienter…':recovery?'Mettre à jour':reset?'Envoyer le lien':signUp?'Créer mon compte':'Se connecter'}</button>
      </form>
      ${recovery||demoClient?'':`<div class="loginFoot"><button class="clickable" data-auth="${signUp||reset?'login':'signup'}">${signUp||reset?'Retour à la connexion':'Créer un compte'}</button>
      ${!reset&&!signUp?'<button class="clickable" data-auth="reset">Mot de passe oublié ?</button>':''}</div>`}
      <div class="loginFoot"><button class="ghost clickable" data-action="refresh">Rétablir la session</button>${guest&&!recovery?'<button class="ghost clickable" data-action="browseGuest">Continuer sans compte</button>':''}</div></div>`;
    }
    async function submitAuth(form){
      if(s.authBusy)return;
      s.authBusy=true;const values=new FormData(form),email=String(values.get('email')||'').trim(),password=String(values.get('password')||''),name=String(values.get('name')||'').trim();
      const redirect=location.origin+location.pathname;
      const submit=form.querySelector('button[type=submit]');submit.disabled=true;
      try{
        if(s.recovery){
          await api.updatePassword(password);s.recovery=false;s.authMode='login';s.authNotice='Mot de passe mis à jour.';await refresh();
        }else if(s.authMode==='reset'){
          await api.resetPassword(email,redirect);s.authNotice='Si un compte existe, un lien de réinitialisation a été envoyé.';renderAuth();
        }else if(s.authMode==='signup'){
          if(!name||password.length<12)throw new Error('invalid signup');
          await api.signUp(email,password,name,redirect);s.authMode='login';s.authNotice='Consultez votre messagerie pour vérifier votre adresse avant de vous connecter.';renderAuth();
        }else{
          await api.signIn(email,password);s.authNotice='';await refresh();
        }
      }catch{authNotice('Action impossible. Vérifiez les informations, la confirmation email et la connexion.')}
      finally{s.authBusy=false;if(submit.isConnected)submit.disabled=false;const current=$('#connectedAuth button[type=submit]');if(current){current.disabled=false;current.textContent=s.recovery?'Mettre à jour':s.authMode==='reset'?'Envoyer le lien':s.authMode==='signup'?'Créer mon compte':'Se connecter'}}
    }
    function nav(){
      const items=isAdmin()?[['home','Accueil'],['fleet','Flotte'],...(match?[['match','Match']]:[]),...(journey?[['journeyExperience','Experience']]:[]),...(ng?[['innovation','Services']]:[]),['compare','Comparer'],['admin','Admin'],['planning','Planning'],['fleetAdmin','Gestion flotte']]:
        [['home','Accueil'],['fleet','Flotte'],...(match?[['match','Match']]:[]),...(journey?[['journeyExperience','Experience']]:[]),...(ng?[['innovation','Services']]:[]),['compare','Comparer'+(s.compare.length?' ('+s.compare.length+')':'')],['client','Mon espace'],...(liveJourney?[['liveJourney','Live Journey']]:[]),...(exclusive?[['exclusive','Exclusif']]:[]),['quotes','Mes devis'],['payments','Paiements test']];
      return `<header class="topbar ps-nav${!isAdmin()&&liveJourney?' lj-client-topbar':''}${!isAdmin()&&exclusive?' ex-client-topbar':''}"><a href="#${isAdmin()?'admin':'home'}" class="brand clickable"><span class="brandmark ps-mark" aria-hidden="true">iD<span>·</span></span><span class="iu-wordmark">iDrive</span></a>
      <nav class="nav">${items.map(([r,label])=>`<button class="clickable ${s.route===r?'active':''}" data-go="${r}" ${s.route===r?'aria-current="page"':''}>${label}</button>`).join('')}</nav>
      <div class="actions">${X?X.themeButton():''}<button class="ghost clickable" data-action="refresh">Actualiser</button><button class="ghost clickable" data-action="logout">Déconnexion</button>
      <button class="ghost clickable" id="connectedMenu" data-action="menu" aria-label="Menu" aria-expanded="false" aria-controls="connectedMobile">☰</button></div></header>
      <div id="connectedMobile" class="connectedMobile" hidden>${items.map(([r,label])=>`<button class="ghost clickable" data-go="${r}">${label}</button>`).join('')}<button class="ghost clickable" data-action="logout">Déconnexion</button></div>`;
    }
    function shell(content){
      if(isAdmin()&&studioRoutes.includes(s.route))return root.DriveAdmin.shell(content,{route:s.route,name:s.me.name,notice:s.notice,theme:s.studioTheme,preview:api.preview===true,lastSync:lastSync?formatTimestamp(lastSync):''});
      const premiumRoute=['home','fleet','vehicle','compare','booking','quoteRequest','match','journeyExperience',...(ng?root.DriveNext.publicRoutes:[])].includes(s.route);
      return nav()+`<main class="shell x-view${premiumRoute?' ps-shell ps-'+s.route:''}"><div class="connectedStatus"><span class="badge"><span class="dot"></span> ${api.preview===true?'Démo isolée':'Supabase'} · ${isAdmin()?'Administration':'Espace client'}</span>${lastSync?`<span class="x-sync">Actualisé à ${esc(new Intl.DateTimeFormat('fr-FR',{timeStyle:'short',timeZone:'Europe/Paris'}).format(new Date(lastSync)))}</span>`:''}<p id="connectedNotice" role="status" aria-live="polite">${esc(s.notice)}</p></div>${api.preview===true&&!isAdmin()&&s.route!=='client'?'<p class="c-global-preview">APERÇU · Données fictives, aucune connexion à Supabase ni action réelle.</p>':''}${content}${premiumRoute&&X?.signatureFooter?X.signatureFooter('connected',{match:!!match,journey:!!journey}):''}</main>${s.compare.length&&s.route!=='compare'?`<div class="x-selection"><span>${s.compare.length}/3 sélectionnés</span><button class="primary grad" data-go="compare">Comparer →</button></div>`:''}`;
    }
    function card(v){
      const liked=s.data.favorites.includes(v.id),compared=s.compare.includes(v.id),available=s.availability?.has(v.id);
      return `<div class="glass vcard"><div class="vcardTop"><span class="vcardCat">${esc(v.category)}</span><button class="favBtn clickable ${liked?'on':''}" data-favorite="${esc(v.id)}" aria-label="${liked?'Retirer des favoris':'Ajouter aux favoris'}" aria-pressed="${liked}">${liked?'♥':'♡'}</button></div>
      <button class="vcardImg clickable" data-go="vehicle" data-id="${esc(v.id)}" aria-label="Voir ${esc(v.brand+' '+v.model)}">${carArt(v)}</button>
      <div class="vcardBrand">${esc(v.brand)}</div><div class="vcardName">${esc(v.model)}</div><div class="vcardMeta"><span>${esc(v.city)}</span><span>${esc(v.fuel)}</span><span>${esc(v.seats)} places</span></div>
      <p class="connectedAvailability">${v.on_request?'Prestation sur devis':s.availability?(available?'Disponible pour la période':'Indisponible pour la période'):'Vérifiez les dates souhaitées'}</p>
      <div class="vcardFoot"><div class="vcardPrice">${v.on_request?'Sur devis':money(v.daily_rate_cents)+'<small> / jour</small>'}</div><button class="ghost clickable" data-compare="${esc(v.id)}" aria-pressed="${compared}">${compared?'✓ Comparer':'+ Comparer'}</button></div>
      ${!isAdmin()?`<button class="primary grad clickable" data-go="${v.on_request?'quoteRequest':'booking'}" data-id="${esc(v.id)}" ${!v.is_active||(!v.on_request&&s.availability&&!available)?'disabled':''} style="width:100%;margin-top:12px">${v.on_request?'Demander un devis':'Réserver'}</button>`:''}</div>`;
    }
    function fleetRows(){return X?X.filter(activeCars(),s.filter,s.availability,s.data.favorites):activeCars().filter(v=>(!s.filter.cat||v.category===s.filter.cat)&&(!s.filter.city||v.city===s.filter.city)&&(!s.filter.favorites||s.data.favorites.includes(v.id))&&(!s.filter.query||[v.brand,v.model,v.category,v.fuel].join(' ').toLowerCase().includes(s.filter.query.toLowerCase()))&&(!s.filter.onlyAvailable||s.availability?.has(v.id)))}
    const fleetMarkup=list=>list.length?list.map(card).join(''):'<div class="x-empty"><h3>Aucun véhicule correspondant</h3><p>Modifiez les critères pour afficher plus de modèles.</p><button class="ghost" data-action="fleetReset">Réinitialiser</button></div>';
    function fleetResults(){const rows=fleetRows(),grid=$('#fleetResults');if(grid)grid.innerHTML=fleetMarkup(rows);const count=$('#fleetCount');if(count)count.textContent=rows.length+' véhicule(s)'}
    function fleet(){
      const f=s.filter,cities=[...new Set(activeCars().map(v=>v.city))].sort(),list=fleetRows();
      return `<div class="x-pagehead"><div><h1>La flotte.</h1><p>Trouvez votre véhicule et vérifiez les dates souhaitées.</p></div><span class="badge" id="fleetCount" role="status">${list.length} véhicule(s)</span></div>
      ${categoryChips()}<form id="fleetFilter" class="glass x-filter">
      <div class="field"><label for="fQuery">Modèle ou catégorie</label><input id="fQuery" name="query" value="${esc(f.query)}" placeholder="Ex. Audi RS3"></div>
      <div class="field"><label for="fCity">Ville</label><select id="fCity" name="city"><option value="">Toutes</option>${cities.map(x=>`<option ${x===f.city?'selected':''}>${esc(x)}</option>`).join('')}</select></div>${X?X.selects(activeCars(),f,'f'):''}
      <div class="field"><label for="fStart">Départ</label><input id="fStart" type="date" name="start" min="${parisToday()}" value="${esc(f.start)}" required></div>
      <div class="field"><label for="fEnd">Retour</label><input id="fEnd" type="date" name="end" min="${core.addDays(parisToday(),1)}" value="${esc(f.end)}" required></div>
      <label class="connectedCheck"><input type="checkbox" name="available" ${f.onlyAvailable?'checked':''}> Disponibles uniquement</label><label class="connectedCheck"><input type="checkbox" name="favorites" ${f.favorites?'checked':''}> Mes favoris</label>
      <button class="primary grad clickable" type="submit">Vérifier les dates</button><button type="button" class="ghost" data-action="fleetReset">Réinitialiser</button></form>
      <p class="reservationMeta" id="fleetAvailability" role="status">${s.availability?'Disponibilités vérifiées pour les dates affichées.':'Disponibilités à vérifier.'}</p><div class="fleetGrid" id="fleetResults">${fleetMarkup(list)}</div>`;
    }
    function categoryChips(){
      const cats=[...new Set(activeCars().map(v=>v.category))];
      return `<div class="catChips">${['',...cats].map(c=>`<button class="clickable ${(s.filter.cat||'')===c?'active':''}" aria-pressed="${(s.filter.cat||'')===c}" data-go="fleet" data-cat="${esc(c)}">${esc(c||'Toute la flotte')}</button>`).join('')}</div>`;
    }
    function home(){
      const cars=activeCars(),priced=cars.filter(v=>!v.on_request).sort((a,b)=>b.daily_rate_cents-a.daily_rate_cents);
      const star=priced[0]||cars[0];
      const groups=[...new Set(cars.map(v=>v.category))].map(c=>{
        const list=cars.filter(v=>v.category===c),prices=list.filter(v=>!v.on_request).map(v=>Number(v.daily_rate_cents));
        return {name:c,count:list.length,photo:list[0],from:prices.length?'dès '+money(Math.min(...prices))+' / jour':'Sur devis'};
      }).slice(0,8);
      const top=priced.slice(1,7);
      if(X){const f=s.filter,search=`<form id="homeSearch" class="x-search-form"><div class="field"><label for="homeCity">Ville</label><select id="homeCity" name="city">${X.opts(cars,'city',f.city)}</select></div><div class="field"><label for="homeStart">Départ</label><input id="homeStart" type="date" name="start" min="${parisToday()}" value="${esc(f.start)}" required></div><div class="field"><label for="homeEnd">Retour</label><input id="homeEnd" type="date" name="end" min="${core.addDays(parisToday(),1)}" value="${esc(f.end)}" required></div><button type="submit" class="primary grad">Rechercher →</button></form>`;
      return X.hero(cars,{photo:carArt,action:'<button class="primary grad" data-go="fleet">Explorer la flotte</button>',secondary:`<button class="ghost" data-go="${isAdmin()?'admin':'client'}">${isAdmin()?'Administration':'Mes réservations'}</button>`,detail:v=>`<button class="x-icon" data-go="vehicle" data-id="${esc(v.id)}">Découvrir ↗</button>`,search})+X.signatureCollection(cars,card,'<button class="ghost" data-go="fleet">Toute la flotte →</button>')+((match||journey)?'<div class="ps-discovery iu-reveal">'+(match?root.DriveMatch.teaser(cars,carArt,'connected'):'')+(journey?root.DriveJourneyExperience.teaser(cars,carArt,'connected'):'')+'</div>':'')+(root.DriveV6?'<section class="v6-new-strip"><div><strong>iDrive V6 · L’automobile autrement.</strong><p>Radar, Convoy et les nouveaux services Signature.</p></div><button class="primary grad" data-go="v6">Découvrir V6 ↗</button></section>':'')+(ng?'<section class="ng-home-strip"><div><h2>iDrive Next Generation.</h2><p>Le concierge, les stories et les services de départ.</p></div><button class="primary grad" data-go="innovation">Explorer les services ↗</button></section>':'')+X.studioFeature(cars,carArt,'connected')+X.categories(cars,carArt,c=>`data-go="fleet" data-cat="${esc(c)}"`)}
      return `<section class="showHero">${star?`<div class="showPhoto">${carArt(star)}</div>`:''}<div class="showText"><span class="chip">iDrive V5</span><h1>La location auto, <em>enfin</em> intelligente</h1><p>Bonjour ${esc(s.me.name)}. ${cars.length} véhicules à découvrir, de la citadine à la supercar.</p><div class="heroBtns"><button class="primary grad clickable" data-go="fleet">Explorer la flotte</button><button class="ghost clickable" data-go="${isAdmin()?'admin':'client'}">${isAdmin()?'Administration':'Mes réservations'}</button></div></div>${star?`<button class="showTag clickable" data-go="vehicle" data-id="${esc(star.id)}"><b>${esc(star.brand)} ${esc(star.model)}</b><span>${priceText(star)} →</span></button>`:''}</section>
      ${groups.length?`<div class="sectionHead"><h2>Choisissez votre style</h2></div><div class="catGrid">${groups.map(g=>`<button class="catTile clickable" data-go="fleet" data-cat="${esc(g.name)}">${carArt(g.photo)}<span><b>${esc(g.name)}</b><small>${g.count} véhicule(s) · ${g.from}</small></span></button>`).join('')}</div>`:''}
      ${top.length?`<div class="sectionHead"><h2>Les modèles d’exception</h2><button class="ghost clickable" data-go="fleet">Voir les ${cars.length} véhicules →</button></div><div class="fleetGrid">${top.map(card).join('')}</div>`:''}`;
    }
    function vehicle(id){
      const v=getCar(id);if(!v||(!v.is_active&&!isAdmin()))return '<div class="x-empty"><h3>Véhicule indisponible</h3><button class="ghost" data-go="fleet">Retour au catalogue</button></div>';
      const f=s.filter,liked=s.data.favorites.includes(id),compared=s.compare.includes(id),related=activeCars().filter(x=>x.id!==id&&x.category===v.category).slice(0,3);
      const checked=s.availability&&s.availability.has(id),message=v.on_request?'Prestation sur devis, sans blocage en ligne.':s.availability?(checked?'Disponible pour les dates vérifiées.':'Non disponible pour les dates vérifiées.'):'Sélectionnez une période pour vérifier la disponibilité.';
      return `<button class="ghost clickable" data-go="fleet">← Retour à la flotte</button><div class="x-detail"><div><div class="glass x-detail-gallery">${X?X.gallery(v,carArt,root.DriveMedia.credit):`<div class="vGalleryMain">${carArt(v)}</div>${root.DriveMedia.credit(v)}`}</div><div class="glass x-spec-panel"><h2>Caractéristiques</h2><div class="specGrid">${[['Ville',v.city],['Catégorie',v.category],['Énergie',v.fuel],['Boîte',v.transmission],['Places',v.seats]].map(([k,val])=>`<div class="specItem"><div class="l">${k}</div><div class="v">${esc(val)}</div></div>`).join('')}</div></div></div><aside class="glass x-detail-summary"><span class="x-card-brand">${esc(v.brand)}</span><h1>${esc(v.model)}</h1><strong class="x-large-price">${priceText(v)}</strong><p>${v.source_url?'Photo de référence. Les tarifs et la disponibilité commerciale doivent être confirmés.':'Tarif de base hors dépôt et paiement. Un tarif approuvé peut s’appliquer aux dates du devis.'}</p>
      ${!isAdmin()&&!v.on_request?`<form id="vehicleDates" class="x-detail-dates"><div class="formGrid"><div class="field"><label for="fdStart">Départ</label><input id="fdStart" type="date" name="start" value="${esc(f.start)}" min="${parisToday()}" required></div><div class="field"><label for="fdEnd">Retour</label><input id="fdEnd" type="date" name="end" value="${esc(f.end)}" min="${core.addDays(parisToday(),1)}" required></div></div><div class="x-detail-status" id="vehicleDateStatus" role="status">${esc(message)}</div><button class="ghost" type="submit">Vérifier la disponibilité</button><div id="vehicleEstimate">${vehicleEstimate(v,f.start,f.end)}</div></form>`:''}
      ${!isAdmin()?`<button class="primary grad clickable" data-go="${v.on_request?'quoteRequest':'booking'}" data-id="${esc(id)}" ${!v.is_active?'disabled':''}>${v.on_request?'Demander un devis':'Réserver ce véhicule'}</button>`:''}
      <button class="ghost" data-favorite="${esc(id)}" aria-pressed="${liked}">${liked?'♥ Dans mes favoris':'♡ Ajouter aux favoris'}</button><button class="ghost" data-compare="${esc(id)}" aria-pressed="${compared}">${compared?'✓ Dans le comparateur':'+ Ajouter au comparateur'}</button></aside></div>
      ${related.length?`<section class="x-section"><h2>Dans le même style</h2><div class="fleetGrid">${related.map(card).join('')}</div></section>`:''}`;
    }
    function vehicleEstimate(v,start,end){const q=backend.estimate(v,start,end,[],core);return q?`<div class="sumLine"><span>Estimation · ${q.days} jour(s)</span><strong>${money(q.total)}</strong></div>${X?X.deposit(q.total):''}`:''}

    function compare(){
      const list=s.compare.map(getCar).filter(Boolean);
      if(X)return `<div class="x-pagehead"><div><h1>Comparer.</h1><p>Les caractéristiques côte à côte, jusqu’à trois modèles.</p></div><button class="ghost" data-go="fleet">Choisir des véhicules</button></div>${X.comparison(list,{photo:carArt,detail:v=>`<button class="ghost" data-go="vehicle" data-id="${esc(v.id)}">Fiche</button>`,remove:v=>`<button class="ghost" data-compare="${esc(v.id)}">Retirer</button>`,book:v=>isAdmin()?'<span>Administration</span>':`<button class="primary grad" data-go="${v.on_request?'quoteRequest':'booking'}" data-id="${esc(v.id)}">${v.on_request?'Devis':'Réserver'}</button>`})}`;
      return `<div class="sectionHead"><div><h2>Comparateur</h2><p>Comparez jusqu’à trois véhicules.</p></div><button class="ghost clickable" data-go="fleet">Choisir des véhicules</button></div>
      <div class="fleetGrid">${list.length?list.map(card).join(''):'<p>Ajoutez des véhicules depuis la flotte.</p>'}</div>`;
    }
    function newDraft(id){
      const requested=getCar(id);const car=requested?(requested.is_active&&!requested.on_request?requested:null):bookableCars()[0];
      s.draft={vehicleId:car?.id||'',start:s.filter.start,end:s.filter.end,options:['optInsurance'],step:1,requestId:null,attempted:false,receipt:null,serverQuote:null};
    }
    function quoteLine(d){
      const v=getCar(d.vehicleId),receipt=d.receipt;
      const q=receipt?{days:core.rentalDays(receipt.start_date,receipt.end_date),base:core.rentalDays(receipt.start_date,receipt.end_date)*receipt.daily_rate_cents,extras:core.rentalDays(receipt.start_date,receipt.end_date)*receipt.option_daily_cents,total:Number(receipt.total_cents)}:d.serverQuote||backend.estimate(v,d.start,d.end,d.options,core);
      const label=receipt?'Total enregistré':d.serverQuote?'Devis serveur':'Estimation indicative';
      return q?`<div class="sumLine"><span>Location · ${q.days} jour(s)</span><span>${money(q.base)}</span></div><div class="sumLine"><span>Options</span><span>${money(q.extras)}</span></div><div class="sumLine total"><span>${label}</span><span id="connectedTotal">${money(q.total)}</span></div>${X?X.deposit(q.total):''}`:'<p>Choisissez une période valide (365 jours maximum).</p>';
    }
    function booking(id){
      if(!s.draft)newDraft(id);
      const d=s.draft,v=getCar(d.vehicleId);
      const steps=['Dates et véhicule','Options','Vérification','Confirmation'];
      const options=[['optInsurance','Assurance sérénité','Option indicative'],['optDriver','Conducteur additionnel','Second conducteur'],['optSeat','Siège enfant','Option siège enfant'],['optGps','GPS et Wi-Fi','Option navigation']];
      let content='';
      if(d.step===1)content=`<h3>Dates et véhicule</h3><form id="bookingDates" class="connectedForm">
        <div class="field"><label for="bVehicle">Véhicule</label><select id="bVehicle" name="vehicleId" required><option value="">Choisir</option>${bookableCars().map(x=>`<option value="${esc(x.id)}" ${x.id===d.vehicleId?'selected':''}>${esc(x.brand)} ${esc(x.model)} · ${esc(x.city)}</option>`).join('')}</select></div>
        <div class="formGrid"><div class="field"><label for="bStart">Départ</label><input id="bStart" name="start" type="date" min="${parisToday()}" value="${esc(d.start)}" required></div>
        <div class="field"><label for="bEnd">Retour</label><input id="bEnd" name="end" type="date" min="${core.addDays(parisToday(),1)}" value="${esc(d.end)}" required></div></div>
        <div class="bookNav"><button class="primary grad clickable" type="submit">Vérifier la disponibilité →</button></div></form>`;
      else if(d.step===2)content=`<h3>Options</h3><div style="margin-top:16px">${options.map(([key,label,desc])=>`<button class="optionCard clickable ${d.options.includes(key)?'active':''}" data-option="${key}" role="switch" aria-checked="${d.options.includes(key)}"><div><b>${label}</b><span>${desc}</span></div><div style="display:flex;align-items:center;gap:12px"><span>+${money(core.OPTION_PRICES[key]*100)}/j</span><span class="switch ${d.options.includes(key)?'on':''}"><i></i></span></div></button>`).join('')}</div>
        <div class="bookNav"><button class="ghost clickable" data-action="bookPrev">← Retour</button><button class="primary grad clickable" data-action="bookReview" ${s.busy?'disabled':''}>${s.busy?'Calcul du devis…':'Obtenir mon devis →'}</button></div>`;
      else if(d.step===3)content=`<h3>Vérifiez votre demande</h3><p>${esc(s.me.name)} · ${esc(s.me.email)}</p><p>${esc(v?.brand)} ${esc(v?.model)} · ${esc(v?.city)}<br>${esc(d.start)} → ${esc(d.end)}</p>
        <p class="reservationQuoteLabel">${d.serverQuote?'Devis vérifié par le serveur · '+money(d.serverQuote.total):'Devis serveur indisponible'}</p>
        <p>Les tarifs sont calculés en euros. L’envoi accepte uniquement ce montant et crée une demande en attente de validation. Les créneaux ne sont bloqués qu’après enregistrement. Aucun paiement ni contrat définitif à cette étape.</p>
        ${d.attempted?'<p>Si la réponse précédente était incertaine, réessayez avec la même demande pour éviter un doublon.</p>':''}
        <div class="bookNav">${d.attempted?'<button class="ghost clickable" data-go="client">Mes réservations</button>':'<button class="ghost clickable" data-action="bookPrev">← Retour</button>'}<button class="primary grad clickable" data-action="bookSubmit" ${s.busy||!d.serverQuote?'disabled':''}>${s.busy?'Enregistrement…':d.attempted?'Réessayer la même demande':'Accepter le devis et envoyer'}</button></div>`;
      else content=`<div style="text-align:center"><div class="heroStat" style="color:var(--green)">✓</div><h3>Demande enregistrée</h3><p>Statut : ${esc(statuses[d.receipt?.status]||'En attente')} · Réf. ${esc(d.receipt?.id)}</p><p>Total enregistré : ${money(d.receipt?.total_cents)}. Aucun paiement effectué.</p><button class="primary grad clickable" data-go="client">Mes réservations</button></div>`;
      return `<header class="ps-checkout-header"><h1>Votre réservation.</h1><p>Choisissez vos dates et personnalisez votre départ.</p></header><div class="bookWrap"><div><div class="stepper">${steps.map((x,i)=>`<div class="stepDot ${d.step===i+1?'active':d.step>i+1?'done':''}" ${d.step===i+1?'aria-current="step"':''}>${i+1}. ${x}</div>`).join('')}</div><div class="glass bookCard">${content}</div></div>
      <div class="glass vSummary" id="connectedSummary"><div id="connectedVehicleArt">${v?carArt(v):''}</div><h3 id="connectedVehicleName">${v?esc(v.brand)+' '+esc(v.model):'Votre réservation'}</h3>
      <div id="connectedQuote">${quoteLine(d)}</div><p>Aucun paiement en ligne à cette étape.</p></div></div>`;
    }
    function reservationHistory(r){
      const detail=s.reservationDetail;
      if(!detail||detail.id!==r.id)return '';
      const days=core.rentalDays(r.start_date,r.end_date),base=days*Number(r.daily_rate_cents),extras=days*Number(r.option_daily_cents);
      const prices=Number.isSafeInteger(base)&&Number.isSafeInteger(extras)&&base+extras===Number(r.total_cents)
        ?`<div class="sumLine"><span>Location · ${days} jour(s)</span><span>${money(base)}</span></div><div class="sumLine"><span>Options</span><span>${money(extras)}</span></div>`:'';
      const options=(Array.isArray(r.options)?r.options:[]).map(o=>optionLabels[o]).filter(Boolean);
      const payment=C?.paymentInfo(r,isAdmin()?s.testPayments:ownLedger(),s.paymentError),paymentNote=payment&&payment.state!=='none'?payment.label+' · aucun encaissement réel':'Aucun paiement enregistré';
      return `<div class="reservationDetails"><h4>Détail du montant enregistré</h4>${prices}<div class="sumLine total"><span>Montant de la demande</span><span>${money(r.total_cents)}</span></div>
      <p class="reservationMeta">${options.length?'Options : '+esc(options.join(' · ')):'Aucune option'} · ${esc(paymentNote)}</p>
      <h4>Suivi de la réservation</h4>${detail.loading?'<p role="status">Chargement du suivi…</p>':detail.error?`<p role="status">${esc(detail.error)}</p><button class="ghost clickable" data-action="resRetry" data-id="${esc(r.id)}">Réessayer</button>`:detail.events.length?`<ol class="reservationTimeline">${detail.events.map(ev=>`<li><strong>${esc(eventLabels[ev.event_type]||'Événement')}</strong><span>${esc(ev.previous_status?statuses[ev.previous_status]+' → ':'')}${esc(statuses[ev.status]||'Inconnu')} · ${esc(actorLabels[ev.actor_type]||'Système')}</span><small>${esc(formatTimestamp(ev.occurred_at))}</small></li>`).join('')}</ol>`:'<p>Aucun événement enregistré.</p>'}</div>`;
    }
    function clientReservation(r){
      const today=parisToday(),v=C.vehicle(r,s.data.vehicles),state=C.tripState(r,today),name=C.vehicleLabel(r,s.data.vehicles),expanded=s.reservationDetail?.id===r.id;
      const label={active:'En cours selon les dates',upcoming:'Confirmée · à venir',pending:'En validation',history:'Historique · dates passées',cancelled:'Annulée',unknown:'État à vérifier'}[state];
      const tone={active:'good',upcoming:'good',pending:'warning',history:'neutral',cancelled:'bad',unknown:'neutral'}[state];
      return `<article class="c-trip-card"><div class="c-trip-top"><div class="c-trip-photo">${carArt(v)}</div><div class="c-trip-identity"><span class="c-status ${tone}">${label}</span><h3>${esc(name)}</h3><span>${esc((r.vehicle||v).city||'')}</span><div class="c-trip-dates"><span><small>Départ</small><b>${esc(C.dayLabel(r.start_date))}</b></span><i aria-hidden="true">→</i><span><small>Retour</small><b>${esc(C.dayLabel(r.end_date))}</b></span></div><small>Réf. ${esc(r.id)}</small></div><div class="c-trip-total"><small>Montant enregistré</small><strong>${r.total_cents!=null&&Number.isSafeInteger(Number(r.total_cents))&&Number(r.total_cents)>=0?money(r.total_cents):'—'}</strong></div></div>
      ${C.progress(r,today)}${C.paymentPanel(r,ownLedger(),s.paymentError)}<div class="c-trip-actions"><button class="c-primary" data-action="resDetail" data-id="${esc(r.id)}" aria-expanded="${expanded}">${expanded?'Masquer le suivi':'Détails & suivi'}</button>${liveJourney?`<button class="c-secondary" data-go="liveJourney" data-id="${esc(r.id)}">Live Journey ↗</button>`:''}<button class="c-secondary" data-go="reservationDocument" data-id="${esc(r.id)}">Récapitulatif / PDF</button>${r.status==='confirmed'&&r.end_date>today?`<button class="c-secondary" data-action="clientCalendar" data-id="${esc(r.id)}">Calendrier</button>`:''}${['history','cancelled'].includes(state)&&getCar(r.vehicle_id)?.is_active&&!getCar(r.vehicle_id)?.on_request?`<button class="c-secondary" data-action="clientRebook" data-id="${esc(r.id)}">Réserver à nouveau</button>`:''}${r.status==='pending'?`<button class="c-text-action danger" data-review="cancelled" data-id="${esc(r.id)}">Annuler ma demande</button>`:''}</div>${reservationHistory(r)}</article>`;
    }
    function reservationCard(r,admin=false){
      if(!admin&&C)return clientReservation(r);
      const actions=r.status==='pending'?(admin?`<button class="primary clickable" data-review="confirmed" data-id="${esc(r.id)}">Valider</button>`:'')+
        `<button class="ghost clickable" data-review="cancelled" data-id="${esc(r.id)}">Annuler</button>`:admin&&r.status==='confirmed'?`<button class="ghost clickable" data-review="cancelled" data-id="${esc(r.id)}">Annuler</button>`:'';
      const expanded=s.reservationDetail?.id===r.id,car=getCar(r.vehicle_id)||r.vehicle||{},name=r.vehicle||car;
      return `<div class="glass connectedRes ${admin?'signature-reservation':''}"><div class="reservationIdentity">${admin?`<div class="signature-reservation-photo">${carArt(car)}</div>`:''}<div class="signature-reservation-info"><b>${esc(name.brand||'Véhicule')} ${esc(name.model||'')}</b><p>${esc(r.start_date)} → ${esc(r.end_date)} · ${esc(name.city||'')}</p><small>${admin?esc(r.customer?.display_name||'Client')+' · ':''}Réf. ${esc(r.id)}</small><small>Enregistrée le ${esc(formatTimestamp(r.created_at))}</small>${!admin&&X?X.timeline(r.status):''}</div></div><div class="reservationActions"><span class="statusPill ${r.status==='confirmed'?'ok':r.status==='cancelled'?'cancel':'pend'}">${esc(statuses[r.status]||'Inconnu')}</span><div class="kpiVal" style="font-size:20px;margin-top:8px">${money(r.total_cents)}</div><div class="connectedResActions"><button class="ghost clickable" data-action="resDetail" data-id="${esc(r.id)}" aria-expanded="${expanded}">${expanded?'Masquer le suivi':'Détails & suivi'}</button><button class="ghost clickable" data-go="reservationDocument" data-id="${esc(r.id)}">Récapitulatif</button>${admin&&S&&r.status==='confirmed'?`<button class="ghost clickable" data-action="checkingReservation" data-id="${esc(r.id)}">État des lieux</button>`:''}${actions}</div></div>${reservationHistory(r)}</div>`;
    }
    function reservationList(admin=false){
      const source=admin?s.data.reservations:ownRows(),scope=admin||!C?source:C.filterTrips(source,parisToday(),s.clientTripFilter),list=reservationFilter(scope,s.reservationFilter,admin),f=s.reservationFilter;
      return `<form id="reservationFilter" class="glass reservationFilters"><div class="field"><label for="resStatus">Statut</label><select id="resStatus" name="status"><option value="">Tous les statuts</option>${Object.entries(statuses).map(([key,label])=>`<option value="${key}" ${f.status===key?'selected':''}>${label}</option>`).join('')}</select></div><div class="field"><label for="resQuery">Rechercher</label><input id="resQuery" name="query" value="${esc(f.query)}" maxlength="120" placeholder="${admin?'Client, véhicule ou référence':'Véhicule ou référence'}"></div><button class="primary clickable" type="submit">Filtrer</button><button type="button" class="ghost clickable" data-action="resClear">Réinitialiser</button></form>
      <p class="reservationMeta" role="status">${list.length} sur ${source.length} réservation(s)</p>
      ${admin&&s.reservationView==='board'?`<div class="signature-board">${Object.entries(statuses).map(([key,label])=>{const rows=list.filter(r=>r.status===key);return `<section class="signature-column"><h3><span class="statusPill ${key==='confirmed'?'ok':key==='cancelled'?'cancel':'pend'}">${label}</span><b>${rows.length}</b></h3>${rows.length?rows.map(r=>reservationCard(r,true)).join(''):'<p>Aucune réservation.</p>'}</section>`}).join('')}</div>`:`<div class="connectedList">${list.length?list.map(r=>reservationCard(r,admin)).join(''):'<p>Aucune réservation correspondant aux filtres.</p>'}</div>`}`;
    }
    function client(){
      const today=parisToday(),rows=ownRows(),quotes=ownQuotes(),ledger=ownLedger(),groups=C.tripGroups(rows,today),favorites=activeCars().filter(v=>s.data.favorites.includes(v.id));
      const alerts=C.reminders({rows,quotes,ledger,today,quoteError:s.manualError,paymentError:s.paymentError,stripeEnabled:api.stripeTestEnabled===true,quoteStatus:manual.displayStatus});
      const focus=groups.active[0]||groups.upcoming[0]||groups.pending.find(r=>r.end_date>today)||groups.pending[0],tab=s.clientTab;
      const tripSection=`<section class="c-panel c-trips"><header class="c-panel-head"><div><h2>Mes réservations</h2><p>Retrouvez le statut, le véhicule et les prochaines étapes de vos demandes.</p></div><button class="c-secondary" data-go="fleet">Réserver un véhicule</button></header>${C.tripFilters(s.clientTripFilter,groups)}${reservationList()}</section>`;
      const favoritesView=(limit=null)=>`<section class="c-panel c-favorites"><header class="c-panel-head"><div><h2>Mes favoris</h2><p>Vos modèles enregistrés, synchronisés avec votre compte.</p></div><button class="c-secondary" ${limit===null?'data-go="fleet"':'data-action="clientTab" data-id="favorites"'}>${limit===null?'Explorer la flotte':'Tous mes favoris'} →</button></header><div class="c-favorite-grid">${(limit===null?favorites:favorites.slice(0,limit)).map(card).join('')||'<div class="c-empty"><h3>Aucun favori</h3><p>Ajoutez des véhicules depuis le catalogue avec le cœur.</p></div>'}</div>${limit===null&&s.data.favorites.length>favorites.length?'<p class="c-caption">Certaines fiches enregistrées ne sont plus visibles au catalogue.</p>':''}</section>`;
      const quoteCount=manual.actionCount(quotes,false,today);
      const overview=`${C.hero(focus,{today,vehicles:s.data.vehicles,photo:carArt,ledger,paymentError:s.paymentError})}${liveJourney?`<section class="c-panel lj-client-teaser"><div><span class="c-kicker">iDrive Live Journey</span><h2>Votre voyage, en direct.</h2><p>Suivi de la location, checklist et carnet photo personnel.</p></div><button class="c-primary" data-go="liveJourney">Ouvrir mon Live Journey ↗</button></section>`:''}${exclusive?`<section class="c-panel ex-client-teaser"><div><span class="c-kicker">iDrive · Private Club</span><h2>Entrez dans le cercle.</h2><p>Votre carte digitale, les sélections et la conciergerie privée.</p></div><button class="c-primary" data-go="exclusive">Ouvrir iDrive Exclusif ↗</button></section>`:''}${C.quick(groups,favorites,quoteCount,alerts,s.manualError)}
      <div class="c-overview-grid"><section class="c-panel"><header class="c-panel-head"><div><h2>À suivre</h2><p>Actions et rappels calculés à partir de vos dossiers.</p></div><button class="c-secondary" data-action="clientTab" data-id="alerts">Tout voir →</button></header>${C.alertList(alerts,s.data.vehicles,rows,3)}</section><section class="c-panel c-wallet"><header class="c-panel-head"><div><h2>Devis & paiements</h2><p>Vos démarches en cours.</p></div></header><button class="c-wallet-link" data-go="quotes"><span><strong>Mes devis</strong><small>${s.manualError?esc(s.manualError):quoteCount+' offre(s) à consulter'}</small></span><b>↗</b></button><button class="c-wallet-link" data-go="payments"><span><strong>Mes paiements de test</strong><small>${s.paymentError?esc(s.paymentError):'Acompte 30 % · aucun encaissement réel'}</small></span><b>↗</b></button><button class="c-wallet-link" data-action="clientTab" data-id="docs"><span><strong>Mes documents</strong><small>Récapitulatifs et propositions</small></span><b>↗</b></button></section></div>${tripSection}${favoritesView(3)}`;
      const content=tab==='trips'?tripSection:tab==='favorites'?favoritesView():tab==='docs'?C.documentList(rows,quotes,s.data.vehicles,s.manualError):tab==='alerts'?`<section class="c-panel"><header class="c-panel-head"><div><h2>Centre de suivi</h2><p>Rappels liés à vos dates et actions à effectuer. Aucun SMS ou email automatique.</p></div><button class="c-secondary" data-action="refresh">Actualiser</button></header>${s.manualError||s.paymentError?`<p class="c-notice">${esc([s.manualError,s.paymentError].filter(Boolean).join(' · '))}</p>`:''}${C.alertList(alerts,s.data.vehicles,rows)}</section>`:tab==='account'?C.account(s.me,api.preview===true):overview;
      return C.shell(tab,s.me,alerts,content,api.preview===true);
    }
    function admin(){
      const v=selectedStudioCar();s.studioVehicle=v?.id||'';
      return root.DriveAdmin.overview(s.data,{today:parisToday(),period:s.studioPeriod,chartDay:s.studioChartDay,vehicleId:s.studioVehicle,photo:carArt,credit:root.DriveMedia.credit,quoteCount:s.manualError?null:manual.actionCount(s.manualQuotes,true,parisToday()),quoteError:s.manualError,testPayments:s.testPayments,paymentError:s.paymentError,syncLabel:lastSync?formatTimestamp(lastSync):'',preview:api.preview===true});
    }
    function reservations(){
      return `<div class="sectionHead"><div><h2>Suivi des demandes</h2><p>Filtrez, validez ou annulez les réservations enregistrées. Aucun paiement n’est traité ici.</p></div><div class="signature-res-tools"><div class="studio-period" aria-label="Mode d’affichage"><button data-action="studioResView" data-id="list" aria-pressed="${s.reservationView==='list'}">Liste</button><button data-action="studioResView" data-id="board" aria-pressed="${s.reservationView==='board'}">Kanban</button></div><button class="studio-button" data-action="studioExportReservations">Exporter CSV ↓</button><button class="studio-button" data-go="planning">Planning →</button></div></div>`+reservationList(true);
    }
    function shortDate(day,full=false){if(!day||!Number.isFinite(Date.parse(day+'T12:00:00Z')))return 'Date indisponible';return new Intl.DateTimeFormat('fr-FR',{weekday:full?'long':'short',day:'numeric',month:full?'long':'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}
    function planning(){
      const A=root.DriveAdmin,days=A.plan(s.data,s.week,{query:planningQuery,status:s.planningStatus,vehicleId:s.planningVehicle}),selected=days.find(d=>d.day===s.planningDay)||days[0],today=parisToday();
      const dayTotals=d=>d.departures.length+d.returns.length+d.inProgress.length+d.pending.length;
      const active=selected.departures.length+selected.inProgress.length+selected.pending.length;
      const carFor=r=>getCar(r.vehicle_id)||r.vehicle||{};
      const booking=(r,type)=>{
        const v=carFor(r),n=r.vehicle||v,customer=r.customer?.display_name||'Client non renseigné';
        return `<button class="signature-plan-booking ${type}" data-action="dashboardReservation" data-id="${esc(r.id)}" aria-label="Voir la réservation de ${esc(customer)} · ${esc(n.brand+' '+n.model)}"><div class="signature-plan-photo">${carArt(v)}</div><div class="signature-plan-info"><strong>${esc(customer)}</strong><span>${esc(n.brand||'Véhicule')} ${esc(n.model||'')}</span><small>${esc(shortDate(r.start_date))} → ${esc(shortDate(r.end_date))}</small><div class="signature-plan-meta"><span class="studio-status ${r.status==='pending'?'pending':'confirmed'}">${esc(statuses[r.status])}</span><b>${r.total_cents!=null&&Number.isSafeInteger(Number(r.total_cents))&&Number(r.total_cents)>=0?money(r.total_cents):'—'}</b></div></div><span class="signature-plan-arrow" aria-hidden="true">↗</span></button>`;
      };
      const lane=(label,type,rows,empty)=>`<section class="signature-plan-lane ${type}"><header><span class="signature-plan-lane-dot"></span><h3>${label}</h3><b>${rows.length}</b></header><div class="signature-plan-lane-body">${rows.length?rows.map(r=>booking(r,type)).join(''):`<p class="signature-plan-empty">${empty}</p>`}</div></section>`;
      // Compact availability inspection, not a second booking list. Search narrows vehicles as well.
      const matching=A.fleetGallery(s.data,selected.day,{query:planningQuery}),filtered=s.planningVehicle?matching.filter(x=>x.v.id===s.planningVehicle):matching;
      const available=filtered.filter(x=>x.key==='available');
      return `<div class="sectionHead signature-planning-head"><div><h2>Planning opérationnel</h2><p>Choisissez un jour pour afficher les départs, retours et demandes.</p></div><button class="studio-button" data-go="reservations">Toutes les réservations ↗</button></div>
      <section class="studio-panel signature-calendar"><div class="signature-calendar-top"><div><span class="signature-kicker">SEMAINE</span><h3>${esc(shortDate(days[0].day))} — ${esc(shortDate(days[6].day))}</h3></div><div class="signature-calendar-controls"><button class="studio-button" data-week="-7" aria-label="Semaine précédente">←</button><button class="studio-button" data-week="0">Aujourd’hui</button><button class="studio-button" data-week="7" aria-label="Semaine suivante">→</button><label class="studio-sr" for="planningDate">Aller à une date</label><input id="planningDate" type="date" value="${esc(selected.day)}"></div></div>
      <div class="signature-week-grid" aria-label="Jours de la semaine">${days.map(d=>`<button class="signature-week-day ${d.day===selected.day?'selected':''} ${d.day===today?'today':''}" data-action="planningDay" data-id="${esc(d.day)}" aria-pressed="${d.day===selected.day}" aria-label="${esc(shortDate(d.day,true))} : ${d.departures.length} départs, ${d.returns.length} retours, ${d.inProgress.length} en cours, ${d.pending.length} en attente"><span class="signature-week-date">${esc(shortDate(d.day))}</span><strong>${dayTotals(d)} <small>dossier(s)</small></strong><div class="signature-week-counts"><span class="signature-depart">↗ ${d.departures.length} départ</span><span class="signature-return">↙ ${d.returns.length} retour</span><span class="signature-ongoing">● ${d.inProgress.length} en cours</span><span class="signature-pending">◷ ${d.pending.length} attente</span></div></button>`).join('')}</div></section>
      <form id="planningFilter" class="glass signature-plan-filter"><div class="field"><label for="planningQuery">Rechercher un véhicule</label><input id="planningQuery" name="query" value="${esc(planningQuery)}" maxlength="120" placeholder="Véhicule, client ou référence"></div><div class="field"><label for="planningStatus">Statut</label><select id="planningStatus" name="status"><option value="">Tous les statuts</option><option value="confirmed" ${s.planningStatus==='confirmed'?'selected':''}>Confirmées</option><option value="pending" ${s.planningStatus==='pending'?'selected':''}>En attente</option></select></div><button class="primary" type="submit">Filtrer</button><button type="button" class="ghost" data-action="planningReset">Réinitialiser</button></form>
      <div class="signature-plan-dayhead"><div><span class="signature-kicker">${selected.day===today?'AUJOURD’HUI':'JOUR SÉLECTIONNÉ'}</span><h2>${esc(shortDate(selected.day,true))}</h2><p>${active} dossier(s) bloquant un créneau ce jour · ${selected.returns.length} retour(s) prévu(s)</p></div><div class="signature-day-totals"><span class="signature-depart">↗ ${selected.departures.length} départ(s)</span><span class="signature-return">↙ ${selected.returns.length} retour(s)</span></div></div>
      <div class="signature-plan-lanes">${lane('Départs','depart',selected.departures,'Aucun départ confirmé.')}${lane('Retours','return',selected.returns,'Aucun retour confirmé.')}${lane('En cours','ongoing',selected.inProgress,'Aucune location confirmée en cours.')}${lane('En attente','pending',selected.pending,'Aucune demande en attente sur ce jour.')}</div>
      <details class="studio-panel signature-plan-availability" ${planningQuery?'open':''}><summary><span>Disponibilités de la flotte <small>du ${esc(shortDate(selected.day))} · hors prestations sur devis</small></span><b>${available.length} disponible(s) / ${filtered.filter(x=>x.key!=='inactive'&&x.key!=='quote').length}</b></summary><div class="signature-availability-grid">${filtered.map(x=>{const [label,tone]=A.fleetState(x.v,s.data,selected.day);return `<div class="signature-availability-item"><div class="signature-plan-photo">${carArt(x.v)}</div><div><b>${esc(x.v.brand+' '+x.v.model)}</b><small class="studio-status ${tone}">${esc(label.replace('aujourd’hui','ce jour'))}</small></div></div>`}).join('')||'<p>Aucun véhicule correspondant.</p>'}</div></details><p class="studio-caption">Dates de location enregistrées (sans heure de départ ou retour). Le jour de retour n’est pas bloqué dans le calcul de disponibilité.</p>`;
    }
    function fleetAdmin(){
      const A=root.DriveAdmin,today=parisToday(),all=A.fleetGallery(s.data,today),filtered=A.fleetGallery(s.data,today,{query:fleetAdminQuery,state:s.fleetAdminState,brand:s.fleetAdminBrand});const edit=s.editVehicle,form=edit?`<div class="glass bookCard signature-fleet-editor" id="signatureFleetEditor"><h3>${edit.id?'Modifier le véhicule':'Ajouter une unité réservable'}</h3>
      <form id="vehicleForm" class="connectedForm"><div class="formGrid">
      ${[['brand','Marque',60],['model','Modèle',80],['city','Ville',80],['category','Catégorie',60],['fuel','Énergie',40]].map(([key,label,max])=>`<div class="field"><label for="v-${key}">${label}</label><input id="v-${key}" name="${key}" maxlength="${max}" value="${esc(edit[key]||'')}" required></div>`).join('')}
      <div class="field"><label for="vTransmission">Boîte</label><select id="vTransmission" name="transmission">${['Manuelle','Automatique','À confirmer'].map(x=>`<option ${edit.transmission===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="field"><label for="vSeats">Places</label><input id="vSeats" name="seats" type="number" min="1" max="20" value="${esc(edit.seats||5)}" required></div>
      <div class="field"><label for="vPrice">Tarif journalier (€)</label><input id="vPrice" name="price" type="number" min="1" max="10000" step=".01" value="${edit.daily_rate_cents?edit.daily_rate_cents/100:''}" required></div>
      <div class="field"><label for="vColor">Couleur</label><input id="vColor" name="color" type="color" value="${safeColor(edit.color)}"></div></div>
      <div class="formGrid"><div class="field"><label for="vImage">URL HTTPS de la photo autorisée</label><input id="vImage" name="image_url" type="url" maxlength="2048" placeholder="https://…" value="${esc(edit.image_url||'')}"></div><div class="field"><label for="vSource">URL de la source (facultative)</label><input id="vSource" name="source_url" type="url" maxlength="2048" value="${esc(edit.source_url||'')}"></div></div>
      <label class="connectedCheck"><input name="active" type="checkbox" ${edit.is_active!==false?'checked':''}> Visible au catalogue</label><label class="connectedCheck"><input name="on_request" type="checkbox" ${edit.on_request?'checked':''}> Prestation sur devis (non réservable en ligne)</label><div class="bookNav"><button type="button" class="ghost clickable" data-action="vehicleClose">Annuler</button><button class="primary grad clickable" type="submit">Enregistrer</button></div></form></div>`:'';
      const labels={available:'Disponible',occupied:'Réservé',pending:'En attente',quote:'Sur devis',inactive:'Hors catalogue'},statuses={available:'confirmed',occupied:'occupied',pending:'pending',quote:'muted',inactive:'cancelled'};
      const stateButtons=[['','Tous les véhicules'],...Object.entries(labels)].map(([key,label])=>`<button class="signature-fleet-filter ${key||'all'}" data-action="fleetAdminState" data-id="${key}" aria-pressed="${s.fleetAdminState===key}"><span>${esc(label)}</span><strong>${key?all.filter(x=>x.key===key).length:all.length}</strong></button>`).join('');
      return `<div class="sectionHead"><div><h2>Garage iDrive</h2><p>Gérez vos véhicules, leurs disponibilités et leurs fiches depuis une galerie visuelle.</p></div><div class="fi-gallery-links"><button class="studio-button" data-go="fleetIntel">Flotte intelligente ↗</button><button class="primary grad clickable" data-action="vehicleNew">+ Ajouter un véhicule</button></div></div>${form}
      <div class="signature-fleet-filters" role="group" aria-label="Filtrer par disponibilité">${stateButtons}</div>
      <form id="fleetAdminFilter" class="glass signature-plan-filter"><div class="field"><label for="fleetAdminQuery">Rechercher dans la flotte</label><input id="fleetAdminQuery" name="query" value="${esc(fleetAdminQuery)}" maxlength="120" placeholder="Marque, modèle, ville…"></div><div class="field"><label for="fleetAdminBrand">Marque</label><select id="fleetAdminBrand" name="brand"><option value="">Toutes les marques</option>${[...new Set(all.map(x=>x.v.brand))].sort().map(b=>`<option value="${esc(b)}" ${s.fleetAdminBrand===b?'selected':''}>${esc(b)}</option>`).join('')}</select></div><button class="primary grad" type="submit">Filtrer</button><button type="button" class="ghost" data-action="fleetAdminReset">Réinitialiser</button></form>
      <p class="reservationMeta" role="status">${filtered.length} sur ${all.length} véhicule(s) · état au ${esc(shortDate(today))}</p>
      <div class="signature-fleet-gallery">${filtered.map(({v,key,active,next})=>`<article class="studio-panel signature-fleet-card"><div class="signature-fleet-image">${carArt(v)}<span class="studio-status ${statuses[key]}">${labels[key]}</span></div><div class="signature-fleet-body"><div class="signature-fleet-title"><div><h3>${esc(v.brand+' '+v.model)}</h3><p>${esc(v.city)} · ${esc(v.category)}</p></div><strong>${esc(priceText(v))}</strong></div><div class="signature-fleet-specs"><span>${esc(v.fuel||'—')}</span><span>${esc(v.transmission||'—')}</span><span>${esc(v.seats||'—')} places</span></div><div class="signature-fleet-next"><small>${active.length?'Créneau en cours':next?'Prochain créneau':'Planning'}</small><b>${active.length?esc(shortDate(active[0].start_date)+' → '+shortDate(active[0].end_date)):next?esc(shortDate(next.start_date)+' → '+shortDate(next.end_date)):'Aucun créneau à venir'}</b></div><div class="signature-fleet-card-actions"><button class="studio-button" data-edit="${esc(v.id)}">Modifier</button><button class="studio-button" data-action="fiVehicle" data-id="${esc(v.id)}">Dossier</button><button class="studio-button" data-action="dashboardPlanningVehicle" data-id="${esc(v.id)}">Planning</button>${v.is_active?`<button class="studio-button" data-x-studio data-vehicle-id="${esc(v.id)}" aria-label="Photos de ${esc(v.brand+' '+v.model)}">Photos ↗</button>`:''}</div></div></article>`).join('')||'<p>Aucun véhicule correspondant. Modifiez les filtres ou ajoutez un véhicule.</p>'}</div>`;
    }
    let studioObserver=null;
    function animateStudio(){
      studioObserver?.disconnect();studioObserver=null;
      if(s.route!=='admin'||!isAdmin()||typeof window.IntersectionObserver!=='function'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
      studioObserver=new window.IntersectionObserver(entries=>{
        for(const entry of entries){if(!entry.isIntersecting)continue;const el=entry.target;studioObserver?.unobserve(el);el.classList.add('signature-entered');
          for(const node of el.querySelectorAll('[data-studio-count]')){const end=Number(node.dataset.studioCount),key=el.querySelector('.studio-kpihead span')?.textContent||'',prior=studioAnimatedCounts.get(key),from=prior??0;studioAnimatedCounts.set(key,end);if(from===end||typeof window.requestAnimationFrame!=='function')continue;
            if(prior!==undefined)node.classList.add('signature-number-changed');
            const start=performance.now();const tick=now=>{if(!node.isConnected)return;const t=Math.min(1,(now-start)/650);node.textContent=String(Math.round(from+(end-from)*(1-Math.pow(1-t,3))));if(t<1)window.requestAnimationFrame(tick)};window.requestAnimationFrame(tick);
          }
        }
      },{threshold:.12});
      document.querySelectorAll('.adminSignature .studio-panel').forEach(el=>studioObserver.observe(el));
    }
    function render(){
      stopFleetMap?.();stopFleetMap=null;liveJourney?.stop();exclusive?.stop();command?.stop();ng?.stop();
      if(!s.me||s.recovery){renderAuth();return}
      X?.setStudioRows(activeCars());
      let {route,id}=currentRoute();
      if(!routeAllowed(route)){route=isAdmin()?'admin':'home';id='';history.replaceState(null,'','#'+route)}
      if((['vehicle','booking','quoteRequest'].includes(route))&&(!id||!getCar(id))){route='fleet';id='';history.replaceState(null,'','#fleet')}
      if(['fleetLive','smartChecking','commandCenter',...(ng?root.DriveNext.allRoutes:[])].includes(route)&&location.hash!=='#'+route){id='';history.replaceState(null,'','#'+route)}
      if(route==='fleetIntel'&&location.hash==='#analytics')history.replaceState(null,'','#fleetIntel');
      if(route==='booking'&&(s.route!==route||s.routeId!==id))newDraft(id);
      const previousJourneyRequest=s.route==='liveJourney'?s.routeId:'';
      s.route=route;s.routeId=id;root.DriveV6Adaptive?.vehicle(['vehicle','booking','quoteRequest'].includes(route)?getCar(id):null);
      const views={home,fleet,match:()=>match?.page(activeCars(),{photo:carArt,mode:'connected'})||'<p>Module indisponible.</p>',journeyExperience:()=>journey?.page(activeCars(),{photo:carArt,mode:'connected',today:parisToday,admin:isAdmin(),open:(v,dates)=>{if(s.route!=='journeyExperience'||!getCar(v.id)?.is_active)return;s.filter.start=dates.start;s.filter.end=dates.end;s.availability=null;s.draft=null;navigate(isAdmin()?'vehicle':v.on_request?'quoteRequest':'booking',v.id)}})||'<p>Module indisponible.</p>',vehicle:()=>vehicle(id),booking:()=>booking(id),compare,client,liveJourney:()=>'<div class="live-journey" aria-label="iDrive Live Journey"></div>',exclusive:()=>'<div class="exclusive-club" aria-label="iDrive Exclusif"></div>',exclusiveAdmin:()=>'<div class="exclusive-club" aria-label="Administration iDrive Exclusif"></div>',commandCenter:()=>'<div class="command-center" aria-label="iDrive Command Center"></div>',admin,reservations,planning,fleetAdmin,
        fleetIntel:()=>I?I.page(s.data,s.fiOps,{today:parisToday(),length:s.fiPeriod,tab:s.fiTab,vehicleId:s.fiVehicle,bin:s.fiBin,form:s.fiForm,completeId:s.fiComplete,error:s.fiError,photo:carArt}):'<p>Module indisponible.</p>',
        fleetLive:()=>M?M.page(api.preview===true):'<p>Module indisponible.</p>',
        business:()=>B?B.page():'<p>Business Center indisponible.</p>',
        smartChecking:()=>S?S.page():'<p>Smart Checking indisponible.</p>',
        payments:()=>((api.preview===true&&api.demoClientTest===true&&!isAdmin())?`<section class="glass payment-notice"><strong>LABORATOIRE CLIENT · Simulation locale</strong><p>Simulez la validation d'une réservation, puis l'acompte de 30 %. Aucun appel à Stripe, aucune carte bancaire, aucun mouvement réel.</p><div class="c-panel">${ownRows().filter(r=>r.status==='pending'||r.status==='confirmed').map(r=>`<div class="c-wallet-link"><span><strong>${esc(r.vehicle?.brand||'')} ${esc(r.vehicle?.model||'')}</strong><small>${esc(r.id)} · ${esc(statuses[r.status])} · ${money(r.total_cents)}</small></span>${r.status==='pending'?`<button class="c-secondary" data-action="clientDemoConfirm" data-id="${esc(r.id)}">Simuler la confirmation</button>`:ownLedger().some(p=>p.reservation_id===r.id&&p.status==='paid')?'<strong>Acompte fictif enregistré</strong>':`<button class="c-primary" data-action="clientDemoDeposit" data-id="${esc(r.id)}">Simuler l’acompte 30 %</button>`}</div>`).join('')}</div></section>`:'')+payments.list(isAdmin()?s.data.reservations:ownRows(),isAdmin()?s.testPayments:ownLedger(),{admin:isAdmin(),enabled:api.stripeTestEnabled===true,error:s.paymentError,today:parisToday()}),
        quotes:()=>manual.list(isAdmin()?s.manualQuotes:ownQuotes(),{admin:isAdmin(),today:parisToday(),error:s.manualError,filter:s.manualFilter}),
        quoteRequest:()=>manual.requestForm(getCar(id),{today:parisToday(),start:s.filter.start,end:s.filter.end,error:s.manualError,attempt:s.manualAttempts.get(id)}),
        quoteDocument:()=>manual.documentView('quote',(isAdmin()?s.manualQuotes:ownQuotes()).find(q=>q.id===id&&q.total_cents!=null),{today:parisToday(),admin:isAdmin()}),
        reservationDocument:()=>manual.documentView('reservation',(isAdmin()?s.data.reservations:ownRows()).find(r=>r.id===id),{today:parisToday(),admin:isAdmin()})};
      $('#loginGate').classList.add('hide');$('#loader').classList.add('hide');$('#app').innerHTML=shell(ng&&root.DriveNext.allRoutes.includes(route)?'<div class="ng-mount"></div>':views[route]());animateStudio();
      if(ng&&root.DriveNext.allRoutes.includes(route)){const uid=s.me.id,role=s.me.role,authorized=()=>s.me?.id===uid&&s.me?.role===role&&s.route===route&&location.hash==='#'+route;ng.mount($('.ng-mount'),{route,role,mode:'connected',preview:api.preview===true,rows:s.data.vehicles,reservations:isAdmin()?s.data.reservations:ownRows(),expenses:s.fiOps.expenses,expensesKnown:!s.fiError,photo:carArt,today:parisToday,current:authorized,api,nav:navigate,detail:id=>navigate('vehicle',id),open:(v,dates)=>{if(!authorized()||!getCar(v.id)?.is_active)return;s.filter.start=dates.start;s.filter.end=dates.end;s.availability=null;s.draft=null;navigate(isAdmin()?'vehicle':v.on_request?'quoteRequest':'booking',v.id)},login:()=>navigate(isAdmin()?(route==='digitalPass'?'passVerify':'deliveryAdmin'):'client')});}
      if(route==='liveJourney'&&!isAdmin()&&liveJourney){
        const uid=s.me.id,authorized=()=>s.me?.id===uid&&!isAdmin()&&s.route==='liveJourney'&&location.hash.startsWith('#liveJourney');
        let requested='';try{requested=decodeURIComponent(id)}catch{requested=id}
        liveJourney.start($('.live-journey'),{uid,rows:ownRows(),vehicles:s.data.vehicles,photo:carArt,today:parisToday,ledger:ownLedger(),paymentError:s.paymentError,sync:lastSync,preview:api.preview===true,requested,previousRequested:previousJourneyRequest,seed:api.preview===true?api.journeySeed:undefined,seeded:journeySeeded,
          events:async rid=>{if(!authorized()||!clientTrip(rid))throw Error('Dossier inaccessible');const result=await api.reservationEvents(rid);if(!authorized()||!clientTrip(rid))throw Error('Dossier inaccessible');return result},
          refresh:()=>{if(authorized())void refresh({clearOnError:false})}});
      }
      if(exclusive&&((route==='exclusive'&&!isAdmin())||(route==='exclusiveAdmin'&&isAdmin()))){
        const uid=s.me.id,admin=isAdmin(),authorized=()=>s.me?.id===uid&&isAdmin()===admin&&s.route===route&&location.hash==='#'+route;
        const checked=(name,allowed)=>async(...args)=>{if(!authorized()||!allowed||typeof api[name]!=='function')throw Object.assign(Error('Accès indisponible'),{code:typeof api[name]==='function'?'42501':'PGRST202'});const result=await api[name](...args);if(!authorized())throw Object.assign(Error('Accès refusé'),{code:'42501'});return result};
        if(location.hash!=='#'+route)history.replaceState(null,'','#'+route);
        exclusive.start($('.exclusive-club'),{me:s.me,admin,vehicles:s.data.vehicles,photo:carArt,today:parisToday,preview:api.preview===true,current:authorized,
          api:{data:()=>checked('exclusiveData',true)(admin),points:checked('clubRecordPoints',admin),offer:checked('clubSaveOffer',admin),request:checked('clubCreateRequest',!admin),resolve:checked('clubResolveRequest',true)}});
      }
      if(route==='business'&&isAdmin()&&B){const uid=s.me.id;B.mount(document.querySelector('.businessCenter'),{data:s.data,book:s.bcBook,fleet:s.fiOps,fleetError:s.fiError,error:s.bcError,today:parisToday(),s:s.bcState,preview:api.preview===true,photo:carArt,
        save:async(mode,p)=>{if(!isAdmin()||s.me.id!==uid||s.route!=='business'||s.bcError)throw Object.assign(Error('Accès refusé'),{code:'42501'});const fn={cash:'recordBusinessCash',invoice:'recordBusinessInvoice',goal:'setBusinessGoal'}[mode];if(!fn)throw Error('Opération inconnue');return api[fn](p)},
        reload:async()=>{if(s.me?.id===uid&&isAdmin())await refresh({clearOnError:false})}});}
      if(route==='smartChecking'&&isAdmin()&&S){
        const uid=s.me.id,checkingState=s.scState;
        const authorized=()=>s.me?.id===uid&&isAdmin()&&s.route==='smartChecking'&&location.hash==='#smartChecking'&&s.scState===checkingState;
        const checked=fn=>async(...args)=>{if(!authorized())throw Object.assign(Error('Accès refusé'),{code:'42501'});return fn(...args)};
        // A newly mounted route verifies its server index; drafts stay in memory only for this session.
        checkingState.loading=false;
        S.mount(document.querySelector('.smartChecking'),{data:s.data,s:checkingState,preview:api.preview===true,photo:carArt,isCurrent:authorized,
          api:{list:checked(()=>api.checkingList()),read:checked(id=>api.checkingRead(id)),save:checked(p=>api.checkingSave(p))}});
      }
      if(route==='commandCenter'&&isAdmin()&&command){
        const uid=s.me.id,authorized=()=>s.me?.id===uid&&isAdmin()&&s.route==='commandCenter'&&location.hash==='#commandCenter';
        const load=async key=>{const method={gps:'fleetPositions',checking:'checkingList',club:typeof api.commandClubRequests==='function'?'commandClubRequests':'exclusiveData'}[key];if(!authorized()||!method||typeof api[method]!=='function')throw Error('Source indisponible');const result=await api[method](...(method==='exclusiveData'?[true]:[]));if(!authorized())throw Error('Accès expiré');return result};
        command.start($('.command-center'),{data:s.data,today:parisToday(),sync:lastSync,preview:api.preview===true,book:s.bcBook,businessError:s.bcError,ops:s.fiOps,fleetError:s.fiError,quotes:s.manualQuotes,quoteError:s.manualError,photo:carArt,isCurrent:authorized,load});
      }
      if(route==='fleetLive'&&isAdmin()&&M){const uid=s.me.id;stopFleetMap=M.mount(document.querySelector('.fleetLive'),{data:s.data,today:parisToday,fetchPositions:()=>api.fleetPositions(),photo:carArt,preview:api.preview===true,isCurrent:()=>s.me?.id===uid&&isAdmin()&&s.route==='fleetLive'&&location.hash==='#fleetLive'});}
    }
    async function filterSubmit(form){
      const values=new FormData(form),start=String(values.get('start')),end=String(values.get('end')),city=String(values.get('city')||'');
      if(!core.rentalDays(start,end)||core.rentalDays(start,end)>365||start<parisToday()){toast('Dates invalides (de 1 à 365 jours, à partir d’aujourd’hui).');return}
      const generation=s.generation,seq=++filterSeq,fromHome=form.id==='homeSearch',submit=form.querySelector('button[type=submit]');if(submit)submit.disabled=true;
      try{const ids=await api.availability(start,end,city);if(generation!==s.generation||seq!==filterSeq)return;
        s.filter={...s.filter,cat:fromHome?'':s.filter.cat,start,end,city,query:fromHome?'':String(values.get('query')||'').trim(),brand:fromHome?'':String(values.get('brand')||''),fuel:fromHome?'':String(values.get('fuel')||''),sort:fromHome?'':String(values.get('sort')||''),onlyAvailable:fromHome?true:values.has('available'),favorites:!fromHome&&values.has('favorites')};s.availability=new Set(ids);s.notice='';if(fromHome)navigate('fleet');else render();}
      catch(e){if(generation===s.generation&&seq===filterSeq)toast(errorText(e))}finally{if(submit?.isConnected)submit.disabled=false}
    }
    async function vehicleDatesSubmit(form){
      const v=getCar(s.routeId),d=new FormData(form),start=String(d.get('start')),end=String(d.get('end'));
      if(!v||v.on_request||!core.rentalDays(start,end)||core.rentalDays(start,end)>365||start<parisToday()){toast('Choisissez une période valide.');return}
      const seq=++filterSeq,gen=s.generation,id=v.id;const submit=form.querySelector('button[type=submit]');if(submit)submit.disabled=true;
      try{const ids=await api.availability(start,end,v.city);if(seq!==filterSeq||gen!==s.generation||s.routeId!==id||s.route!=='vehicle')return;s.filter={...s.filter,start,end,city:v.city,onlyAvailable:false};s.availability=new Set(ids);render()}
      catch(e){if(gen===s.generation&&seq===filterSeq)toast(errorText(e))}finally{if(submit?.isConnected)submit.disabled=false}
    }
    async function datesSubmit(form){
      const d=s.draft,values=new FormData(form),start=String(values.get('start')),end=String(values.get('end')),vehicleId=String(values.get('vehicleId'));
      if(!core.rentalDays(start,end)||core.rentalDays(start,end)>365||start<parisToday()||(!getCar(vehicleId)?.is_active||getCar(vehicleId)?.on_request)){toast('Choisissez un véhicule et une période valides (1 à 365 jours).');return}
      Object.assign(d,{start,end,vehicleId,serverQuote:null,receipt:null});
      const gen=s.generation;s.busy=true;const submit=form.querySelector('button[type=submit]');if(submit)submit.disabled=true;
      try{const ids=await api.availability(start,end,getCar(vehicleId).city);if(gen!==s.generation||s.draft!==d)return;
        if(!ids.includes(vehicleId)){toast('Ce véhicule n’est pas disponible sur cette période.');return}
        d.step=2;s.notice='';s.busy=false;render();}
      catch(e){toast(errorText(e))}finally{s.busy=false;if(submit?.isConnected)submit.disabled=false}
    }
    async function requestQuote(){
      const d=s.draft,uid=s.me?.id;
      if(!d||d.step!==2||s.busy||s.me?.role!=='client')return;
      s.busy=true;s.notice='';render();
      try{
        const q=await api.quote({vehicleId:d.vehicleId,start:d.start,end:d.end,options:d.options});
        if(s.me?.id!==uid||s.draft!==d)return;
        if(!q||q.days!==core.rentalDays(d.start,d.end)||!Number.isSafeInteger(q.total))throw new Error('incomplete quote');
        d.serverQuote=q;d.step=3;s.notice='Devis calculé par Supabase.';
      }catch(e){if(s.me?.id===uid&&s.draft===d)toast(errorText(e))}
      finally{s.busy=false;if(s.me?.id===uid&&s.draft===d)render()}
    }
    async function submitBooking(){
      const d=s.draft;
      if(s.busy||!d||d.step!==3||!d.serverQuote||s.me?.role!=='client')return;
      // Preserve the request identifier if the first response is lost.
      if(!d.requestId)d.requestId=crypto.randomUUID();
      d.attempted=true;s.busy=true;render();const uid=s.me.id;
      try{
        const result=reservationResult(await api.reserveQuoted({vehicleId:d.vehicleId,start:d.start,end:d.end,options:d.options,requestId:d.requestId,quote:d.serverQuote}));
        if(!result?.id||Number(result.total_cents)!==d.serverQuote.total||Number(result.daily_rate_cents)!==d.serverQuote.dailyRate||Number(result.option_daily_cents)!==d.serverQuote.optionDaily||result.vehicle_id!==d.vehicleId||result.start_date!==d.start||result.end_date!==d.end)throw new Error('incomplete response');
        if(s.me?.id!==uid||s.draft!==d)return;
        d.receipt=result;d.step=4;s.notice='Demande enregistrée dans Supabase.';render();
        await refresh({clearOnError:false});
      }catch(e){if(s.me?.id===uid&&s.draft===d){
        // Definitive PostgreSQL rejections roll back the request. Transport or
        // unknown errors retain the exact nonce and quote for an idempotent retry.
        if(e?.code==='P3001'||e?.code==='23P01'||e?.code==='22023'){
          d.attempted=false;d.requestId=null;d.serverQuote=null;d.step=e.code==='P3001'?2:1;
        }
        toast(errorText(e));
      }}
      finally{s.busy=false;if(s.me?.id===uid&&s.draft===d)render()}
    }
    async function openReservationDetail(id,force=false){
      if(!s.me||!(isAdmin()?s.data.reservations.some(r=>r.id===id):clientTrip(id)))return;
      if(!force&&s.reservationDetail?.id===id){s.reservationDetail=null;render();return}
      const uid=s.me.id,detail={id,loading:true,events:[],error:''};s.reservationDetail=detail;render();
      try{detail.events=await api.reservationEvents(id)}catch(e){detail.error=errorText(e)}
      finally{detail.loading=false;if(s.me?.id===uid&&s.reservationDetail===detail)render()}
    }
    async function manualRequestSubmit(form){
      const car=getCar(s.routeId);
      if(isAdmin()||s.route!=='quoteRequest'||!car?.is_active||!car.on_request||s.manualError)return;
      const values=new FormData(form),prev=s.manualAttempts.get(car.id);
      const start=String(values.get('start')||''),end=String(values.get('end')||''),details=String(values.get('details')||'').trim();
      if(!prev&&(!core.rentalDays(start,end)||core.rentalDays(start,end)>365||start<parisToday()||details.length>500)){toast('Vérifiez les dates et les précisions.');return}
      const attempt=prev||{vehicleId:car.id,start,end,details,requestId:crypto.randomUUID()};
      s.manualAttempts.set(car.id,attempt);s.busy=true;render();const uid=s.me.id;
      try{
        const q=reservationResult(await api.requestManualQuote(attempt));
        if(!q?.id||q.vehicle_id!==car.id||q.start_date!==attempt.start||q.end_date!==attempt.end)throw Error('incomplete response');
        if(s.me?.id!==uid)return;
        s.manualAttempts.delete(car.id);s.manualFilter='';navigate('quotes');await refresh({clearOnError:false});
        toast('Demande de devis enregistrée.');
      }catch(e){if(s.me?.id===uid){
        if(['22023','42501'].includes(e?.code))s.manualAttempts.delete(car.id);
        toast(errorText(e));
      }}finally{if(s.me?.id===uid){s.busy=false;render()}}
    }
    async function manualOfferSubmit(form){
      if(!isAdmin()||s.route!=='quotes'||s.manualError)return;
      const id=form.dataset.quoteId,q=s.manualQuotes.find(x=>x.id===id),values=new FormData(form);
      const totalCents=manual.parseAmount(values.get('amount')),details=String(values.get('details')||'').trim();
      if(!q||q.status!=='requested'||totalCents===null||details.length>500){toast('Vérifiez le montant et les détails de la proposition.');return}
      if(!confirm('Présenter cette proposition de '+money(totalCents)+' au client ? Aucun contrat ni paiement.'))return;
      await mutate(()=>api.offerManualQuote({id,totalCents,details}),'Proposition enregistrée.');
    }
    async function manualRespond(id,status){
      if(s.route!=='quotes'||s.manualError)return;
      const q=(isAdmin()?s.manualQuotes:ownQuotes()).find(x=>x.id===id);
      if(!q)return;
      if(isAdmin()?status!=='rejected'||!['requested','offered'].includes(q.status):
        status==='withdrawn'?q.status!=='requested':status==='declined'?q.status!=='offered':status==='accepted'?manual.displayStatus(q,parisToday())!=='offered':true)return;
      const expectedTotal=status==='accepted'?Number(q.total_cents):null;
      if(status==='accepted'&&!confirm('Confirmer votre intérêt pour '+money(expectedTotal)+' ? Aucun véhicule ne sera réservé ni payé.'))return;
      if(status!=='accepted'&&!confirm('Clôturer cette demande de devis ?'))return;
      await mutate(()=>api.respondManualQuote({id,status,expectedTotal}),'État du devis mis à jour.');
    }
    async function startTestCheckout(id){
      if(s.route!=='payments'||isAdmin()||api.stripeTestEnabled!==true||s.paymentError)return;
      const r=s.data.reservations.find(r=>r.id===id&&r.customer_id===s.me.id),p=ownLedger().find(x=>x.reservation_id===id);
      if(!payments.eligible(r,p,parisToday()))return;
      const deposit=payments.depositBreakdown(r.total_cents);
      if(!confirm('Simuler l’acompte de 30 % ('+money(deposit.deposit)+') sur Stripe ? Aucun argent réel. Utilisez uniquement une carte de test.'))return;
      s.busy=true;const uid=s.me.id;
      try{
        const result=await api.startTestCheckout(id),url=result?.test===true?payments.safeCheckout(result.url):null;
        if(!url)throw Error('invalid checkout');
        if(s.me?.id===uid&&s.route==='payments')location.assign(url);
      }catch{if(s.me?.id===uid)toast('La session test ne peut pas être ouverte. Actualisez le suivi et réessayez, ou contactez l’administration.')}
      finally{if(s.me?.id===uid)s.busy=false}
    }
    async function mutate(action,message){
      if(s.busy||!s.me)return;
      s.busy=true;const uid=s.me.id;
      try{await action();if(s.me?.id!==uid)return;s.notice=message;await refresh({clearOnError:false})}
      catch(e){if(s.me?.id===uid)toast(errorText(e))}
      finally{s.busy=false}
    }
    async function fleetIntelSubmit(form){
      if(!I||!isAdmin()||s.route!=='fleetIntel'||s.fiError||s.busy)return;
      const f=new FormData(form),today=parisToday(),str=k=>String(f.get(k)||'').trim();
      let mode,payload,success,fn;
      if(form.id==='fiMaintenanceForm'&&s.fiForm==='maintenance'){
        mode='maintenance';payload={vehicle_id:str('vehicleId'),title:str('title'),due_on:str('due'),notes:str('notes')};
        if(!getCar(payload.vehicle_id)||!I.validService(payload,today)){toast('Vérifiez l’intervention, le véhicule et la date.');return}
        success='Entretien planifié.';fn=p=>api.recordFleetMaintenance(p);
      }else if(form.id==='fiExpenseForm'&&s.fiForm==='expense'){
        mode='expense';payload={vehicle_id:str('vehicleId'),category:str('category'),description:str('description'),incurred_on:str('date'),amount_cents:I.parseAmount(str('amount'))};
        if(!getCar(payload.vehicle_id)||!I.validExpense(payload,today)){toast('Vérifiez le montant exact, le véhicule et la date.');return}
        success='Dépense enregistrée.';fn=p=>api.recordFleetExpense(p);
      }else if(form.id==='fiCompleteForm'&&s.fiForm==='complete'){
        const id=form.dataset.id,row=s.fiOps.maintenance.find(r=>r.id===id&&!r.completed_on);
        mode='complete';payload={id,completed_on:str('completed'),odometer_km:str('km')===''?null:Number(str('km'))};
        if(!row||id!==s.fiComplete||!I.validCompletion(payload,today)){toast('Vérifiez la date de réalisation et le kilométrage.');return}
        success='Entretien clôturé.';fn=p=>api.completeFleetMaintenance(p);
      }else return;
      const signature=JSON.stringify(payload),attempt=s.fiAttempt;
      if(attempt&&(attempt.mode!==mode||attempt.signature!==signature)){toast('Une opération précédente est à vérifier. Actualisez le registre ou réessayez exactement la même saisie.');return}
      if(!attempt){if(!payload.id)payload.id=crypto.randomUUID();s.fiAttempt={mode,signature,payload};}
      const uid=s.me.id,active=s.fiAttempt;s.busy=true;
      try{await fn(active.payload);if(s.me?.id!==uid)return;s.fiAttempt=null;s.fiForm='';s.fiComplete='';s.notice=success;await refresh({clearOnError:false})}
      catch(e){if(s.me?.id===uid){if(['42501','22023','23503','23514'].includes(e?.code)){s.fiAttempt=null;toast('Saisie refusée par le serveur. Vérifiez les données et vos droits.')}else toast('Écriture non confirmée. Réessayez exactement la même saisie ou actualisez le registre.');}}
      finally{s.busy=false}
    }
    async function vehicleSubmit(form){
      if(!isAdmin()||!s.editVehicle)return;
      const values=new FormData(form),price=Number(values.get('price')),seats=Number(values.get('seats'));
      const fields=Object.fromEntries(['brand','model','city','category','fuel','transmission','color'].map(k=>[k,String(values.get(k)||'').trim()]));
      if(!fields.brand||!fields.model||!fields.city||!fields.category||!fields.fuel||!['Manuelle','Automatique','À confirmer'].includes(fields.transmission)||
        !Number.isInteger(seats)||seats<1||seats>20||!Number.isFinite(price)||price<1||price>10000||Math.abs(price*100-Math.round(price*100))>1e-6){toast('Vérifiez les caractéristiques et le prix.');return}
      for(const key of ['image_url','source_url']){
        const raw=String(values.get(key)||'').trim();
        if(raw&&!root.DriveMedia.safeUrl(raw)){toast('Utilisez une URL HTTPS valide, sans identifiants.');return}
        fields[key]=raw?root.DriveMedia.safeUrl(raw):null;
      }
      Object.assign(fields,{seats,daily_rate_cents:Math.round(price*100),color:safeColor(fields.color),is_active:values.has('active'),on_request:values.has('on_request')});
      const id=s.editVehicle.id;
      await mutate(async()=>{await api.saveVehicle(fields,id);s.editVehicle=null},'Véhicule enregistré.');
    }
    function liveFleet(e){const form=e.target.closest?.('#fleetFilter');if(!s.me||s.route!=='fleet'||!form)return false;const name=e.target.name;if(['query','brand','fuel','sort','favorites'].includes(name)){filterSeq++;s.filter[name]=name==='favorites'?e.target.checked:e.target.value;fleetResults();return true}if(['city','start','end'].includes(name)){filterSeq++;s.availability=null;s.filter.onlyAvailable=false;const check=form.querySelector('[name=available]');if(check)check.checked=false;const status=$('#fleetAvailability');if(status)status.textContent='Dates ou ville modifiées : vérifiez à nouveau la disponibilité.';fleetResults();return true}return false}
    document.addEventListener('input',e=>{if(isAdmin()&&s.route==='admin'&&e.target.id==='studioSearch'){const el=$('#studioSearchResults');if(el)el.innerHTML=root.DriveAdmin.searchResults(s.data,e.target.value.slice(0,120));return}if(e.target.name==='query')liveFleet(e);if(s.me&&s.route==='vehicle'&&['fdStart','fdEnd'].includes(e.target.id)){filterSeq++;s.availability=null;const v=getCar(s.routeId),start=$('#fdStart').value,end=$('#fdEnd').value;const el=$('#vehicleEstimate'),status=$('#vehicleDateStatus');if(el&&v)el.innerHTML=vehicleEstimate(v,start,end);if(status)status.textContent='Vérifiez la disponibilité pour les nouvelles dates.'}});
    document.addEventListener('change',e=>{
      if(liveFleet(e))return;
      if(isAdmin()&&!s.busy&&s.route==='fleetIntel'&&e.target.id==='fiVehicleSelect'&&getCar(e.target.value)){s.fiVehicle=e.target.value;s.fiTab='vehicle';s.fiBin=-1;s.fiForm='';s.fiComplete='';render();$('#fiVehicleSelect')?.focus?.();return}
      if(isAdmin()&&!s.busy&&s.route==='admin'&&e.target.id==='signatureChartDate'&&root.DriveAdmin.activityDetails(s.data,parisToday(),s.studioPeriod).days.some(d=>d.day===e.target.value)){s.studioChartDay=e.target.value;render();$('#signatureChartDate')?.focus?.();return}
      if(isAdmin()&&!s.busy&&s.route==='planning'&&e.target.id==='planningDate'){const day=e.target.value;if(/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day+'T12:00:00Z'))&&new Date(day+'T12:00:00Z').toISOString().slice(0,10)===day){s.week=day;s.planningDay=day;render();$('#planningDate')?.focus?.()}return}
      if(isAdmin()&&!s.busy&&s.route==='admin'&&e.target.id==='studioVehicle'&&getCar(e.target.value)){
        s.studioVehicle=e.target.value;render();$('#studioVehicle')?.focus?.();return;
      }
      if(!s.me||s.busy||s.route!=='booking'||s.draft?.step!==1||!['bVehicle','bStart','bEnd'].includes(e.target.id))return;
      const d=s.draft;d.vehicleId=$('#bVehicle').value;d.start=$('#bStart').value;d.end=$('#bEnd').value;d.serverQuote=null;
      const v=getCar(d.vehicleId);$('#connectedVehicleArt').innerHTML=v?carArt(v):'';$('#connectedVehicleName').textContent=v?v.brand+' '+v.model:'Votre réservation';
      $('#connectedQuote').innerHTML=quoteLine(d);
    });
    document.addEventListener('submit',async e=>{
      if(!['connectedAuth','fleetFilter','homeSearch','vehicleDates','bookingDates','planningFilter','fleetAdminFilter','vehicleForm','reservationFilter','manualRequestForm','manualFilter','fiMaintenanceForm','fiExpenseForm','fiCompleteForm'].includes(e.target.id)&&!e.target.id?.startsWith('manualOfferForm-'))return;
      e.preventDefault();if(e.target.id==='connectedAuth'){await submitAuth(e.target);return}
      if(!s.me||s.busy)return;
      if(['fiMaintenanceForm','fiExpenseForm','fiCompleteForm'].includes(e.target.id)){await fleetIntelSubmit(e.target);return}
      if(isAdmin()&&e.target.id==='planningFilter'&&s.route==='planning'){const f=new FormData(e.target);planningQuery=String(f.get('query')||'').trim().slice(0,120);s.planningStatus=['confirmed','pending'].includes(f.get('status'))?f.get('status'):'';s.planningVehicle='';render();return}
      if(isAdmin()&&e.target.id==='fleetAdminFilter'&&s.route==='fleetAdmin'){const f=new FormData(e.target);fleetAdminQuery=String(f.get('query')||'').trim().slice(0,120);s.fleetAdminBrand=s.data.vehicles.some(v=>v.brand===f.get('brand'))?f.get('brand'):'';render();return}
      if(e.target.id==='reservationFilter'&&['reservations','client'].includes(s.route)){
        const values=new FormData(e.target),status=String(values.get('status')||'');
        s.reservationFilter={status:Object.hasOwn(statuses,status)?status:'',query:String(values.get('query')||'').trim().slice(0,120)};
        s.reservationDetail=null;render();return;
      }
      if(e.target.id==='manualFilter'&&s.route==='quotes'){const f=String(new FormData(e.target).get('status')||'');s.manualFilter=Object.hasOwn(manual.labels,f)?f:'';render();return}
      if(e.target.id==='manualRequestForm'){await manualRequestSubmit(e.target);return}
      if(e.target.id?.startsWith('manualOfferForm-')){await manualOfferSubmit(e.target);return}
      if(['fleetFilter','homeSearch'].includes(e.target.id))await filterSubmit(e.target);
      if(e.target.id==='vehicleDates')await vehicleDatesSubmit(e.target);
      if(e.target.id==='bookingDates')await datesSubmit(e.target);
      if(e.target.id==='vehicleForm')await vehicleSubmit(e.target);
    });
    document.addEventListener('click',async e=>{
      const t=e.target.closest('button[data-action],button[data-auth],button[data-go],button[data-favorite],button[data-compare],button[data-option],button[data-review],button[data-week],button[data-edit]');
      if(!t)return;
      const d=t.dataset;
      if(d.auth){s.authMode=d.auth;s.authNotice='';renderAuth();return}
      if(d.action==='refresh'){await refresh();return}
      if(d.action==='browseGuest'&&!s.me&&!s.recovery){guestIntent=null;history.replaceState(null,'','#home');openGuest();return}
      if(!s.me)return;
      if(d.action==='logout'){
        stopFleetMap?.();stopFleetMap=null;
        history.replaceState(null,'','#login');const gen=++s.generation;try{await api.signOut();clearSession();s.authMode='login';s.authNotice='Déconnecté.';renderAuth()}
        catch{if(gen===s.generation){clearSession();s.authNotice='Déconnexion non confirmée. Réessayez la connexion ou fermez le navigateur.';renderAuth()}}return;
      }
      if(s.busy)return;
      if(d.action==='checkingReservation'&&isAdmin()&&S&&s.data.reservations.some(r=>r.id===d.id&&r.status==='confirmed')){
        const sc=s.scState;if(sc.busy||sc.pending){toast('Une inspection est en cours de vérification. Revenez dans Smart Checking.');return}
        if(sc.draft&&sc.draft.reservation_id!==d.id&&!window.confirm('Abandonner la saisie non enregistrée ?'))return;
        if(!sc.draft||sc.draft.reservation_id!==d.id){sc.draft=null;sc.prior=null;sc.record=null;sc.comparison=null;sc.tab='dossiers';sc.query=d.id;sc.filter='all';sc.loaded=false;sc.message=''}
        navigate('smartChecking');return;
      }
      if(d.go){if(d.go==='booking'&&s.route==='vehicle'){const start=$('#fdStart')?.value,end=$('#fdEnd')?.value;if(start&&end&&core.rentalDays(start,end)>0&&core.rentalDays(start,end)<=365&&start>=parisToday()){s.filter.start=start;s.filter.end=end}}if(d.go==='client'&&!isAdmin()){s.clientTab=s.route==='booking'?'trips':'overview';s.clientTripFilter='all';s.reservationFilter={query:'',status:''};s.reservationDetail=null}if(d.go==='quotes')s.manualFilter='';if(d.cat!==undefined){s.filter.cat=d.cat;s.filter.query=''}if(d.go==='reservations'&&isAdmin()){s.reservationFilter={query:'',status:''};s.reservationDetail=null}navigate(d.go,d.id||'');return}
      if(['clientDemoConfirm','clientDemoDeposit'].includes(d.action)&&api.preview===true&&api.demoClientTest===true&&s.me?.role==='client'&&s.route==='payments'&&clientTrip(d.id)){await mutate(()=>api.simulateClientPurchase(d.id,d.action==='clientDemoConfirm'?'confirm':'deposit'),'Simulation enregistrée. Aucun paiement réel.');return}
      if(d.action==='testCheckout'){await startTestCheckout(d.id);return}
      if(d.action==='manualRespond'){await manualRespond(d.id,d.verb);return}
      if(d.action==='printDocument'&&document.querySelector('.printDocument')&&['quoteDocument','reservationDocument'].includes(s.route)){window.print();return}
      if(d.action==='menu'){const menu=$('#connectedMobile');menu.hidden=!menu.hidden;t.setAttribute?.('aria-expanded',String(!menu.hidden));return}
      if(d.action==='fleetReset'){filterSeq++;s.filter={query:'',cat:'',city:'',brand:'',fuel:'',sort:'',start:parisToday(),end:core.addDays(parisToday(),3),onlyAvailable:false,favorites:false};s.availability=null;render();return}
      if(!isAdmin()&&s.route==='client'&&C){
        if(d.action==='clientTab'&&Object.hasOwn(C.labels,d.id)){s.clientTab=d.id;s.reservationDetail=null;if(d.id==='trips'||d.id==='overview'){s.clientTripFilter='all';s.reservationFilter={query:'',status:''}}render();window.scrollTo?.(0,0);return}
        if(d.action==='clientTripFilter'&&['all','future','pending','history'].includes(d.id)){s.clientTripFilter=d.id;s.clientTab='trips';s.reservationFilter={query:'',status:''};s.reservationDetail=null;render();return}
        if(d.action==='clientOpenTrip'&&clientTrip(d.id)){s.clientTab='trips';s.clientTripFilter='all';s.reservationFilter={query:d.id,status:''};s.reservationDetail=null;await openReservationDetail(d.id);return}
        if(d.action==='clientCalendar'){const r=clientTrip(d.id),ics=r&&C.calendar(r,s.data.vehicles);if(!ics)return;const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='idrive-location-'+String(r.id).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60)+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
        if(d.action==='clientRebook'){const r=clientTrip(d.id),v=r&&getCar(r.vehicle_id);if(!r||!['history','cancelled'].includes(C.tripState(r,parisToday()))||!v?.is_active||v.on_request)return;s.filter.start=parisToday();s.filter.end=core.addDays(parisToday(),3);s.availability=null;s.draft=null;navigate('booking',v.id);return}
        if(d.action==='clientResetPassword'&&s.clientTab==='account'&&api.preview!==true&&s.me.email&&typeof api.resetPassword==='function'){if(!confirm('Envoyer un lien de réinitialisation à l’adresse de votre compte ?'))return;const uid=s.me.id;s.busy=true;try{await api.resetPassword(s.me.email,location.origin+location.pathname);if(s.me?.id===uid)toast('Lien de réinitialisation demandé. Consultez votre messagerie.')}catch{if(s.me?.id===uid)toast('Envoi indisponible. Réessayez plus tard.')}finally{if(s.me?.id===uid)s.busy=false}return}
      }
      if(d.action==='clientStatus'&&s.route==='client'&&!isAdmin()){s.clientTripFilter='all';s.clientTab='trips';s.reservationFilter={query:'',status:Object.hasOwn(statuses,d.id)?d.id:''};render();return}
      if(d.action==='adminPending'&&isAdmin()){s.reservationFilter={query:'',status:'pending'};navigate('reservations');return}
      if(d.favorite){const id=d.favorite;if(!getCar(id)?.is_active&&!s.data.favorites.includes(id))return;await mutate(()=>api.setFavorite(id,!s.data.favorites.includes(id)),'Favoris synchronisés.');return}
      if(d.compare){const id=d.compare;if(!getCar(id)?.is_active)return;if(s.compare.includes(id))s.compare=s.compare.filter(x=>x!==id);else if(s.compare.length<3)s.compare=[...s.compare,id];else {toast('Retirez un modèle avant d’en ajouter un autre.');return}render();return}
      if(d.option&&s.draft?.step===2&&Object.hasOwn(core.OPTION_PRICES,d.option)){const o=s.draft.options;s.draft.options=o.includes(d.option)?o.filter(x=>x!==d.option):[...o,d.option];s.draft.serverQuote=null;render();return}
      if(d.action==='bookPrev'&&s.draft&&!s.draft.attempted&&s.draft.step>1&&s.draft.step<4){s.draft.step--;s.draft.serverQuote=null;render();return}
      if(d.action==='bookReview'&&s.draft?.step===2){await requestQuote();return}
      if(d.action==='bookSubmit'){await submitBooking();return}
      if(d.action==='resClear'){if(!isAdmin())s.clientTripFilter='all';s.reservationFilter={query:'',status:''};s.reservationDetail=null;render();return}
      if(d.action==='resDetail'||d.action==='resRetry'){await openReservationDetail(d.id,d.action==='resRetry');return}
      if(d.review&&['confirmed','cancelled'].includes(d.review)){
        if(!isAdmin()&&(s.route!=='client'||d.review!=='cancelled'||clientTrip(d.id)?.status!=='pending'))return;
        if(d.review==='cancelled'&&!confirm('Annuler cette réservation ?'))return;
        await mutate(async()=>{await api.review(d.id,d.review);s.reservationDetail=null},'Statut mis à jour.');return;
      }
      if(isAdmin()){
        if(s.route==='commandCenter'&&I&&['ccFleet','ccMaintenance'].includes(d.action)&&getCar(d.id)){s.fiVehicle=d.id;s.fiTab='vehicle';s.fiBin=-1;s.fiForm='';s.fiComplete='';navigate('fleetIntel');return}
        if(I){
          if((d.action==='fiVehicle'&&['fleetIntel','fleetAdmin'].includes(s.route)||d.action==='fiGpsVehicle'&&s.route==='fleetLive')&&getCar(d.id)){s.fiVehicle=d.id;s.fiTab='vehicle';s.fiBin=-1;s.fiForm='';s.fiComplete='';navigate('fleetIntel');return}
          if(s.route==='fleetIntel'){
            if(d.action==='fiTab'&&['overview','vehicle','maintenance','expenses','copilot'].includes(d.id)){s.fiTab=d.id;s.fiForm='';s.fiComplete='';s.fiBin=-1;render();return}
            if(d.action==='fiPeriod'&&[30,90,365].includes(Number(d.id))){s.fiPeriod=Number(d.id);s.fiBin=-1;render();return}
            if(d.action==='fiChart'&&Number.isInteger(Number(d.id))&&Number(d.id)>=0&&Number(d.id)<12){s.fiBin=Number(d.id);render();$('#app button[data-action="fiChart"][data-id="'+s.fiBin+'"]')?.focus?.();return}
            if(d.action==='fiAdd'){s.editVehicle={is_active:true,color:'#7c8189',seats:5};navigate('fleetAdmin');return}
            if(d.action==='fiEdit'&&getCar(d.id)){s.editVehicle={...getCar(d.id)};navigate('fleetAdmin');return}
            if(d.action==='fiForm'&&!s.fiError&&s.data.vehicles.length&&['maintenance','expense'].includes(d.id)){s.fiForm=d.id;s.fiComplete='';render();$('.fi-entry')?.scrollIntoView?.({block:'nearest'});return}
            if(d.action==='fiComplete'&&!s.fiError&&s.fiOps.maintenance.some(r=>r.id===d.id&&!r.completed_on)){s.fiForm='complete';s.fiComplete=d.id;render();$('.fi-entry')?.scrollIntoView?.({block:'nearest'});return}
            if(d.action==='fiCloseForm'){if(s.fiAttempt){toast('Une écriture reste à vérifier. Actualisez le registre avant de fermer la saisie.');return}s.fiForm='';s.fiComplete='';render();return}
          }
        }
        if(d.action==='studioTheme'&&studioRoutes.includes(s.route)){s.studioTheme=s.studioTheme==='dark'?'light':'dark';try{localStorage.setItem('idrive-admin-signature-theme',s.studioTheme)}catch{}render();$('#app button[data-action="studioTheme"]')?.focus();return}
        if(d.action==='studioResView'&&s.route==='reservations'&&['list','board'].includes(d.id)){s.reservationView=d.id;render();return}
        if(d.action==='studioExportReservations'&&s.route==='reservations'){const blob=new Blob([root.DriveAdmin.reservationCsv(reservationFilter(s.data.reservations,s.reservationFilter,true),s.data.vehicles)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='idrive-reservations-'+parisToday()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
        if(d.action==='studioAgenda'&&s.route==='admin'&&Array.from({length:7},(_,i)=>core.addDays(parisToday(),i)).includes(d.id)){s.week=d.id;s.planningDay=d.id;planningQuery='';s.planningStatus='';s.planningVehicle='';navigate('planning');return}
        if(d.action==='dashboardPlanningVehicle'&&['admin','fleetAdmin'].includes(s.route)&&getCar(d.id)){const v=getCar(d.id);planningQuery=v.brand+' '+v.model;s.planningVehicle=d.id;s.planningStatus='';s.week=parisToday();s.planningDay=s.week;navigate('planning');return}
        if(d.action==='planningDay'&&s.route==='planning'&&Array.from({length:7},(_,i)=>core.addDays(s.week,i)).includes(d.id)){s.planningDay=d.id;render();return}
        if(d.action==='planningReset'&&s.route==='planning'){planningQuery='';s.planningStatus='';s.planningVehicle='';render();return}
        if(d.action==='fleetAdminState'&&s.route==='fleetAdmin'&&['','available','occupied','pending','quote','inactive'].includes(d.id)){s.fleetAdminState=d.id;render();return}
        if(d.action==='fleetAdminReset'&&s.route==='fleetAdmin'){fleetAdminQuery='';s.fleetAdminState='';s.fleetAdminBrand='';render();return}
        if(d.action==='dashboardReservation'&&['admin','planning','commandCenter'].includes(s.route)&&s.data.reservations.some(r=>r.id===d.id)){s.reservationFilter={query:d.id,status:''};navigate('reservations');return}
        if(s.route==='admin'){
          if(d.action==='studioFilterStatus'&&Object.hasOwn(statuses,d.id)){s.reservationFilter={query:'',status:d.id};navigate('reservations');return}
          if(d.action==='studioPeriod'&&[7,14,30].includes(Number(d.id))){s.studioPeriod=Number(d.id);s.studioChartDay='';render();return}
          if(d.action==='studioChartDay'&&root.DriveAdmin.activityDetails(s.data,parisToday(),s.studioPeriod).days.some(day=>day.day===d.id)){s.studioChartDay=d.id;render();document.querySelector(`[data-action="studioChartDay"][data-id="${d.id}"]`)?.focus?.();return}
          if(d.action==='dashboardEdit'&&getCar(d.id)){s.editVehicle={...getCar(d.id)};navigate('fleetAdmin');return}
          if(d.action==='dashboardAdd'){s.editVehicle={is_active:true,color:'#7c8189',seats:5};navigate('fleetAdmin');return}
        }
        if(d.week&&s.route==='planning'&&[-7,0,7].includes(Number(d.week))){const delta=Number(d.week);s.week=delta===0?parisToday():core.addDays(s.week,delta);s.planningDay=delta===0?s.week:core.addDays(s.planningDay,delta);render();return}
        if(d.action==='vehicleNew'&&s.route==='fleetAdmin'){s.editVehicle={is_active:true,color:'#7c8189',seats:5};render();$('#signatureFleetEditor')?.scrollIntoView?.({block:'start'});return}
        if(d.action==='vehicleClose'){s.editVehicle=null;render();return}
        if(d.edit&&s.route==='fleetAdmin'&&getCar(d.edit)){s.editVehicle={...getCar(d.edit)};render();$('#signatureFleetEditor')?.scrollIntoView?.({block:'start'});return}
      }
    });
    window.addEventListener('hashchange',()=>{filterSeq++;if(s.me){s.notice='';s.reservationDetail=null;render();window.scrollTo?.(0,0)}else if(guest&&!s.recovery){if(location.hash==='#login'){guest.stop();renderAuth()}else if(!openGuest())renderAuth()}});
    window.addEventListener('focus',()=>{if(s.me&&!s.busy&&!s.editVehicle&&!s.fiForm&&!s.bcState?.form&&!s.bcState?.busy&&!(s.route==='liveJourney'&&liveJourney?.editing())&&!['exclusive','exclusiveAdmin','fleetLive','booking','quoteRequest','quotes','quoteDocument','reservationDocument','payments',...(ng?root.DriveNext.allRoutes:[])].includes(s.route))void refresh({clearOnError:false})});
    api.onAuthChange((event,hasSession)=>{
      if(event==='PASSWORD_RECOVERY'){clearSession();s.recovery=true;s.authNotice='Choisissez un nouveau mot de passe.';renderAuth();return}
      if(event==='SIGNED_OUT'){clearSession();s.recovery=false;s.authMode='login';renderAuth();return}
      if((event==='SIGNED_IN'||event==='USER_UPDATED')&&hasSession&&!s.recovery&&!s.authBusy)setTimeout(()=>void refresh(),0);
    });
    if(typeof window.setInterval==='function'&&typeof document.visibilityState==='string')window.setInterval(()=>{if(s.me&&(isAdmin()?['admin','reservations','planning','fleetAdmin','fleetIntel','business','commandCenter'].includes(s.route):['client','liveJourney'].includes(s.route))&&!(s.route==='liveJourney'&&liveJourney?.editing())&&!s.busy&&!s.editVehicle&&!s.fiForm&&!s.bcState?.form&&!s.bcState?.busy&&!s.reservationDetail&&document.visibilityState==='visible'&&!document.activeElement?.matches?.(s.route==='liveJourney'?'input,select,textarea':'input,select,textarea,button')&&!document.querySelector?.('dialog[open]'))void refresh({clearOnError:false})},30000);
    $('#chatOpen').hidden=true;$('#chatPanel').hidden=true;$('#loader').classList.add('hide');
    document.body.classList.add('connectedMode');
    return refresh();
  }
  if(typeof module==='object'&&module.exports)module.exports={esc,parisToday,safeColor,reservationResult,reservationFilter,formatTimestamp};
  else root.startConnectedIDrive=startConnectedIDrive;
})(typeof globalThis!=='undefined'?globalThis:this);
