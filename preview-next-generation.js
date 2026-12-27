/* One isolated workspace for six modules, with explicit role switching.
   Session data is intentionally discarded when reloading. */
(function(){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day},base=today(),day=n=>DriveNext.shift(base,n);
const vehicles=DriveExperience.reference(DriveFleet,true),cars=vehicles.filter(v=>!v.on_request),pick=q=>cars.find(v=>v.model.includes(q))||cars[0];
const uid='ng-preview-client',client={id:uid,name:'Alexandre Démo',email:'client-next@example.invalid',role:'client'},admin={id:'ng-preview-admin',name:'Administration Démo',email:'admin-next@example.invalid',role:'admin'};
let me=client,callback=()=>{},favorites=[],reservations=[],expenses=[];
function add(q,start,end,status='confirmed',owner=uid){
 const v=pick(q),id='NG-'+String(reservations.length+1).padStart(3,'0');
 reservations.push({id,vehicle_id:v.id,vehicle:v,customer_id:owner,customer:{display_name:owner===uid?'Alexandre Démo':'Client fictif'},start_date:day(start),end_date:day(end),status,daily_rate_cents:v.daily_rate_cents,option_daily_cents:0,total_cents:v.daily_rate_cents*(end-start),options:[],created_at:day(start-3)+'T10:00:00Z'});
}
add('RS3',0,3);add('M4',5,9);add('RS6',11,14,'pending');add('Polo',-12,-9);
for(const [i,q] of ['RS6','M4','Huracán','RS3','Polo','Golf','A 45','Range Rover','RS Q8','M3','Cupra','Clio'].entries()){
 for(let j=0;j<3+(i%3);j++){const start=-7-j*12-(i%4);add(q,start,start+3+(i%2),'confirmed','other-'+i)}
 const v=pick(q);expenses.push({id:'ng-expense-'+i,vehicle_id:v.id,incurred_on:day(-2-i*2),amount_cents:(45+i*29)*100,category:'maintenance',description:'Charge fictive de préparation'});
}
const demo=DriveNextDemo.create({me:()=>me,vehicles:()=>vehicles,reservations:()=>reservations,today}),requestIds=new Map();
const own=()=>reservations.filter(r=>r.customer_id===me?.id),check=()=>{if(!me)throw Error('Aperçu déconnecté')};
async function estimate(p){check();if(me.role!=='client')throw Error('Client requis');const v=cars.find(v=>v.id===p.vehicleId);if(!v||!(await demo.api.availability(p.start,p.end,v.city)).includes(v.id))throw Error('Véhicule indisponible (simulation)');const rate=demo.rate(v,p.start,p.end),q=DriveBackend.estimate({...v,daily_rate_cents:rate},p.start,p.end,p.options,DriveCore);if(!q)throw Error('Période invalide');return {...q,dailyRate:rate,optionDaily:q.extras/q.days}}
const api={...demo.api,preview:true,stripeTestEnabled:false,identity:async()=>me,onAuthChange(fn){callback=fn},data:async()=>{check();return clone({vehicles,reservations:me.role==='admin'?reservations:own(),favorites:me.role==='client'?favorites:[]})},manualQuotes:async()=>[],testPayments:async()=>[],fleetOperations:async()=>{check();if(me.role!=='admin')throw Error('Accès refusé');return clone({maintenance:[],expenses})},businessOperations:async()=>({entries:[],invoices:[],goals:[]}),reservationEvents:async()=>[],quote:estimate,
 reserveQuoted:async p=>{check();if(requestIds.has(p.requestId))return clone(requestIds.get(p.requestId));const q=await estimate(p);if(p.quote?.total!==q.total||p.quote?.dailyRate!==q.dailyRate)throw Error('Devis modifié');const v=cars.find(v=>v.id===p.vehicleId),r={id:'NG-'+String(reservations.length+1).padStart(3,'0'),customer_id:uid,vehicle_id:v.id,vehicle:v,start_date:p.start,end_date:p.end,daily_rate_cents:q.dailyRate,option_daily_cents:q.optionDaily,total_cents:q.total,status:'pending',options:p.options,created_at:new Date().toISOString()};reservations.push(r);requestIds.set(p.requestId,r);return clone(r)},
 setFavorite:async(id,enabled)=>{check();favorites=enabled?[...new Set([...favorites,id])]:favorites.filter(x=>x!==id)},review:async(id,status)=>{const r=reservations.find(r=>r.id===id);if(!r||!me||me.role!=='admin'&&!(r.customer_id===uid&&r.status==='pending'&&status==='cancelled'))throw Error('Accès non autorisé');r.status=status},signOut:async()=>{me=null;callback('SIGNED_OUT',false)},signIn:async()=>{throw Error('Choisissez le rôle de démonstration en haut de page.')}
};
const adminRoutes=DriveNext.adminRoutes,initial=(location.hash||'').slice(1);if(adminRoutes.includes(initial))me=admin;else if(!initial||initial==='login')history.replaceState(null,'','#innovation');
const bc=document.getElementById('ngPreviewClient'),ba=document.getElementById('ngPreviewAdmin');
function paint(){bc.setAttribute('aria-pressed',String(me?.role==='client'));ba.setAttribute('aria-pressed',String(me?.role==='admin'))}
function role(m,r){if(me?.role===m.role){location.hash='#'+r;return}me=m;history.replaceState(null,'','#'+r);paint();callback('SIGNED_IN',true);window.scrollTo(0,0)}
bc.onclick=()=>role(client,'innovation');ba.onclick=()=>role(admin,'intelligence');paint();
startConnectedIDrive(api);
})();
