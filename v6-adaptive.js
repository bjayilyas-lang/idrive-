/* Ambient palette only; never alters actual vehicle photographs or the user's light/dark setting. */
(function(root){'use strict';if(!root.document||!root.DriveV6Core)return;
 const C=root.DriveV6Core,doc=document.documentElement,key='idrive-v6-appearance';
 let prefs={theme:'auto',motion:true},accent='';
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved&&C.themes.includes(saved.theme)&&typeof saved.motion==='boolean')prefs=saved}catch{}
 const hour=()=>Number(new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'numeric',hourCycle:'h23'}).format(new Date()));
 const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
 function paint(){doc.dataset.v6Ambient=C.ambient(prefs.theme,hour());doc.dataset.v6Motion=prefs.motion&&!reduced()?'on':'off';if(accent&&prefs.theme==='auto')doc.style.setProperty('--v6-vehicle',accent);else doc.style.removeProperty('--v6-vehicle')}
 function set(theme,motion){if(!C.themes.includes(theme)||typeof motion!=='boolean')return;prefs={theme,motion};try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}paint()}
 function vehicle(v){const c=String(v?.color||root.DriveFleet?.find(x=>v&&(x.id===v.id||x.dbId===v.id))?.color||'');accent=/^#[0-9a-f]{6}$/i.test(c)?c:'';paint()}
 function route(){accent='';paint()}
 root.addEventListener('hashchange',route);root.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',paint);
 setInterval(()=>{if(document.visibilityState==='visible')paint()},60000);paint();
 root.DriveV6Adaptive={get:()=>({...prefs,effective:doc.dataset.v6Ambient,motionEffective:doc.dataset.v6Motion==='on'}),set,vehicle,route,paint};
})(globalThis);
