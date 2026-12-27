/* ---------- DATA ---------- */
const {OPTION_PRICES, ADMIN_ROUTES, dateKey, parseDay, addDays, rentalDays, quote:baseQuote, hasConflict, canBook, readJSON, writeJSON, routeAllowed, balance}=DriveCore;
const cars=DriveFleet.map(c=>({...c}));
const cities=[['Rennes',48.1173,-1.6778,cars.length]];
const sampleRows=[
 ['DR-1048','Camille Martin','bcl-25','2026-09-21','2026-09-24','Confirmée'],
 ['DR-1049','Thomas Bernard','bcl-26','2026-09-22','2026-09-28','Confirmée'],
 ['DR-1050','Sarah Leroy','bcl-27','2026-09-23','2026-09-26','En attente'],
 ['DR-1051','Lucas Moreau','bcl-07','2026-09-24','2026-09-27','Confirmée'],
 ['DR-1052','Emma Petit','bcl-28','2026-09-25','2026-09-30','Confirmée'],
 ['DR-1053','Hugo Durand','bcl-38','2026-09-26','2026-09-29','Confirmée']
];
let reservations=sampleRows.map(([id,client,carId,start,end,status])=>{
 const c=cars.find(c=>c.id===carId);
 return {id,client,carId,car:c.brand+' '+c.name,city:c.city,start,end,status,total:c.price*rentalDays(start,end)};
});
const txRental=(id,index)=>{const r=reservations[index];return {id,type:'in',cat:'Location',label:'Réservation '+r.id+' · '+r.car,date:r.start,amount:r.total}};
let transactions=[
 txRental('T-901',1),txRental('T-902',3),
 {id:'T-903',type:'out',cat:'Maintenance',label:'Révision — Audi A3 Sportback',date:'2026-09-20',amount:214},
 {id:'T-904',type:'out',cat:'Carburant',label:'Plein flotte agence Rennes',date:'2026-09-19',amount:340},
 txRental('T-905',4),
 {id:'T-906',type:'out',cat:'Assurance',label:'Prime mensuelle flotte',date:'2026-09-15',amount:1180},
 {id:'T-907',type:'out',cat:'Salaires',label:'Équipe agence Rennes',date:'2026-09-05',amount:3200},
 txRental('T-908',2),
 {id:'T-909',type:'out',cat:'Marketing',label:'Campagne réseaux sociaux',date:'2026-09-10',amount:480},
 {id:'T-910',type:'out',cat:'Nettoyage',label:'Prestataire détailing flotte',date:'2026-09-18',amount:260}
];
const budgets=[
{cat:'Maintenance',alloc:2500,spent:1840,color:'#ff5a2c'},
{cat:'Carburant & recharge',alloc:1800,spent:1340,color:'#e51c74'},
{cat:'Assurance',alloc:1200,spent:1180,color:'#6f8cff'},
{cat:'Salaires',alloc:3500,spent:3200,color:'#1c9d6b'},
{cat:'Marketing',alloc:900,spent:480,color:'#e8a23d'},
{cat:'Nettoyage & entretien',alloc:600,spent:410,color:'#b18cff'}
];
const validCar=id=>cars.some(c=>c.id===id);
const knownIds=ids=>Array.isArray(ids)&&ids.every(v=>typeof v==='string');
const textValue=v=>typeof v==='string';
const safeStorage=name=>{try{return window[name]}catch{return null}};
const store=safeStorage('localStorage'),session=safeStorage('sessionStorage');
const read=(key,fallback,validate)=>readJSON(store,key,fallback,validate);
const write=(key,value)=>writeJSON(store,key,value);
const validReservation=r=>r&&['id','client','car','carId','city','start','end','status'].every(k=>textValue(r[k]))&&validCar(r.carId)&&cities.some(c=>c[0]===r.city)&&['Confirmée','En attente','Annulée'].includes(r.status)&&rentalDays(r.start,r.end)>0&&Number.isFinite(r.total)&&r.total>=0;
const validTransaction=t=>t&&['id','cat','label','date'].every(k=>textValue(t[k]))&&['in','out'].includes(t.type)&&Number.isFinite(parseDay(t.date))&&Number.isFinite(t.amount)&&t.amount>0;
reservations=reservations.map(r=>({...r,carId:cars.find(c=>c.brand+' '+c.name===r.car)?.id,owner:r.id==='DR-1048'?'demo-client':null}));
reservations=read('dr-v5-fleet-v2-reservations',reservations,x=>Array.isArray(x)&&x.every(validReservation));
transactions=read('dr-v5-fleet-v2-transactions',transactions,x=>Array.isArray(x)&&x.every(validTransaction));
const firstAvailable=()=>cars.find(c=>c.available);
const state={route:'home',routeKey:'',fleetFilter:'',cat:'Tous',fuel:'Tous',sort:'popular',city:'',start:'',end:'',favoritesOnly:false,
selectedCar:firstAvailable().id,selectedColor:null,vTab:'perf',bookingStep:1,draft:null,confirmation:null,planningDate:dateKey(),
favorites:new Set(read('dr-v5-fleet-v2-favorites',[],knownIds).filter(validCar)),user:readJSON(session,'dr-v5-role','',v=>['client','admin'].includes(v)),
compareIds:[...new Set(read('dr-v5-fleet-v2-compare',['bcl-25','bcl-07','bcl-10'],knownIds).filter(validCar))].slice(0,3),maps:[]};
if(!state.compareIds.length)state.compareIds=['bcl-25','bcl-07','bcl-10'];
function uniqueId(prefix,records){let id;do{id=prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)).slice(0,13).toUpperCase()}while(records.some(r=>r.id===id));return id}
function findCar(id){return cars.find(c=>c.id===id)}
function availableOn(c,start,end,city=c.city){return !canBook(c,city,start,end,reservations)}
function saveReservations(next){if(!write('dr-v5-fleet-v2-reservations',next)){toast('Stockage local indisponible : réservation non enregistrée.');return false}reservations=next;return true}

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]))}
function carBy(id){return findCar(id)||firstAvailable()}
function fmtE(n){return n.toLocaleString('fr-FR')+' €'}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(window._tt);window._tt=setTimeout(()=>t.classList.remove('show'),2600)}

/* ---------- VEHICLE PHOTOS ---------- */
function carImg(c,cls=''){return `<div class="${cls} vehicle-photo-wrap">${DriveMedia.photo(c)}</div>`}
const priceLabel=c=>c.onRequest?'Sur devis':c.price+'€ / jour';
const known=(value,unit='')=>value==null?'À confirmer':value+unit;
const matchController=typeof DriveMatch!=='undefined'?DriveMatch.create():null;
const journeyController=typeof DriveJourneyExperience!=='undefined'?DriveJourneyExperience.create():null;
const nextController=typeof DriveNext!=='undefined'?DriveNext.create():null;
const nextRows=()=>DriveExperience.reference(cars).map(v=>({...v,is_active:findCar(v.id)?.available!==false}));
const nextReservations=()=>reservations.map(r=>({id:r.id,vehicle_id:r.carId,customer_id:r.owner||'other-demo',start_date:r.start,end_date:r.end,status:{'Confirmée':'confirmed','En attente':'pending','Annulée':'cancelled'}[r.status],daily_rate_cents:r.daily_rate_cents??Math.round((findCar(r.carId)?.price||0)*100),total_cents:Math.round(r.total*100),vehicle:nextRows().find(v=>v.id===r.carId)}));
const nextDemo=nextController&&DriveNextDemo.create({me:()=>state.user?{id:state.user==='client'?'demo-client':'demo-admin',role:state.user}:null,vehicles:nextRows,reservations:nextReservations,today:dateKey});
function quote(c,start,end,options){const v=c&&nextDemo&&nextRows().find(v=>v.id===c.id),rate=v&&nextDemo?nextDemo.rate(v,start,end)/100:c?.price;return baseQuote(c?{...c,price:rate}:c,start,end,options)}

/* ---------- NAV / LAYOUT ---------- */
function nav(){
const isAdmin=state.user==='admin';
return `<header class="topbar"><a class="brand clickable" href="#home"><span class="brandmark"><span></span></span><span class="iu-wordmark">iDrive</span></a>
<nav class="nav">
<button class="clickable" data-route="home">Accueil</button>
<button class="clickable" data-route="fleet">Flotte</button>
${matchController?'<button class="clickable" data-route="match">Match</button>':''}
${journeyController?'<button class="clickable" data-route="journeyExperience">Experience</button>':''}
${nextController?'<button class="clickable" data-route="innovation">Services</button>':''}
${isAdmin?'':'<button class="clickable" data-route="booking">Réserver</button>'}
<button class="clickable" data-route="compare">Comparer</button>
${isAdmin?'<button class="clickable" data-route="admin">Admin</button>':'<button class="clickable" data-route="client">Mon espace</button>'}
</nav>
<div class="actions">
${typeof DriveExperience!=='undefined'?DriveExperience.themeButton():''}
<button class="iconbtn clickable" id="cmdBtn" title="Recherche rapide (⌘K)">⌘</button>
<button class="iconbtn clickable ${state.favorites.size?'on':''}" id="navFavorites" title="Favoris" aria-label="Afficher les favoris">${state.favorites.size?'♥':'♡'}</button>
<button class="ghost clickable" id="logoutBtn">Déconnexion</button>
<button class="primary grad clickable" data-route="fleet">Voir les véhicules</button>
</div>
<button class="iconbtn mobileMenu clickable" id="mobileNav">☰</button>
</header>`}

/* ---------- HOME ---------- */
function home(){
const featured=cars.filter(c=>availableOn(c,dateKey(),addDays(dateKey(),1))).slice(0,6);
return `${nav()}<div class="shell x-view">
${typeof DriveExperience!=='undefined'?DriveExperience.hero(DriveExperience.reference(cars),{photo:DriveMedia.photo,action:'<button class="primary grad" data-route="fleet">Explorer la flotte</button>',detail:v=>`<button class="x-icon" data-route="vehicle" data-id="${esc(v.id)}">Découvrir ↗</button>`,secondary:'<button class="ghost" data-route="compare">Comparer les modèles</button>',reference:true,search:`<div class="x-search-form"><div class="field"><label for="hsCity">Ville</label><select id="hsCity"><option value="">Toutes</option>${cities.map(c=>`<option ${c[0]===state.city?'selected':''}>${c[0]}</option>`).join('')}</select></div><div class="field"><label for="hsStart">Départ</label><input id="hsStart" type="date" min="${dateKey()}" value="${state.start||dateKey()}"></div><div class="field"><label for="hsEnd">Retour</label><input id="hsEnd" type="date" min="${addDays(dateKey(),1)}" value="${state.end||addDays(dateKey(),3)}"></div><button class="primary grad" id="hsGo">Rechercher →</button></div>`})+(matchController?DriveMatch.teaser(DriveExperience.reference(cars),DriveMedia.photo,'demo'):'')+(journeyController?DriveJourneyExperience.teaser(DriveExperience.reference(cars),DriveMedia.photo,'demo'):'')+DriveExperience.studioFeature(DriveExperience.reference(cars),DriveMedia.photo,'demo'):`<section class="hero">
<div class="glass heroMain"><div class="blob blob1"></div><div class="blob blob2"></div>
<div class="eyebrow"><span class="dot pulse"></span> ${cars.filter(c=>availableOn(c,dateKey(),addDays(dateKey(),1))).length} modèles disponibles aujourd'hui</div>
<h1>La location auto, <em>enfin</em> intelligente</h1>
<p class="lead">Explorez la flotte et simulez une réservation depuis un cockpit unique. Catalogue de référence · simulation locale, sans disponibilité commerciale confirmée.</p>
<div class="heroBtns"><button class="primary grad clickable" data-route="fleet">Explorer la flotte</button><button class="ghost clickable" id="heroAi">Assistant démo ✦</button></div>
<div class="heroSearch">
<div><label for="hsCity">Ville</label><select id="hsCity"><option value="">Toutes les villes</option>${cities.map(c=>`<option ${c[0]===state.city?'selected':''}>${c[0]}</option>`).join('')}</select></div>
<div><label for="hsStart">Départ</label><input type="date" id="hsStart" min="${dateKey()}" value="${state.start||dateKey()}"></div>
<div><label for="hsEnd">Retour</label><input type="date" id="hsEnd" min="${addDays(dateKey(),1)}" value="${state.end||addDays(dateKey(),3)}"></div>
<button class="clickable" id="hsGo">Rechercher</button>
</div>
</div>
<div class="heroSide">
<div class="glass heroCard"><div class="blob blob1"></div>
<div class="heroCarWrap">${carImg(carBy('bcl-07'),'')}</div>
<div class="heroStat" id="homeCounter">0</div><div class="heroStatLbl">réservations de démonstration</div>
</div>
<div class="glass heroCard" style="background:linear-gradient(135deg,var(--ink),#2b2018);color:#fff">
<div class="badge" style="background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.2)">✦ Assistant démo</div>
<div style="font-family:var(--disp);font-weight:800;font-size:19px;margin-top:8px;position:relative;z-index:1">Un véhicule vous manque ?</div>
<p style="color:#d8cfc4;font-size:13px;margin:6px 0 0;position:relative;z-index:1">Posez une question sur les modèles et les tarifs de démonstration.</p>
</div>
</div>
</section>`}

${globalThis.DriveV6?'<section class="v6-new-strip"><div><strong>iDrive V6 · Sept expériences. Une signature.</strong><p>Une nouvelle façon de découvrir, réserver et vivre la collection.</p></div><button class="v6-button" data-route="v6">Explorer V6 ↗</button></section>':''}
<div class="sectionHead"><div><span class="chip">Sélection</span><h2>Les véhicules du moment</h2><p>Une sélection du nouveau catalogue de référence.</p></div><button class="ghost clickable" data-route="fleet">Toute la flotte →</button></div>
<div class="fleetGrid">${featured.map(c=>vcard(c)).join('')}</div>

<div class="sectionHead"><div><span class="chip">Pourquoi DRIVE/RENT</span><h2>Un cockpit, pas juste une réservation</h2></div></div>
<div class="featureGrid">
${feature('🛰️','#ffe4d1','Carte de la flotte','Carte illustrative de la flotte de référence à Rennes.')}
${feature('⚙️','#e0eaff','Configurateur complet','Options, assurance et extras — le prix se met à jour à chaque choix.')}
${feature('📊','#ffe0ee','Budget & finances',"Encaissements, dépenses et objectifs suivis avec des courbes animées, en un coup d'œil.")}
${feature('✦','#eee0ff','Assistant démo','Assistant de démonstration à réponses prédéfinies.')}
</div>

<div class="sectionHead"><div><span class="chip">Rennes</span><h2>Carte du catalogue de référence à Rennes</h2></div>${state.user==='admin'?'<button class="ghost clickable" data-route="live">Carte de la flotte →</button>':''}</div>
<div class="glass" style="padding:26px"><div id="franceMapHome" class="map" style="height:380px"></div></div>

<div class="stats" style="margin-top:60px">
${stat(cars.length,'Modèles de démo')}${stat(cars.filter(c=>availableOn(c,dateKey(),addDays(dateKey(),1))).length,'Disponibles aujourd’hui')}${stat(cities.length,'Villes illustrées')}${stat(reservations.filter(r=>r.status!=='Annulée').length,'Réservations de démo')}
</div>
</div>`}
function feature(icon,bg,title,txt){return `<div class="glass featureCard"><div class="blob blob1" style="width:120px;height:120px;background:${bg};top:-50px;right:-40px;opacity:.5"></div><div class="featureIcon" style="background:${bg}">${icon}</div><h3>${title}</h3><p>${txt}</p></div>`}
function stat(v,l){return `<div class="glass statCard"><div class="heroStat">${v}</div><div class="heroStatLbl">${l}</div></div>`}
function vcard(c){const fav=state.favorites.has(c.id);const available=availableOn(c,state.start||dateKey(),state.end||addDays(dateKey(),1));
return `<div class="glass vcard ${available?'':'vcardUnavail'}"><div class="blob blob1" style="width:140px;height:140px;background:${c.color}22;top:-60px;right:-50px"></div>
<div class="vcardTop"><span class="vcardCat">${c.cat}</span><button class="favBtn clickable ${fav?'on':''}" data-fav="${c.id}" aria-label="${fav?'Retirer des favoris':'Ajouter aux favoris'}" aria-pressed="${fav}">${fav?'♥':'♡'}</button></div>
<button class="vcardImg clickable" data-route="vehicle" data-id="${c.id}" aria-label="Voir ${esc(c.brand+' '+c.name)}">${carImg(c)}</button>
<div class="vcardBrand">${c.brand}</div><div class="vcardName">${c.name}</div>
<div class="vcardMeta"><span>${c.fuel}</span><span>${c.gear}</span><span>${c.seats} places</span><span>${c.power} ch</span></div>
<div class="vcardFoot"><div class="vcardPrice">${c.onRequest?'Sur devis':c.price+'€ <small>/ jour</small>'}</div><button class="ghost clickable" data-route="vehicle" data-id="${c.id}" style="padding:10px 14px">Détails</button></div>
${available?'':`<div style="position:absolute;top:16px;left:16px;background:var(--ink);color:#fff;font-size:10.5px;font-weight:800;padding:5px 10px;border-radius:8px">${c.onRequest?'Sur devis':'Indisponible'}</div>`}
</div>`}

/* ---------- FLEET ---------- */
function fleet(){
const cats=['Tous',...new Set(cars.map(c=>c.cat))];
const fuels=['Tous',...new Set(cars.map(c=>c.fuel))];
return `${nav()}<div class="shell">
<div class="sectionHead" style="margin-top:10px"><div><span class="chip">${cars.length} modèles</span><h2>Toute la flotte</h2><p>Catalogue de référence Breizh Car Location. Tarifs de départ utilisés pour la simulation, sous réserve de vérification.</p></div></div>
<div class="catalogLayout">
<aside class="glass sideFilters">
<div class="filterGroup"><h4>Catégorie</h4><div class="filterChips">${cats.map(c=>`<button class="clickable ${state.cat===c?'active':''}" data-setcat="${c}">${c}</button>`).join('')}</div></div>
<div class="filterGroup"><h4>Énergie</h4><div class="filterChips">${fuels.map(f=>`<button class="clickable ${state.fuel===f?'active':''}" data-setfuel="${f}">${f}</button>`).join('')}</div></div>
<div class="filterGroup"><h4>Trier par</h4><div class="filterChips">
<button class="clickable ${state.sort==='popular'?'active':''}" data-setsort="popular">Sélection</button>
<button class="clickable ${state.sort==='priceAsc'?'active':''}" data-setsort="priceAsc">Prix croissant</button>
<button class="clickable ${state.sort==='priceDesc'?'active':''}" data-setsort="priceDesc">Prix décroissant</button>
</div></div>
<div class="filterGroup"><h4>Ville et disponibilité</h4>
<div class="field"><label for="fCity">Ville</label><select id="fCity"><option value="">Toutes</option>${cities.map(x=>`<option ${x[0]===state.city?'selected':''}>${x[0]}</option>`).join('')}</select></div>
<div class="field"><label for="fStart">Départ</label><input id="fStart" type="date" min="${dateKey()}" value="${state.start}"></div>
<div class="field"><label for="fEnd">Retour</label><input id="fEnd" type="date" min="${addDays(dateKey(),1)}" value="${state.end}"></div>
<button class="ghost clickable" id="applyAvailability" style="width:100%;margin-top:8px">Appliquer</button>
<button class="ghost clickable" id="filterFavorites" style="width:100%;margin-top:8px">${state.favoritesOnly?'Afficher tous les modèles':'Mes favoris'}</button>
</div>
<button class="ghost clickable" id="resetFilters" style="width:100%">Réinitialiser</button>
</aside>
<div>
<div class="fleetToolbar"><div class="searchBox">🔎<input id="fleetSearch" placeholder="Rechercher un modèle, une marque…" value="${esc(state.fleetFilter)}"></div><span class="badge" id="fleetCount"></span></div>
<div class="fleetGrid" id="fleetGrid"></div>
</div>
</div>
</div>`}
function filteredCars(){
let list=cars.filter(c=>(!state.favoritesOnly||state.favorites.has(c.id))&&(!state.city||c.city===state.city)&&(!state.start||!state.end||availableOn(c,state.start,state.end))&&(state.cat==='Tous'||c.cat===state.cat)&&(state.fuel==='Tous'||c.fuel===state.fuel)&&((c.brand+' '+c.name).toLowerCase().includes(state.fleetFilter.toLowerCase())));
if(state.sort==='priceAsc')list=list.slice().sort((a,b)=>Number(a.onRequest)-Number(b.onRequest)||a.price-b.price);
else if(state.sort==='priceDesc')list=list.slice().sort((a,b)=>Number(a.onRequest)-Number(b.onRequest)||b.price-a.price);
else list=list.slice().sort((a,b)=>Number(a.onRequest)-Number(b.onRequest));
return list}
function renderFleet(){if(!$('#fleetGrid'))return;const list=filteredCars();$('#fleetGrid').innerHTML=list.length?list.map(c=>vcard(c)).join(''):'<p style="padding:30px">Aucun véhicule ne correspond à ces filtres.</p>';if($('#fleetCount'))$('#fleetCount').textContent=list.length+' résultat'+(list.length>1?'s':'')}

/* ---------- VEHICLE DETAIL ---------- */
function vehicle(id){
const c=carBy(id||state.selectedCar);state.selectedCar=c.id;
const col=c.color;
const specsPerf=[['Puissance',c.power+' ch'],['0-100 km/h',known(c.accel,' s')],['Boîte',c.gear],['Énergie',c.fuel]];
const specsDesign=[['Silhouette',c.cat],['Couleur',c.colorName],['Places',c.seats],['Coffre','À confirmer']];
const specsSafety=[['Aide au freinage','Non vérifiée'],['Régulateur adaptatif','Non vérifié'],['Caméra 360°','Non vérifiée'],['Note sécurité','Non vérifiée']];
const specsComfort=[['Climatisation','Non vérifiée'],['Sièges chauffants','Non vérifiés'],['Toit ouvrant','Non vérifié'],['Multimédia','Non vérifié']];
const tabs={perf:specsPerf,design:specsDesign,safety:specsSafety,comfort:specsComfort};
const labels={perf:'Performance',design:'Design',safety:'Sécurité',comfort:'Confort & Multimédia'};
return `${nav()}<div class="shell">
<button class="ghost clickable" data-route="fleet" style="margin-bottom:18px">← Retour à la flotte</button>
<div class="vehiclePage">
<div>
<div class="glass vGallery" id="vGalleryBox" style="--car-color:${col}">
${typeof DriveExperience!=='undefined'?DriveExperience.gallery(c,DriveMedia.photo,DriveMedia.credit):`<div class="vGalleryMain">${DriveMedia.photo(c)}</div>`}
<div class="colorRow"><span class="swatch active" style="background:${col}" aria-hidden="true"></span><span>${c.colorName}</span></div>${typeof DriveExperience==='undefined'?DriveMedia.credit(c):''}
</div>
<div class="glass vHead" style="margin-top:18px">
<div class="tabRow">${Object.keys(tabs).map(k=>`<button class="clickable ${state.vTab===k?'active':''}" data-vtab="${k}">${labels[k]}</button>`).join('')}</div>
<div class="specGrid" id="specGrid">${tabs[state.vTab].map(([l,v])=>`<div class="specItem"><div class="l">${l}</div><div class="v">${v}</div></div>`).join('')}</div>
</div>
<div class="glass" style="padding:26px;margin-top:18px">
<h3 style="font-size:17px;margin-bottom:12px">Fiche technique complète</h3>
<div class="specGrid">
<div class="specItem"><div class="l">Vitesse max. (source)</div><div class="v">${known(c.speed,' km/h')}</div></div>
<div class="specItem"><div class="l">Ville de disponibilité</div><div class="v">${c.city}</div></div>
<div class="specItem"><div class="l">Origine de la fiche</div><div class="v">Catalogue de référence</div></div>
<div class="specItem"><div class="l">Statut</div><div class="v">${c.onRequest?'Prestation sur devis':availableOn(c,dateKey(),addDays(dateKey(),1))?'Disponible en démo':'Indisponible en démo'}</div></div>
</div></div>
</div>
<div class="glass vSummary">
<span class="vcardCat">${c.cat}</span><h1 style="margin:6px 0 2px">${c.name}</h1><div class="vcardBrand">${c.brand}</div>
<div class="priceRow" style="margin-top:18px"><b>${c.onRequest?'Sur devis':c.price+'€'}</b><span style="color:var(--muted);font-weight:700">${c.onRequest?'Événement / mariage':'base démo / jour'}</span></div>
<div class="sumLine"><span>Caution</span><span>${c.deposit==null?'À confirmer':fmtE(c.deposit)}</span></div>
<div class="sumLine"><span>Kilométrage</span><span>À confirmer</span></div>
<div class="sumLine"><span>Annulation</span><span>À confirmer</span></div>
<div class="sumLine total"><span>Dès</span><span>${priceLabel(c)}</span></div>
${state.user==='client'?`<button class="primary grad clickable" data-route="booking" data-id="${c.id}" style="width:100%;margin-top:16px" ${!c.available?'disabled':''}>${c.onRequest?'Prestation sur devis':c.available?'Réserver ce véhicule':'Véhicule indisponible'}</button>`:''}
<button class="ghost clickable" id="addCompare" data-id="${c.id}" style="width:100%;margin-top:10px">+ Ajouter au comparateur</button>
<button class="ghost clickable ${state.favorites.has(c.id)?'on':''}" data-fav="${c.id}" style="width:100%;margin-top:10px">${state.favorites.has(c.id)?'♥ Dans mes favoris':'♡ Ajouter aux favoris'}</button>
</div>
</div>
</div>`}

/* ---------- COMPARE ---------- */
function compare(){
const list=state.compareIds.map(id=>carBy(id));
const rows=[['Tarif de référence',c=>priceLabel(c)],['Catégorie',c=>c.cat],['Énergie',c=>c.fuel],['Boîte',c=>c.gear],['Puissance',c=>c.power+' ch'],['0-100km/h',c=>known(c.accel,' s')],['Places',c=>c.seats],['Couleur',c=>c.colorName],['Caution indicative',c=>c.deposit==null?'À confirmer':fmtE(c.deposit)]];
return `${nav()}<div class="shell">
<div class="sectionHead" style="margin-top:10px"><div><span class="chip">Comparateur</span><h2>Comparez jusqu'à 3 véhicules</h2><p>Choisissez vos modèles depuis la flotte, tout se met à jour instantanément.</p></div></div>
<div class="glass" style="padding:10px;overflow:auto">
<table style="width:100%;border-collapse:collapse;min-width:640px">
<tr>${list.map(c=>`<td style="padding:20px;text-align:center;border-bottom:1px solid var(--line)"><div style="--car-color:${c.color};height:90px;display:flex;align-items:center;justify-content:center"><div style="width:80%;height:90px">${DriveMedia.photo(c)}</div></div><div style="font-family:var(--disp);font-weight:800;margin-top:8px">${c.name}</div><div style="font-size:12.5px;color:var(--muted)">${c.brand}</div><button class="ghost clickable" data-swap="${c.id}" style="margin-top:10px;font-size:12px;padding:8px 12px">Changer</button></td>`).join('')}</tr>
${rows.map(([l,f])=>`<tr>${list.map((c,i)=>`<td style="padding:14px 20px;border-bottom:1px solid var(--line);text-align:center"><div style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em">${l}</div><div style="font-family:var(--disp);font-weight:800;font-size:15px;margin-top:4px">${f(c)}</div></td>`).join('')}</tr>`).join('')}
<tr>${list.map(c=>`<td style="padding:20px;text-align:center"><button class="primary grad clickable" data-route="booking" data-id="${c.id}" ${state.user!=='client'||!c.available?'disabled':''}>Réserver</button></td>`).join('')}</tr>
</table>
</div>
</div>`}

/* ---------- BOOKING ---------- */
function newDraft(id){
  const chosen=findCar(id),city=chosen?.city||state.city||firstAvailable().city;
  const start=state.start||dateKey(),end=state.end||addDays(start,3);
  const c=chosen?(chosen.onRequest?null:chosen):cars.find(x=>availableOn(x,start,end,city))||null;
  state.draft={carId:c?.id||'',city,start,end,options:{optInsurance:true},first:'',last:'',email:'',phone:'',
    color:chosen&&state.selectedCar===chosen.id?state.selectedColor:null};
  state.bookingStep=1;state.confirmation=null;
}
function booking(){
  if(!state.draft)newDraft();
  const steps=['Dates & lieu','Options','Conducteur','Confirmation'];
  return `${nav()}<div class="shell"><div class="bookWrap"><div>
  <div class="stepper" id="bookStepper">${steps.map((s,i)=>`<div class="stepDot ${state.bookingStep===i+1?'active':state.bookingStep>i+1?'done':''}" ${state.bookingStep===i+1?'aria-current="step"':''}>${i+1}. ${s}</div>`).join('')}</div>
  <div class="glass bookCard" id="bookStepBox">${bookingStep()}</div>
  </div><div class="glass vSummary" id="bookSummary">${bookingSummary()}</div></div></div>`;
}
function carOptions(d){
  return '<option value="">Choisir un véhicule</option>'+cars.filter(c=>c.city===d.city&&!c.onRequest).map(c=>{
    const error=canBook(c,d.city,d.start,d.end,reservations);
    return `<option value="${c.id}" ${c.id===d.carId?'selected':''} ${error&&c.id!==d.carId?'disabled':''}>${c.brand} ${c.name} — ${c.price}€/j${error?' · indisponible':''}</option>`;
  }).join('');
}
function bookingStep(){
  const d=state.draft,error='<p id="bookingError" class="formError" role="alert"></p>';
  if(state.bookingStep===1)return `<h3 style="font-size:19px;margin-bottom:16px">Dates & lieu de prise en charge</h3>
  <div class="formGrid">
  <div class="field"><label for="bCar">Véhicule</label><select id="bCar">${carOptions(d)}</select></div>
  <div class="field"><label for="bCity">Ville</label><select id="bCity">${cities.map(x=>`<option ${x[0]===d.city?'selected':''}>${x[0]}</option>`).join('')}</select></div>
  <div class="field"><label for="bStart">Date de départ</label><input type="date" id="bStart" min="${dateKey()}" value="${d.start}"></div>
  <div class="field"><label for="bEnd">Date de retour</label><input type="date" id="bEnd" min="${addDays(d.start,1)||dateKey()}" value="${d.end}"></div>
  </div>${error}<div class="bookNav"><span></span><button class="primary grad clickable" id="bNext">Continuer →</button></div>`;
  if(state.bookingStep===2)return `<h3 style="font-size:19px;margin-bottom:16px">Options & assurance</h3>
  ${option('optInsurance','Assurance sérénité','Option de démonstration',12,d.options.optInsurance)}
  ${option('optDriver','Conducteur additionnel','Second conducteur',6,d.options.optDriver)}
  ${option('optSeat','Siège enfant','Option siège enfant',5,d.options.optSeat)}
  ${option('optGps','GPS & Wi-Fi embarqué','Option navigation',4,d.options.optGps)}
  ${error}<div class="bookNav"><button class="ghost clickable" id="bPrev">← Retour</button><button class="primary grad clickable" id="bNext">Continuer →</button></div>`;
  if(state.bookingStep===3)return `<h3 style="font-size:19px;margin-bottom:16px">Informations conducteur</h3>
  <p>Démo locale : utilisez uniquement des coordonnées fictives. Aucun permis, paiement ou email réel n’est traité.</p>
  <div class="formGrid">
  <div class="field"><label for="bFirst">Prénom</label><input id="bFirst" maxlength="60" placeholder="Camille" value="${esc(d.first)}" required></div>
  <div class="field"><label for="bLast">Nom</label><input id="bLast" maxlength="60" placeholder="Martin" value="${esc(d.last)}" required></div>
  <div class="field"><label for="bEmail">Email fictif</label><input id="bEmail" type="email" placeholder="camille@example.com" value="${esc(d.email)}" required></div>
  <div class="field"><label for="bPhone">Téléphone fictif</label><input id="bPhone" type="tel" placeholder="06 00 00 00 00" value="${esc(d.phone)}" required></div>
  </div>${error}<div class="bookNav"><button class="ghost clickable" id="bPrev">← Retour</button><button class="primary grad clickable" id="bNext">Enregistrer la simulation →</button></div>`;
  const r=state.confirmation;
  return `<div style="text-align:center;padding:20px 0"><div style="width:70px;height:70px;border-radius:50%;background:var(--green);display:grid;place-items:center;margin:0 auto 18px;font-size:30px;color:#fff">✓</div>
  <h3 style="font-size:22px">Réservation démo enregistrée</h3><p>Votre simulation est conservée dans ce navigateur. Aucun paiement ni email n’a été envoyé.</p>
  <div class="badge" style="margin:0 auto;width:fit-content">Réf. ${esc(r?.id||'')}</div><div class="bookNav" style="justify-content:center;margin-top:24px"><button class="primary grad clickable" data-route="client">Voir mes réservations</button></div></div>`;
}
function option(id,title,desc,price,on){return `<button type="button" class="optionCard clickable ${on?'active':''}" data-opt="${id}" role="switch" aria-checked="${!!on}"><div><b>${title}</b><span>${desc}</span></div><div style="display:flex;align-items:center;gap:12px"><span class="optionPrice">+${price}€/j</span><span class="switch ${on?'on':''}" aria-hidden="true"><i></i></span></div></button>`}
function bookingSummary(){
  const d=state.draft,c=findCar(d.carId),q=quote(c,d.start,d.end,d.options);
  if(!c||!q)return '<h3>Votre réservation</h3><p>Choisissez un véhicule et une période valides.</p>';
  return `<div style="--car-color:${d.color||c.color};height:90px;display:flex;align-items:center;justify-content:center;margin-bottom:10px"><div style="width:75%;height:90px">${DriveMedia.photo(c)}</div></div>
  <h3 style="font-size:19px;text-align:center;margin-bottom:14px">${c.brand} ${c.name}</h3>
  <div class="sumLine"><span>${fmtE(q.rental/q.days)} × ${q.days} jour(s)</span><span>${fmtE(q.rental)}</span></div>
  <div class="sumLine"><span>Options & assurance</span><span>${fmtE(q.options)}</span></div>
  <div class="sumLine"><span>Caution indicative (hors total)</span><span>${c.deposit==null?'À confirmer':fmtE(c.deposit)}</span></div>
  <div class="sumLine total"><span>Total estimé</span><span>${fmtE(q.total)}</span></div>
  ${typeof DriveExperience!=='undefined'?DriveExperience.deposit(Math.round(q.total*100)):''}<div class="badge" style="margin-top:14px;width:100%;justify-content:center">Simulation · aucun paiement</div>`;
}
function updateBookingPrice(){if($('#bookSummary'))$('#bookSummary').innerHTML=bookingSummary()}
function syncBookingFields(){
  const d=state.draft;
  if(state.bookingStep===1){d.carId=$('#bCar').value;d.city=$('#bCity').value;d.start=$('#bStart').value;d.end=$('#bEnd').value}
  if(state.bookingStep===3){for(const [k,id] of Object.entries({first:'bFirst',last:'bLast',email:'bEmail',phone:'bPhone'}))d[k]=$('#'+id).value.trim()}
}
function bookingError(message){const el=$('#bookingError');if(el)el.textContent=message}
function bookingNext(){
  if(!state.draft||state.bookingStep>=4||state.user!=='client')return;
  syncBookingFields();
  const d=state.draft,c=findCar(d.carId),error=canBook(c,d.city,d.start,d.end,reservations);
  if(error){bookingError(error);return}
  if(state.bookingStep===3){
    if(!d.first||!d.last||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)||!/^\+?[0-9 .()-]{7,20}$/.test(d.phone)||d.phone.replace(/\D/g,'').length<7){bookingError('Renseignez le prénom, le nom, un email et un téléphone fictifs valides.');return}
    const q=quote(c,d.start,d.end,d.options);
    const r={id:uniqueId('DR',reservations),owner:'demo-client',client:d.first+' '+d.last,carId:c.id,car:c.brand+' '+c.name,city:d.city,start:d.start,end:d.end,status:'Confirmée',daily_rate_cents:Math.round(q.rental/q.days*100),total:q.total,options:{...d.options}};
    if(!saveReservations([r,...reservations]))return;
    state.confirmation=r;d.first=d.last=d.email=d.phone='';
  }
  state.bookingStep++;app();
}
function bookingPrevious(){if(state.bookingStep>1&&state.bookingStep<4){syncBookingFields();state.bookingStep--;app()}}

/* ---------- CLIENT ---------- */
function client(){
const favs=cars.filter(c=>state.favorites.has(c.id));
return `${nav()}<div class="shell">
<div class="sectionHead" style="margin-top:10px"><div><span class="chip">Mon espace</span><h2>Bonjour Camille 👋</h2><p>Vos réservations, favoris et documents en un seul endroit.</p></div><button class="primary grad clickable" data-route="fleet">Nouvelle réservation</button></div>
<div class="clientGrid">
<div>
<div class="glass miniCard"><h3 style="font-size:16px">Points fidélité (exemple)</h3><div class="heroStat" style="font-size:30px">1 240 pts</div><div class="budgetTrack" style="margin-top:8px"><div class="budgetFill" style="width:62%;background:linear-gradient(90deg,var(--orange),var(--pink))"></div></div><p style="font-size:12px;margin:8px 0 0">760 pts avant le niveau Platine</p></div>
<div class="glass miniCard" style="margin-top:16px"><h3 style="font-size:16px">Véhicules favoris</h3>${favs.length?favs.map(c=>`<div class="resItem"><span>${c.brand} ${c.name}</span><button class="ghost clickable" data-route="vehicle" data-id="${c.id}" style="padding:7px 11px;font-size:12px">Voir</button></div>`).join(''):'<p style="font-size:13px">Aucun favori pour le moment.</p>'}</div>
<div class="glass" style="padding:20px;margin-top:16px"><div id="clientMap" class="map" style="height:220px"></div></div>
</div>
<div class="glass" style="padding:24px">
<h3 style="font-size:17px;margin-bottom:14px">Mes réservations</h3>
${reservations.filter(r=>r.owner==='demo-client').map(r=>`<div class="resItem"><div><b style="display:block;font-size:14px">${esc(r.car)} · ${esc(r.id)}</b><span style="font-size:12px;color:var(--muted)">${esc(r.start)} → ${esc(r.end)} · ${esc(r.city)}</span></div><div style="display:flex;align-items:center;gap:12px"><span class="statusPill ${r.status==='Confirmée'?'ok':'pend'}">${esc(r.status)}</span><b>${r.total}€</b></div></div>`).join('')}
<h3 style="font-size:17px;margin:24px 0 14px">Documents</h3>
<div class="resItem"><span>Permis de conduire</span><span class="statusPill pend">Non collecté (démo)</span></div>
<div class="resItem"><span>Factures</span><span class="statusPill pend">Non disponibles en démo</span></div>
</div>
</div>
</div>`}

/* ---------- ADMIN SHELL ---------- */
function adminNav(active){
const items=[['admin','📊',"Vue d'ensemble"],['planning','🗓️','Planning'],['live','🛰️','Carte de la flotte'],['analytics','📈','Analytics'],['finance','💶','Budget & finances'],['fleetAdmin','🚗','Flotte']];
return `<aside class="adminSide">
<div style="font-family:var(--disp);font-weight:800;padding:8px 10px 18px;font-size:15px">Espace Admin</div>
${items.map(([k,i,l])=>`<button class="clickable ${active===k?'active':''}" data-admin="${k}">${i} <span class="lbl">${l}</span></button>`).join('')}
</aside>`}
function admin(){return adminOverview()}
function adminOverview(){
const busy=cars.filter(c=>!availableOn(c,dateKey(),addDays(dateKey(),1))).length;
const totals=balance(transactions);
return `${nav()}<div class="adminShell">${adminNav('admin')}<main class="adminMain">
<div class="sectionHead" style="margin:0 0 20px"><div><h2 style="font-size:26px">Vue d'ensemble</h2><p>Aujourd'hui, ${new Date().toLocaleDateString('fr-FR')}</p></div><span class="badge"><span class="dot pulse"></span> Données locales</span></div>
<div class="adminKpis">
${kpi('💶','#ffe4d1',fmtE(totals.income),'Encaissements démo','Total',true)}
${kpi('🚗','#e0eaff',busy+'/'+cars.length,'Modèles indisponibles','Aujourd’hui',true)}
${kpi('📅','#ffe0ee',reservations.filter(r=>r.status!=='Annulée').length,'Réservations démo','Total',true)}
${kpi('⭐','#eee0ff','N/D','Satisfaction client','Non mesurée',false)}
</div>
<div class="dashboardGrid">
<div class="glass chartCard"><div class="chartHead"><h3>Revenu — 7 derniers jours</h3><div class="legendRow"><span><i class="legendDot" style="background:var(--orange)"></i>Revenu</span></div></div><div class="barsRow" id="revBars">${dailyBars(transactions.filter(t=>t.type==='in'),7,t=>t.date,t=>t.amount)}</div></div>
<div class="glass chartCard"><h3 style="margin-bottom:14px">Réservations récentes</h3>${reservations.slice(0,4).map(r=>`<div class="resItem" style="padding:10px 12px"><span style="font-size:12.5px">${esc(r.car)}</span><span class="statusPill ${r.status==='Confirmée'?'ok':'pend'}" style="font-size:10px">${esc(r.status)}</span></div>`).join('')}</div>
</div>
<div class="sectionHead" style="margin:34px 0 16px"><h2 style="font-size:20px">Actions rapides</h2></div>
<div class="featureGrid">
<button class="glass featureCard clickable" data-admin="finance" style="text-align:left"><div class="featureIcon" style="background:#ffe4d1">💶</div><h3>Gérer le budget</h3><p>Suivi complet des flux financiers</p></button>
<button class="glass featureCard clickable" data-admin="planning" style="text-align:left"><div class="featureIcon" style="background:#e0eaff">🗓️</div><h3>Planning flotte</h3><p>Voir les réservations à venir</p></button>
<button class="glass featureCard clickable" data-admin="live" style="text-align:left"><div class="featureIcon" style="background:#ffe0ee">🛰️</div><h3>Carte de la flotte</h3><p>Carte illustrative des agences</p></button>
<button class="glass featureCard clickable" data-admin="analytics" style="text-align:left"><div class="featureIcon" style="background:#eee0ff">📈</div><h3>Analytics</h3><p>Disponibilité, panier, annulations</p></button>
</div>
</main></div>`}
function kpi(icon,bg,val,lbl,trend,up){return `<div class="glass kpiCard"><div class="kpiTop"><div class="kpiIcon" style="background:${bg}">${icon}</div><span class="kpiTrend ${up?'up':'down'}">${trend}</span></div><div class="kpiVal">${val}</div><div class="kpiLbl">${lbl}</div></div>`}

/* ---------- PLANNING ---------- */
function planning(){
const fleetRows=cars;
const days=Array.from({length:7},(_,i)=>addDays(state.planningDate,i));
const fmtD=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'2-digit',month:'2-digit'});
return `${nav()}<div class="adminShell">${adminNav('planning')}<main class="adminMain">
<div class="sectionHead" style="margin:0 0 20px"><div><h2 style="font-size:26px">Planning & réservations</h2><p>Parcourez les semaines et cliquez sur un créneau pour créer ou éditer une réservation locale.</p></div><button class="primary grad clickable" id="newRes">+ Nouvelle réservation</button></div>
<div class="glass" style="padding:20px;overflow:auto">
<div class="planningControls"><button class="ghost clickable" id="prevWeek">← Semaine précédente</button><button class="ghost clickable" id="todayWeek">Aujourd’hui</button><button class="ghost clickable" id="nextWeek">Semaine suivante →</button></div>
<div class="timeline">
<div class="head">Véhicule</div>${days.map(d=>`<div class="head">${fmtD(d)}</div>`).join('')}
${fleetRows.map((c,ri)=>`<div class="tlCar">${c.brand} ${c.name}</div>${days.map((d,di)=>{
const r=reservations.find(r=>r.carId===c.id&&r.status!=='Annulée'&&r.start<=d&&d<r.end);
return `<button class="tlSlot clickable" ${r?`data-editid="${esc(r.id)}"`:`data-editres="${c.id}|${d}"`} aria-label="${esc(c.brand+' '+c.name+' '+fmtD(d))}">${r?`<span class="tlBar" style="background:var(--orange)">${esc(r.status)}</span>`:''}</button>`}).join('')}`).join('')}
</div></div>
<div class="glass" style="padding:22px;margin-top:18px"><h3 style="font-size:16px;margin-bottom:12px">Liste des réservations</h3>
${reservations.map(r=>`<div class="resItem"><div><b style="display:block;font-size:13.5px">${esc(r.id)} · ${esc(r.client)}</b><span style="font-size:12px;color:var(--muted)">${esc(r.car)} · ${esc(r.start)} → ${esc(r.end)}</span></div><div style="display:flex;gap:10px;align-items:center"><span class="statusPill ${r.status==='Confirmée'?'ok':'pend'}">${esc(r.status)}</span><b>${r.total}€</b><button class="ghost clickable" data-editid="${esc(r.id)}" style="padding:7px 11px;font-size:12px">Éditer</button></div></div>`).join('')}
</div>
</main></div>`}

/* ---------- LIVE ---------- */
function live(){
return `${nav()}<div class="adminShell">${adminNav('live')}<main class="adminMain">
<div class="sectionHead" style="margin:0 0 20px"><div><h2 style="font-size:26px">Carte de la flotte</h2><p>Carte illustrative des villes et véhicules, sans suivi GPS.</p></div><span class="badge"><span class="dot pulse"></span> Démo</span></div>
<div class="liveGrid">
<div class="glass" style="padding:16px"><div id="franceMap" class="map"></div></div>
<div>
${cars.filter(c=>!c.available).slice(0,5).map(c=>`<div class="glass liveCard" style="--car-color:${c.color}"><div class="live-svg">${DriveMedia.photo(c)}</div><div style="flex:1"><b style="display:block;font-size:13.5px">${c.brand} ${c.name}</b><span style="font-size:11.5px;color:var(--muted)">${c.city} · Indisponible (démo)</span></div><span class="dot pulse"></span></div>`).join('')}
</div>
</div>
</main></div>`}

/* ---------- ANALYTICS ---------- */
function analytics(){
return `${nav()}<div class="adminShell">${adminNav('analytics')}<main class="adminMain">
<div class="sectionHead" style="margin:0 0 20px"><div><h2 style="font-size:26px">Analytics</h2><p>Indicateurs calculés sur les réservations et transactions locales.</p></div></div>
<div class="adminKpis">
<div class="glass kpiCard"><div class="kpiLbl">Modèles indisponibles</div><div class="kpiVal" id="occ">—</div></div>
<div class="glass kpiCard"><div class="kpiLbl">Panier moyen</div><div class="kpiVal" id="basket">—</div></div>
<div class="glass kpiCard"><div class="kpiLbl">Taux de conversion</div><div class="kpiVal" id="conv">N/D</div></div>
<div class="glass kpiCard"><div class="kpiLbl">Annulations</div><div class="kpiVal" id="cancel">—</div></div>
</div>
<div class="dashboardGrid">
<div class="glass chartCard"><div class="chartHead"><h3>Départs réservés par jour</h3><span class="badge">30 derniers jours</span></div><div class="chartSvgWrap" id="lineChart"></div></div>
<div class="glass chartCard"><h3 style="margin-bottom:14px">Indisponibilité par catégorie aujourd’hui</h3><div id="analyticsBars" class="barsRow"></div></div>
</div>
<div class="glass chartCard" style="margin-top:18px"><h3 style="margin-bottom:14px">Montants réservés par catégorie</h3><div class="donutWrap" id="analyticsDonut"></div></div>
</main></div>`}
function donutSvg(segments,size=150){
const total=segments.reduce((a,s)=>a+s.v,0);if(!total)return '<p>Aucune donnée sur cette période.</p>';let acc=0;const r=size/2-14,cx=size/2,cy=size/2,circ=2*Math.PI*r;
const arcs=segments.map(s=>{const frac=s.v/total;const dash=frac*circ;const off=circ-acc*circ/total;acc+=s.v;
return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.c}" stroke-width="20" stroke-dasharray="${dash} ${circ-dash}" stroke-dashoffset="${off}" transform="rotate(-90 ${cx} ${cy})" style="transition:stroke-dasharray 1s"/>`}).join('');
return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${arcs}<text x="${cx}" y="${cy-2}" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="19" fill="var(--ink)">${total.toLocaleString('fr-FR')}€</text><text x="${cx}" y="${cy+16}" text-anchor="middle" font-size="10" fill="var(--muted)" font-weight="700">total</text></svg>`}
function lineChartSvg(points,w=560,h=200,color='#ff5a2c'){
const max=Math.max(...points),min=Math.min(...points);
const step=w/(points.length-1);
const pts=points.map((p,i)=>[i*step,h-8-((p-min)/(max-min||1))*(h-30)]);
const d=pts.map((p,i)=>(i===0?'M':'L')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
const area=d+` L${w} ${h} L0 ${h} Z`;
const id='g'+Math.random().toString(36).slice(2,7);
return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".35"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
<path d="${area}" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="stroke-dasharray:2000;stroke-dashoffset:2000;animation:draw 1.6s ease forwards"/>
${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="#fff" stroke="${color}" stroke-width="2"/>`).join('')}
</svg><style>@keyframes draw{to{stroke-dashoffset:0}}</style>`}

/* ---------- FINANCE / BUDGET ---------- */
function finance(){
const {income,expense,net}=balance(transactions);
const actualBudgets=budgets.map(b=>({...b,spent:transactions.filter(t=>t.type==='out'&&(t.cat===b.cat||b.cat.startsWith(t.cat+' '))).reduce((a,t)=>a+t.amount,0)}));
const cats=[...new Set(transactions.filter(t=>t.type==='out').map(t=>t.cat))];
const donutSegs=cats.map((cat,i)=>({label:cat,v:transactions.filter(t=>t.type==='out'&&t.cat===cat).reduce((a,t)=>a+t.amount,0),c:chartColors[i%chartColors.length]}));
const cashflowPts=Array.from({length:12},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-10+i);return balance(transactions.filter(t=>t.date<dateKey(d))).net});
return `${nav()}<div class="adminShell">${adminNav('finance')}<main class="adminMain">
<div class="sectionHead" style="margin:0 0 20px"><div><h2 style="font-size:26px">Budget & finances</h2><p>Vue complète des encaissements, dépenses et objectifs budgétaires.</p></div><button class="primary grad clickable" id="addTx">+ Ajouter une opération</button></div>
<div class="adminKpis">
${kpi('📥','#e6f6ee',fmtE(income),'Encaissements (local)','Total',true)}
${kpi('📤','#fdeceb',fmtE(expense),'Dépenses (local)','Total',false)}
${kpi('💰',net>=0?'#e6f6ee':'#fdeceb',(net>=0?'+':'')+fmtE(net),'Résultat net',net>=0?'sain':'à surveiller',net>=0)}
${kpi('🎯','#eee0ff',Math.round(actualBudgets.reduce((a,b)=>a+b.spent,0)/actualBudgets.reduce((a,b)=>a+b.alloc,0)*100)+'%','Budget consommé','sur objectif',true)}
</div>
<div class="financeGrid">
<div>
<div class="glass chartCard"><div class="chartHead"><h3>Trésorerie — 12 derniers mois</h3><span class="badge">Cumulé</span></div><div id="cashflowChart">${lineChartSvg(cashflowPts,560,210,'#1c9d6b')}</div></div>
<div class="glass chartCard" style="margin-top:18px"><h3 style="margin-bottom:14px">Historique des opérations</h3>
${transactions.map(t=>`<div class="txRow"><div class="txIcon" style="background:${t.type==='in'?'#e6f6ee':'#fdeceb'}">${t.type==='in'?'↓':'↑'}</div><div class="txMain"><b>${esc(t.label)}</b><span>${esc(t.cat)} · ${esc(t.date)}</span></div><div class="txAmt ${t.type}">${t.type==='in'?'+':'-'}${fmtE(t.amount)}</div></div>`).join('')}
</div>
</div>
<div>
<div class="glass chartCard"><h3 style="margin-bottom:14px">Répartition des dépenses</h3><div class="donutWrap">${donutSvg(donutSegs)}<div class="donutLegend">${donutSegs.map(b=>`<div><span style="display:flex;align-items:center;gap:8px"><span class="sw" style="background:${b.c}"></span>${esc(b.label)}</span><span>${fmtE(b.v)}</span></div>`).join('')}</div></div></div>
<div class="glass chartCard" style="margin-top:18px"><h3 style="margin-bottom:16px">Objectifs de budget</h3>
${actualBudgets.map(b=>{const pct=Math.min(100,Math.round(b.spent/b.alloc*100));return `<div class="budgetBar"><div class="budgetBarTop"><span>${b.cat}</span><small>${fmtE(b.spent)} / ${fmtE(b.alloc)}</small></div><div class="budgetTrack"><div class="budgetFill" style="width:${pct}%;background:${b.color}"></div></div></div>`}).join('')}
</div>
</div>
</div>
</main></div>`}

/* ---------- FLEET ADMIN ---------- */
function fleetAdmin(){return `${nav()}<div class="adminShell">${adminNav('fleetAdmin')}<main class="adminMain">
<div class="sectionHead" style="margin:0 0 20px"><div><h2 style="font-size:26px">Gestion de la flotte</h2><p>${cars.length} modèles de démonstration.</p></div><button class="ghost clickable" disabled title="Gestion complète prévue en phase 4">Ajout véhicule — à venir</button></div>
<div class="glass" style="padding:10px;overflow:auto"><table style="width:100%;border-collapse:collapse;min-width:720px">
<tr>${['Véhicule','Catégorie','Tarif réf.','Ville','Statut','Couleur',''].map(h=>`<th style="text-align:left;padding:12px 16px;font-size:11px;text-transform:uppercase;color:var(--muted);border-bottom:1px solid var(--line)">${h}</th>`).join('')}</tr>
${cars.map(c=>`<tr style="border-bottom:1px solid var(--line)">
<td style="padding:10px 16px;display:flex;align-items:center;gap:10px"><div style="width:46px;flex-shrink:0;--car-color:${c.color}">${DriveMedia.photo(c)}</div><div><b style="display:block;font-size:13px">${c.brand} ${c.name}</b><span style="font-size:11px;color:var(--muted)">${c.fuel}</span></div></td>
<td style="padding:10px 16px;font-size:12.5px">${c.cat}</td>
<td style="padding:10px 16px;font-weight:800;font-family:var(--disp)">${priceLabel(c)}</td>
<td style="padding:10px 16px;font-size:12.5px">${c.city}</td>
<td style="padding:10px 16px"><span class="statusPill ${availableOn(c,dateKey(),addDays(dateKey(),1))?'ok':'pend'}">${c.onRequest?'Sur devis':availableOn(c,dateKey(),addDays(dateKey(),1))?'Disponible':'Indisponible'}</span></td>
<td style="padding:10px 16px;font-size:12.5px">${c.colorName}</td>
<td style="padding:10px 16px"><button class="ghost clickable" data-route="vehicle" data-id="${c.id}" style="padding:7px 11px;font-size:12px">Voir</button></td>
</tr>`).join('')}
</table></div>
</main></div>`}

/* ---------- LOGIN GATE ---------- */
let loginRole='client',guestIntent=null;
const demoGuest=typeof DriveExperience!=='undefined'?DriveExperience.guestController({rows:DriveExperience.reference(cars),photo:DriveMedia.photo,credit:DriveMedia.credit,today:dateKey,addDays,onLogin:intent=>{guestIntent=intent;history.replaceState(null,'','#login');renderLogin();$('#loginGate').classList.remove('hide')}}):null;
function renderLogin(){
$('#loginGate').innerHTML=`<div class="loginCard">
<div class="loginTop"><div class="loginBrandmark"><span></span></div><div class="loginBrandTxt">DRIVE<span style="color:var(--orange)">/</span>RENT</div></div>
<div class="loginTabs"><button class="clickable ${loginRole==='client'?'active':''}" data-role="client">Espace client</button><button class="clickable ${loginRole==='admin'?'active':''}" data-role="admin">Espace admin</button></div>
<div class="loginField"><label for="loginUser">Identifiant</label><input id="loginUser" placeholder="Votre identifiant" autocomplete="username"></div>
<div class="loginField"><label for="loginPass">Mot de passe</label><input id="loginPass" type="password" placeholder="••••••••" autocomplete="current-password"></div>
<div class="loginErr" id="loginErr"></div>
<button class="loginSubmit clickable" id="loginSubmit">Se connecter</button>
<div class="loginFoot">${demoGuest?'<button class="ghost" id="demoGuestBack">Continuer sans compte</button>':''}</div><div class="loginFoot">Identifiants publics de démonstration : client/client ou admin/admin.<br>Mode démo local · aucun compte sécurisé</div>
</div>`;
$('#loginUser').addEventListener('keydown',e=>{if(e.key==='Enter')$('#loginPass').focus()});
$('#loginPass').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin()});
$('#loginSubmit').onclick=doLogin;const back=$('#demoGuestBack');if(back)back.onclick=()=>{guestIntent=null;history.replaceState(null,'','#home');demoGuest.start()};
$$('.loginTabs button').forEach(b=>b.onclick=()=>{loginRole=b.dataset.role;renderLogin()});
}
function doLogin(){
const u=$('#loginUser').value.trim().toLowerCase(),p=$('#loginPass').value;
const ok=(loginRole==='client'&&u==='client'&&p==='client')||(loginRole==='admin'&&u==='admin'&&p==='admin');
if(!ok){$('#loginErr').textContent='Identifiants incorrects.';return}
writeJSON(session,'dr-v5-role',loginRole);state.user=loginRole;state.routeKey='';state.draft=null;state.confirmation=null;
$('#loginGate').classList.add('hide');
const intent=guestIntent;guestIntent=null;demoGuest?.stop();if(loginRole==='client'&&intent&&validCar(intent.id)){state.start=intent.start;state.end=intent.end;navigate(intent.onRequest?'vehicle':'booking',intent.id)}else navigate(loginRole==='admin'?'admin':'home');toast('Bienvenue sur DRIVE/RENT');
}

/* ---------- AI CHAT ---------- */
function openChat(){if(!state.user)return;$('#chatPanel').classList.add('show');if(!$('#chatPanel').innerHTML)initChat()}
function initChat(){$('#chatPanel').innerHTML=`<div class="chatHead"><b>✦ Assistant DRIVE/RENT</b><button class="clickable" id="chatClose" style="color:#fff;font-size:18px">✕</button></div><div class="chatBody" id="chatBody"><div class="chatMsg bot">Bonjour ! Je suis un assistant de démonstration à réponses prédéfinies. Je peux vous orienter dans le catalogue.</div></div><div class="chatInput"><input id="chatInput" placeholder="Écrivez votre message…"><button class="clickable" id="chatSend">→</button></div>`;
$('#chatClose').onclick=()=>$('#chatPanel').classList.remove('show');
$('#chatSend').onclick=sendChat;$('#chatInput').addEventListener('keydown',e=>{if(e.key==='Enter')sendChat()});}
function sendChat(){const inp=$('#chatInput');const q=inp.value.trim();if(!q)return;
$('#chatBody').insertAdjacentHTML('beforeend',`<div class="chatMsg user">${esc(q)}</div>`);inp.value='';
$('#chatBody').scrollTop=$('#chatBody').scrollHeight;
setTimeout(()=>{if(!state.user||!$('#chatBody'))return;$('#chatBody').insertAdjacentHTML('beforeend',`<div class="chatMsg bot">${aiAnswer(q)}</div>`);$('#chatBody').scrollTop=$('#chatBody').scrollHeight},450)}
function aiAnswer(q){const s=q.toLowerCase();
if(/budget|dépense|finance|argent|trésorerie/.test(s)){if(state.user!=='admin')return 'Pour votre budget de location, consultez le catalogue et le total estimé de votre réservation.';const {net}=balance(transactions);return 'Solde des opérations de démonstration : '+fmtE(net)+'. Consultez Budget & finances pour le détail.'}
if(/électrique|tesla|ev\b/.test(s))return 'Le catalogue propose des modèles hybrides, notamment les BMW X1 xDrive30e et Mercedes Classe C 300 e. Aucun modèle 100 % électrique n’est confirmé.';
if(/suv/.test(s))return "Découvrez les Cupra Formentor, BMW X1, Audi RS Q3 et RS Q8, Porsche Macan et Range Rover Sport SVR.";
if(/prix|tarif|combien/.test(s))return "Les tarifs de départ du catalogue vont de 79€ (Clio) à 1 399€ (Huracán). Les montants servent de base aux simulations, et le Classe G Brabus est sur devis.";
if(/réserv|book/.test(s))return "Choisissez le véhicule dans la flotte puis utilisez le formulaire de réservation démo.";
return "Bonne question ! Explorez la Flotte pour comparer les modèles, ou dites-moi votre budget et votre trajet, je vous proposerai un véhicule adapté.";}

/* ---------- COMMAND PALETTE ---------- */
function openCommand(){if(!state.user)return;$('#command').classList.add('show');$('#command').innerHTML=`<div class="cmdBox"><input id="cmdInput" placeholder="Rechercher un véhicule, une page…" autofocus><div class="cmdList" id="cmdList"></div></div>`;
renderCmdList('');$('#cmdInput').oninput=e=>renderCmdList(e.target.value);$('#cmdInput').focus();}
function renderCmdList(q){const routes=[['home','Accueil'],['fleet','Flotte'],...(matchController?[['match','Match']]:[]),...(journeyController?[['journeyExperience','Experience']]:[]),...(nextController?[['innovation','Services']]:[]),['booking','Réserver'],['compare','Comparer'],['client','Mon espace'],['admin','Admin'],['finance','Budget & finances'],['analytics','Analytics'],['planning','Planning'],['live','Carte de la flotte']];
const rMatch=routes.filter(r=>routeAllowed(state.user,r[0])&&r[1].toLowerCase().includes(q.toLowerCase()));
const cMatch=q.length>1?cars.filter(c=>(c.brand+c.name).toLowerCase().includes(q.toLowerCase())).slice(0,6):[];
$('#cmdList').innerHTML=rMatch.map(r=>`<button class="clickable" data-cmdroute="${r[0]}">↳ ${r[1]}</button>`).join('')+cMatch.map(c=>`<button class="clickable" data-cmdcar="${c.id}">🚗 ${c.brand} ${c.name} — ${priceLabel(c)}</button>`).join('')}
function closeCommand(){$('#command').classList.remove('show')}

/* ---------- MODAL ---------- */
function openModal(html){$('#modalBack').innerHTML=`<div class="modal">${html}<button class="modalClose clickable" id="modalCloseBtn">✕</button></div>`;$('#modalBack').classList.add('show');$('#modalBack').onclick=e=>{if(e.target.id==='modalBack')closeModal()};document.addEventListener('click',modalCloseDeleg)}
function modalCloseDeleg(e){if(e.target.id==='modalCloseBtn')closeModal()}
function closeModal(){$('#modalBack').classList.remove('show')}

/* ---------- MAPS ---------- */
function initMap(target){
  if(!$('#'+target))return;
  if(!window.L){$('#'+target).textContent='Carte indisponible : connexion requise.';return}
  const map=L.map(target,{scrollWheelZoom:false}).setView([48.1173,-1.6778],11);state.maps.push(map);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
  cities.forEach((c,i)=>{const color=i%5===0?'#e51c74':i%3===0?'#ff5a2c':'#1c9d6b';
  const icon=L.divIcon({className:'x',html:`<div style="width:18px;height:18px;border-radius:50%;background:${color};border:4px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.25)"></div>`,iconSize:[18,18]});
  L.marker([c[1],c[2]],{icon}).addTo(map).bindPopup(`<b>${c[0]}</b><br>${cars.filter(x=>x.city===c[0]).length} modèles de démonstration`)});
}
function initClientMap(){
  if(!$('#clientMap'))return;
  if(!window.L){$('#clientMap').textContent='Carte indisponible : connexion requise.';return}
  const map=L.map('clientMap',{zoomControl:false,scrollWheelZoom:false}).setView([48.1173,-1.6778],11);state.maps.push(map);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);L.marker([48.1173,-1.6778]).addTo(map).bindPopup('Rennes Gare — démo').openPopup()
}
const chartColors=['#ff5a2c','#e51c74','#6f8cff','#1c9d6b','#e8a23d','#b18cff'];
function dailyValues(records,days,getDate,getValue){return Array.from({length:days},(_,i)=>{const day=addDays(dateKey(),i-days+1);return records.filter(x=>getDate(x)===day).reduce((a,x)=>a+getValue(x),0)})}
function dailyBars(records,days,getDate,getValue){const values=dailyValues(records,days,getDate,getValue),max=Math.max(1,...values);return values.map((v,i)=>`<div class="bar" title="${addDays(dateKey(),i-days+1)} : ${v}" style="height:${v/max*100}%"></div>`).join('')}
function startAnalytics(){
  const current=reservations.filter(r=>r.status!=='Annulée'),busy=cars.filter(c=>!availableOn(c,dateKey(),addDays(dateKey(),1))).length;
  $('#occ').textContent=Math.round(100*busy/cars.length)+'%';
  $('#basket').textContent=current.length?fmtE(Math.round(current.reduce((a,r)=>a+r.total,0)/current.length)):'—';
  $('#cancel').textContent=reservations.length?Math.round(100*(reservations.length-current.length)/reservations.length)+'%':'—';
  $('#lineChart').innerHTML=lineChartSvg(dailyValues(current,30,r=>r.start,()=>1),560,200,'#ff5a2c');
  const cats=[...new Set(cars.map(c=>c.cat))];
  $('#analyticsBars').innerHTML=cats.map(cat=>{const pool=cars.filter(c=>c.cat===cat);const pct=Math.round(100*pool.filter(c=>!availableOn(c,dateKey(),addDays(dateKey(),1))).length/pool.length);return `<div class="bar" title="${esc(cat)} : ${pct}%" style="height:${pct}%"></div>`}).join('');
  const segs=cats.map((cat,i)=>({label:cat,c:chartColors[i%chartColors.length],v:current.filter(r=>findCar(r.carId)?.cat===cat).reduce((a,r)=>a+r.total,0)})).filter(s=>s.v>0);
  $('#analyticsDonut').innerHTML=donutSvg(segs)+`<div class="donutLegend">${segs.map(s=>`<div><span>${esc(s.label)}</span><span>${fmtE(s.v)}</span></div>`).join('')}</div>`;
}
function animateCounter(){const el=$('#homeCounter');if(el)el.textContent=reservations.filter(r=>r.status!=='Annulée').length.toLocaleString('fr-FR')}

/* ---------- ROUTER ---------- */
function currentRoute(){const h=(location.hash||'#home').slice(1).split('/');return{route:h[0]==='overview'?'admin':h[0]==='reservations'?'planning':h[0]||'home',id:h[1]}}
function navigate(route,id){
  closeModal();closeCommand();
  const hash='#'+route+(id?'/'+id:'');
  if(location.hash===hash){if(route==='booking'){state.draft=null;state.routeKey=''}app()}else location.hash=hash;
}
function app(){
  nextController?.stop();state.maps.forEach(m=>m.remove());state.maps=[];
  let {route,id}=currentRoute();
  if(!state.user){$('#chatPanel').classList.remove('show');if(demoGuest&&route!=='login'){demoGuest.start();return}demoGuest?.stop();$('#app').innerHTML='';$('#loginGate').classList.remove('hide');if(!$('#loginUser'))renderLogin();return}
  const fallback=state.user==='admin'?'admin':'home';
  const routes=['home','fleet','vehicle','compare',...(matchController?['match']:[]),...(journeyController?['journeyExperience']:[]),...(nextController?DriveNext.allRoutes:[]),'booking','client','admin','planning','live','analytics','finance','fleetAdmin'];
  if(!routes.includes(route)||!routeAllowed(state.user,route)){route=fallback;id=undefined;history.replaceState(null,'','#'+route)}
  if((route==='vehicle'||route==='booking')&&id&&!validCar(id)){route='fleet';id=undefined;history.replaceState(null,'','#fleet');toast('Modèle introuvable.')}
  const key=route+(id?'/'+id:'');
  if(state.routeKey!==key){
    if(route==='vehicle'){state.vTab='perf';state.selectedColor=null}
    if(route==='booking')newDraft(id);
    state.routeKey=key;
  }
  state.route=route;
  globalThis.DriveV6Adaptive?.vehicle(['vehicle','booking'].includes(route)?nextRows().find(v=>v.id===id):null);
  const views={home,fleet,match:()=>nav()+'<main class="shell x-view">'+matchController.page(DriveExperience.reference(cars),{photo:DriveMedia.photo,mode:'demo'})+'</main>',journeyExperience:()=>nav()+'<main class="shell x-view">'+journeyController.page(DriveExperience.reference(cars),{photo:DriveMedia.photo,mode:'demo',today:dateKey,admin:state.user==='admin',open:(v,dates)=>{state.start=dates.start;state.end=dates.end;navigate(state.user==='client'&&!v.on_request?'booking':'vehicle',v.id)}})+'</main>',vehicle:()=>vehicle(id),compare,booking,client,admin:adminOverview,planning,live,analytics,finance,fleetAdmin};
  $('#loginGate').classList.add('hide');
  if(typeof DriveExperience!=='undefined')DriveExperience.setStudioRows(DriveExperience.reference(cars));
  $('#app').innerHTML=nextController&&DriveNext.allRoutes.includes(route)?nav()+'<main class="shell x-view ps-shell"><div class="ng-preview-switch">MODE DÉMO · Données fictives, aucune transmission réelle</div><div class="ng-mount"></div></main>':views[route]();
  if(nextController&&DriveNext.allRoutes.includes(route)){const role=state.user;nextController.mount($('.ng-mount'),{route,role,mode:'demo',preview:true,rows:nextRows(),reservations:nextReservations().filter(r=>role==='admin'||r.customer_id==='demo-client'),expenses:[],expensesKnown:false,photo:DriveMedia.photo,today:dateKey,current:()=>state.user===role&&state.route===route&&location.hash==='#'+route,api:nextDemo.api,nav:navigate,detail:id=>navigate('vehicle',id),open:(v,dates)=>{state.start=dates.start;state.end=dates.end;navigate(role==='client'&&!v.on_request?'booking':'vehicle',v.id)},login:()=>navigate(role==='admin'?'passVerify':'client')})}

  $$('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.route===route));
  if(route==='home'){initMap('franceMapHome');animateCounter()}
  if(route==='fleet')renderFleet();
  if(route==='live')initMap('franceMap');
  if(route==='client')initClientMap();
  if(route==='analytics')startAnalytics();
  window.scrollTo(0,0);
}
function logout(){nextController?.stop();nextDemo?.clear();matchController?.reset();journeyController?.reset();writeJSON(session,'dr-v5-role','');state.user='';state.routeKey='';state.draft=null;state.confirmation=null;state.selectedColor=null;closeModal();closeCommand();$('#chatPanel').classList.remove('show');$('#chatPanel').innerHTML='';$('#loginGate').classList.remove('hide');history.replaceState(null,'','#login');renderLogin();app()}

/* ---------- GLOBAL EVENT WIRING ---------- */
function toggleFav(id){if(!validCar(id))return;if(state.favorites.has(id))state.favorites.delete(id);else state.favorites.add(id);const persisted=write('dr-v5-fleet-v2-favorites',[...state.favorites]);toast(persisted?(state.favorites.has(id)?'Ajouté aux favoris':'Retiré des favoris'):'Favoris modifiés pour cette session seulement')}
document.addEventListener('click',e=>{
if(!state.user)return;
const t=e.target.closest('[data-route]');
if(t){e.preventDefault();navigate(t.dataset.route,t.dataset.id);return}

const adm=e.target.closest('[data-admin]');
if(adm){if(state.user==='admin')navigate(adm.dataset.admin);return}

const fav=e.target.closest('[data-fav]');
if(fav){toggleFav(fav.dataset.fav);app();return}

const setcat=e.target.closest('[data-setcat]');if(setcat){state.cat=setcat.dataset.setcat;app();return}
const setfuel=e.target.closest('[data-setfuel]');if(setfuel){state.fuel=setfuel.dataset.setfuel;app();return}
const setsort=e.target.closest('[data-setsort]');if(setsort){state.sort=setsort.dataset.setsort;app();return}
if(e.target.id==='resetFilters'){Object.assign(state,{cat:'Tous',fuel:'Tous',fleetFilter:'',sort:'popular',city:'',start:'',end:'',favoritesOnly:false});app();return}
if(e.target.id==='navFavorites'){Object.assign(state,{favoritesOnly:true,city:'',start:'',end:'',cat:'Tous',fuel:'Tous',fleetFilter:''});navigate('fleet');return}
if(e.target.id==='filterFavorites'){state.favoritesOnly=!state.favoritesOnly;app();return}
if(e.target.id==='applyAvailability'){const start=$('#fStart').value,end=$('#fEnd').value;if((start||end)&&(!rentalDays(start,end)||start<dateKey())){toast('Choisissez une période valide, à partir d’aujourd’hui.');return}Object.assign(state,{city:$('#fCity').value,start,end});app();return}

const vtab=e.target.closest('[data-vtab]');if(vtab){state.vTab=vtab.dataset.vtab;const c=carBy(state.selectedCar);
$('#specGrid').innerHTML=({perf:[['Puissance',c.power+' ch'],['0-100 km/h',known(c.accel,' s')],['Boîte',c.gear],['Énergie',c.fuel]],
design:[['Silhouette',c.cat],['Couleur',c.colorName],['Places',c.seats],['Coffre','À confirmer']],
safety:[['Aide au freinage','Non vérifiée'],['Régulateur adaptatif','Non vérifié'],['Caméra 360°','Non vérifiée'],['Note sécurité','Non vérifiée']],
comfort:[['Climatisation','Non vérifiée'],['Sièges chauffants','Non vérifiés'],['Toit ouvrant','Non vérifié'],['Multimédia','Non vérifié']]})[state.vTab].map(([l,v])=>`<div class="specItem"><div class="l">${l}</div><div class="v">${v}</div></div>`).join('');
$$('.tabRow button').forEach(b=>b.classList.toggle('active',b.dataset.vtab===state.vTab));return}

const optc=e.target.closest('.optionCard');if(optc&&state.route==='booking'&&state.bookingStep===2){const id=optc.dataset.opt;if(Object.hasOwn(OPTION_PRICES,id)){state.draft.options[id]=!state.draft.options[id];optc.classList.toggle('active',state.draft.options[id]);optc.setAttribute('aria-checked',String(state.draft.options[id]));optc.querySelector('.switch').classList.toggle('on',state.draft.options[id]);updateBookingPrice()}return}

const cmp=e.target.closest('#addCompare');if(cmp){let arr=state.compareIds.slice();const id=cmp.dataset.id;if(!arr.includes(id)){arr.push(id);if(arr.length>3)arr.shift()}state.compareIds=arr;write('dr-v5-fleet-v2-compare',arr);toast('Ajouté au comparateur');return}
const swap=e.target.closest('[data-swap]');if(swap){openModal(`<h3 style="font-size:18px;margin-bottom:14px">Choisir un véhicule</h3><div style="max-height:50vh;overflow:auto">${cars.map(c=>`<button class="clickable ghost" data-swapto="${swap.dataset.swap}|${c.id}" style="display:block;width:100%;text-align:left;margin-bottom:8px;padding:10px 14px">${c.brand} ${c.name} — ${priceLabel(c)}</button>`).join('')}</div>`);return}
const swapto=e.target.closest('[data-swapto]');if(swapto){const[from,to]=swapto.dataset.swapto.split('|');if(!validCar(to)||state.compareIds.includes(to)&&from!==to){toast('Ce modèle est déjà comparé.');return}state.compareIds=state.compareIds.map(x=>x===from?to:x);write('dr-v5-fleet-v2-compare',state.compareIds);closeModal();app();return}

if(e.target.id==='bNext'){bookingNext();return}
if(e.target.id==='bPrev'){bookingPrevious();return}
if(e.target.id==='hsGo'){const start=$('#hsStart').value,end=$('#hsEnd').value;if(!rentalDays(start,end)||start<dateKey()){toast('Choisissez une période valide.');return}Object.assign(state,{city:$('#hsCity').value,start,end,cat:'Tous',fuel:'Tous',fleetFilter:'',favoritesOnly:false});navigate('fleet');return}
if(e.target.id==='heroAi'){openChat();return}

if(e.target.id==='mobileNav'){openModal(`<h3 style="margin-bottom:16px">Menu</h3>${[['home','Accueil'],['fleet','Flotte'],...(matchController?[['match','Match']]:[]),...(journeyController?[['journeyExperience','Experience']]:[]),...(nextController?[['innovation','Services']]:[]),['booking','Réserver'],['compare','Comparer'],['client','Mon espace'],['admin','Admin']].filter(r=>routeAllowed(state.user,r[0])).map(r=>`<button class="clickable ghost" data-route="${r[0]}" style="display:block;width:100%;margin-bottom:8px;padding:12px">${r[1]}</button>`).join('')}<button class="clickable ghost" id="mobileLogout" style="display:block;width:100%;margin-top:6px;padding:12px;color:var(--red)">Déconnexion</button>`);return}
if(e.target.id==='mobileLogout'||e.target.id==='logoutBtn'){logout();return}
if(e.target.id==='cmdBtn'){openCommand();return}
if(e.target===$('#command')){closeCommand();return}
const cmdr=e.target.closest('[data-cmdroute]');if(cmdr){navigate(cmdr.dataset.cmdroute);return}
const cmdc=e.target.closest('[data-cmdcar]');if(cmdc){navigate('vehicle',cmdc.dataset.cmdcar);return}
if(e.target.id==='chatOpen'){$('#chatPanel').classList.contains('show')?$('#chatPanel').classList.remove('show'):openChat();return}

if(state.user!=='admin')return;
if(e.target.id==='prevWeek'||e.target.id==='nextWeek'||e.target.id==='todayWeek'){state.planningDate=e.target.id==='todayWeek'?dateKey():addDays(state.planningDate,e.target.id==='prevWeek'?-7:7);app();return}
if(e.target.id==='addTx'){openModal(`<h3 style="font-size:18px;margin-bottom:16px">Nouvelle opération</h3>
<div class="field" style="margin-bottom:12px"><label>Type</label><select id="txType"><option value="in">Encaissement</option><option value="out">Dépense</option></select></div>
<div class="field" style="margin-bottom:12px"><label>Catégorie</label><input id="txCat" placeholder="Maintenance, Location…"></div>
<div class="field" style="margin-bottom:12px"><label>Libellé</label><input id="txLabel" placeholder="Description"></div>
<div class="field" style="margin-bottom:18px"><label>Montant (€)</label><input id="txAmt" type="number" min="0.01" step="0.01" placeholder="0"></div>
<button class="primary grad clickable" id="txSave" style="width:100%">Enregistrer</button>`);return}
if(e.target.id==='txSave'){
const raw=$('#txAmt').value,amt=Number(raw),cat=$('#txCat').value.trim(),label=$('#txLabel').value.trim(),type=$('#txType').value;
if(!['in','out'].includes(type)||!raw||!Number.isFinite(amt)||amt<=0||amt>10000000||Math.abs(amt*100-Math.round(amt*100))>1e-6||!cat||!label){toast('Renseignez une catégorie, un libellé et un montant positif à deux décimales maximum.');return}
const next=[{id:uniqueId('T',transactions),type,cat:cat.slice(0,80),label:label.slice(0,150),date:dateKey(),amount:amt},...transactions];
if(!write('dr-v5-fleet-v2-transactions',next)){toast('Stockage indisponible : opération non enregistrée.');return}transactions=next;closeModal();app();toast('Opération enregistrée localement');return}

if(e.target.id==='newRes'||e.target.closest('[data-editres]')||e.target.closest('[data-editid]')){
const editId=e.target.closest('[data-editid]')?.dataset.editid,existing=editId?reservations.find(r=>r.id===editId):null;
const [slotCar,slotDate]=(e.target.closest('[data-editres]')?.dataset.editres||'|').split('|');
const selected=existing?.carId||slotCar||firstAvailable().id,start=existing?.start||slotDate||dateKey();
openModal(`<h3 style="font-size:18px;margin-bottom:16px">${existing?'Éditer la réservation '+esc(existing.id):'Nouvelle réservation'}</h3>
<p>Réservation locale de démonstration. Utilisez un nom fictif.</p>
<div class="formGrid">
<div class="field"><label for="rClient">Client démo</label><input id="rClient" maxlength="120" value="${esc(existing?.client||'')}"></div>
<div class="field"><label for="rCar">Véhicule</label><select id="rCar">${cars.filter(c=>!c.onRequest).map(c=>`<option value="${c.id}" ${c.id===selected?'selected':''}>${c.brand} ${c.name} · ${c.city}</option>`).join('')}</select></div>
<div class="field"><label for="rStart">Début</label><input type="date" id="rStart" value="${start}"></div>
<div class="field"><label for="rEnd">Fin</label><input type="date" id="rEnd" value="${existing?.end||addDays(start,3)}"></div>
<div class="field"><label for="rStatus">Statut</label><select id="rStatus">${['Confirmée','En attente','Annulée'].map(x=>`<option ${existing?.status===x?'selected':''}>${x}</option>`).join('')}</select></div>
</div>
<button class="primary grad clickable" id="rSave" style="width:100%;margin-top:16px">Enregistrer</button>`);
state.editId=editId;return}
if(e.target.id==='rSave'){
const existing=reservations.find(r=>r.id===state.editId),c=findCar($('#rCar').value),start=$('#rStart').value,end=$('#rEnd').value,clientName=$('#rClient').value.trim(),status=$('#rStatus').value;
if(!c||c.onRequest||!clientName||!rentalDays(start,end)||!['Confirmée','En attente','Annulée'].includes(status)){toast('Renseignez le client, le véhicule et des dates valides.');return}
const unchangedDates=existing&&existing.carId===c.id&&existing.start===start&&existing.end===end;
if(status!=='Annulée'&&(!unchangedDates||existing?.status==='Annulée')){const error=canBook(c,c.city,start,end,reservations,existing?.id);if(error){toast(error);return}}
if(status!=='Annulée'&&hasConflict(reservations,c.id,start,end,existing?.id)){toast('Ce véhicule est déjà réservé sur cette période.');return}
const data={...existing,id:existing?.id||uniqueId('DR',reservations),client:clientName,carId:c.id,car:c.brand+' '+c.name,start,end,city:unchangedDates?existing.city:c.city,status,total:quote(c,start,end,existing?.options||{}).total};
const next=existing?reservations.map(r=>r.id===existing.id?data:r):[data,...reservations];
if(saveReservations(next)){closeModal();app();toast('Réservation enregistrée localement')}return}

});
document.addEventListener('input',e=>{
if(e.target.id==='fleetSearch'){state.fleetFilter=e.target.value;renderFleet()}
});
document.addEventListener('change',e=>{
if(state.route!=='booking'||state.bookingStep!==1||!state.draft)return;
const d=state.draft,id=e.target.id;
if(!['bCity','bCar','bStart','bEnd'].includes(id))return;
const oldCar=d.carId;syncBookingFields();
if(id==='bCity'){d.carId=cars.find(c=>availableOn(c,d.start,d.end,d.city))?.id||'';d.color=null}
if(id==='bCar'&&oldCar!==d.carId)d.color=null;
if(id==='bCity'||id==='bStart'||id==='bEnd'){$('#bCar').innerHTML=carOptions(d);$('#bEnd').min=addDays(d.start,1)||dateKey()}
bookingError('');updateBookingPrice();
});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCommand()}if(e.key==='Escape'){closeCommand();closeModal()}});

/* ---------- CURSOR ---------- */
(function(){
if(matchMedia('(hover:none), (prefers-reduced-motion: reduce)').matches)return;
const dot=$('#cursorDot'),ring=$('#cursorRing');let rx=0,ry=0,mx=0,my=0;
window.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;dot.style.left=mx+'px';dot.style.top=my+'px';dot.style.opacity='1';ring.style.opacity='1';
const over=e.target.closest('.clickable, button, a, input, select');ring.classList.toggle('big',!!over)});
function loop(){rx+=(mx-rx)*.18;ry+=(my-ry)*.18;ring.style.left=rx+'px';ring.style.top=ry+'px';requestAnimationFrame(loop)}
loop();
document.addEventListener('mouseleave',()=>{dot.style.opacity='0';ring.style.opacity='0'});
})();

/* ---------- INIT / LOADER / LOGIN ---------- */
window.addEventListener('hashchange',()=>{app()});
function initDemo(){
$('#loader').classList.add('hide');
if(state.user){if(!location.hash)history.replaceState(null,'',state.user==='admin'?'#admin':'#home');app()}
else{renderLogin();app()}
}
if(document.readyState==='complete'||document.readyState==='interactive')initDemo();else window.addEventListener('DOMContentLoaded',initDemo);
