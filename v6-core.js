/* iDrive V6 — pure domain rules, shared by simulation and presentation. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.DriveV6Core=v})(globalThis,function(){
'use strict';
const kinds=['convoy','extension','upgrade','gift','viewing'],statuses=['requested','offered','accepted','completed','cancelled','declined'],slots=['morning','afternoon','evening'],themes=['auto','champagne','night','glacier'],occasions=['weekend','wedding','friends','business'],gifts=['discovery','signature','exception'];
const int=(n,a,b)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=a&&n<=b;
function date(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;const t=Date.parse(d+'T12:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===d?t:null}
function days(a,b){const x=date(a),y=date(b);return x===null||y===null?NaN:(y-x)/86400000}
function shift(d,n){const t=date(d);return t===null?'':new Date(t+n*86400000).toISOString().slice(0,10)}
function period(start,end,today,max=30){const n=days(start,end);return int(n,1,max)&&days(today,start)>=0&&days(today,end)<=365}
function bookable(v){return v&&v.is_active!==false&&!v.on_request&&int(Number(v.daily_rate_cents),100,1000000)}
function available(rows,id,start,end){return !(rows||[]).some(r=>r.vehicle_id===id&&['pending','confirmed'].includes(r.status)&&r.start_date<end&&r.end_date>start)}
function calendar(vehicles,reservations,start,length){if(date(start)===null||!int(length,1,14))return [];return vehicles.filter(bookable).flatMap(v=>Array.from({length},(_,i)=>{const day=shift(start,i);return {vehicle_id:v.id,day,available:available(reservations,v.id,day,shift(day,1))}}))}
function consecutive(cells,id,start,length,stay){if(!int(stay,1,14)||stay>length)return [];const map=new Map(cells.filter(c=>c.vehicle_id===id).map(c=>[c.day,c.available===true]));return Array.from({length:length-stay+1},(_,i)=>shift(start,i)).filter(d=>Array.from({length:stay},(_,j)=>map.get(shift(d,j))).every(Boolean))}
function meeting(value){if(typeof value!=='string'||value.length>400)return '';try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return '';if(u.hostname==='meet.google.com'&&/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(u.pathname)&&!u.search)return u.href;if((u.hostname==='zoom.us'||u.hostname==='www.zoom.us')&&/^\/j\/\d{9,11}$/.test(u.pathname)&&(!u.search||/^\?pwd=[A-Za-z0-9._~-]{1,100}$/.test(u.search)))return u.href;return ''}catch{return ''}}
function request(input,vehicles,reservations,today,owner){
 if(!input||!kinds.includes(input.kind)||typeof input.id!=='string'||!input.id||!Array.isArray(input.vehicle_ids))return null;
 const ids=input.vehicle_ids,vs=ids.map(id=>vehicles.find(v=>v.id===id));if(new Set(ids).size!==ids.length||vs.some(v=>!bookable(v)))return null;
 const k=input.kind,p={id:input.id,kind:k,vehicle_ids:ids,reservation_id:null,start_on:null,end_on:null,slot:null,variant:null,units:null};
 if(k==='convoy'){if(ids.length<2||ids.length>4||!period(input.start_on,input.end_on,today,30)||!occasions.includes(input.variant))return null;Object.assign(p,{start_on:input.start_on,end_on:input.end_on,variant:input.variant})}
 else if(k==='extension'||k==='upgrade'){const r=reservations.find(r=>r.id===input.reservation_id&&r.customer_id===owner&&r.status==='confirmed');if(!r||ids.length!==1||r.end_date<today)return null;
  if(k==='extension'){if(ids[0]!==r.vehicle_id||input.start_on!==r.end_date||!period(input.start_on,input.end_on,today,30))return null;Object.assign(p,{start_on:r.end_date,end_on:input.end_on})}
  else {if(ids[0]===r.vehicle_id||r.start_date<today||input.start_on!==r.start_date||input.end_on!==r.end_date||!period(r.start_date,r.end_date,today,365))return null;Object.assign(p,{start_on:r.start_date,end_on:r.end_date})}p.reservation_id=r.id}
 else if(k==='gift'){if(ids.length!==1||!gifts.includes(input.variant)||!int(input.units,1,3))return null;Object.assign(p,{variant:input.variant,units:input.units})}
 else if(k==='viewing'){if(ids.length!==1||!period(input.start_on,shift(input.start_on,1),today,1)||!slots.includes(input.slot))return null;Object.assign(p,{start_on:input.start_on,end_on:shift(input.start_on,1),slot:input.slot})}
 return p;
}
function estimate(p,vehicles,reservations,rate=(v)=>Number(v.daily_rate_cents)){const vs=p.vehicle_ids.map(id=>vehicles.find(v=>v.id===id)),n=days(p.start_on,p.end_on);if(vs.some(v=>!bookable(v)))return null;if(p.kind==='viewing')return 0;if(p.kind==='gift')return Number(vs[0].daily_rate_cents)*p.units;
 const prices=vs.reduce((s,v)=>s+rate(v,p.start_on,p.end_on)*n,0),r=reservations.find(r=>r.id===p.reservation_id);
 if(p.kind==='extension')return prices+n*Number(r?.option_daily_cents||0);
 if(p.kind==='upgrade')return prices-n*Number(r?.daily_rate_cents||0);
 return prices;
}
function canOffer(p,amount,url){if(!int(amount,p.kind==='upgrade'?-365000000:0,1500000000))return false;if(p.kind==='viewing')return amount===0&&!!meeting(url);return !url}
function requestAvailable(p,rows){return ['gift','viewing'].includes(p.kind)||p.vehicle_ids.every(id=>available(rows,id,p.start_on,p.end_on))}
function ambient(pref,hour){return themes.includes(pref)&&pref!=='auto'?pref:hour<6||hour>=20?'night':hour<10?'glacier':'champagne'}
return {kinds,statuses,slots,occasions,gifts,themes,int,date,days,shift,period,bookable,available,calendar,consecutive,meeting,request,estimate,canOffer,requestAvailable,ambient};
});
