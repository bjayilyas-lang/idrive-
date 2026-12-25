/* Embedded IGN aerial map. GPS fixes come only from the admin RPC or an explicitly marked preview. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveFleetMap=api})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const TILE='https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image%2Fjpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
 const states={fresh:'Signal récent',stop:'À l’arrêt (signal récent)',stale:'Signal retardé',none:'Aucun signal autorisé'};
 const label=v=>[v?.brand,v?.model].filter(Boolean).join(' ')||'Véhicule';
 const fmt=(n,d=0)=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:d,minimumFractionDigits:d}).format(n);
 const time=n=>new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'Europe/Paris'}).format(new Date(n));
 let loading;
 function leaflet(){
   if(root.L?.map)return Promise.resolve(root.L);
   if(loading)return loading;
   loading=new Promise((resolve,reject)=>{
     const doc=root.document,css=doc.createElement('link'),js=doc.createElement('script');
     css.rel='stylesheet';css.href='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';css.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';css.crossOrigin='anonymous';
     js.src='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';js.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';js.crossOrigin='anonymous';js.referrerPolicy='no-referrer';
     let cssOK=false,jsOK=false,done=false;
     const finish=()=>{if(!done&&cssOK&&jsOK){done=true;root.clearTimeout(timer);resolve(root.L)}};
     const fail=()=>{if(!done){done=true;root.clearTimeout(timer);css.remove();js.remove();loading=null;reject(Error('Carte indisponible'))}};
     const timer=root.setTimeout(fail,15000);
     css.onload=()=>{cssOK=true;finish()};js.onload=()=>{jsOK=!!root.L?.map;if(!jsOK)fail();else finish()};css.onerror=fail;js.onerror=fail;
     doc.head.append(css,js);
   });
   return loading;
 }
 function page(preview=false){
   return `<div class="fleetIntel fleetLive"><header class="fi-page-head"><div><p class="fi-kicker">iDRIVE · GEO LIVE</p><h2>Carte de la flotte.</h2><p>Dernières positions GPS transmises pour les locations actives et autorisées.</p></div><button class="studio-button" data-go="fleetIntel">Flotte intelligente ↗</button></header>${preview?'<div class="fi-demo" role="status">SIMULATION GPS · Déplacements fictifs de véhicules de démonstration. Aucune localisation réelle.</div>':'<div class="fi-notice">Le suivi exige un traceur installé, une autorisation de suivi pour la location et un fournisseur télématique connecté. Aucun signal n’est inventé.</div>'}
   <div id="fiGpsSummary" class="fi-gps-summary" aria-live="polite"><div><strong>—</strong><small>Locations confirmées en cours</small></div><div><strong>—</strong><small>Signaux récents</small></div><div><strong>—</strong><small>Signaux retardés</small></div><div><strong>—</strong><small>Sans signal</small></div></div>
   <div class="fi-map-layout"><section class="studio-panel fi-map-panel"><header class="fi-panel-head"><div><h2>Carte aérienne interactive</h2><p id="fiGpsSync" role="status">Chargement du suivi…</p></div><div class="fi-map-tools"><button class="studio-button" data-map-action="fit">Tout cadrer</button><button class="studio-button" data-map-action="refresh">Actualiser</button></div></header>
   <div class="fi-map-stage"><div id="fiMap" class="fi-map" aria-label="Carte aérienne IGN des véhicules suivis"></div><div class="fi-map-caption" id="fiMapCaption">Chargement du fond aérien IGN…</div><div class="fi-map-tag">${preview?'SIMULATION':'GPS · DERNIER SIGNAL'}</div></div><div class="fi-map-legend"><span><i class="fresh"></i> Récent (≤ 60 s)</span><span><i class="stop"></i> À l’arrêt</span><span><i class="stale"></i> Retardé (1–15 min)</span><span><i class="none"></i> Sans signal</span></div><p class="fi-caption">Fond IGN : photographies aériennes, non image en direct. Les cercles indiquent la précision déclarée du GPS. Une position datée n’est pas une garantie de présence actuelle.</p></section>
   <aside class="studio-panel fi-map-detail"><h2>Véhicule sélectionné</h2><div id="fiGpsDetail"><p class="fi-empty">Sélectionnez un véhicule ou un point de la carte.</p></div><h2>Locations actives</h2><div id="fiGpsList" class="fi-gps-list"></div></aside></div><p class="fi-caption">Seules les locations confirmées dont les dates sont en cours sont éligibles. Aucune trajectoire historique, identité du conducteur ou localisation de téléphone n’est affichée. Les signaux de plus de 15 minutes sont retirés.</p></div>`;
 }
 function detail(v,r,f,photo,preview){
   if(!v)return '<p class="fi-empty">Sélectionnez un véhicule ou un point de la carte.</p>';
   const pos=f?`<div class="fi-gps-facts"><span>Latitude<strong>${fmt(f.lat,5)}</strong></span><span>Longitude<strong>${fmt(f.lon,5)}</strong></span><span>Précision déclarée<strong>± ${fmt(f.accuracy)} m</strong></span><span>Vitesse déclarée<strong>${f.speed===null?'—':fmt(f.speed)+' km/h'}</strong></span><span>Dernier signal<strong>${esc(time(f.stamp))}</strong></span><span>Ancienneté<strong>${Math.round(f.age/1000)} s</strong></span></div><button class="studio-button" data-map-action="center">Centrer sur le signal</button>`:'<p class="fi-empty">Aucune position disponible ou autorisée. Aucun point n’est affiché pour ce véhicule.</p>';
   return `<div class="fi-gps-photo">${photo(v)}</div><h3>${esc(label(v))}</h3><p>${esc(v.city||'')} · ${esc(v.category||'')}</p><span class="fi-gps-state ${f?.state||'none'}"><i></i>${esc(states[f?.state||'none'])}${preview?' · simulé':''}</span><p class="fi-gps-res">Réservation ${esc(r.id)}<br>${esc(r.start_date)} → ${esc(r.end_date)}</p>${pos}<button class="studio-button" data-action="fiGpsVehicle" data-id="${esc(v.id)}">Dossier du véhicule ↗</button>`;
 }
 function mount(container,{data,today,fetchPositions,photo,preview=false,isCurrent=()=>true,pollMs=10000,now=()=>Date.now()}){
   if(!container||!root.document||!root.DriveFleetIntel)return ()=>{};
   const I=root.DriveFleetIntel,find=id=>container.querySelector('#'+id),mapNode=find('fiMap'),summary=find('fiGpsSummary'),sync=find('fiGpsSync'),gpsList=find('fiGpsList'),detailNode=find('fiGpsDetail'),caption=find('fiMapCaption');
   if(!mapNode||!summary||!sync||!gpsList||!detailNode||!caption)return ()=>{};
   let map,L,dead=false,pending=false,selected='',fixes=[],lastRaw=[],snapshot={vehicles:data.vehicles,reservations:data.reservations},seq=0,firstFit=true,markers=new Map(),failed=false,timer,ageTimer;
   const rentals=()=>I.activeRentals(snapshot,today()),byId=id=>snapshot.vehicles.find(v=>v.id===id);
   const clearMarkers=()=>{for(const m of markers.values()){m.marker.remove();m.circle.remove()}markers.clear()};
   const icon=f=>L.divIcon({className:'fi-map-marker '+f.state,html:'<span></span>',iconSize:[26,26],iconAnchor:[13,13]});
   function updateMarkers(){
     if(!map||!L)return;
     const ids=new Set(fixes.map(f=>f.vehicle.id));
     for(const [id,m] of markers)if(!ids.has(id)){m.marker.remove();m.circle.remove();markers.delete(id)}
     for(const f of fixes){
       const id=f.vehicle.id,pos=[f.lat,f.lon],color=f.state==='fresh'?'#38d9a1':f.state==='stop'?'#f4bd63':'#ff747d',m=markers.get(id);
       if(m){m.marker.setLatLng(pos);if(m.state!==f.state){m.marker.setIcon(icon(f));m.state=f.state}m.circle.setLatLng(pos).setRadius(f.accuracy).setStyle({color,fillColor:color})}
       else{
         const marker=L.marker(pos,{icon:icon(f),keyboard:true,title:label(f.vehicle)+' · '+states[f.state],alt:label(f.vehicle),riseOnHover:true}).addTo(map);
         marker.on('click',()=>select(id,false));
         const circle=L.circle(pos,{radius:f.accuracy,color,fillColor:color,weight:1,fillOpacity:.13,interactive:false}).addTo(map);
         markers.set(id,{marker,circle,state:f.state});
       }
     }
     if(firstFit&&fixes.length){firstFit=false;fit()}
   }
   function fit(){if(!map)return;if(fixes.length){const bounds=L.latLngBounds(fixes.map(f=>[f.lat,f.lon]));map.fitBounds(bounds,{padding:[35,35],maxZoom:14,animate:false})}else map.setView([48.111,-1.68],12,{animate:false})}
   function select(id,center){if(!rentals().some(r=>r.vehicle_id===id))return;selected=id;paint();if(center&&map){const f=fixes.find(x=>x.vehicle.id===id);if(f)map.setView([f.lat,f.lon],Math.max(map.getZoom(),14),{animate:false})}}
   function paint(){
     const list=rentals(),count=fixes.filter(f=>f.state!=='stale').length,late=fixes.length-count,none=Math.max(0,list.length-fixes.length);
     summary.innerHTML=[[list.length,'Locations en cours'],[count,'Signaux récents'],[late,'Signaux retardés'],[none,'Sans signal']].map(([n,l],i)=>`<div class="${i===1?'positive':i===2?'negative':''}"><strong>${failed?'—':n}</strong><small>${l}</small></div>`).join('');
     gpsList.innerHTML=list.map(r=>{const v=byId(r.vehicle_id),f=fixes.find(f=>f.reservation.id===r.id);return `<button data-map-action="select" data-map-id="${esc(v.id)}" aria-pressed="${selected===v.id}"><span class="fi-gps-thumb">${photo(v)}</span><span><strong>${esc(label(v))}</strong><small>${esc(states[f?.state||'none'])}</small></span><i class="${f?.state||'none'}"></i></button>`}).join('')||'<p class="fi-empty">Aucune location confirmée en cours.</p>';
     const r=list.find(r=>r.vehicle_id===selected);if(!r)selected='';
     detailNode.innerHTML=detail(r&&byId(r.vehicle_id),r,fixes.find(f=>f.vehicle.id===selected),photo,preview);
     updateMarkers();
   }
   function expire(){if(dead||!isCurrent())return;const before=fixes.map(f=>f.vehicle.id+f.state).join('|');fixes=I.gpsFixes(lastRaw,snapshot,today(),now());const after=fixes.map(f=>f.vehicle.id+f.state).join('|');if(before!==after)paint()}
   async function fetchNow(){
     if(dead||pending||!isCurrent()||root.document.visibilityState==='hidden')return;
     pending=true;const ticket=++seq;sync.textContent=preview?'Actualisation simulée…':'Actualisation des signaux…';
     try{
       const raw=await fetchPositions();
       if(dead||ticket!==seq||!isCurrent()||root.document.visibilityState==='hidden')return;
       if(!raw||!Array.isArray(raw.rentals)||!Array.isArray(raw.positions))throw Error('Invalid snapshot');
       snapshot={vehicles:data.vehicles,reservations:raw.rentals};lastRaw=raw.positions;fixes=I.gpsFixes(lastRaw,snapshot,today(),now());failed=false;
       sync.textContent=(preview?'Simulation actualisée à ':'Signaux vérifiés à ')+time(now())+' · actualisation 10 s';
     }catch(e){
       if(dead||ticket!==seq||!isCurrent())return;
       lastRaw=[];fixes=[];snapshot={vehicles:data.vehicles,reservations:[]};failed=true;sync.textContent=['PGRST202','42P01','PGRST205'].includes(e?.code)?'Migration GPS à appliquer sur Supabase.':'GPS indisponible. Aucun signal affiché.';
     }finally{
       if(ticket===seq)pending=false;
       if(!dead&&ticket===seq&&isCurrent()){paint()}
     }
   }
   function visibility(){if(root.document.visibilityState==='hidden'){seq++;pending=false;lastRaw=[];fixes=[];clearMarkers();paint();sync.textContent='Suivi suspendu dans cet onglet.'}else fetchNow()}
   function click(ev){const b=ev.target.closest?.('[data-map-action]');if(!b||!container.contains(b))return;const d=b.dataset;if(d.mapAction==='fit')fit();if(d.mapAction==='select')select(d.mapId,true);if(d.mapAction==='center')select(selected,true);if(d.mapAction==='refresh')fetchNow()}
   container.addEventListener('click',click);root.document.addEventListener('visibilitychange',visibility);
   paint();fetchNow();
   leaflet().then(lib=>{
     if(dead||!isCurrent()||!mapNode.isConnected)return;L=lib;
     map=L.map(mapNode,{zoomControl:true,attributionControl:true,maxZoom:19,minZoom:5,scrollWheelZoom:false,worldCopyJump:false}).setView([48.111,-1.68],12);
     let loaded=false;
     const tiles=L.tileLayer(TILE,{maxNativeZoom:19,maxZoom:19,noWrap:true,attribution:'Photographies aériennes © IGN — Géoplateforme',referrerPolicy:'no-referrer',keepBuffer:2});
     tiles.on('tileload',()=>{loaded=true;caption.textContent='';caption.hidden=true});
     tiles.on('tileerror',()=>{if(!loaded){caption.hidden=false;caption.textContent='Fond aérien indisponible. Les signaux GPS restent consultables dans la liste.'}});
     tiles.addTo(map);L.control.scale({imperial:false}).addTo(map);updateMarkers();
   }).catch(()=>{if(!dead){caption.hidden=false;caption.textContent='Carte indisponible. La liste des signaux reste utilisable.'}});
   timer=root.setInterval(fetchNow,pollMs);ageTimer=root.setInterval(expire,5000);
   return ()=>{dead=true;seq++;lastRaw=[];fixes=[];root.clearInterval(timer);root.clearInterval(ageTimer);root.document.removeEventListener('visibilitychange',visibility);container.removeEventListener('click',click);clearMarkers();if(map)map.remove()};
 }
 return {TILE,states,page,detail,mount};
});
