/* ---------- DATA ---------- */
const {OPTION_PRICES, ADMIN_ROUTES, dateKey, parseDay, addDays, rentalDays, quote, hasConflict, canBook, readJSON, writeJSON, routeAllowed, balance}=DriveCore;
const COLORS=[['Blanc Nacré','#f4f1ea'],['Noir Onyx','#1c1c1f'],['Gris Météorite','#7c8189'],['Bleu Abysse','#2c4a8f'],['Rouge Carmin','#c62a3a'],['Orange Drive','#ff5a2c'],['Vert Forêt','#2f6b4f'],['Beige Sable','#c9b28c']];
const cars=[
['clio','Renault','Clio','Citadine','Essence','Manuelle',59,90,10.8,15.2,5,260],
['208','Peugeot','208','Citadine','Essence','Manuelle',55,100,10.2,16.1,5,265],
['e208','Peugeot','e-208','Citadine','Électrique','Automatique',69,136,8.1,349,5,311],
['sandero','Dacia','Sandero','Citadine','Essence','Manuelle',49,90,11.7,15.5,5,328],
['c3','Citroën','C3','Citadine','Essence','Manuelle',52,83,11.7,15.8,5,300],
['corsa','Opel','Corsa','Citadine','Essence','Manuelle',54,100,10.5,16,5,309],
['yaris','Toyota','Yaris Hybrid','Citadine','Hybride','Automatique',67,116,9.7,14.6,5,270],
['polo','Volkswagen','Polo','Citadine','Essence','Automatique',69,95,10.8,16.4,5,351],
['captur','Renault','Captur','SUV compact','Hybride','Automatique',79,145,10.1,14.3,5,422],
['duster','Dacia','Duster','SUV compact','Hybride','Manuelle',72,130,10.4,15.6,5,472],
['p2008','Peugeot','2008','SUV compact','Essence','Automatique',82,130,9.9,16.5,5,405],
['c4','Citroën','C4','Compacte','Essence','Automatique',74,131,10.6,16.3,5,380],
['megane','Renault','Mégane E-Tech','Compacte','Électrique','Automatique',89,220,7.4,428,5,440],
['golf','Volkswagen','Golf 8','Compacte','Essence','Automatique',86,131,9.2,16.8,5,381],
['308','Peugeot','308','Compacte','Hybride','Automatique',84,180,7.6,15,5,412],
['focus','Ford','Focus','Compacte','Essence','Manuelle',76,125,9.8,16.7,5,375],
['corolla','Toyota','Corolla Touring','Break','Hybride','Automatique',89,140,9.1,14.1,5,596],
['octavia','Skoda','Octavia','Break','Essence','Automatique',92,150,8.4,16.2,5,640],
['3008','Peugeot','3008','SUV familial','Hybride','Automatique',109,195,8.7,14.9,5,520],
['austral','Renault','Austral','SUV familial','Hybride','Automatique',105,200,7.9,15.1,5,537],
['c5air','Citroën','C5 Aircross','SUV familial','Hybride','Automatique',99,180,9.2,15.4,5,580],
['tiguan','Volkswagen','Tiguan','SUV familial','Essence','Automatique',112,150,9.6,17.1,5,652],
['qashqai','Nissan','Qashqai','SUV familial','Mild Hybrid','Automatique',96,158,9.5,15.9,5,504],
['sportage','Kia','Sportage','SUV familial','Hybride','Automatique',98,230,8.2,15.3,5,543],
['tucson','Hyundai','Tucson','SUV familial','Hybride','Automatique',101,230,8,15.6,5,546],
['model3','Tesla','Model 3','Électrique','Électrique','Automatique',119,283,6.1,513,5,594],
['modely','Tesla','Model Y','SUV électrique','Électrique','Automatique',129,299,6.9,455,5,854],
['serie1','BMW','Série 1','Premium compacte','Essence','Automatique',139,204,7.1,17.4,5,380],
['a3','Audi','A3 Sportback','Premium compacte','Essence','Automatique',145,150,8.4,17,5,380],
['classeA','Mercedes-Benz','Classe A','Premium compacte','Essence','Automatique',149,163,8,17.3,5,370],
['serie3','BMW','Série 3','Premium berline','Diesel','Automatique',179,197,7.7,20.2,5,480],
['classeC','Mercedes-Benz','Classe C','Premium berline','Diesel','Automatique',189,197,7.5,19.8,5,455],
['a4','Audi','A4 Avant','Premium break','Diesel','Automatique',179,204,7.3,19.5,5,495],
['x1','BMW','X1','Premium SUV','Hybride','Automatique',189,245,6.9,18.1,5,540],
['q3','Audi','Q3','Premium SUV','Essence','Automatique',199,150,9,18.5,5,530],
['glc','Mercedes-Benz','GLC','Premium SUV','Hybride','Automatique',219,320,5.7,19.2,5,620],
['tourneo','Ford','Tourneo Custom','9 places','Diesel','Automatique',149,170,10.9,21.5,9,4000],
['trafic','Renault','Trafic Passenger','9 places','Diesel','Manuelle',129,150,12.2,20.8,9,3700],
['id3','Volkswagen','ID.3','Compacte','Électrique','Automatique',94,204,7.3,425,5,385],
['mustang','Ford','Mustang Mach-E','SUV électrique','Électrique','Automatique',139,269,6.1,490,5,402],
['a1','Audi','A1 Sportback','Citadine','Essence','Automatique',63,116,9.5,16.9,5,335],
['xc40','Volvo','XC40','Premium SUV','Hybride','Automatique',179,262,7.3,18.4,5,460],
['ipace','Jaguar','I-Pace','SUV électrique','Électrique','Automatique',249,400,4.8,470,5,656],
['500e','Fiat','500e','Citadine','Électrique','Automatique',65,118,9,320,4,185],
['leon','Seat','Leon','Compacte','Essence','Automatique',78,150,8.7,16.9,5,380],
['kadjar','Renault','Kadjar','SUV compact','Essence','Automatique',75,140,10.2,16.7,5,472]
].map((x,i)=>({id:x[0],brand:x[1],name:x[2],cat:x[3],fuel:x[4],gear:x[5],price:x[6],power:x[7],accel:x[8],cons:x[9],seats:x[10],trunk:x[11],
color:COLORS[i%COLORS.length][1],available:i%7!==0,city:['Paris','Rennes','Nantes','Lyon','Bordeaux','Lille','Marseille'][i%7],
rating:(4.2+((i*37)%8)/10).toFixed(1),silhouette: /SUV/.test(x[3])?'suv': /9 places/.test(x[3])?'van': /Premium|Break|Électrique/.test(x[3])?'sedan':'city'}));
const cities=[['Paris',48.8566,2.3522,128],['Rennes',48.1173,-1.6778,34],['Nantes',47.2184,-1.5536,41],['Bordeaux',44.8378,-.5792,29],['Lyon',45.764,4.8357,46],['Lille',50.6292,3.0573,31],['Marseille',43.2965,5.3698,55],['Strasbourg',48.5734,7.7521,22],['Toulouse',43.6047,1.4442,27]];
let reservations=[
{id:'DR-1048',client:'Camille Martin',car:'Renault Clio',city:'Rennes',start:'2026-09-21',end:'2026-09-24',status:'Confirmée',total:236},
{id:'DR-1049',client:'Thomas Bernard',car:'Peugeot 3008',city:'Paris',start:'2026-09-22',end:'2026-09-28',status:'Confirmée',total:654},
{id:'DR-1050',client:'Sarah Leroy',car:'BMW Série 1',city:'Lyon',start:'2026-09-23',end:'2026-09-26',status:'En attente',total:417},
{id:'DR-1051',client:'Lucas Moreau',car:'Tesla Model 3',city:'Nantes',start:'2026-09-24',end:'2026-09-27',status:'Confirmée',total:357},
{id:'DR-1052',client:'Emma Petit',car:'Renault Captur',city:'Bordeaux',start:'2026-09-25',end:'2026-09-30',status:'Confirmée',total:474},
{id:'DR-1053',client:'Hugo Durand',car:'Audi A3 Sportback',city:'Paris',start:'2026-09-26',end:'2026-09-29',status:'Confirmée',total:435}
];
let transactions=[
{id:'T-901',type:'in',cat:'Location',label:'Réservation DR-1049 · Peugeot 3008',date:'2026-09-22',amount:654},
{id:'T-902',type:'in',cat:'Location',label:'Réservation DR-1051 · Tesla Model 3',date:'2026-09-24',amount:357},
{id:'T-903',type:'out',cat:'Maintenance',label:'Révision — Audi A3 Sportback',date:'2026-09-20',amount:214},
{id:'T-904',type:'out',cat:'Carburant',label:'Plein flotte agence Lyon',date:'2026-09-19',amount:340},
{id:'T-905',type:'in',cat:'Location',label:'Réservation DR-1052 · Renault Captur',date:'2026-09-25',amount:474},
{id:'T-906',type:'out',cat:'Assurance',label:'Prime mensuelle flotte',date:'2026-09-15',amount:1180},
{id:'T-907',type:'out',cat:'Salaires',label:'Équipe agence Rennes',date:'2026-09-05',amount:3200},
{id:'T-908',type:'in',cat:'Location',label:'Réservation DR-1050 · BMW Série 1',date:'2026-09-23',amount:417},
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
reservations=read('dr-v5-reservations',reservations,x=>Array.isArray(x)&&x.every(validReservation));
transactions=read('dr-v5-transactions',transactions,x=>Array.isArray(x)&&x.every(validTransaction));
const firstAvailable=()=>cars.find(c=>c.available);
const state={route:'home',routeKey:'',fleetFilter:'',cat:'Tous',fuel:'Tous',sort:'popular',city:'',start:'',end:'',favoritesOnly:false,
selectedCar:firstAvailable().id,selectedColor:null,vTab:'perf',bookingStep:1,draft:null,confirmation:null,planningDate:dateKey(),
favorites:new Set(read('dr-fav',[],knownIds).filter(validCar)),user:readJSON(session,'dr-v5-role','',v=>['client','admin'].includes(v)),
compareIds:[...new Set(read('dr-cmp',['clio','golf','3008'],knownIds).filter(validCar))].slice(0,3),maps:[]};
if(!state.compareIds.length)state.compareIds=['clio','golf','3008'];
function uniqueId(prefix,records){let id;do{id=prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)).slice(0,13).toUpperCase()}while(records.some(r=>r.id===id));return id}
function findCar(id){return cars.find(c=>c.id===id)}
function availableOn(c,start,end,city=c.city){return !canBook(c,city,start,end,reservations)}
function saveReservations(next){if(!write('dr-v5-reservations',next)){toast('Stockage local indisponible : réservation non enregistrée.');return false}reservations=next;return true}

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]))}
function carBy(id){return findCar(id)||firstAvailable()}
function fmtE(n){return n.toLocaleString('fr-FR')+' €'}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(window._tt);window._tt=setTimeout(()=>t.classList.remove('show'),2600)}

/* ---------- CAR SVG ---------- */
function carSvg(sil){
if(sil==='suv')return `<svg viewBox="0 0 300 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="150" cy="104" rx="128" ry="7" fill="#000" opacity=".12"/>
<path d="M18 88 Q14 60 40 55 L62 40 Q80 26 112 25 L188 25 Q216 26 234 40 L258 55 Q286 60 282 88 Z" fill="var(--car-color)"/>
<path d="M70 55 Q84 34 112 33 L186 33 Q212 34 226 53 L214 55 Q190 42 150 42 Q110 42 82 55 Z" fill="#dce8f5" opacity=".9"/>
<path d="M18 88 Q14 60 40 55 L62 40 Q80 26 112 25 L120 25 L120 88 Z" fill="#000" opacity=".08"/>
<rect x="16" y="80" width="270" height="10" rx="5" fill="#000" opacity=".18"/>
<circle cx="86" cy="92" r="21" fill="#1b1b1f"/><circle cx="86" cy="92" r="10" fill="#cfd3da"/>
<circle cx="222" cy="92" r="21" fill="#1b1b1f"/><circle cx="222" cy="92" r="10" fill="#cfd3da"/>
<rect x="256" y="58" width="20" height="8" rx="3" fill="#ffdf8f"/><rect x="20" y="60" width="14" height="7" rx="3" fill="#ff5a5a"/></svg>`;
if(sil==='van')return `<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="160" cy="104" rx="140" ry="7" fill="#000" opacity=".12"/>
<path d="M14 90 L14 46 Q14 28 34 28 L262 28 Q292 28 300 52 L306 90 Z" fill="var(--car-color)"/>
<path d="M28 36 L96 36 L96 60 L24 60 Z" fill="#dce8f5" opacity=".9"/>
<path d="M108 36 L188 36 L188 60 L108 60 Z" fill="#dce8f5" opacity=".85"/>
<path d="M200 36 L252 36 Q276 36 284 55 L284 60 L200 60 Z" fill="#dce8f5" opacity=".85"/>
<rect x="12" y="82" width="298" height="10" rx="5" fill="#000" opacity=".18"/>
<circle cx="76" cy="94" r="22" fill="#1b1b1f"/><circle cx="76" cy="94" r="10" fill="#cfd3da"/>
<circle cx="244" cy="94" r="22" fill="#1b1b1f"/><circle cx="244" cy="94" r="10" fill="#cfd3da"/>
<rect x="292" y="60" width="18" height="8" rx="3" fill="#ffdf8f"/></svg>`;
if(sil==='sedan')return `<svg viewBox="0 0 300 110" xmlns="http://www.w3.org/2000/svg"><ellipse cx="150" cy="94" rx="132" ry="6" fill="#000" opacity=".12"/>
<path d="M14 82 Q10 62 34 58 L54 40 Q72 24 108 23 L182 23 Q212 24 228 40 L250 58 Q288 60 286 82 Z" fill="var(--car-color)"/>
<path d="M66 40 Q80 30 108 29 L180 29 Q204 30 216 39 L206 41 Q184 33 150 33 Q116 33 76 41 Z" fill="#dce8f5" opacity=".92"/>
<rect x="12" y="76" width="276" height="9" rx="4.5" fill="#000" opacity=".16"/>
<circle cx="80" cy="86" r="19" fill="#1b1b1f"/><circle cx="80" cy="86" r="9" fill="#cfd3da"/>
<circle cx="216" cy="86" r="19" fill="#1b1b1f"/><circle cx="216" cy="86" r="9" fill="#cfd3da"/>
<rect x="262" y="52" width="18" height="7" rx="3" fill="#ffdf8f"/><rect x="16" y="54" width="12" height="6" rx="3" fill="#ff5a5a"/>
<path d="M14 82 Q10 62 34 58 L54 40 Q60 34 68 30 L68 82Z" fill="#000" opacity=".07"/></svg>`;
return `<svg viewBox="0 0 280 105" xmlns="http://www.w3.org/2000/svg"><ellipse cx="140" cy="90" rx="120" ry="6" fill="#000" opacity=".12"/>
<path d="M16 78 Q13 60 34 56 L50 38 Q66 24 96 23 L168 24 Q192 26 206 42 L228 56 Q266 58 264 78 Z" fill="var(--car-color)"/>
<path d="M62 39 Q74 30 97 29 L166 30 Q184 32 194 41 L184 43 Q166 35 132 35 Q100 35 72 43Z" fill="#dce8f5" opacity=".92"/>
<rect x="14" y="72" width="254" height="9" rx="4.5" fill="#000" opacity=".16"/>
<circle cx="74" cy="82" r="18" fill="#1b1b1f"/><circle cx="74" cy="82" r="8.5" fill="#cfd3da"/>
<circle cx="200" cy="82" r="18" fill="#1b1b1f"/><circle cx="200" cy="82" r="8.5" fill="#cfd3da"/>
<rect x="240" y="50" width="16" height="7" rx="3" fill="#ffdf8f"/><rect x="18" y="52" width="12" height="6" rx="3" fill="#ff5a5a"/></svg>`;
}
function carImg(c,cls=''){return `<div class="${cls}" style="--car-color:${c.color}">${carSvg(c.silhouette)}</div>`}

/* ---------- NAV / LAYOUT ---------- */
function nav(){
const isAdmin=state.user==='admin';
return `<header class="topbar"><a class="brand clickable" href="#home"><span class="brandmark"><span></span></span>DRIVE<span style="color:var(--orange)">/</span>RENT</a>
<nav class="nav">
<button class="clickable" data-route="home">Accueil</button>
<button class="clickable" data-route="fleet">Flotte</button>
${isAdmin?'':'<button class="clickable" data-route="booking">Réserver</button>'}
<button class="clickable" data-route="compare">Comparer</button>
${isAdmin?'<button class="clickable" data-route="admin">Admin</button>':'<button class="clickable" data-route="client">Mon espace</button>'}
</nav>
<div class="actions">
<button class="iconbtn clickable" id="cmdBtn" title="Recherche rapide (⌘K)">⌘</button>
<button class="iconbtn clickable ${state.favorites.size?'on':''}" id="navFavorites" title="Favoris" aria-label="Afficher les favoris">${state.favorites.size?'♥':'♡'}</button>
<button class="ghost clickable" id="logoutBtn">Déconnexion</button>
<button class="primary grad clickable" data-route="fleet">Voir les véhicules</button>
</div>
<button class="iconbtn mobileMenu clickable" id="mobileNav">☰</button>
</header>`}

/* ---------- HOME ---------- */
function home(){
const featured=cars.filter(c=>availableOn(c,dateKey(),addDays(dateKey(),1))).sort((a,b)=>b.rating-a.rating).slice(0,6);
return `${nav()}<div class="shell">
<section class="hero">
<div class="glass heroMain"><div class="blob blob1"></div><div class="blob blob2"></div>
<div class="eyebrow"><span class="dot pulse"></span> ${cars.filter(c=>availableOn(c,dateKey(),addDays(dateKey(),1))).length} modèles disponibles aujourd'hui</div>
<h1>La location auto, <em>enfin</em> intelligente</h1>
<p class="lead">Explorez la flotte et simulez une réservation depuis un cockpit unique. Version de démonstration locale.</p>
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
<div class="heroCarWrap">${carImg(carBy('modely'),'')}</div>
<div class="heroStat" id="homeCounter">0</div><div class="heroStatLbl">réservations de démonstration</div>
</div>
<div class="glass heroCard" style="background:linear-gradient(135deg,var(--ink),#2b2018);color:#fff">
<div class="badge" style="background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.2)">✦ Assistant démo</div>
<div style="font-family:var(--disp);font-weight:800;font-size:19px;margin-top:8px;position:relative;z-index:1">Un véhicule vous manque ?</div>
<p style="color:#d8cfc4;font-size:13px;margin:6px 0 0;position:relative;z-index:1">Posez une question sur les modèles et les tarifs de démonstration.</p>
</div>
</div>
</section>

<div class="sectionHead"><div><span class="chip">Populaires</span><h2>Les véhicules du moment</h2><p>Une sélection des modèles de démonstration les mieux notés.</p></div><button class="ghost clickable" data-route="fleet">Toute la flotte →</button></div>
<div class="fleetGrid">${featured.map(c=>vcard(c)).join('')}</div>

<div class="sectionHead"><div><span class="chip">Pourquoi DRIVE/RENT</span><h2>Un cockpit, pas juste une réservation</h2></div></div>
<div class="featureGrid">
${feature('🛰️','#ffe4d1','Carte de la flotte','Carte illustrative des agences et de la flotte de démonstration.')}
${feature('⚙️','#e0eaff','Configurateur complet','Teintes, options, assurance et extras — le prix se met à jour à chaque choix.')}
${feature('📊','#ffe0ee','Budget & finances',"Encaissements, dépenses et objectifs suivis avec des courbes animées, en un coup d'œil.")}
${feature('✦','#eee0ff','Assistant démo','Assistant de démonstration à réponses prédéfinies.')}
</div>

<div class="sectionHead"><div><span class="chip">Couverture nationale</span><h2>Carte des 9 villes de démonstration</h2></div>${state.user==='admin'?'<button class="ghost clickable" data-route="live">Carte de la flotte →</button>':''}</div>
<div class="glass" style="padding:26px"><div id="franceMapHome" class="map" style="height:380px"></div></div>

<div class="stats" style="margin-top:60px">
${stat(cars.length,'Modèles de démo')}${stat(cars.filter(c=>availableOn(c,dateKey(),addDays(dateKey(),1))).length,'Disponibles aujourd’hui')}${stat(cities.length,'Villes illustrées')}${stat(reservations.filter(r=>r.status!=='Annulée').length,'Réservations de démo')}
</div>
</div>`}
function feature(icon,bg,title,txt){return `<div class="glass featureCard"><div class="blob blob1" style="width:120px;height:120px;background:${bg};top:-50px;right:-40px;opacity:.5"></div><div class="featureIcon" style="background:${bg}">${icon}</div><h3>${title}</h3><p>${txt}</p></div>`}
function stat(v,l){return `<div class="glass statCard"><div class="heroStat">${v}</div><div class="heroStatLbl">${l}</div></div>`}
function vcard(c){const fav=state.favorites.has(c.id);const available=availableOn(c,state.start||dateKey(),state.end||addDays(dateKey(),1));
return `<div class="glass vcard ${available?'':'vcardUnavail'}"><div class="blob blob1" style="width:140px;height:140px;background:${c.color}22;top:-60px;right:-50px"></div>
<div class="vcardTop"><span class="vcardCat">${c.cat}</span><button class="favBtn clickable ${fav?'on':''}" data-fav="${c.id}">${fav?'♥':'♡'}</button></div>
<div class="vcardImg clickable" data-route="vehicle" data-id="${c.id}">${carImg(c)}</div>
<div class="vcardBrand">${c.brand}</div><div class="vcardName">${c.name}</div>
<div class="vcardMeta"><span>${c.fuel}</span><span>${c.gear}</span><span>${c.seats} places</span><span>★ ${c.rating}</span></div>
<div class="vcardFoot"><div class="vcardPrice">${c.price}€ <small>/ jour</small></div><button class="ghost clickable" data-route="vehicle" data-id="${c.id}" style="padding:10px 14px">Détails</button></div>
${available?'':'<div style="position:absolute;top:16px;left:16px;background:var(--ink);color:#fff;font-size:10.5px;font-weight:800;padding:5px 10px;border-radius:8px">Indisponible</div>'}
</div>`}

/* ---------- FLEET ---------- */
function fleet(){
const cats=['Tous',...new Set(cars.map(c=>c.cat))];
const fuels=['Tous',...new Set(cars.map(c=>c.fuel))];
return `${nav()}<div class="shell">
<div class="sectionHead" style="margin-top:10px"><div><span class="chip">${cars.length} modèles</span><h2>Toute la flotte</h2><p>Filtrez par catégorie, énergie, ville et dates pour trouver le véhicule idéal.</p></div></div>
<div class="catalogLayout">
<aside class="glass sideFilters">
<div class="filterGroup"><h4>Catégorie</h4><div class="filterChips">${cats.map(c=>`<button class="clickable ${state.cat===c?'active':''}" data-setcat="${c}">${c}</button>`).join('')}</div></div>
<div class="filterGroup"><h4>Énergie</h4><div class="filterChips">${fuels.map(f=>`<button class="clickable ${state.fuel===f?'active':''}" data-setfuel="${f}">${f}</button>`).join('')}</div></div>
<div class="filterGroup"><h4>Trier par</h4><div class="filterChips">
<button class="clickable ${state.sort==='popular'?'active':''}" data-setsort="popular">Popularité</button>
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
if(state.sort==='priceAsc')list=list.slice().sort((a,b)=>a.price-b.price);
else if(state.sort==='priceDesc')list=list.slice().sort((a,b)=>b.price-a.price);
else list=list.slice().sort((a,b)=>b.rating-a.rating);
return list}
function renderFleet(){if(!$('#fleetGrid'))return;const list=filteredCars();$('#fleetGrid').innerHTML=list.length?list.map(c=>vcard(c)).join(''):'<p style="padding:30px">Aucun véhicule ne correspond à ces filtres.</p>';if($('#fleetCount'))$('#fleetCount').textContent=list.length+' résultat'+(list.length>1?'s':'')}

/* ---------- VEHICLE DETAIL ---------- */
function vehicle(id){
const c=carBy(id||state.selectedCar);state.selectedCar=c.id;
const col=state.selectedColor||c.color;
const specsPerf=[['Puissance',c.power+' ch'],['0-100 km/h',c.accel+' s'],['Boîte',c.gear],['Énergie',c.fuel]];
const specsDesign=[['Silhouette',c.cat],['Couleur','Personnalisable'],['Places',c.seats],['Coffre',c.trunk+' L']];
const specsSafety=[['Aide au freinage','Non vérifiée'],['Régulateur adaptatif','Non vérifié'],['Caméra 360°','Non vérifiée'],['Note sécurité','Non vérifiée']];
const specsComfort=[['Climatisation','Non vérifiée'],['Sièges chauffants','Non vérifiés'],['Toit ouvrant','Non vérifié'],['Multimédia','Non vérifié']];
const tabs={perf:specsPerf,design:specsDesign,safety:specsSafety,comfort:specsComfort};
const labels={perf:'Performance',design:'Design',safety:'Sécurité',comfort:'Confort & Multimédia'};
return `${nav()}<div class="shell">
<button class="ghost clickable" data-route="fleet" style="margin-bottom:18px">← Retour à la flotte</button>
<div class="vehiclePage">
<div>
<div class="glass vGallery" id="vGalleryBox" style="--car-color:${col}">
<div class="vGalleryMain">${carSvg(c.silhouette)}</div>
<div class="vThumbs">${[0,1,2].map(i=>`<button class="clickable ${i===0?'active':''}" data-thumb="${i}">${carSvg(c.silhouette)}</button>`).join('')}</div>
<div class="colorRow" id="colorRow">${COLORS.map(([n,hex])=>`<button class="swatch clickable ${hex===col?'active':''}" data-color="${hex}" title="${n}" style="background:${hex}"></button>`).join('')}</div>
</div>
<div class="glass vHead" style="margin-top:18px">
<div class="tabRow">${Object.keys(tabs).map(k=>`<button class="clickable ${state.vTab===k?'active':''}" data-vtab="${k}">${labels[k]}</button>`).join('')}</div>
<div class="specGrid" id="specGrid">${tabs[state.vTab].map(([l,v])=>`<div class="specItem"><div class="l">${l}</div><div class="v">${v}</div></div>`).join('')}</div>
</div>
<div class="glass" style="padding:26px;margin-top:18px">
<h3 style="font-size:17px;margin-bottom:12px">Fiche technique complète</h3>
<div class="specGrid">
<div class="specItem"><div class="l">Consommation</div><div class="v">${c.fuel==='Électrique'?c.cons+' km autonomie':c.cons+' L/100km'}</div></div>
<div class="specItem"><div class="l">Ville de disponibilité</div><div class="v">${c.city}</div></div>
<div class="specItem"><div class="l">Note clients</div><div class="v">★ ${c.rating} / 5</div></div>
<div class="specItem"><div class="l">Statut</div><div class="v">${availableOn(c,dateKey(),addDays(dateKey(),1))?'Disponible aujourd’hui':'Indisponible aujourd’hui'}</div></div>
</div></div>
</div>
<div class="glass vSummary">
<span class="vcardCat">${c.cat}</span><h1 style="margin:6px 0 2px">${c.name}</h1><div class="vcardBrand">${c.brand} · ★ ${c.rating}</div>
<div class="priceRow" style="margin-top:18px"><b>${c.price}€</b><span style="color:var(--muted);font-weight:700">/ jour</span></div>
<div class="sumLine"><span>Caution</span><span>800 €</span></div>
<div class="sumLine"><span>Kilométrage</span><span>Illimité</span></div>
<div class="sumLine"><span>Annulation</span><span>Gratuite -48h</span></div>
<div class="sumLine total"><span>Dès</span><span>${c.price}€/jour</span></div>
${state.user==='client'?`<button class="primary grad clickable" data-route="booking" data-id="${c.id}" style="width:100%;margin-top:16px" ${!c.available?'disabled':''}>${c.available?'Réserver ce véhicule':'Véhicule indisponible'}</button>`:''}
<button class="ghost clickable" id="addCompare" data-id="${c.id}" style="width:100%;margin-top:10px">+ Ajouter au comparateur</button>
<button class="ghost clickable ${state.favorites.has(c.id)?'on':''}" data-fav="${c.id}" style="width:100%;margin-top:10px">${state.favorites.has(c.id)?'♥ Dans mes favoris':'♡ Ajouter aux favoris'}</button>
</div>
</div>
</div>`}

/* ---------- COMPARE ---------- */
function compare(){
const list=state.compareIds.map(id=>carBy(id));
const rows=[['Prix / jour',c=>c.price+'€'],['Catégorie',c=>c.cat],['Énergie',c=>c.fuel],['Boîte',c=>c.gear],['Puissance',c=>c.power+' ch'],['0-100km/h',c=>c.accel+' s'],['Places',c=>c.seats],['Coffre',c=>c.trunk+' L'],['Note',c=>'★ '+c.rating]];
return `${nav()}<div class="shell">
<div class="sectionHead" style="margin-top:10px"><div><span class="chip">Comparateur</span><h2>Comparez jusqu'à 3 véhicules</h2><p>Choisissez vos modèles depuis la flotte, tout se met à jour instantanément.</p></div></div>
<div class="glass" style="padding:10px;overflow:auto">
<table style="width:100%;border-collapse:collapse;min-width:640px">
<tr>${list.map(c=>`<td style="padding:20px;text-align:center;border-bottom:1px solid var(--line)"><div style="--car-color:${c.color};height:90px;display:flex;align-items:center;justify-content:center"><div style="width:60%">${carSvg(c.silhouette)}</div></div><div style="font-family:var(--disp);font-weight:800;margin-top:8px">${c.name}</div><div style="font-size:12.5px;color:var(--muted)">${c.brand}</div><button class="ghost clickable" data-swap="${c.id}" style="margin-top:10px;font-size:12px;padding:8px 12px">Changer</button></td>`).join('')}</tr>
${rows.map(([l,f])=>`<tr>${list.map((c,i)=>`<td style="padding:14px 20px;border-bottom:1px solid var(--line);text-align:center"><div style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em">${l}</div><div style="font-family:var(--disp);font-weight:800;font-size:15px;margin-top:4px">${f(c)}</div></td>`).join('')}</tr>`).join('')}
<tr>${list.map(c=>`<td style="padding:20px;text-align:center"><button class="primary grad clickable" data-route="booking" data-id="${c.id}" ${state.user!=='client'||!c.available?'disabled':''}>Réserver</button></td>`).join('')}</tr>
</table>
</div>
</div>`}

/* ---------- BOOKING ---------- */
function newDraft(id){
  const chosen=findCar(id),city=chosen?.city||state.city||firstAvailable().city;
  const start=state.start||dateKey(),end=state.end||addDays(start,3);
  const c=chosen||cars.find(x=>availableOn(x,start,end,city))||null;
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
  return '<option value="">Choisir un véhicule</option>'+cars.filter(c=>c.city===d.city).map(c=>{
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
  return `<div style="--car-color:${d.color||c.color};height:90px;display:flex;align-items:center;justify-content:center;margin-bottom:10px"><div style="width:65%">${carSvg(c.silhouette)}</div></div>
  <h3 style="font-size:19px;text-align:center;margin-bottom:14px">${c.brand} ${c.name}</h3>
  <div class="sumLine"><span>${c.price}€ × ${q.days} jour(s)</span><span>${fmtE(q.rental)}</span></div>
  <div class="sumLine"><span>Options & assurance</span><span>${fmtE(q.options)}</span></div>
  <div class="sumLine"><span>Caution indicative (hors total)</span><span>800€</span></div>
  <div class="sumLine total"><span>Total estimé</span><span>${fmtE(q.total)}</span></div>
  <div class="badge" style="margin-top:14px;width:100%;justify-content:center">Simulation · aucun paiement</div>`;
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
    const r={id:uniqueId('DR',reservations),owner:'demo-client',client:d.first+' '+d.last,carId:c.id,car:c.brand+' '+c.name,city:d.city,start:d.start,end:d.end,status:'Confirmée',total:q.total,options:{...d.options}};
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
${cars.filter(c=>!c.available).slice(0,5).map(c=>`<div class="glass liveCard" style="--car-color:${c.color}"><div class="live-svg">${carSvg(c.silhouette)}</div><div style="flex:1"><b style="display:block;font-size:13.5px">${c.brand} ${c.name}</b><span style="font-size:11.5px;color:var(--muted)">${c.city} · Indisponible (démo)</span></div><span class="dot pulse"></span></div>`).join('')}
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
<tr>${['Véhicule','Catégorie','Prix/j','Ville','Statut','Note',''].map(h=>`<th style="text-align:left;padding:12px 16px;font-size:11px;text-transform:uppercase;color:var(--muted);border-bottom:1px solid var(--line)">${h}</th>`).join('')}</tr>
${cars.map(c=>`<tr style="border-bottom:1px solid var(--line)">
<td style="padding:10px 16px;display:flex;align-items:center;gap:10px"><div style="width:46px;flex-shrink:0;--car-color:${c.color}">${carSvg(c.silhouette)}</div><div><b style="display:block;font-size:13px">${c.brand} ${c.name}</b><span style="font-size:11px;color:var(--muted)">${c.fuel}</span></div></td>
<td style="padding:10px 16px;font-size:12.5px">${c.cat}</td>
<td style="padding:10px 16px;font-weight:800;font-family:var(--disp)">${c.price}€</td>
<td style="padding:10px 16px;font-size:12.5px">${c.city}</td>
<td style="padding:10px 16px"><span class="statusPill ${availableOn(c,dateKey(),addDays(dateKey(),1))?'ok':'pend'}">${availableOn(c,dateKey(),addDays(dateKey(),1))?'Disponible':'Indisponible'}</span></td>
<td style="padding:10px 16px;font-size:12.5px">★ ${c.rating}</td>
<td style="padding:10px 16px"><button class="ghost clickable" data-route="vehicle" data-id="${c.id}" style="padding:7px 11px;font-size:12px">Voir</button></td>
</tr>`).join('')}
</table></div>
</main></div>`}

/* ---------- LOGIN GATE ---------- */
let loginRole='client';
function renderLogin(){
$('#loginGate').innerHTML=`<div class="loginCard">
<div class="loginTop"><div class="loginBrandmark"><span></span></div><div class="loginBrandTxt">DRIVE<span style="color:var(--orange)">/</span>RENT</div></div>
<div class="loginTabs"><button class="clickable ${loginRole==='client'?'active':''}" data-role="client">Espace client</button><button class="clickable ${loginRole==='admin'?'active':''}" data-role="admin">Espace admin</button></div>
<div class="loginField"><label for="loginUser">Identifiant</label><input id="loginUser" placeholder="Votre identifiant" autocomplete="username"></div>
<div class="loginField"><label for="loginPass">Mot de passe</label><input id="loginPass" type="password" placeholder="••••••••" autocomplete="current-password"></div>
<div class="loginErr" id="loginErr"></div>
<button class="loginSubmit clickable" id="loginSubmit">Se connecter</button>
<div class="loginFoot">Identifiants publics de démonstration : client/client ou admin/admin.<br>Mode démo local · aucun compte sécurisé</div>
</div>`;
$('#loginUser').addEventListener('keydown',e=>{if(e.key==='Enter')$('#loginPass').focus()});
$('#loginPass').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin()});
$('#loginSubmit').onclick=doLogin;
$$('.loginTabs button').forEach(b=>b.onclick=()=>{loginRole=b.dataset.role;renderLogin()});
}
function doLogin(){
const u=$('#loginUser').value.trim().toLowerCase(),p=$('#loginPass').value;
const ok=(loginRole==='client'&&u==='client'&&p==='client')||(loginRole==='admin'&&u==='admin'&&p==='admin');
if(!ok){$('#loginErr').textContent='Identifiants incorrects.';return}
writeJSON(session,'dr-v5-role',loginRole);state.user=loginRole;state.routeKey='';state.draft=null;state.confirmation=null;
$('#loginGate').classList.add('hide');
navigate(loginRole==='admin'?'admin':'home');toast('Bienvenue sur DRIVE/RENT');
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
if(/électrique|tesla|ev\b/.test(s))return "Nous avons plusieurs modèles 100% électriques : Tesla Model 3/Model Y, Peugeot e-208, Renault Mégane E-Tech, ID.3, Mustang Mach-E et Jaguar I-Pace.";
if(/suv/.test(s))return "Côté SUV, je recommande le Peugeot 3008 ou le Tucson pour un bon rapport confort/prix, ou le Model Y si vous voulez de l'électrique.";
if(/prix|tarif|combien/.test(s))return "Les tarifs vont de 49€/jour pour une citadine à 249€/jour pour un SUV électrique premium. Filtrez par budget dans la Flotte.";
if(/réserv|book/.test(s))return "Choisissez le véhicule dans la flotte puis utilisez le formulaire de réservation démo.";
return "Bonne question ! Explorez la Flotte pour comparer les modèles, ou dites-moi votre budget et votre trajet, je vous proposerai un véhicule adapté.";}

/* ---------- COMMAND PALETTE ---------- */
function openCommand(){if(!state.user)return;$('#command').classList.add('show');$('#command').innerHTML=`<div class="cmdBox"><input id="cmdInput" placeholder="Rechercher un véhicule, une page…" autofocus><div class="cmdList" id="cmdList"></div></div>`;
renderCmdList('');$('#cmdInput').oninput=e=>renderCmdList(e.target.value);$('#cmdInput').focus();}
function renderCmdList(q){const routes=[['home','Accueil'],['fleet','Flotte'],['booking','Réserver'],['compare','Comparer'],['client','Mon espace'],['admin','Admin'],['finance','Budget & finances'],['analytics','Analytics'],['planning','Planning'],['live','Carte de la flotte']];
const rMatch=routes.filter(r=>routeAllowed(state.user,r[0])&&r[1].toLowerCase().includes(q.toLowerCase()));
const cMatch=q.length>1?cars.filter(c=>(c.brand+c.name).toLowerCase().includes(q.toLowerCase())).slice(0,6):[];
$('#cmdList').innerHTML=rMatch.map(r=>`<button class="clickable" data-cmdroute="${r[0]}">↳ ${r[1]}</button>`).join('')+cMatch.map(c=>`<button class="clickable" data-cmdcar="${c.id}">🚗 ${c.brand} ${c.name} — ${c.price}€/j</button>`).join('')}
function closeCommand(){$('#command').classList.remove('show')}

/* ---------- MODAL ---------- */
function openModal(html){$('#modalBack').innerHTML=`<div class="modal">${html}<button class="modalClose clickable" id="modalCloseBtn">✕</button></div>`;$('#modalBack').classList.add('show');$('#modalBack').onclick=e=>{if(e.target.id==='modalBack')closeModal()};document.addEventListener('click',modalCloseDeleg)}
function modalCloseDeleg(e){if(e.target.id==='modalCloseBtn')closeModal()}
function closeModal(){$('#modalBack').classList.remove('show')}

/* ---------- MAPS ---------- */
function initMap(target){
  if(!$('#'+target))return;
  if(!window.L){$('#'+target).textContent='Carte indisponible : connexion requise.';return}
  const map=L.map(target,{scrollWheelZoom:false}).setView([46.7,2.3],5.4);state.maps.push(map);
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
function currentRoute(){const h=(location.hash||'#home').slice(1).split('/');return{route:h[0]==='overview'?'admin':h[0]||'home',id:h[1]}}
function navigate(route,id){
  closeModal();closeCommand();
  const hash='#'+route+(id?'/'+id:'');
  if(location.hash===hash){if(route==='booking'){state.draft=null;state.routeKey=''}app()}else location.hash=hash;
}
function app(){
  state.maps.forEach(m=>m.remove());state.maps=[];
  let {route,id}=currentRoute();
  if(!state.user){$('#app').innerHTML='';$('#chatPanel').classList.remove('show');$('#loginGate').classList.remove('hide');if(!$('#loginUser'))renderLogin();return}
  const fallback=state.user==='admin'?'admin':'home';
  const routes=['home','fleet','vehicle','compare','booking','client','admin','planning','live','analytics','finance','fleetAdmin'];
  if(!routes.includes(route)||!routeAllowed(state.user,route)){route=fallback;id=undefined;history.replaceState(null,'','#'+route)}
  if((route==='vehicle'||route==='booking')&&id&&!validCar(id)){route='fleet';id=undefined;history.replaceState(null,'','#fleet');toast('Modèle introuvable.')}
  const key=route+(id?'/'+id:'');
  if(state.routeKey!==key){
    if(route==='vehicle'){state.vTab='perf';state.selectedColor=null}
    if(route==='booking')newDraft(id);
    state.routeKey=key;
  }
  state.route=route;
  const views={home,fleet,vehicle:()=>vehicle(id),compare,booking,client,admin:adminOverview,planning,live,analytics,finance,fleetAdmin};
  $('#loginGate').classList.add('hide');
  $('#app').innerHTML=views[route]();
  $$('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.route===route));
  if(route==='home'){initMap('franceMapHome');animateCounter()}
  if(route==='fleet')renderFleet();
  if(route==='live')initMap('franceMap');
  if(route==='client')initClientMap();
  if(route==='analytics')startAnalytics();
  window.scrollTo(0,0);
}
function logout(){writeJSON(session,'dr-v5-role','');state.user='';state.routeKey='';state.draft=null;state.confirmation=null;state.selectedColor=null;closeModal();closeCommand();$('#chatPanel').classList.remove('show');$('#chatPanel').innerHTML='';$('#loginGate').classList.remove('hide');history.replaceState(null,'','#login');renderLogin();app()}

/* ---------- GLOBAL EVENT WIRING ---------- */
function toggleFav(id){if(!validCar(id))return;if(state.favorites.has(id))state.favorites.delete(id);else state.favorites.add(id);const persisted=write('dr-fav',[...state.favorites]);toast(persisted?(state.favorites.has(id)?'Ajouté aux favoris':'Retiré des favoris'):'Favoris modifiés pour cette session seulement')}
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
$('#specGrid').innerHTML=({perf:[['Puissance',c.power+' ch'],['0-100 km/h',c.accel+' s'],['Boîte',c.gear],['Énergie',c.fuel]],
design:[['Silhouette',c.cat],['Couleur','Personnalisable'],['Places',c.seats],['Coffre',c.trunk+' L']],
safety:[['Aide au freinage','Non vérifiée'],['Régulateur adaptatif','Non vérifié'],['Caméra 360°','Non vérifiée'],['Note sécurité','Non vérifiée']],
comfort:[['Climatisation','Non vérifiée'],['Sièges chauffants','Non vérifiés'],['Toit ouvrant','Non vérifié'],['Multimédia','Non vérifié']]})[state.vTab].map(([l,v])=>`<div class="specItem"><div class="l">${l}</div><div class="v">${v}</div></div>`).join('');
$$('.tabRow button').forEach(b=>b.classList.toggle('active',b.dataset.vtab===state.vTab));return}

const swatch=e.target.closest('[data-color]');
if(swatch){const hex=swatch.dataset.color;state.selectedColor=hex;$('#vGalleryBox').style.setProperty('--car-color',hex);$$('.swatch').forEach(s=>s.classList.toggle('active',s.dataset.color===hex));toast('Teinte appliquée');return}

const thumb=e.target.closest('[data-thumb]');if(thumb){$$('.vThumbs button').forEach(b=>b.classList.remove('active'));thumb.classList.add('active');return}

const optc=e.target.closest('.optionCard');if(optc&&state.route==='booking'&&state.bookingStep===2){const id=optc.dataset.opt;if(Object.hasOwn(OPTION_PRICES,id)){state.draft.options[id]=!state.draft.options[id];optc.classList.toggle('active',state.draft.options[id]);optc.setAttribute('aria-checked',String(state.draft.options[id]));optc.querySelector('.switch').classList.toggle('on',state.draft.options[id]);updateBookingPrice()}return}

const cmp=e.target.closest('#addCompare');if(cmp){let arr=state.compareIds.slice();const id=cmp.dataset.id;if(!arr.includes(id)){arr.push(id);if(arr.length>3)arr.shift()}state.compareIds=arr;write('dr-cmp',arr);toast('Ajouté au comparateur');return}
const swap=e.target.closest('[data-swap]');if(swap){openModal(`<h3 style="font-size:18px;margin-bottom:14px">Choisir un véhicule</h3><div style="max-height:50vh;overflow:auto">${cars.map(c=>`<button class="clickable ghost" data-swapto="${swap.dataset.swap}|${c.id}" style="display:block;width:100%;text-align:left;margin-bottom:8px;padding:10px 14px">${c.brand} ${c.name} — ${c.price}€/j</button>`).join('')}</div>`);return}
const swapto=e.target.closest('[data-swapto]');if(swapto){const[from,to]=swapto.dataset.swapto.split('|');if(!validCar(to)||state.compareIds.includes(to)&&from!==to){toast('Ce modèle est déjà comparé.');return}state.compareIds=state.compareIds.map(x=>x===from?to:x);write('dr-cmp',state.compareIds);closeModal();app();return}

if(e.target.id==='bNext'){bookingNext();return}
if(e.target.id==='bPrev'){bookingPrevious();return}
if(e.target.id==='hsGo'){const start=$('#hsStart').value,end=$('#hsEnd').value;if(!rentalDays(start,end)||start<dateKey()){toast('Choisissez une période valide.');return}Object.assign(state,{city:$('#hsCity').value,start,end,cat:'Tous',fuel:'Tous',fleetFilter:'',favoritesOnly:false});navigate('fleet');return}
if(e.target.id==='heroAi'){openChat();return}

if(e.target.id==='mobileNav'){openModal(`<h3 style="margin-bottom:16px">Menu</h3>${[['home','Accueil'],['fleet','Flotte'],['booking','Réserver'],['compare','Comparer'],['client','Mon espace'],['admin','Admin']].filter(r=>routeAllowed(state.user,r[0])).map(r=>`<button class="clickable ghost" data-route="${r[0]}" style="display:block;width:100%;margin-bottom:8px;padding:12px">${r[1]}</button>`).join('')}<button class="clickable ghost" id="mobileLogout" style="display:block;width:100%;margin-top:6px;padding:12px;color:var(--red)">Déconnexion</button>`);return}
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
if(!write('dr-v5-transactions',next)){toast('Stockage indisponible : opération non enregistrée.');return}transactions=next;closeModal();app();toast('Opération enregistrée localement');return}

if(e.target.id==='newRes'||e.target.closest('[data-editres]')||e.target.closest('[data-editid]')){
const editId=e.target.closest('[data-editid]')?.dataset.editid,existing=editId?reservations.find(r=>r.id===editId):null;
const [slotCar,slotDate]=(e.target.closest('[data-editres]')?.dataset.editres||'|').split('|');
const selected=existing?.carId||slotCar||firstAvailable().id,start=existing?.start||slotDate||dateKey();
openModal(`<h3 style="font-size:18px;margin-bottom:16px">${existing?'Éditer la réservation '+esc(existing.id):'Nouvelle réservation'}</h3>
<p>Réservation locale de démonstration. Utilisez un nom fictif.</p>
<div class="formGrid">
<div class="field"><label for="rClient">Client démo</label><input id="rClient" maxlength="120" value="${esc(existing?.client||'')}"></div>
<div class="field"><label for="rCar">Véhicule</label><select id="rCar">${cars.map(c=>`<option value="${c.id}" ${c.id===selected?'selected':''}>${c.brand} ${c.name} · ${c.city}</option>`).join('')}</select></div>
<div class="field"><label for="rStart">Début</label><input type="date" id="rStart" value="${start}"></div>
<div class="field"><label for="rEnd">Fin</label><input type="date" id="rEnd" value="${existing?.end||addDays(start,3)}"></div>
<div class="field"><label for="rStatus">Statut</label><select id="rStatus">${['Confirmée','En attente','Annulée'].map(x=>`<option ${existing?.status===x?'selected':''}>${x}</option>`).join('')}</select></div>
</div>
<button class="primary grad clickable" id="rSave" style="width:100%;margin-top:16px">Enregistrer</button>`);
state.editId=editId;return}
if(e.target.id==='rSave'){
const existing=reservations.find(r=>r.id===state.editId),c=findCar($('#rCar').value),start=$('#rStart').value,end=$('#rEnd').value,clientName=$('#rClient').value.trim(),status=$('#rStatus').value;
if(!c||!clientName||!rentalDays(start,end)||!['Confirmée','En attente','Annulée'].includes(status)){toast('Renseignez le client, le véhicule et des dates valides.');return}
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
