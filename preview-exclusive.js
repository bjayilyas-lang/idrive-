/* Fictional club data only; all mutations live in memory and disappear on reload. */
(function(root){
'use strict';
function demo(vehicles,getMe,today,admin=false){
 const clone=x=>JSON.parse(JSON.stringify(x)),stamp=n=>root.DriveCore.addDays(today,n)+'T10:00:00Z',pick=q=>vehicles.find(v=>v.is_active&&(v.brand+' '+v.model).includes(q)),uid='client-demo',profiles=[{id:uid,display_name:'Alexandre Démo',role:'client'},{id:'club-demo-2',display_name:'Camille Démo',role:'client'},{id:'club-demo-3',display_name:'Jordan Démo',role:'client'},{id:'club-demo-4',display_name:'Sacha Démo',role:'client'}];
 const points=[{id:'p1',customer_id:uid,delta:700,reason:'Exemple · Fidélité validée',created_at:stamp(-12)},{id:'p2',customer_id:uid,delta:550,reason:'Exemple · Bonus membre',created_at:stamp(-5)},{id:'p3',customer_id:'club-demo-2',delta:2800,reason:'Exemple · Points validés',created_at:stamp(-10)},{id:'p4',customer_id:'club-demo-3',delta:5600,reason:'Exemple · Points validés',created_at:stamp(-9)}];
 const make=(id,kind,title,description,min_tier,extra={})=>({id,kind,title,description,min_tier,vehicle_id:null,event_on:null,published:true,version:1,updated_at:stamp(-2),...extra});
 const rs6=pick('RS6'),huracan=pick('Huracán'),m4=pick('M4');const offers=[
  ...(rs6?[make('offer-rs6','vehicle','Audi RS6 · Private Selection','Découvrez le break haute performance de la sélection. Manifestez votre intérêt pour une proposition personnalisée.',1,{vehicle_id:rs6.id})]:[]),
  ...(huracan?[make('offer-lambo','vehicle','Lamborghini · Black Edition','Une expérience supercar hors du commun. Demande réservée au niveau Black Edition.',3,{vehicle_id:huracan.id})]:[]),
  make('offer-service','benefit','Accueil Signature','Demandez une préparation personnalisée pour votre prochaine location. Modalités à confirmer avec notre équipe.',0),
  make('offer-event','event','Private Drive · Côte bretonne','Exemple de rendez-vous entre passionnés. Une demande d’invitation ne confirme pas une place.',1,{event_on:root.DriveCore.addDays(today,21)}),
  ...(m4?[make('offer-m4','vehicle','BMW M4 · Atelier privé','Découvrez cette sélection réservée aux membres Platinum.',2,{vehicle_id:m4.id})]:[]),
  make('offer-draft','benefit','Exemple de publication privée','Ce brouillon n’est visible que dans la démonstration administrative.',0,{published:false})
 ];
 const requests=[{id:'req-demo-1',customer_id:uid,kind:'concierge',offer_id:null,title:'Week-end signature',details:'Exemple fictif : demande d’informations pour une livraison personnalisée.',status:'handled',reply:'Exemple de réponse : nous pourrons vous proposer des modalités adaptées.',created_at:stamp(-4),updated_at:stamp(-3)},{id:'req-demo-2',customer_id:'club-demo-2',kind:'event',offer_id:'offer-event',title:'Private Drive · Côte bretonne',details:'Exemple fictif : je souhaite obtenir les modalités du rendez-vous.',status:'pending',reply:'',created_at:stamp(-1),updated_at:stamp(-1)}];
 const check=(role)=>{const me=getMe();if(!me||me.role!==role)throw Object.assign(Error('Accès refusé'),{code:'42501'});return me},now=()=>new Date().toISOString();
 return {
  exclusiveData:async isAdmin=>{const me=check(isAdmin?'admin':'client');return clone(root.DriveExclusive.scope({points,offers,requests,profiles},me.id,isAdmin))},
  clubRecordPoints:async p=>{check('admin');const old=points.find(r=>r.id===p.id);if(old)return clone(old);if(!root.DriveExclusive.validatePoints(p)||!profiles.some(x=>x.id===p.customer_id)||root.DriveExclusive.points(points,p.customer_id)+p.delta<0||root.DriveExclusive.points(points,p.customer_id)+p.delta>1000000)throw Error('Points invalides');const r={...p,created_at:now()};points.push(r);return clone(r)},
  clubSaveOffer:async p=>{check('admin');if(!root.DriveExclusive.validateOffer(p)||p.published&&p.event_on&&p.event_on<today)throw Error('Sélection invalide');const old=offers.find(r=>r.id===p.id);if((old?.version??null)!==p.expected)throw Error('Version modifiée');const r={...p,version:(old?.version||0)+1,updated_at:now()};if(old)Object.assign(old,r);else offers.push(r);return clone(r)},
  clubCreateRequest:async p=>{const me=check('client');const old=requests.find(r=>r.id===p.id);if(old&&old.customer_id===me.id)return clone(old);if(!root.DriveExclusive.validateRequest(p)||requests.filter(r=>r.customer_id===me.id&&r.status==='pending').length>=10)throw Error('Demande invalide');const o=offers.find(r=>r.id===p.offer_id);if(p.offer_id&&(!root.DriveExclusive.available(o,vehicles,today)||root.DriveExclusive.rank(root.DriveExclusive.points(points,me.id)).idx<o.min_tier||requests.some(r=>r.customer_id===me.id&&r.offer_id===o.id&&r.status==='pending')))throw Error('Sélection indisponible');const r={...p,customer_id:me.id,kind:o?.kind||'concierge',title:o?.title||p.title,status:'pending',reply:'',created_at:now(),updated_at:now()};requests.push(r);return clone(r)},
  clubResolveRequest:async p=>{const me=getMe(),r=requests.find(x=>x.id===p.id);if(!me||!r||r.status!=='pending'||(me.role==='client'&&(r.customer_id!==me.id||p.status!=='withdrawn'))||(me.role==='admin'&&(!['handled','declined'].includes(p.status)||p.reply.trim().length<3)))throw Error('Action interdite');Object.assign(r,{status:p.status,reply:p.reply,updated_at:now()});return clone(r)}
 }
}
root.DriveExclusiveDemo={demo};
})(window);
