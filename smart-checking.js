/* iDrive Smart Checking. Evidence is captured by the operator, never inferred from catalogue photos. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveChecking=api})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const zones=[
 ['front','Face avant','Placez-vous face au véhicule, reculez pour inclure pare-chocs, capot et phares.','↑'],
 ['rear','Face arrière','Cadrez pare-chocs, hayon, feux et échappements.','↓'],
 ['left','Profil gauche','Photographiez les deux portes, ailes et roues du côté conducteur.','←'],
 ['right','Profil droit','Photographiez les portes, ailes et roues du côté passager.','→'],
 ['interior','Habitacle','Cadrez sièges, sellerie, planche de bord et surfaces visibles.','◈'],
 ['dash','Compteurs','Photographiez l’odomètre et la jauge de carburant ou de batterie.','◉']
];
const types={scratch:'Rayure',dent:'Enfoncement',chip:'Éclat / fissure',stain:'Tache / salissure',other:'Autre'};
const severity={minor:'Léger',moderate:'Modéré',major:'Important'};
const statuses={existing:'Déjà présent',new:'Nouveau constaté',unassessed:'À examiner'};
const stageLabels={departure:'Départ',return:'Retour'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=x=>new Intl.NumberFormat('fr-FR').format(x);
const date=x=>{const d=new Date(x);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(d):'—'};
const zoneLabel=id=>zones.find(z=>z[0]===id)?.[1]||'Photo';
const integer=(n,min,max)=>typeof n==='number'&&Number.isInteger(n)&&n>=min&&n<=max;
const jpeg=(image,max=450000)=>typeof image==='string'&&image.length<=max&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image);
const validPhoto=p=>!!p&&jpeg(p.image)&&integer(p.width,1,1600)&&integer(p.height,1,1600);
const validDamage=(d,stage)=>!!d&&zones.some(z=>z[0]===d.zone)&&Object.hasOwn(types,d.type)&&Object.hasOwn(severity,d.severity)&&Object.hasOwn(statuses,d.status)&&(stage==='return'||d.status==='existing')&&typeof d.note==='string'&&d.note.length<=240&&typeof d.x==='number'&&typeof d.y==='number'&&d.x>=0&&d.x<=100&&d.y>=0&&d.y<=100;
function validate(p,prior){
 if(!p||!p.id||!p.reservation_id||!Object.hasOwn(stageLabels,p.stage)||!p.photos||Object.keys(p.photos).length!==zones.length||!zones.every(z=>validPhoto(p.photos[z[0]])))return 'Les six photos sont obligatoires.';
 if(!integer(p.odometer_km,0,9999999)||!integer(p.fuel_pct,0,100))return 'Renseignez le kilométrage et le niveau de carburant.';
 if(p.stage==='return'&&(!prior||p.odometer_km<prior.odometer_km))return 'Le relevé retour doit être supérieur ou égal au départ.';
 if(!Array.isArray(p.damages)||p.damages.length>40||!p.damages.every(d=>validDamage(d,p.stage))||typeof p.notes!=='string'||p.notes.length>1500)return 'Vérifiez les dommages et observations.';
 if(typeof p.signer_name!=='string'||p.signer_name.trim().length<2||p.signer_name.trim().length>100||p.acknowledged!==true||!jpeg(p.signature,150000))return 'Le nom, la signature et l’accord du client sont obligatoires.';
 return '';
}
function draft(reservation,stage){return {id:root.crypto.randomUUID(),reservation_id:reservation.id,stage,photos:{},damages:[],odometer_km:null,fuel_pct:null,notes:'',signer_name:'',acknowledged:false,signature:'',strokes:[]}}
function state(){return {tab:'dossiers',query:'',filter:'all',rows:[],loaded:false,error:'',message:'',loading:false,busy:false,draft:null,prior:null,record:null,comparison:null,step:0,zone:'front',split:50,mark:false,marker:{type:'scratch',severity:'minor',status:'existing',note:''},pending:null}}
function pair(rows,reservationId){const a=rows.filter(r=>r.reservation_id===reservationId);return {departure:a.find(r=>r.stage==='departure'),return:a.find(r=>r.stage==='return')}}
function compare(before,after){if(!before||!after)return null;return {km:integer(after.odometer_km,0,9999999)?after.odometer_km-before.odometer_km:null,fuel:integer(after.fuel_pct,0,100)?after.fuel_pct-before.fuel_pct:null,newDamage:after.damages?.filter(d=>d.status==='new').length??0,unassessed:after.damages?.filter(d=>d.status==='unassessed').length??0}}
const summary=r=>({id:r.id,reservation_id:r.reservation_id,vehicle_id:r.vehicle_id,stage:r.stage,odometer_km:r.odometer_km,fuel_pct:r.fuel_pct,damage_count:r.damages.length,created_at:r.created_at,signer_name:r.signer_name});
function page(){return '<div class="smartChecking" aria-label="Smart Checking"><p class="sc-note">Chargement des dossiers…</p></div>'}
function button(action,label,id='',cls='sc-btn',attrs=''){return '<button type="button" class="'+cls+'" data-sc="'+action+'" data-id="'+esc(id)+'" '+attrs+'>'+label+'</button>'}
const panel=(title,desc,body,action='')=>'<section class="sc-panel"><header class="sc-panelhead"><div><h3>'+title+'</h3>'+(desc?'<p>'+desc+'</p>':'')+'</div>'+action+'</header>'+body+'</section>';
const vehicleName=v=>[v?.brand,v?.model].filter(Boolean).join(' ')||'Véhicule';
const countPhotos=d=>zones.filter(z=>validPhoto(d.photos[z[0]])).length;
const fmtReading=n=>n===null||n===undefined?'—':num(n);
function imageMarkup(p,damageList=[],interactive=false){
 if(!validPhoto(p))return '<div class="sc-placeholder"><span>◎</span><strong>Photo à prendre</strong><small>La photo de contrôle apparaîtra ici.</small></div>';
 const image='<img draggable="false" alt="Photo de contrôle" src="'+p.image+'" width="'+p.width+'" height="'+p.height+'">';
 const marks=damageList.map(({d,i})=>'<span class="sc-pin sc-pin-'+esc(d.status)+'" style="left:'+d.x+'%;top:'+d.y+'%" aria-hidden="true">'+(i+1)+'</span>').join('');
 return interactive?'<button type="button" class="sc-evidence sc-mark-image" data-sc="place" aria-label="Placer un repère de dommage sur la photo">'+image+marks+'</button>':'<div class="sc-evidence" style="--photo-ratio:'+p.width/p.height+'">'+image+marks+'</div>';
}
function damageRows(rows,editable=false){return rows.length?'<div class="sc-damage-list">'+rows.map(({d,i})=>'<div class="sc-damage-row"><span class="sc-pin-inline sc-pin-'+esc(d.status)+'">'+(i+1)+'</span><div><strong>'+esc(types[d.type])+' · '+esc(severity[d.severity])+'</strong><small>'+esc(zoneLabel(d.zone))+' · '+esc(statuses[d.status])+ (d.note?' · '+esc(d.note):'')+'</small></div>'+(editable?button('removeDamage','Retirer',i,'sc-text'):'')+'</div>').join('')+'</div>':'<p class="sc-note">Aucun dommage signalé sur cette vue.</p>'}
function comparisonMarkup(before,after,zone,split){
 if(!before||!after)return '<p class="sc-note">Le comparateur sera disponible dès que les deux inspections auront été enregistrées.</p>';
 const p=before.photos?.[zone],q=after.photos?.[zone],diff=compare(before,after),bMarks=(before.damages||[]).map((d,i)=>({d,i})).filter(x=>x.d.zone===zone),aMarks=(after.damages||[]).map((d,i)=>({d,i})).filter(x=>x.d.zone===zone);
 return '<div class="sc-deltas"><div><small>Distance parcourue</small><strong data-sc-km-delta>'+fmtReading(diff.km)+' <small>km</small></strong></div><div><small>Carburant / charge</small><strong data-sc-fuel-delta class="'+(diff.fuel<0?'sc-red':diff.fuel>0?'sc-green':'')+'">'+(diff.fuel>0?'+':'')+fmtReading(diff.fuel)+' <small>pts</small></strong></div><div><small>Nouveaux constats manuels</small><strong class="'+(diff.newDamage?'sc-red':'sc-green')+'">'+diff.newDamage+'</strong></div></div><div class="sc-zones sc-compact">'+zones.map(z=>button('compareZone',esc(z[1]),z[0],'sc-zone','aria-pressed="'+(z[0]===zone)+'"')).join('')+'</div>'+
 (validPhoto(p)&&validPhoto(q)?'<div class="sc-compare" style="--split:'+split+'%"><div class="sc-compare-layer">'+imageMarkup(p,bMarks)+'</div><div class="sc-compare-layer sc-after">'+imageMarkup(q,aMarks)+'</div><span class="sc-compare-label">AVANT</span><span class="sc-compare-label sc-right">APRÈS</span><div class="sc-compare-line"><span>↔</span></div></div><label class="sc-slider-label">Déplacer le séparateur avant / après <input type="range" min="0" max="100" value="'+split+'" id="scSplit"></label>':'<p class="sc-note">Photo de comparaison indisponible.</p>')+
 '<div class="sc-side"><article><h4>Départ</h4>'+damageRows(bMarks)+'</article><article><h4>Retour</h4>'+damageRows(aMarks)+'</article></div><p class="sc-note">Comparaison visuelle manuelle : les différences d’angle et d’éclairage ne prouvent pas à elles seules un nouveau dommage. Aucun diagnostic ou prélèvement automatique.</p>'
}
// Resize and re-encode locally: no EXIF, remote URL, original filename, or raw file is retained.
async function normalizePhoto(file){
 if(!file||!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type)||file.size>20*1024*1024)throw Error('Choisissez une image JPEG, PNG ou WebP de moins de 20 Mo.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  await new Promise((ok,fail)=>{img.onload=ok;img.onerror=()=>fail(Error('Format non lisible. Essayez JPEG ou PNG.'));img.src=url});
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>55000000)throw Error('Image trop volumineuse.');
  const c=document.createElement('canvas'),ctx=c.getContext('2d');let ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
  for(let tries=0;tries<6;tries++){
   c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
   const image=c.toDataURL('image/jpeg',.84-tries*.055),p={image,width:c.width,height:c.height};if(validPhoto(p))return p;ratio*=.82;
  }
  throw Error('Image trop lourde après compression.');
 }finally{URL.revokeObjectURL(url)}
}
function drawStrokes(canvas,strokes){const ctx=canvas.getContext('2d');ctx.fillStyle='#fffdf8';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#18232a';ctx.lineWidth=3.5;ctx.lineCap='round';ctx.lineJoin='round';for(const line of strokes){if(line.length<2)continue;ctx.beginPath();line.forEach(([x,y],i)=>i?ctx.lineTo(x*canvas.width,y*canvas.height):ctx.moveTo(x*canvas.width,y*canvas.height));ctx.stroke()}}
function signatureImage(strokes){if(!strokes.some(s=>s.length>2&&s.some(([x,y])=>Math.hypot(x-s[0][0],y-s[0][1])>.015)))return '';const c=document.createElement('canvas');c.width=720;c.height=240;drawStrokes(c,strokes);const v=c.toDataURL('image/jpeg',.8);return jpeg(v,150000)?v:''}
function demoPhoto(zone,stage){const c=document.createElement('canvas');c.width=960;c.height=600;const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,960,600);grad.addColorStop(0,stage==='return'?'#343536':'#233c3c');grad.addColorStop(1,'#0e171c');g.fillStyle=grad;g.fillRect(0,0,960,600);g.strokeStyle='#a7c3c0';g.lineWidth=3;g.strokeRect(54,58,852,484);g.setLineDash([12,10]);g.strokeRect(120,116,720,368);g.setLineDash([]);g.fillStyle='#ead3a3';g.font='bold 30px sans-serif';g.textAlign='center';g.fillText('SIMULATION · IMAGE NON CONTRACTUELLE',480,210);g.fillStyle='#fff';g.font='bold 52px sans-serif';g.fillText(zoneLabel(zone),480,300);g.font='24px sans-serif';g.fillText(stageLabels[stage]+' — importer une photo réelle pour tester',480,365);return {image:c.toDataURL('image/jpeg',.8),width:960,height:600}}
function demoRecords(reservations){
 const complete=reservations.find(r=>r.id==='DEMO-009')||reservations.find(r=>r.status==='confirmed'),ongoing=reservations.find(r=>r.id==='DEMO-011');
 const records=[];
 for(const [r,stages] of [[complete,['departure','return']],[ongoing,['departure']]]){
  if(!r)continue;
  for(const stage of stages){const d=draft(r,stage);d.id='demo-inspection-'+r.id+'-'+stage;d.vehicle_id=r.vehicle_id;d.odometer_km=stage==='return'?43168:r===ongoing?38710:42820;d.fuel_pct=stage==='return'?65:100;d.notes='Inspection fictive de démonstration ; aucune photo réelle ni signature de client.';d.signer_name=r.customer?.display_name||'Client Démo';d.acknowledged=true;d.signature=signatureImage([[[.12,.7],[.25,.25],[.35,.67],[.42,.4],[.65,.66],[.82,.35]]]);d.photos=Object.fromEntries(zones.map(z=>[z[0],demoPhoto(z[0],stage)]));d.damages=[{zone:'left',x:40,y:57,type:'scratch',severity:'minor',status:'existing',note:'Exemple fictif'}];if(stage==='return')d.damages.push({zone:'right',x:69,y:63,type:'dent',severity:'moderate',status:'new',note:'Exemple fictif à vérifier'});d.created_at=(stage==='departure'?r.start_date:r.end_date)+'T10:00:00Z';delete d.strokes;d.damage_count=d.damages.length;records.push(d)}
 }
 return records
}
function mount(el,{data,s,preview,photo,api,isCurrent}){
 if(!el)return;
 const $=q=>el.querySelector(q),active=()=>el.isConnected&&isCurrent(),getReservation=id=>data.reservations.find(r=>r.id===id),getVehicle=r=>data.vehicles.find(v=>v.id===r?.vehicle_id)||r?.vehicle||{},vehiclePhoto=r=>photo(getVehicle(r)),rows=()=>data.reservations.filter(r=>r.status==='confirmed'||s.rows.some(x=>x.reservation_id===r.id));
 let pointer=null,comparePointer=null;
 const picked=()=>getReservation(s.draft?.reservation_id||s.record?.reservation_id||s.comparison?.before?.reservation_id);
 function hero(){
  const r=picked()||rows().find(r=>r.start_date>=new Date().toISOString().slice(0,10))||rows()[0],rlist=rows().filter(r=>r.status==='confirmed'),startCount=rlist.filter(r=>!pair(s.rows,r.id).departure).length,returnCount=rlist.filter(r=>pair(s.rows,r.id).departure&&!pair(s.rows,r.id).return).length,done=s.rows.filter(x=>x.stage==='return').length;
  return '<header class="sc-hero"><div class="sc-hero-copy"><span class="sc-kicker"><i></i> iDRIVE SMART CHECKING</span><h2>Chaque détail.<br><em>Chaque trajet.</em></h2><p>État des lieux digital, du départ au retour.</p><div class="sc-hero-actions">'+button('goDossiers','Voir les dossiers ↗','','sc-primary')+button('history','Historique','','sc-btn')+'</div></div>'+(r?'<div class="sc-hero-photo">'+vehiclePhoto(r)+'<span>Photo catalogue · '+esc(vehicleName(getVehicle(r)))+'</span></div>':'')+'</header><div class="sc-stats"><button type="button" class="sc-stat" data-sc="filterStat" data-id="departure"><span>Départs à inspecter</span><strong>'+startCount+'</strong><small>Réservations confirmées →</small></button><button type="button" class="sc-stat sc-gold" data-sc="filterStat" data-id="return"><span>Retours à inspecter</span><strong>'+returnCount+'</strong><small>Départs signés, retour en attente →</small></button><button type="button" class="sc-stat sc-green" data-sc="filterStat" data-id="complete"><span>Dossiers clôturés</span><strong>'+done+'</strong><small>Retour enregistré →</small></button><button type="button" class="sc-stat" data-sc="filterStat" data-id="history"><span>États des lieux</span><strong>'+s.rows.length+'</strong><small>Historique signé →</small></button></div>';
 }
 function card(r){
  const p=pair(s.rows,r.id),complete=!!p.return,started=!!p.departure,tag=complete?'Clôturé':r.status==='cancelled'?'Réservation annulée':started?'Retour à effectuer':'Départ à effectuer',stage=started?'return':'departure',v=getVehicle(r);
  return '<article class="sc-dossier"><div class="sc-card-photo">'+vehiclePhoto(r)+'<span class="sc-badge '+(complete?'sc-done':started?'sc-wait':'')+'">'+tag+'</span></div><div class="sc-card-body"><h4>'+esc(vehicleName(v))+'</h4><p>'+esc(r.customer?.display_name||'Client')+' · '+esc(r.id.startsWith('DEMO-')?r.id:r.id.slice(0,8))+'</p><small>'+esc(r.start_date)+' → '+esc(r.end_date)+'</small><div class="sc-checks"><span class="'+(started?'sc-green':'')+'">'+(started?'✓':'○')+' Départ</span><span class="'+(complete?'sc-green':'')+'">'+(complete?'✓':'○')+' Retour</span></div><div class="sc-card-actions">'+(r.status==='confirmed'&&!complete?button('start',started?'Faire le retour →':'Faire le départ →',r.id,'sc-primary','data-stage="'+stage+'"'):'')+(started?button('record','Départ',p.departure.id):'')+(complete?button('record','Retour',p.return.id)+button('compare','Comparer',r.id,'sc-primary'):'')+'</div></div></article>'
 }
 function dashboard(){
  const q=s.query.trim().toLocaleLowerCase('fr'),filtered=rows().filter(r=>{const p=pair(s.rows,r.id),v=getVehicle(r);return (!q||[vehicleName(v),r.customer?.display_name,r.id].join(' ').toLocaleLowerCase('fr').includes(q))&&(s.filter==='all'||s.filter==='departure'&&!p.departure&&r.status==='confirmed'||s.filter==='return'&&p.departure&&!p.return&&r.status==='confirmed'||s.filter==='complete'&&p.return)}).sort((a,b)=>{const pa=pair(s.rows,a.id),pb=pair(s.rows,b.id);return Number(!!pa.return)-Number(!!pb.return)||String(b.start_date).localeCompare(String(a.start_date))});
  const filter='<form id="scSearch" class="sc-search"><label>Véhicule / client<input name="search" value="'+esc(s.query)+'" placeholder="RS3, client, référence…"></label><label>État du dossier<select name="status">'+Object.entries({all:'Tous',departure:'Départ à effectuer',return:'Retour à effectuer',complete:'Clôturés'}).map(([id,name])=>'<option value="'+id+'" '+(s.filter===id?'selected':'')+'>'+name+'</option>').join('')+'</select></label><button class="sc-btn" type="submit">Rechercher</button></form>';
  return hero()+panel('Dossiers de location',filtered.length+' dossier(s) · sélectionnez un véhicule pour commencer.',filter+'<div class="sc-cards">'+(filtered.length?filtered.map(card).join(''):'<p class="sc-note">Aucun dossier correspondant.</p>')+'</div>',button('refresh','↻ Actualiser'));
 }
 function history(){
  const q=s.query.trim().toLocaleLowerCase('fr'),list=s.rows.filter(x=>{const r=getReservation(x.reservation_id);return !q||[vehicleName(getVehicle(r)),r?.customer?.display_name,x.signer_name,x.reservation_id].join(' ').toLocaleLowerCase('fr').includes(q)}).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
  return hero()+panel('Historique des états des lieux','Les inspections enregistrées ne peuvent pas être modifiées.','<form id="scSearch" class="sc-search"><label>Rechercher par véhicule ou signataire<input name="search" value="'+esc(s.query)+'" placeholder="Ex. Audi RS6"></label><button class="sc-btn" type="submit">Rechercher</button></form><div class="sc-history">'+(list.length?list.map(x=>{const r=getReservation(x.reservation_id);return '<article><div class="sc-history-photo">'+vehiclePhoto(r)+'</div><div><strong>'+esc(vehicleName(getVehicle(r)))+'</strong><small>'+esc(x.signer_name)+' · '+esc(date(x.created_at))+'</small></div><span class="sc-badge '+(x.stage==='return'?'sc-done':'sc-wait')+'">'+stageLabels[x.stage]+'</span><div><strong>'+num(x.odometer_km)+' km</strong><small>'+x.fuel_pct+' % · '+x.damage_count+' repère(s)</small></div>'+button('record','Consulter →',x.id,'sc-btn')+'</article>'}).join(''):'<p class="sc-note">Aucun état des lieux enregistré.</p>')+'</div>');
 }
 function context(r,stage){return '<div class="sc-context"><div class="sc-context-photo">'+vehiclePhoto(r)+'</div><div><span class="sc-kicker">'+esc(stageLabels[stage]||'Dossier')+' · '+esc(r?.id||'')+'</span><h2>'+esc(vehicleName(getVehicle(r)))+'</h2><p>'+esc(r?.customer?.display_name||'Client')+' · '+esc(r?.start_date)+' → '+esc(r?.end_date)+'</p></div>'+button('home','← Dossiers','','sc-btn')+'</div>'}
 function steps(){
  const d=s.draft,progress=Math.round((countPhotos(d)/6*50+(s.step>0?20:0)+(s.step>1?20:0)+(d.signature&&d.acknowledged?10:0)));
  return '<div class="sc-stephead"><div class="sc-step-track"><i style="width:'+Math.min(100,progress)+'%"></i></div><div class="sc-steps">'+['Photos & dommages','Relevés','Signature'].map((l,i)=>'<div class="'+(i===s.step?'sc-active':i<s.step?'sc-passed':'')+'"><span>'+(i<s.step?'✓':i+1)+'</span>'+l+'</div>').join('')+'</div></div>'
 }
 function guide(z){
  const frames=root.DriveExperience?.galleryFrames(getVehicle(picked()))||[],preferences={front:['front','front-right','front-left','front-quarter'],rear:['rear','rear-left','rear-right','rear-quarter'],left:['left','rear-left','front-left'],right:['right','front-right','rear-right']};
  const frame=z==='interior'?frames.find(f=>f.kind==='interior'):preferences[z]?.map(v=>frames.find(f=>f.kind==='exterior'&&f.view===v)).find(Boolean);
  const src=root.DriveMedia?.safeUrl(frame?.src);if(!src)return '';
  return '<figure class="sc-reference"><img src="'+esc(src)+'" alt="Photo catalogue de référence" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption><strong>Repère de cadrage</strong><small>'+esc(frame.label)+' · photo catalogue, pas une photo de contrôle.</small></figcaption></figure>'
 }
 function captureView(){
  const d=s.draft,z=zones.find(z=>z[0]===s.zone)||zones[0],p=d.photos[z[0]],marks=d.damages.map((d,i)=>({d,i})).filter(x=>x.d.zone===z[0]);
  return panel('Prises de vue guidées','6 vues obligatoires · '+countPhotos(d)+' / 6 capturées','<div class="sc-capture-grid"><aside class="sc-zone-list">'+zones.map(([id,label,desc,icon])=>'<button type="button" data-sc="zone" data-id="'+id+'" class="sc-zone '+(s.zone===id?'sc-active':'')+'" aria-pressed="'+(s.zone===id)+'"><span class="sc-zone-icon">'+icon+'</span><span><strong>'+label+'</strong><small>'+(validPhoto(d.photos[id])?'Photo ajoutée':'À capturer')+'</small></span><i class="'+(validPhoto(d.photos[id])?'sc-green':'')+'">'+(validPhoto(d.photos[id])?'✓':'○')+'</i></button>').join('')+(!p?guide(z[0]):'')+'</aside><div class="sc-capture"><header><span class="sc-kicker">VUE '+(zones.indexOf(z)+1)+' / 6</span><h3>'+z[1]+'</h3><p>'+z[2]+'</p></header>'+ (s.mark?'<div class="sc-marker-form"><p>Choisissez le type, puis touchez la photo pour placer le repère.</p><div class="sc-fields"><label>Type<select id="scType">'+Object.entries(types).map(([id,label])=>'<option value="'+id+'" '+(s.marker.type===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Gravité<select id="scSeverity">'+Object.entries(severity).map(([id,label])=>'<option value="'+id+'" '+(s.marker.severity===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Constat<select id="scStatus">'+Object.entries(statuses).filter(([id])=>d.stage==='return'||id==='existing').map(([id,label])=>'<option value="'+id+'" '+(s.marker.status===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Précision<input id="scDamageNote" maxlength="240" value="'+esc(s.marker.note)+'" placeholder="Ex. aile avant"></label></div></div>':'')+imageMarkup(p,marks,s.mark)+'<div class="sc-capture-actions"><label class="sc-primary sc-upload">◎ '+(p?'Remplacer la photo':'Prendre / importer une photo')+'<input type="file" id="scPhoto" accept="image/*" capture="environment"></label>'+ (preview?button('demoPhoto','Image fictive de test',z[0]):'')+(p?button('mark',s.mark?'Annuler le repère':'+ Localiser un dommage','','sc-btn','aria-pressed="'+s.mark+'"'):'')+'</div>'+
 damageRows(marks,true)+'<div class="sc-actions">'+button('zone','← Vue précédente',zones[Math.max(0,zones.indexOf(z)-1)][0],'sc-btn',zones.indexOf(z)===0?'disabled':'')+button('zone','Vue suivante →',zones[Math.min(5,zones.indexOf(z)+1)][0],'sc-btn',zones.indexOf(z)===5?'disabled':'')+button('next','Continuer vers les relevés →','','sc-primary',countPhotos(d)<6?'disabled':'')+'</div></div></div>',preview?button('demoAll','Remplir les 6 vues fictives'):'' )
 }
 function readingsView(){const d=s.draft,prior=s.prior;return panel('Relevés du véhicule','Vérifiez les valeurs affichées au tableau de bord.','<div class="sc-reading-grid"><article><span class="sc-reading-icon">◉</span><label>Kilométrage exact (km)<input id="scKm" type="number" inputmode="numeric" min="0" max="9999999" step="1" value="'+(d.odometer_km??'')+'" placeholder="Ex. 42820"></label>'+(prior?'<p>Départ : '+num(prior.odometer_km)+' km</p>':'')+'</article><article><span class="sc-reading-icon">◔</span><label>Carburant / charge (%)<input id="scFuel" type="number" inputmode="numeric" min="0" max="100" step="1" value="'+(d.fuel_pct??'')+'" placeholder="0 à 100"></label><div class="sc-fuel"><i style="width:'+Math.min(100,Math.max(0,d.fuel_pct||0))+'%"></i></div><div class="sc-fuel-label"><span>Vide</span><strong id="scFuelLabel">'+(d.fuel_pct===null?'—':d.fuel_pct+' %')+'</strong><span>Plein</span></div><div class="sc-fuel-preset">'+[0,25,50,75,100].map(n=>button('fuel',n+' %',n,'sc-btn')).join('')+'</div>'+(prior?'<p>Départ : '+prior.fuel_pct+' %</p>':'')+'</article></div><label>Observations complémentaires<textarea id="scNotes" maxlength="1500" rows="4" placeholder="Propreté, accessoires, clés, remarques du client…">'+esc(d.notes)+'</textarea></label><div class="sc-actions">'+button('prev','← Photos')+button('next','Vérifier et signer →','','sc-primary')+'</div>')+(prior?panel('Comparaison avec le départ','Contrôle manuel des mêmes angles.',comparisonMarkup(prior,d,s.zone,s.split)):'')}
 function reviewSummary(d){return '<div class="sc-mini-grid"><div><small>Photos</small><strong>'+countPhotos(d)+' / 6</strong></div><div><small>Kilométrage</small><strong>'+fmtReading(d.odometer_km)+' km</strong></div><div><small>Carburant / charge</small><strong>'+fmtReading(d.fuel_pct)+' %</strong></div><div><small>Dommages signalés</small><strong>'+d.damages.length+'</strong></div></div>'}
 function signatureView(){const d=s.draft;return panel('Vérification et signature','Présentez les photos, les observations et les relevés au client avant signature.',reviewSummary(d)+'<div class="sc-thumbs">'+zones.map(z=>'<figure>'+imageMarkup(d.photos[z[0]],d.damages.map((d,i)=>({d,i})).filter(x=>x.d.zone===z[0]))+'<figcaption>'+z[1]+'</figcaption></figure>').join('')+'</div>'+damageRows(d.damages.map((d,i)=>({d,i})))+(d.notes?'<p class="sc-note">'+esc(d.notes)+'</p>':'')+'<div class="sc-sign"><label>Nom et prénom du signataire<input id="scSigner" maxlength="100" value="'+esc(d.signer_name)+'" autocomplete="off"></label><label>Signature manuscrite sur l’écran</label><canvas id="scSignature" width="720" height="240" aria-label="Zone de signature manuscrite"></canvas><div class="sc-sign-tools">'+button('clearSignature','Effacer la signature')+(preview?button('demoSign','Signature fictive de test'):'')+'</div><label class="sc-checkbox"><input type="checkbox" id="scAck" '+(d.acknowledged?'checked':'')+'> Je confirme avoir consulté cet état des lieux, les photos et les observations consignées.</label><p class="sc-note">Signature recueillie en présence du client ; ce dispositif n’est pas une signature électronique qualifiée. Une fois enregistré, le dossier ne peut plus être modifié.</p></div><div class="sc-actions">'+button('prev','← Relevés')+button('save','Signer et enregistrer →','','sc-primary',s.busy?'disabled':'')+'</div>')}
 function recordView(){const d=s.record,r=getReservation(d.reservation_id),p=pair(s.rows,d.reservation_id);return context(r,d.stage)+panel('État des lieux enregistré','Signé par '+esc(d.signer_name)+' · '+esc(date(d.created_at)),reviewSummary(d)+'<div class="sc-thumbs">'+zones.map(z=>'<figure>'+imageMarkup(d.photos[z[0]],d.damages.map((d,i)=>({d,i})).filter(x=>x.d.zone===z[0]))+'<figcaption>'+z[1]+'</figcaption></figure>').join('')+'</div>'+damageRows(d.damages.map((d,i)=>({d,i})))+(d.notes?'<p class="sc-note">'+esc(d.notes)+'</p>':'')+'<div class="sc-signed"><div><strong>Signature enregistrée</strong><p>'+esc(d.signer_name)+'</p></div><img alt="Signature enregistrée" src="'+(jpeg(d.signature,150000)?d.signature:'')+'"></div><div class="sc-actions">'+button('pdf','Télécharger le rapport PDF ↓','','sc-primary')+(p.departure&&p.return?button('compare','Comparer départ / retour',r.id):p.departure&&r?.status==='confirmed'?button('start','Faire le retour →',r.id,'sc-btn','data-stage="return"'):'')+'</div>','<span class="sc-badge sc-done">✓ Signé</span>')}
 function draw(){
  if(!active())return;
  const notice=(preview?'<div class="sc-note sc-demo">MODE DÉMONSTRATION · Ne saisissez pas de données de vrais clients. Les exemples sont des images fictives ; les fichiers importés restent uniquement dans cette session et disparaissent au rechargement.</div>':'<div class="sc-note">REGISTRE PRIVÉ · Photos et signatures visibles uniquement par l’administration habilitée.</div>');
  const nav='<nav class="sc-nav">'+button('home','Dossiers','','sc-tab','aria-pressed="'+(s.tab==='dossiers')+'"')+button('history','Historique','','sc-tab','aria-pressed="'+(s.tab==='history')+'"')+'</nav>';
  let view;
  if(s.loading&&!s.loaded)view='<section class="sc-panel"><p>Chargement sécurisé des états des lieux…</p></section>';
  else if(s.error)view=panel('Registre indisponible',esc(s.error),button('refresh','Réessayer','','sc-primary'));
  else if(s.pending)view=panel('Enregistrement à vérifier','Ne recommencez pas la signature. Réessayez exactement la même opération.','<p class="sc-note">Le dossier n’est pas déclaré enregistré tant que le serveur ne l’a pas confirmé.</p>'+button('save','Vérifier / réessayer','','sc-primary',s.busy?'disabled':''));
  else if(s.draft)view=context(picked(),s.draft.stage)+steps()+(s.step===0?captureView():s.step===1?readingsView():signatureView());
  else if(s.record)view=recordView();
  else if(s.comparison)view=context(getReservation(s.comparison.before.reservation_id),'return')+panel('Comparaison avant / après','Glissez le séparateur pour superposer les prises de vue correspondantes.',comparisonMarkup(s.comparison.before,s.comparison.after,s.zone,s.split),button('comparePdf','Rapport retour PDF ↓','','sc-primary'));
  else view=s.tab==='history'?history():dashboard();
  el.innerHTML=notice+nav+'<p class="sc-message" role="status">'+esc(s.message)+'</p>'+view;
  if(s.draft&&s.step===2&&$('#scSignature'))drawStrokes($('#scSignature'),s.draft.strokes);
  if(s.busy)el.querySelectorAll('button,input,textarea,select').forEach(n=>n.disabled=true);
 }
 function dirty(){return s.draft&&(countPhotos(s.draft)>0||s.draft.odometer_km!==null||s.draft.fuel_pct!==null||s.draft.notes||s.draft.strokes.length)}
 function leave(){if(s.busy||s.pending)return false;if(dirty()&&!root.confirm('Abandonner les photos et la saisie non enregistrées de ce dossier ?'))return false;s.draft=null;s.record=null;s.comparison=null;s.prior=null;s.step=0;s.mark=false;s.message='';return true}
 const invalidate=()=>{if(s.draft){s.draft.strokes=[];s.draft.signature='';s.draft.acknowledged=false}};
 async function refresh(){
  if(s.loading)return;s.loading=true;s.error='';draw();
  try{const values=await api.list();if(!Array.isArray(values))throw Error('Invalid list');if(!active())return;s.rows=values;s.loaded=true}
  catch(e){if(!active())return;s.error=['42P01','PGRST205','PGRST202'].includes(e?.code)?'La migration Smart Checking doit être appliquée sur Supabase.':'Impossible de charger le registre sécurisé. Aucun dossier fictif n’est utilisé.'}
  finally{s.loading=false;if(active())draw()}
 }
 async function start(id,stage){
  if(!leave())return;const r=getReservation(id),p=pair(s.rows,id);
  if(!r||r.status!=='confirmed'||!Object.hasOwn(stageLabels,stage)||p[stage]||stage==='return'&&!p.departure)return;
  s.busy=true;draw();
  try{const prior=stage==='return'?await api.read(p.departure.id):null;if(!active())return;s.prior=prior;s.draft=draft(r,stage);s.zone='front';s.split=50;s.step=0;s.marker={type:'scratch',severity:'minor',status:stage==='departure'?'existing':'unassessed',note:''}}
  catch{if(active())s.message='Impossible de charger le départ. Réessayez.'}
  finally{s.busy=false;if(active()){draw();if(s.draft)$('.sc-context')?.scrollIntoView({block:'start'})}}
 }
 async function openRecord(id){if(!leave())return;s.busy=true;draw();try{const d=await api.read(id);if(active())s.record=d}catch{if(active())s.message='Impossible de consulter cet état des lieux.'}finally{s.busy=false;if(active()){draw();if(s.record)$('.sc-context')?.scrollIntoView({block:'start'})}}}
 async function openComparison(id){if(!leave())return;const p=pair(s.rows,id);if(!p.departure||!p.return)return;s.busy=true;draw();try{const [before,after]=await Promise.all([api.read(p.departure.id),api.read(p.return.id)]);if(active()){s.comparison={before,after};s.zone='front';s.split=50}}catch{if(active())s.message='Comparaison indisponible. Réessayez.'}finally{s.busy=false;if(active()){draw();if(s.comparison)$('.sc-context')?.scrollIntoView({block:'start'})}}}
 function advance(){
  const d=s.draft;if(!d)return;
  if(s.step===0&&countPhotos(d)<6){s.message='Ajoutez les six photos.';draw();return}
  if(s.step===1&&(!integer(d.odometer_km,0,9999999)||!integer(d.fuel_pct,0,100)||s.prior&&d.odometer_km<s.prior.odometer_km)){s.message='Vérifiez le kilométrage (au moins celui du départ) et le niveau de carburant.';draw();return}
  s.step=Math.min(2,s.step+1);s.mark=false;s.message='';draw();$('.sc-stephead')?.scrollIntoView({block:'start'});
 }
 async function save(){
  if(s.busy)return;
  if(!s.pending){const d=s.draft;if(!d)return;d.signature=signatureImage(d.strokes);const {strokes,...p}=d;const problem=validate(p,s.prior);if(problem){s.message=problem;draw();return}s.pending={...p,signer_name:p.signer_name.trim()};}
  const p=s.pending;s.busy=true;s.message='Enregistrement en cours…';draw();
  try{const id=await api.save(p);const saved=await api.read(typeof id==='string'?id:p.id);if(!active())return;if(!saved||saved.id!==p.id)throw Error('État non confirmé');s.rows=[...s.rows.filter(x=>x.id!==saved.id),summary(saved)];s.pending=null;s.draft=null;s.prior=null;s.record=saved;s.message='État des lieux enregistré et verrouillé.'}
  catch(e){if(!active())return;if(['22023','23505','42501','23514','23503'].includes(e?.code)){s.pending=null;s.message='Enregistrement refusé : vérifiez la réservation, les relevés ou les droits. Actualisez en cas de dossier déjà signé.'}else s.message='Confirmation non reçue. Réessayez la même opération pour éviter un doublon.'}
  finally{s.busy=false;if(active()){draw();if(s.record)$('.sc-context')?.scrollIntoView({block:'start'})}}
 }
 function pdf(d){if(!d||!root.DriveCheckingPDF)return;try{const r=getReservation(d.reservation_id);root.DriveCheckingPDF.download(d,{vehicle:vehicleName(getVehicle(r)),customer:r?.customer?.display_name||'',start:r?.start_date,end:r?.end_date,preview})}catch{s.message='Le rapport PDF n’a pas pu être préparé.';draw()}}
 el.addEventListener('click',e=>{
  const b=e.target.closest('[data-sc]');if(!b||s.busy)return;const act=b.dataset.sc,id=b.dataset.id,d=s.draft;
  if(act==='home'||act==='history'||act==='goDossiers'||act==='filterStat'){if(!leave())return;s.tab=act==='history'||act==='filterStat'&&id==='history'?'history':'dossiers';s.query='';s.filter=act==='filterStat'&&['departure','return','complete'].includes(id)?id:'all';draw();if(act==='goDossiers'||act==='filterStat')$('.sc-panel')?.scrollIntoView({block:'start'});else el.scrollIntoView({block:'start'});return}
  if(act==='refresh'){void refresh();return}if(act==='start'){void start(id,b.dataset.stage);return}if(act==='record'){void openRecord(id);return}if(act==='compare'){void openComparison(id);return}
  if(act==='pdf'){pdf(s.record);return}if(act==='comparePdf'){pdf(s.comparison?.after);return}
  if(act==='compareZone'){if(zones.some(z=>z[0]===id)){s.zone=id;draw()}return}
  if(act==='save'){void save();return}if(!d||s.pending)return;
  if(act==='zone'){s.zone=id;s.mark=false;draw();return}if(act==='next'){advance();return}if(act==='prev'){s.step=Math.max(0,s.step-1);s.message='';draw();return}
  if(act==='demoPhoto'||act==='demoAll'){if(!preview)return;const list=act==='demoAll'?zones.map(z=>z[0]):[id];if(list.some(z=>d.photos[z]&&d.damages.some(d=>d.zone===z))&&!root.confirm('Remplacer les images et retirer les repères liés à ces vues ?'))return;for(const z of list){d.photos[z]=demoPhoto(z,d.stage);d.damages=d.damages.filter(d=>d.zone!==z)}invalidate();s.mark=false;draw();return}
  if(act==='mark'){s.mark=!s.mark;draw();if(s.mark)$('.sc-marker-form')?.scrollIntoView({block:'nearest'});return}
  if(act==='place'&&s.mark&&validPhoto(d.photos[s.zone])){if(d.damages.length>=40){s.message='40 dommages maximum par inspection.';draw();return}const rect=b.getBoundingClientRect(),x=e.detail===0?50:Math.round((e.clientX-rect.left)/rect.width*1000)/10,y=e.detail===0?50:Math.round((e.clientY-rect.top)/rect.height*1000)/10;const m={...s.marker,zone:s.zone,x:Math.max(0,Math.min(100,x)),y:Math.max(0,Math.min(100,y))};if(validDamage(m,d.stage)){d.damages.push(m);invalidate();s.mark=false;s.marker.note='';draw()}return}
  if(act==='removeDamage'){d.damages.splice(Number(id),1);invalidate();draw();return}
  if(act==='fuel'){d.fuel_pct=Number(id);invalidate();draw();return}
  if(act==='clearSignature'){d.strokes=[];d.signature='';d.acknowledged=false;draw();return}
  if(act==='demoSign'&&preview){d.strokes=[[[.1,.7],[.24,.2],[.35,.72],[.48,.42],[.67,.67],[.87,.37]]];d.signer_name='Client Démo';d.signature=signatureImage(d.strokes);draw();return}
 });
 el.addEventListener('submit',e=>{if(e.target.id!=='scSearch')return;e.preventDefault();const f=new FormData(e.target);s.query=String(f.get('search')||'').slice(0,120);s.filter=String(f.get('status')||'all');draw()});
 el.addEventListener('input',e=>{const t=e.target,d=s.draft;if(t.id==='scSplit'){s.split=Number(t.value);$('.sc-compare')?.style.setProperty('--split',s.split+'%');return}if(!d||s.pending)return;
  if(t.id==='scKm'){d.odometer_km=t.value===''?null:Number(t.value);invalidate();const delta=$('[data-sc-km-delta]');if(delta&&s.prior)delta.textContent=(integer(d.odometer_km,0,9999999)?num(d.odometer_km-s.prior.odometer_km):'—')+' km'}if(t.id==='scFuel'){d.fuel_pct=t.value===''?null:Number(t.value);invalidate();$('.sc-fuel i')?.style.setProperty('width',Math.min(100,Math.max(0,d.fuel_pct||0))+'%');if($('#scFuelLabel'))$('#scFuelLabel').textContent=d.fuel_pct===null?'—':d.fuel_pct+' %';const delta=$('[data-sc-fuel-delta]');if(delta&&s.prior){const n=integer(d.fuel_pct,0,100)?d.fuel_pct-s.prior.fuel_pct:null;delta.textContent=(n>0?'+':'')+fmtReading(n)+' pts';delta.className=n<0?'sc-red':n>0?'sc-green':''}}if(t.id==='scNotes'){d.notes=t.value;invalidate()}if(t.id==='scSigner'){d.signer_name=t.value;d.acknowledged=false;if($('#scAck'))$('#scAck').checked=false}if(t.id==='scAck')d.acknowledged=t.checked;if(t.id==='scDamageNote')s.marker.note=t.value;
 });
 el.addEventListener('change',async e=>{const t=e.target,d=s.draft;if(!d||s.pending||s.busy)return;const keys={scType:'type',scSeverity:'severity',scStatus:'status'};if(keys[t.id])s.marker[keys[t.id]]=t.value;if(t.id!=='scPhoto'||!t.files?.length)return;const zone=s.zone,file=t.files[0];if(d.photos[zone]&&d.damages.some(d=>d.zone===zone)&&!root.confirm('Remplacer la photo et retirer les repères associés ?')){t.value='';return}s.busy=true;s.message='Traitement local de la photo…';draw();try{const p=await normalizePhoto(file);if(active()&&s.draft===d){d.photos[zone]=p;d.damages=d.damages.filter(x=>x.zone!==zone);invalidate();s.mark=false;s.message='Photo capturée.'}}catch(e){if(active())s.message=e.message}finally{s.busy=false;if(active())draw()}});
 const point=(e,canvas)=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]};
 function splitAt(e,compare){const rect=compare.getBoundingClientRect();s.split=Math.max(0,Math.min(100,Math.round((e.clientX-rect.left)/rect.width*100)));compare.style.setProperty('--split',s.split+'%');if($('#scSplit'))$('#scSplit').value=s.split}
 el.addEventListener('pointerdown',e=>{const c=e.target.closest('.sc-compare');if(c&&e.button===0){comparePointer=e.pointerId;c.setPointerCapture(comparePointer);splitAt(e,c);return}if(e.target.id!=='scSignature'||!s.draft||s.busy||e.button!==0)return;e.preventDefault();pointer=e.pointerId;e.target.setPointerCapture(pointer);if(s.draft.strokes.length>=80)s.draft.strokes=[];s.draft.strokes.push([point(e,e.target)]);s.draft.signature='';s.draft.acknowledged=false;if($('#scAck'))$('#scAck').checked=false});
 el.addEventListener('pointermove',e=>{if(comparePointer===e.pointerId){const c=e.target.closest('.sc-compare');if(c)splitAt(e,c);return}if(e.target.id!=='scSignature'||pointer!==e.pointerId||!s.draft)return;const line=s.draft.strokes.at(-1);if(line&&line.length<1000)line.push(point(e,e.target));drawStrokes(e.target,s.draft.strokes)});
 const end=e=>{if(comparePointer===e.pointerId)comparePointer=null;if(pointer===e.pointerId){pointer=null;if(s.draft)s.draft.signature=signatureImage(s.draft.strokes)}};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
 draw();if(!s.loaded&&!s.loading)void refresh();
}
return {zones,types,severity,statuses,stageLabels,zoneLabel,validPhoto,validDamage,validate,draft,state,pair,compare,summary,page,mount,demoRecords};
});
