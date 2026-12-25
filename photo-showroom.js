/* Photographic showroom — no generated geometry, no inferred views. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.DrivePhotoShowroom=api})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kinds={exterior:'Extérieur',interior:'Habitacle',detail:'Détails'};
const safe=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const rank={'front':0,'front-right':1,'front-quarter':2,'right':3,'profile':4,'rear-right':5,'rear':6,'rear-quarter':7,'rear-left':8,'left':9,'front-left':10};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function partition(frames){
 const valid=(frames||[]).filter(f=>f&&Object.hasOwn(kinds,f.kind)&&safe(f.src));
 const seen=new Set(),unique=[];for(const f of valid){const src=safe(f.src);if(!seen.has(src)){seen.add(src);unique.push({...f,src})}}
 const outer=unique.filter(f=>f.kind==='exterior').sort((a,b)=>(rank[a.view]??2)-(rank[b.view]??2));
 // The showcase starts from the actual primary image, then follows the available ordered views.
 const first=outer.findIndex(f=>f.src===unique[0]?.src),exterior=first>0?[...outer.slice(first),...outer.slice(0,first)]:outer;
 return {exterior,interior:unique.filter(f=>f.kind==='interior'),detail:unique.filter(f=>f.kind==='detail')};
}
function stepIndex(index,delta,length){return length>0?((index+delta)%length+length)%length:0}
function coverage(groups){return {exterior:groups.exterior.length,interior:groups.interior.length,detail:groups.detail.length,total:Object.values(groups).reduce((n,g)=>n+g.length,0)}}
function mount(host,rows,{initialId,framesFor,credit}={}){
 const cars=(rows||[]).filter(v=>v?.id&&v.is_active!==false),name=v=>[v.brand,v.model??v.name].filter(Boolean).join(' ');
 if(!cars.length){host.textContent='Aucun véhicule disponible dans le showroom.';return ()=>{}}
 if(initialId&&!cars.some(v=>v.id===initialId)){host.textContent='Ce véhicule ne figure pas dans le showroom actif.';return ()=>{}}
 let car=cars.find(v=>v.id===initialId)||cars.find(v=>/RS3.*bleu/i.test(v.model??v.name))||cars[0],groups,kind='exterior',index=0,zoom=1,pan={x:0,y:0},drag=null,timer=null,stopped=false,request=0,preloaded=[];
 host.innerHTML=`<div class="tour-top"><div class="tour-model"><span class="tour-kicker">COLLECTION iDRIVE</span><h3 data-tour-name></h3><p data-tour-counts></p></div><div class="tour-select"><label for="tourVehicle">Choisir un véhicule</label><select id="tourVehicle">${cars.slice().sort((a,b)=>name(a).localeCompare(name(b),'fr')).map(v=>`<option value="${esc(v.id)}" ${v.id===car.id?'selected':''}>${esc(name(v))}</option>`).join('')}</select></div></div><div class="tour-quick" role="group" aria-label="Modèles vedettes">${[/RS3.*bleu/i,/RS6.*gris/i,/M4.*noir/i,/Hurac/i].map(pattern=>cars.find(v=>pattern.test(v.model??v.name))).filter(Boolean).map(v=>`<button type="button" data-tour-car="${esc(v.id)}" aria-pressed="false">${esc(v.brand+' '+(v.model??v.name))}</button>`).join('')}</div>
 <div class="tour-grid"><div class="tour-main"><div class="tour-stage" tabindex="0" role="group" aria-label="Visionneuse photo. Glissez ou utilisez les flèches du clavier pour changer de vue."><img class="tour-blur" alt="" aria-hidden="true" draggable="false"><img class="tour-photo" alt="" draggable="false" hidden><div class="tour-empty" hidden role="status">Cette photo est indisponible.</div><div class="tour-stage-top"><span class="tour-real">● &nbsp; PHOTO DE RÉFÉRENCE</span><span class="tour-number" data-tour-number></span></div><button type="button" class="tour-arrow tour-prev" data-tour-step="-1" aria-label="Vue précédente">‹</button><button type="button" class="tour-arrow tour-next" data-tour-step="1" aria-label="Vue suivante">›</button><div class="tour-stage-foot"><span data-tour-label></span><span data-tour-hint></span></div></div>
 <div class="tour-range"><button type="button" data-tour-step="-1" aria-label="Angle précédent">←</button><input id="tourAngle" type="range" min="0" value="0" step="1" aria-label="Choisir la vue photographique"><button type="button" data-tour-step="1" aria-label="Angle suivant">→</button><button type="button" data-tour-auto aria-pressed="false">▶ Visite auto</button></div>
 <div class="tour-thumbs" data-tour-thumbs role="group" aria-label="Vues disponibles"></div></div>
 <aside class="tour-panel"><div class="tour-modes" role="group" aria-label="Type de vue"><button type="button" data-tour-mode="exterior" aria-pressed="true"><span>Extérieur</span><small data-tour-mode-count="exterior"></small></button><button type="button" data-tour-mode="interior" aria-pressed="false"><span>Voir l’habitacle</span><small data-tour-mode-count="interior"></small></button><button type="button" data-tour-mode="detail" aria-pressed="false"><span>Détails</span><small data-tour-mode-count="detail"></small></button></div><div class="tour-panel-section"><h4>Angles photographiés</h4><div class="tour-angle-list" data-tour-angles></div></div><div class="tour-panel-section"><h4>Agrandissement</h4><div class="tour-zoom"><button type="button" data-tour-zoom="-1" aria-label="Dézoomer">−</button><span data-tour-zoom-label>100 %</span><button type="button" data-tour-zoom="1" aria-label="Zoomer">+</button><button type="button" data-tour-reset aria-label="Réinitialiser la vue">↺</button></div></div><p class="tour-explanation">Les vues sont les photographies réelles disponibles pour ce modèle. Les angles absents ne sont pas simulés ; ce n’est pas une rotation 360° continue.</p><div data-tour-credit></div></aside></div><p class="tour-live" data-tour-live role="status" aria-live="polite"></p>`;
 const $=s=>host.querySelector(s),stage=$('.tour-stage'),img=$('.tour-photo'),blur=$('.tour-blur'),empty=$('.tour-empty'),range=$('#tourAngle'),frames=()=>groups[kind]||[],current=()=>frames()[index];
 function pause(){if(timer){root.clearInterval(timer);timer=null}const b=$('[data-tour-auto]');b.setAttribute('aria-pressed','false');b.textContent='▶ Visite auto'}
 function setZoom(value){zoom=clamp(value,1,2.5);if(zoom===1)pan={x:0,y:0};updateTransform()}
 function updateTransform(){
  const maxX=(zoom-1)*stage.clientWidth*.5,maxY=(zoom-1)*stage.clientHeight*.5;pan.x=clamp(pan.x,-maxX,maxX);pan.y=clamp(pan.y,-maxY,maxY);
  img.style.transform=`translate(${pan.x}px,${pan.y}px) scale(${zoom})`;stage.dataset.zoom=String(zoom>1);
  $('[data-tour-zoom-label]').textContent=Math.round(zoom*100)+' %';$('[data-tour-zoom="-1"]').disabled=zoom<=1;$('[data-tour-zoom="1"]').disabled=zoom>=2.5;
  $('[data-tour-hint]').textContent=zoom>1?'Glissez pour déplacer la photo':frames().length>1?'Glissez pour changer d’angle':'Une vue disponible';
 }
 function prepare(){preloaded=[];if(frames().length>1&&root.Image)for(const d of [-1,1]){const photo=new root.Image();photo.referrerPolicy='no-referrer';photo.src=frames()[stepIndex(index,d,frames().length)].src;preloaded.push(photo)}}
 function show(){
  const list=frames(),f=current(),id=++request;
  index=clamp(index,0,Math.max(0,list.length-1));setZoom(1);
  img.hidden=true;blur.hidden=true;empty.hidden=!!f;empty.textContent=f?'Chargement de la photo…':'Aucune photo disponible pour cette vue.';
  if(f){
   // Keep the new image hidden until its own URL is loaded; never show the previous car with a new label.
   img.alt=name(car)+' — '+f.label;img.referrerPolicy='no-referrer';blur.referrerPolicy='no-referrer';
   const done=()=>{if(stopped||request!==id||img.currentSrc!==f.src||!img.naturalWidth)return;img.hidden=false;blur.hidden=false;empty.hidden=true;img.classList.remove('tour-in');void img.offsetWidth;img.classList.add('tour-in')};
   img.onload=done;img.onerror=()=>{if(request!==id)return;img.hidden=true;blur.hidden=true;empty.hidden=false;empty.textContent='Cette photo est indisponible. Choisissez une autre vue.'};
   blur.src=f.src;img.src=f.src;if(img.complete&&img.naturalWidth)done();else empty.hidden=false;
   prepare();
  }else{img.removeAttribute('src');blur.removeAttribute('src')}
  range.max=String(Math.max(0,list.length-1));range.value=String(index);range.disabled=list.length<=1;range.setAttribute('aria-valuetext',f?f.label:'Aucune photo');
  host.querySelectorAll('[data-tour-step],[data-tour-auto]').forEach(b=>b.disabled=list.length<=1);
  host.querySelectorAll('[data-tour-frame]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.tourFrame)===index)));
  $('[data-tour-number]').textContent=list.length?(index+1)+' / '+list.length:'0 vue';$('[data-tour-label]').textContent=f?.label||'Photo indisponible';
  $('[data-tour-live]').textContent=f?name(car)+' — '+f.label+' ('+(index+1)+'/'+list.length+')':'Aucune photo disponible';
 }
 function chooseKind(next){
  if(!Object.hasOwn(kinds,next)||!groups[next].length)return;pause();kind=next;index=0;renderFrames();
 }
 function renderFrames(){
  const list=frames();host.querySelectorAll('[data-tour-mode]').forEach(b=>{let k=b.dataset.tourMode,n=groups[k].length;b.disabled=n===0;b.setAttribute('aria-pressed',String(k===kind));b.querySelector('small').textContent=n?n+' photo'+(n>1?'s':''):'Non disponible'});
  const counts={};const titles=list.map(f=>{counts[f.label]=(counts[f.label]||0)+1;return f.label+(counts[f.label]>1?' · '+counts[f.label]:'')});
  $('[data-tour-thumbs]').innerHTML=list.map((f,i)=>`<button type="button" data-tour-frame="${i}" aria-label="Afficher ${esc(titles[i])}" aria-pressed="false"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(f.src)}" alt=""><span>${esc(titles[i])}</span></button>`).join('');
  $('[data-tour-angles]').innerHTML=list.map((f,i)=>`<button type="button" data-tour-frame="${i}" aria-pressed="false"><span class="tour-dot"></span><span>${esc(titles[i])}</span></button>`).join('')||'<span>Aucune photo</span>';
  show()
 }
 function chooseCar(next){
  const found=cars.find(v=>v.id===next);if(!found)return;pause();car=found;groups=partition(framesFor(car));kind=groups.exterior.length?'exterior':groups.interior.length?'interior':groups.detail.length?'detail':'exterior';index=0;
  const c=coverage(groups);$('#tourVehicle').value=car.id;$('[data-tour-name]').textContent=name(car);$('[data-tour-counts]').textContent=c.total+' photo'+(c.total===1?'':'s')+' · '+c.exterior+' vue'+(c.exterior===1?'':'s')+' extérieure'+(c.exterior===1?'':'s');
  host.querySelectorAll('[data-tour-car]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tourCar===car.id)));$('[data-tour-credit]').innerHTML=credit?.(car)||'';renderFrames()
 }
 function next(delta,manual=true){if(manual)pause();const n=frames().length;if(n>1){index=stepIndex(index,delta,n);show()}}
 function auto(){if(timer){pause();return}if(frames().length<2)return;const b=$('[data-tour-auto]');b.setAttribute('aria-pressed','true');b.textContent='Ⅱ Pause';timer=root.setInterval(()=>{if(stopped||document.hidden){pause();return}next(1,false)},3200)}
 const click=e=>{const b=e.target.closest('button');if(!b||!host.contains(b)||b.disabled)return;if(b.dataset.tourCar!==undefined)chooseCar(b.dataset.tourCar);else if(b.dataset.tourMode!==undefined)chooseKind(b.dataset.tourMode);else if(b.dataset.tourFrame!==undefined){pause();index=Number(b.dataset.tourFrame);show()}else if(b.dataset.tourStep!==undefined)next(Number(b.dataset.tourStep));else if(b.hasAttribute('data-tour-auto'))auto();else if(b.dataset.tourZoom!==undefined){pause();setZoom(zoom+Number(b.dataset.tourZoom)*.25)}else if(b.hasAttribute('data-tour-reset')){pause();index=0;show()}};
 const input=e=>{if(e.target===range){pause();index=Number(range.value);show()}};const change=e=>{if(e.target.id==='tourVehicle')chooseCar(e.target.value)};
 const down=e=>{if(e.target.closest('button')||e.button!==0&&e.pointerType==='mouse')return;pause();drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY};stage.setPointerCapture?.(e.pointerId)};
 const move=e=>{if(!drag||e.pointerId!==drag.id)return;if(zoom>1){pan.x+=e.clientX-drag.lastX;pan.y+=e.clientY-drag.lastY;updateTransform();drag.lastX=e.clientX;drag.lastY=e.clientY;return}
  const dx=e.clientX-drag.lastX;if(Math.abs(dx)>=Math.max(36,stage.clientWidth/10)){next(dx<0?1:-1);drag.lastX=e.clientX;drag.lastY=e.clientY}};
 const up=e=>{if(drag?.id===e.pointerId)drag=null};const key=e=>{if(e.target!==stage)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();next(e.key==='ArrowRight'?1:-1)}else if(['+','=','-'].includes(e.key)){e.preventDefault();setZoom(zoom+(e.key==='-'?-.25:.25))}};
 const visibility=()=>{if(document.hidden)pause()};
 host.addEventListener('click',click);host.addEventListener('input',input);host.addEventListener('change',change);stage.addEventListener('pointerdown',down);stage.addEventListener('pointermove',move);stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);stage.addEventListener('lostpointercapture',up);stage.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);
 chooseCar(car.id);
 return ()=>{stopped=true;request++;pause();preloaded=[];img.onload=img.onerror=null;host.removeEventListener('click',click);host.removeEventListener('input',input);host.removeEventListener('change',change);stage.removeEventListener('pointerdown',down);stage.removeEventListener('pointermove',move);stage.removeEventListener('pointerup',up);stage.removeEventListener('pointercancel',up);stage.removeEventListener('lostpointercapture',up);stage.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility)};
}
return {mount,partition,coverage,stepIndex};
});
