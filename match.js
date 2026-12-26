/* iDrive Match — explainable, local recommendation from catalogue fields only.
   No account data, artificial availability, model inference, or external service. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveMatch=api})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const money=c=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(c/100);
const full=v=>[v.brand,v.model].filter(Boolean).join(' ');
const price=v=>v.on_request||!validRate(v)?'Sur devis / à confirmer':money(Number(v.daily_rate_cents))+' / jour';
const validRate=v=>Number.isSafeInteger(Number(v.daily_rate_cents))&&Number(v.daily_rate_cents)>0&&!v.on_request;
const styles=[
 {key:'sport',title:'Sportivité',description:'Sportives, supercars, SUV sportifs',example:/RS3.*bleu/i,values:{sportive:100,supercar:100,'suv sportif':85,'premium compacte':40,'premium berline':35,'premium suv':25,citadine:20,loisirs:35,monospace:0,evenement:35}},
 {key:'premium',title:'Élégance',description:'Berlines, SUV et modèles premium',example:/Classe C 300/i,values:{'premium berline':100,'premium suv':95,'suv sportif':85,evenement:90,'premium compacte':80,supercar:80,sportive:65,citadine:25,monospace:65,loisirs:10}},
 {key:'versatile',title:'Polyvalence',description:'SUV et compactes pour tous les jours',example:/Formentor/i,values:{'premium suv':100,'premium compacte':95,'suv sportif':90,'premium berline':85,citadine:75,sportive:65,monospace:75,supercar:20,evenement:30,loisirs:20}},
 {key:'city',title:'Ville',description:'Citadines et compactes',example:/Clio V/i,values:{citadine:100,'premium compacte':100,'premium suv':65,sportive:55,'premium berline':45,'suv sportif':40,monospace:25,supercar:20,evenement:15,loisirs:10}},
 {key:'group',title:'À plusieurs',description:'Monospaces et SUV',example:/Viano/i,values:{monospace:100,'premium suv':95,'suv sportif':85,'premium berline':75,'premium compacte':60,citadine:55,sportive:50,evenement:35,loisirs:10,supercar:10}},
 {key:'any',title:'Surprenez-moi',description:'Tous les styles, sans préférence',example:/Hurac/i,values:{}}
];
const steps=['Style','Places','Budget','Préférences'];
const fuels=[['any','Indifférent'],['essence','Essence'],['diesel','Diesel'],['hybride','Hybride'],['hybride rechargeable','Hybride rechargeable'],['electrique','Électrique']];
const gears=[['any','Indifférente'],['automatique','Automatique'],['manuelle','Manuelle']];
const budgets=[100,200,300,500,800,0];
const seatOptions=[2,4,5,6,8];
function fresh(){return {step:0,style:'any',seats:2,budget:0,fuel:'any',gear:'any',shown:3,compare:false}}
function clean(p={}){
 const b=Number(p.budget),seats=Number(p.seats);
 return {style:styles.some(s=>s.key===p.style)?p.style:'any',seats:seatOptions.includes(seats)?seats:2,budget:Number.isSafeInteger(b)&&b>=0&&b<=100000?b:0,fuel:fuels.some(([k])=>k===p.fuel)?p.fuel:'any',gear:gears.some(([k])=>k===p.gear)?p.gear:'any'}
}
function eligible(v,p){
 if(!v||!v.id||v.is_active===false||!Number.isInteger(Number(v.seats))||Number(v.seats)<p.seats)return false;
 return !p.budget||(validRate(v)&&Number(v.daily_rate_cents)<=p.budget*100);
}
function profileScore(v,p){
 const parts=[],style=styles.find(x=>x.key===p.style);
 if(style&&p.style!=='any')parts.push({name:'Style / catégorie',weight:60,value:style.values[norm(v.category)]??0,detail:v.category||'Catégorie non renseignée'});
 if(p.fuel!=='any'){
  const actual=norm(v.fuel),match=actual===p.fuel;
  parts.push({name:'Énergie',weight:25,value:match?100:0,detail:v.fuel||'Énergie non renseignée'});
 }
 if(p.gear!=='any'){
  const actual=norm(v.transmission);
  parts.push({name:'Transmission',weight:15,value:actual===p.gear?100:0,detail:v.transmission||'Transmission non renseignée'});
 }
 const weight=parts.reduce((a,x)=>a+x.weight,0),score=weight?Math.round(parts.reduce((a,x)=>a+x.value*x.weight,0)/weight):null;
 return {score,parts};
}
function rank(rows,preferences={}){
 const p=clean(preferences),seen=new Set();
 return (rows||[]).filter(v=>eligible(v,p)&&!seen.has(String(v.id))&&seen.add(String(v.id))).map(v=>({v,...profileScore(v,p)})).sort((a,b)=>(b.score??0)-(a.score??0)||(validRate(a.v)?Number(a.v.daily_rate_cents):Infinity)-(validRate(b.v)?Number(b.v.daily_rate_cents):Infinity)||full(a.v).localeCompare(full(b.v),'fr')||String(a.v.id).localeCompare(String(b.v.id)));
}
function cheapestForSeats(rows,preferences){return rank(rows,{...preferences,budget:0}).filter(r=>validRate(r.v)).sort((a,b)=>a.v.daily_rate_cents-b.v.daily_rate_cents)[0]?.v||null}
function strictSummary(p){return [p.seats+' places minimum',p.budget?'≤ '+money(p.budget*100)+'/jour':'Sans plafond de tarif']}
function prefSummary(p){return [styles.find(s=>s.key===p.style)?.title,fuels.find(([k])=>k===p.fuel)?.[1],gears.find(([k])=>k===p.gear)?.[1]].filter(Boolean)}
function routeAttr(mode){return mode==='connected'?'data-go':mode==='demo'?'data-route':'data-x-go'}
function routeButton(mode,route,label,cls='ghost',id=''){return `<button type="button" class="${cls}" ${routeAttr(mode)}="${route}" ${id?`data-id="${esc(id)}"`:''}>${esc(label)}</button>`}
const choose=(key,value,label,selected,detail='')=>`<button type="button" class="mk-option" data-m-action="choose" data-key="${key}" data-value="${esc(value)}" aria-pressed="${selected}"><span>${esc(label)}</span>${detail?`<small>${esc(detail)}</small>`:''}<i aria-hidden="true">${selected?'✓':'+'}</i></button>`;
function scoreMarkup(r){return r.score===null?'<div class="mk-neutral">Critères stricts respectés</div>':`<div class="mk-score" data-score-band="${r.score>=85?'high':r.score>=50?'mid':'low'}" style="--mk-score:${r.score}" aria-label="Compatibilité des préférences : ${r.score}%"><div><strong>${r.score}<small>%</small></strong><span>Match</span></div></div>`}
function breakdown(r){return r.parts.length?`<div class="mk-bars">${r.parts.map(x=>`<div><div><span>${esc(x.name)}</span><b>${x.value}%</b></div><div class="mk-meter" role="progressbar" aria-label="${esc(x.name)}" aria-valuenow="${x.value}" aria-valuemin="0" aria-valuemax="100"><i style="--mk-fill:${x.value}%"></i></div><small>${esc(x.detail)}</small></div>`).join('')}</div>`:'<p class="mk-muted">Aucune préférence pondérée : les véhicules sont triés du tarif connu le plus bas au plus élevé.</p>'}
function teaser(rows,photo,mode='guest'){
 const v=(rows||[]).find(x=>x.is_active!==false&&/RS6.*gris/i.test(x.model)&&x.image_url)||(rows||[]).find(x=>x.is_active!==false&&x.image_url);
 return `<section class="mk-teaser" aria-label="Trouver son véhicule avec iDrive Match"><div><p class="mk-kicker">iDrive Match</p><h2>Et si votre prochaine voiture vous ressemblait ?</h2><p>Quatre étapes pour trouver les modèles de la collection qui correspondent à vos envies et à votre budget.</p>${routeButton(mode,'match','Trouver mon véhicule ↗','primary grad')}</div><div class="mk-teaser-photo">${v?photo(v):''}<div class="mk-teaser-glass"><span>Votre profil</span><strong>Style · Places · Budget · Préférences</strong></div></div></section>`
}
let counter=0;const instances=new Map();
function create(){
 const id='match-'+(++counter);let state=fresh(),ctx={rows:[],photo:()=>'',mode:'guest'},budgetInvalid=false;
 const selected=()=>clean(state),results=()=>rank(ctx.rows,selected());
 function reset(){state=fresh();budgetInvalid=false}
 function matchesText(){const count=results().length;return count+' modèle'+(count===1?'':'s')}
 function toolbar(){return `<div class="mk-top"><div class="mk-brand"><span class="mk-mark" aria-hidden="true"><i></i><i></i></span><div><h1>iDrive <em>Match.</em></h1><p>Trouvez votre prochaine voiture.</p></div></div><button class="mk-quiet" data-m-action="reset" type="button">Recommencer</button></div><div class="mk-progress" role="group" aria-label="Étapes du configurateur">${[...steps,'Résultats'].map((l,i)=>`<button type="button" data-m-action="step" data-value="${i}" ${i>state.step?'disabled':''} ${i===state.step?'aria-current="step"':''} class="${i<state.step?'done':i===state.step?'current':''}"><span>${i<state.step?'✓':i+1}</span><b>${l}</b></button>`).join('')}</div>`}
 function preview(){
  const p=selected(),all=results(),candidate=all[0]?.v;
  return `<div class="mk-live-top"><div><span>VOTRE SÉLECTION</span><strong data-m-count aria-live="polite">${matchesText()}</strong></div><span class="mk-live-dot" aria-label="Calcul à chaque modification"></span></div><div data-m-preview>${candidate?`<div class="mk-preview-img">${ctx.photo(candidate)}<div><span>Modèle compatible avec les critères stricts</span><b>${esc(full(candidate))}</b></div></div>`:'<div class="mk-preview-empty"><span>↻</span><p>Aucun modèle dans ces limites.</p></div>'}</div><div class="mk-live-details"><div><span>Style</span><b>${esc(styles.find(x=>x.key===p.style).title)}</b></div><div><span>Places</span><b>${p.seats} minimum</b></div><div><span>Budget journalier</span><b>${p.budget?esc(money(p.budget*100)):'Sans plafond'}</b></div><div><span>Énergie</span><b>${esc(fuels.find(([k])=>k===p.fuel)[1])}</b></div><div><span>Transmission</span><b>${esc(gears.find(([k])=>k===p.gear)[1])}</b></div></div><p class="mk-advisory">La sélection ne confirme pas la disponibilité aux dates de location. Aucun renseignement personnel nécessaire.</p>`
 }
 function stage(){
  const p=selected(),active=ctx.rows.filter(v=>v.is_active!==false);
  if(state.step===0)return `<div class="mk-stage-head"><span>01 / 04 · STYLE</span><h2 tabindex="-1">Quelle ambiance vous attire ?</h2><p>Choisissez le style qui vous ressemble. Vous pourrez modifier votre choix à tout moment.</p></div><div class="mk-style-grid">${styles.map(s=>{const car=active.find(v=>s.example.test(v.model)&&v.image_url)||active.find(v=>s.values[norm(v.category)]===100&&v.image_url);return `<button type="button" class="mk-style" data-m-action="choose" data-key="style" data-value="${s.key}" aria-pressed="${p.style===s.key}"><div class="mk-style-photo">${car?ctx.photo(car):''}</div><div class="mk-style-copy"><strong>${s.title}</strong><small>${s.description}</small></div><span class="mk-style-check" aria-hidden="true">${p.style===s.key?'✓':'+'}</span></button>`}).join('')}</div>`;
  if(state.step===1)return `<div class="mk-stage-head"><span>02 / 04 · PLACES</span><h2 tabindex="-1">Combien serez-vous à bord ?</h2><p>Conducteur compris. Ce choix est un critère strict : aucune voiture avec trop peu de places ne sera recommandée.</p></div><div class="mk-seat-grid">${seatOptions.map(n=>`<button type="button" class="mk-seat" data-m-action="choose" data-key="seats" data-value="${n}" aria-pressed="${p.seats===n}"><span class="mk-seat-visual" aria-hidden="true">${Array.from({length:n},()=>'<i></i>').join('')}</span><strong>${n}</strong><small>places minimum</small><span class="mk-style-check" aria-hidden="true">${p.seats===n?'✓':'+'}</span></button>`).join('')}</div><div class="mk-tip">Le nombre de places est celui indiqué dans la fiche de chaque véhicule.</div>`;
  if(state.step===2)return `<div class="mk-stage-head"><span>03 / 04 · BUDGET</span><h2 tabindex="-1">Quel est votre budget par jour ?</h2><p>Choisissez un plafond, ou renseignez votre propre montant. Le tarif journalier de base ne comprend pas les options, frais ou caution.</p></div><div class="mk-options-grid mk-budget-grid">${budgets.map(b=>choose('budget',b,b?money(b*100)+'/jour':'Sans plafond',p.budget===b,b?'Maximum':'Inclut les offres sur devis')).join('')}</div><label class="mk-budget-field"><span>Plafond personnalisé en euros / jour</span><div><input data-m-budget type="number" inputmode="numeric" min="1" max="100000" step="1" value="${p.budget||''}" placeholder="Ex. 250" aria-describedby="mk-budget-help-${id}"><b>€ / jour</b></div></label><p class="mk-muted" id="mk-budget-help-${id}">Laissez vide pour ne pas imposer de plafond. Les prestations au tarif inconnu sont exclues s’il y a un plafond.</p><p class="mk-error" data-m-budget-error role="alert" hidden>Indiquez un montant entier entre 1 et 100 000 €.</p>`;
  return `<div class="mk-stage-head"><span>04 / 04 · PRÉFÉRENCES</span><h2 tabindex="-1">Les détails qui comptent.</h2><p>Ces préférences affinent le score, sans exclure les autres modèles respectant vos places et votre budget.</p></div><h3>Énergie</h3><div class="mk-options-grid">${fuels.map(([k,l])=>choose('fuel',k,l,p.fuel===k)).join('')}</div><h3>Transmission</h3><div class="mk-options-grid">${gears.map(([k,l])=>choose('gear',k,l,p.gear===k)).join('')}</div>`
 }
 function resultCard(r,index){const v=r.v;return `<article class="mk-result-card ${index===0?'mk-best':''}"><div class="mk-result-photo">${ctx.photo(v)}<span>${index===0?'Première recommandation':'N° '+(index+1)}</span></div><div class="mk-result-body"><div class="mk-result-title"><div><span>${esc(v.brand)} · ${esc(v.category)}</span><h3>${esc(v.model)}</h3><strong>${esc(price(v))}</strong></div>${scoreMarkup(r)}</div><div class="mk-result-facts"><span>${esc(v.seats)} places</span><span>${esc(v.fuel||'À confirmer')}</span><span>${esc(v.transmission||'À confirmer')}</span></div>${breakdown(r)}<p class="mk-criteria-ok">✓ ${esc(strictSummary(selected()).join(' · '))}</p><div class="mk-result-actions">${routeButton(ctx.mode,'vehicle',v.on_request?'Voir la fiche et le devis ↗':'Voir la fiche et les dates ↗','primary grad',v.id)}</div></div></article>`}
 function resultPage(){
  const p=selected(),list=results(),top=list.slice(0,3),cheapest=cheapestForSeats(ctx.rows,p);
  return `<div class="mk-result-head"><div class="mk-stage-head"><span>VOS RÉSULTATS</span><h2 tabindex="-1">${list.length?'Votre sélection personnalisée.':'Aucun modèle correspondant.'}</h2><p>${list.length?list.length+' modèle(s) respectent vos critères stricts. Les préférences déterminent leur ordre.':'Vos contraintes de places et de tarif sont conservées. Modifiez-les uniquement si vous le souhaitez.'}</p></div><div class="mk-result-tools"><button class="ghost" data-m-action="step" data-value="3">Modifier mes préférences</button>${list.length>1?`<button class="ghost" data-m-action="compare" aria-pressed="${state.compare}">${state.compare?'Masquer le comparatif':'Comparer les '+top.length+' premiers'}</button>`:''}</div></div><div class="mk-summary-pills">${[...strictSummary(p),...prefSummary(p)].map(t=>`<span>${esc(t)}</span>`).join('')}</div>${list.length?`${state.compare?`<div class="mk-comparison"><h3>Comparatif des recommandations</h3><div class="mk-compare-scroll" tabindex="0" aria-label="Comparatif des meilleurs véhicules"><table><thead><tr><th>Critère</th>${top.map(r=>`<th scope="col">${ctx.photo(r.v)}<span>${esc(full(r.v))}</span></th>`).join('')}</tr></thead><tbody>${[['Compatibilité',r=>r.score===null?'Non pondérée':r.score+' %'],['Tarif',r=>price(r.v)],['Catégorie',r=>r.v.category],['Places',r=>r.v.seats],['Énergie',r=>r.v.fuel],['Transmission',r=>r.v.transmission]].map(([label,fn])=>`<tr><th scope="row">${label}</th>${top.map(r=>`<td>${esc(fn(r)||'À confirmer')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`:''}<div class="mk-results">${list.slice(0,state.shown).map(resultCard).join('')}</div>${list.length>state.shown?`<button class="ghost mk-more" data-m-action="more">Afficher plus de modèles · ${list.length-state.shown} restants ↓</button>`:''}`:`<div class="mk-no-results"><span class="mk-no-icon">↻</span><h3>On ajuste ensemble ?</h3><p>${cheapest?`Le tarif journalier connu le plus bas pour au moins ${p.seats} places est ${esc(money(cheapest.daily_rate_cents))}, pour ${esc(full(cheapest))}. Aucun résultat n’a été ajouté au-delà de votre budget.`:'Aucun véhicule avec ce nombre de places et un tarif connu n’est présent dans cette sélection.'}</p><div><button class="primary grad" data-m-action="step" data-value="2">Modifier mon budget</button><button class="ghost" data-m-action="step" data-value="1">Modifier les places</button></div></div>`}<details class="mk-method"><summary>Comment le score Match est-il calculé ?</summary><p>Le nombre de places et le plafond journalier sont des critères obligatoires. Le style est rapproché des catégories déclarées (poids 60), l’énergie (25) et la transmission (15) sont comparées aux champs du catalogue. Seules les préférences renseignées entrent dans la moyenne. Les valeurs techniques absentes ne sont pas inventées ; elles ne donnent pas de points pour le critère choisi. En cas d’égalité, le tarif connu le plus bas passe en premier. Il ne s’agit pas d’une note de qualité ni d’un résultat d’IA générative.</p><p>Les tarifs, options et disponibilités sont confirmés dans le parcours de réservation habituel. Aucun paiement à cette étape.</p></details>`
 }
 function contents(){return toolbar()+(state.step>=4?resultPage():`<div class="mk-workspace"><div class="mk-question"><div class="mk-question-inner" data-m-stage>${stage()}</div><div class="mk-controls"><button type="button" class="ghost" data-m-action="back" ${state.step===0?'disabled':''}>← Retour</button><span>${state.step+1} sur 4</span><button type="button" class="primary grad" data-m-action="next">${state.step===3?'Voir mes résultats ↗':'Continuer →'}</button></div></div><aside class="mk-live" aria-label="Aperçu de vos critères" data-m-live>${preview()}</aside></div>`)}
 function page(rows,{photo,mode='guest'}={}){ctx={rows:Array.isArray(rows)?rows:[],photo:photo||(()=>''),mode};instances.set(id,controller);return `<section class="match-ui" data-match-instance="${id}" data-step="${state.step}" aria-label="Configurateur iDrive Match">${contents()}</section>`}
 function update(mount,focusKey,announce=false){
  mount.dataset.step=String(state.step);mount.innerHTML=contents();
  if(focusKey){const el=[...mount.querySelectorAll('[data-m-action="choose"]')].find(x=>x.dataset.key===focusKey.key&&x.dataset.value===focusKey.value);el?.focus({preventScroll:true})}
  else if(announce){const title=mount.querySelector('h2');title?.focus({preventScroll:true});if(root.innerHeight&&mount.getBoundingClientRect().top<-10)mount.scrollIntoView({block:'start',behavior:'instant'})}
 }
 function act(mount,t){
  const a=t.dataset.mAction,p=selected();if(t.disabled)return;
  if(a==='reset'){reset();update(mount,null,true);return}
  if(a==='choose'){
   const k=t.dataset.key,val=t.dataset.value;if(!['style','seats','budget','fuel','gear'].includes(k))return;
   state[k]=['seats','budget'].includes(k)?Number(val):val;Object.assign(state,clean(state));budgetInvalid=false;state.shown=3;state.compare=false;update(mount,{key:k,value:val});return;
  }
  if(a==='next'){if(budgetInvalid)return;state.step=Math.min(4,state.step+1);state.shown=3;state.compare=false;update(mount,null,true);return}
  if(a==='back'){state.step=Math.max(0,state.step-1);budgetInvalid=false;update(mount,null,true);return}
  if(a==='step'){const next=Number(t.dataset.value);if(!Number.isInteger(next)||next<0||next>state.step)return;state.step=next;budgetInvalid=false;update(mount,null,true);return}
  if(a==='compare'){state.compare=!state.compare;update(mount);mount.querySelector('[data-m-action="compare"]')?.focus({preventScroll:true});if(state.compare)mount.querySelector('.mk-comparison')?.scrollIntoView({block:'nearest',behavior:root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return}
  if(a==='more'){state.shown+=3;const old=mount.querySelectorAll('.mk-result-card').length;update(mount);mount.querySelectorAll('.mk-result-card')[old]?.scrollIntoView({block:'nearest',behavior:root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return}
 }
 function budget(mount,input){
  const raw=input.value.trim(),n=Number(raw),error=mount.querySelector('[data-m-budget-error]'),next=mount.querySelector('[data-m-action="next"]');
  budgetInvalid=(!raw&&input.validity.badInput)||(!!raw&&(!Number.isSafeInteger(n)||n<1||n>100000));
  input.setAttribute('aria-invalid',String(budgetInvalid));error.hidden=!budgetInvalid;next.disabled=budgetInvalid;
  if(budgetInvalid)return;
  state.budget=raw?n:0;state.shown=3;state.compare=false;
  mount.querySelectorAll('[data-key="budget"]').forEach(b=>{const on=Number(b.dataset.value)===state.budget;b.setAttribute('aria-pressed',String(on));b.querySelector('i').textContent=on?'✓':'+'});
  mount.querySelector('[data-m-live]').innerHTML=preview()
 }
 const controller={page,reset,act,budget};return controller;
}
if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{const t=e.target.closest?.('[data-m-action]');if(!t)return;const m=t.closest('[data-match-instance]');if(m)instances.get(m.dataset.matchInstance)?.act(m,t)});
 document.addEventListener('input',e=>{if(!e.target.matches?.('[data-m-budget]'))return;const m=e.target.closest('[data-match-instance]');if(m)instances.get(m.dataset.matchInstance)?.budget(m,e.target)});
}
return {clean,eligible,profileScore,rank,cheapestForSeats,fresh,styles,teaser,create};
});
