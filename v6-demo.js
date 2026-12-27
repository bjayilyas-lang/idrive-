/* Isolated in-memory simulator, scoped to the current account and role. */
(function(root,factory){const x=factory(root);if(typeof module==='object'&&module.exports)module.exports=x;else root.DriveV6Demo=x})(globalThis,function(root){
'use strict';
function create({me,vehicles,reservations,today,rate,logic=root.DriveV6Core}){const C=logic,requests=[],watches=[];const clone=x=>JSON.parse(JSON.stringify(x)),assert=(c)=>{if(!c)throw Error('Action non autorisée ou indisponible')},admin=()=>me()?.role==='admin',client=()=>me()?.role==='client',own=r=>client()&&r?.customer_id===me().id;
 const ready=r=>C.requestAvailable(r,reservations())&&(r.kind==='gift'||r.start_on>=today())&&r.vehicle_ids.every(id=>vehicles().some(v=>v.id===id&&C.bookable(v)))&&(!r.reservation_id||reservations().some(x=>x.id===r.reservation_id&&x.status==='confirmed'));
 const api={
 async v6Radar(start,length){assert(me()&&C.int(length,1,14)&&C.period(start,C.shift(start,length),today(),14));return clone(C.calendar(vehicles(),reservations(),start,length))},
 async v6Watches(){assert(client());return clone(watches.filter(w=>own(w)).map(w=>({...w,available:w.end_on>today()&&w.start_on>=today()&&C.available(reservations(),w.vehicle_id,w.start_on,w.end_on)&&vehicles().some(v=>v.id===w.vehicle_id&&C.bookable(v))})))},
 async v6Watch(p){assert(client()&&vehicles().some(v=>v.id===p.vehicle_id&&C.bookable(v))&&C.period(p.start_on,p.end_on,today(),30));const found=watches.find(w=>own(w)&&w.vehicle_id===p.vehicle_id&&w.start_on===p.start_on&&w.end_on===p.end_on);if(found)return clone(found);assert(watches.filter(own).length<20);const w={...p,customer_id:me().id,created_at:new Date().toISOString()};watches.push(w);return clone(w)},
 async v6Unwatch(id){assert(client());const i=watches.findIndex(w=>w.id===id&&own(w));assert(i>=0);watches.splice(i,1)},
 async v6Requests(){assert(me());return clone(requests.filter(r=>admin()||own(r)))},
 async v6Create(p){assert(client());const norm=C.request(p,vehicles(),reservations(),today(),me().id);assert(norm&&C.requestAvailable(norm,reservations()));const existing=requests.find(r=>r.id===p.id);if(existing){assert(own(existing)&&Object.keys(norm).every(k=>JSON.stringify(existing[k])===JSON.stringify(norm[k])));return clone(existing)}assert(requests.filter(r=>own(r)&&['requested','offered','accepted'].includes(r.status)).length<30);
 const row={...norm,customer_id:me().id,customer:{display_name:me().name||me().display_name||'Client démo'},estimate_cents:C.estimate(norm,vehicles(),reservations(),rate),offer_cents:null,meeting_url:null,status:'requested',created_at:new Date().toISOString()};requests.push(row);return clone(row)},
 async v6Advance(p){const r=requests.find(x=>x.id===p.id);assert(r&&(admin()||own(r)));const d=p.action;
  if(d==='cancelled'&&['requested','offered','accepted'].includes(r.status))r.status=d;
  else if(d==='declined'&&admin()&&['requested','offered'].includes(r.status))r.status=d;
  else if(d==='offered'&&admin()&&r.status==='requested'){assert(C.canOffer(r,p.amount,p.meeting||'')&&ready(r));assert(r.kind!=='viewing'||!requests.some(x=>x.id!==r.id&&x.kind==='viewing'&&x.start_on===r.start_on&&x.slot===r.slot&&['offered','accepted'].includes(x.status)));r.offer_cents=p.amount;r.meeting_url=p.meeting||null;r.status=d}
  else if(d==='accepted'&&own(r)&&r.status==='offered'){assert(p.amount===r.offer_cents&&ready(r));r.status=d}
  else if(d==='completed'&&admin()&&r.status==='accepted')r.status=d;
  else assert(false);
  return clone(r)}
 };return {api,clear:()=>{requests.length=0;watches.length=0}}
}
return {create};
});
