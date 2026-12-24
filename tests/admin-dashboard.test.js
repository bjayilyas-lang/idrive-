const test=require('node:test');
const assert=require('node:assert/strict');
const dashboard=require('../admin-dashboard.js'), media=require('../vehicle-media.js'), showroom=require('../car-showroom.js');
const today='2026-12-24';
const v=(id,city='Rennes',extra={})=>({id,brand:'Audi',model:'RS3',city,category:'Sport',fuel:'Essence',transmission:'Automatique',seats:5,is_active:true,daily_rate_cents:18500,image_url:'https://example.test/rs3.webp',...extra});
const r=(id,vehicle_id,status,extra={})=>({id,vehicle_id,status,start_date:'2026-12-24',end_date:'2026-12-25',created_at:'2026-12-24T11:00:00Z',total_cents:18500,customer:{display_name:'Client'},...extra});
test('admin indicators use loaded data: distinct occupied units, exclusive end, disabled and on-request excluded',()=>{
 const data={vehicles:[v('a'),v('b','Paris'),v('c','Paris',{on_request:true}),v('d','Lyon',{is_active:false}),v('e')],reservations:[r('r1','a','pending'),r('r2','a','confirmed'),r('r3','b','confirmed',{end_date:today,start_date:'2026-12-23'}),r('r4','e','cancelled'),r('r5','d','confirmed'),r('r6','c','pending')]};
 const m=dashboard.metrics(data,today,7);
 assert.deepEqual([m.active,m.bookable,m.available,m.occupied,m.onRequest],[4,3,2,1,1]);
 assert.deepEqual(m.counts,{pending:2,confirmed:3,cancelled:1});
 assert.equal(m.total,55500);
 assert.deepEqual(m.locations,[['Paris',2],['Rennes',2]]);
 assert.equal(m.activity.at(-1)[1],6);
 assert.equal(m.activity.length,7);
 assert.equal(dashboard.metrics(data,today,14).activity.length,14);
 assert.equal(dashboard.metrics(data,today,123).activity.length,7);
 assert.deepEqual(dashboard.fleetState(data.vehicles[1],data,today),['Disponible aujourd’hui','confirmed']);
});
test('activity uses Paris civil date, not UTC; empty results are genuinely zero',()=>{
 assert.equal(dashboard.dateKey('2026-12-23T23:30:00Z'),'2026-12-24');
 const m=dashboard.metrics({vehicles:[],reservations:[]},today,30);
 assert.equal(m.total,0); assert.equal(m.available,0);
 assert.equal(m.activity.length,30);assert.ok(m.activity.every(([,n])=>n===0));
 const x=dashboard.metrics({vehicles:[],reservations:[r('old','a','pending',{created_at:'2026-12-17T22:59:00Z'}),r('new','a','pending',{created_at:'2026-12-17T23:59:00Z'})]},today,7);
 assert.equal(x.activity.reduce((n,[,c])=>n+c,0),1);
});
test('overview has escaped connected data and shows actual photos and hides unfaithful 3D mockup',()=>{
 const vehicles=[v('x','<svg onload=alert(1)>',{brand:'<script>bad</script>',image_url:'javascript:alert(1)'})],data={vehicles,reservations:[r('r1','x','confirmed',{customer:{display_name:'<img onerror=alert(1)>'}})]};
 const opts={today,period:7,vehicleId:'x',photo:media.photo,credit:media.credit};
 const photo=dashboard.overview(data,opts),model=dashboard.overview(data,{...opts,mode:'3d'});
 assert.match(photo,/Photo réelle/);assert.match(photo,/Photo indisponible/);assert.match(photo,/Montant confirmé/);assert.match(photo,/hors paiements/);assert.match(photo,/&lt;script&gt;bad/);
 assert.doesNotMatch(photo,/<script>|<svg onload|<img onerror|javascript:alert/);
 assert.match(model,/Photo réelle/);assert.doesNotMatch(model,/Maquette interactive générique|studio3dHost|Vue 3D prototype/);
 const empty=dashboard.overview({vehicles:[],reservations:[]},opts);assert.match(empty,/Aucune réservation pour le moment/);assert.match(empty,/Aucun véhicule enregistré/);
 const shell=dashboard.shell('ok',{route:'admin',name:'<script>',notice:'<img>'});assert.match(shell,/aria-current="page"/);assert.match(shell,/&lt;script&gt;/);assert.match(shell,/&lt;img&gt;/);
});
test('3D mesh uses native geometry, finite vertices, separate door transforms and cutaway',()=>{
 const state=showroom.defaultState(),closed=showroom.mesh(state,'#1144aa');
 assert.ok(closed instanceof Float32Array);assert.ok(closed.length>10000);assert.equal(closed.length%30,0);assert.ok(closed.every(Number.isFinite));
 const door=showroom.mesh({...state,doors:[true,false,false,false]},'#1144aa');
 assert.equal(closed.length,door.length);assert.notDeepEqual(closed,door);
 const interior=showroom.mesh({...state,interior:true},'#1144aa');assert.ok(interior.length<closed.length);
 const lamps=showroom.mesh({...state,lights:true},'#1144aa');assert.notDeepEqual(lamps,closed);
 assert.notDeepEqual(showroom.mesh(state,'#ff1111'),closed);
 assert.deepEqual(showroom.color('javascript:alert(1)'),[.18,.40,.58]);
 const hinge=[.72,.87];assert.deepEqual(showroom.turn([.72,1.15,.87],hinge,1.1),[.72,1.15,.87]);assert.ok(showroom.turn([-.2,.8,.87],hinge,-1.13)[2]>.87);
 for(const aspect of [.6,1,2.4])assert.ok(showroom.camera(state,aspect).viewProjection.every(Number.isFinite));
});
test('3D actions rotate, zoom within bounds, open four doors, toggle lights/cutaway, reset',()=>{
 const initial=showroom.defaultState();
 let s=showroom.applyAction(initial,'all');assert.ok(s.doors.every(Boolean));assert.ok(initial.doors.every(x=>!x));
 s=showroom.applyAction(s,'all');assert.ok(s.doors.every(x=>!x));
 s=showroom.applyAction(s,'lights');assert.equal(s.lights,true);
 s=showroom.applyAction(s,'interior');assert.equal(s.interior,true);assert.ok(s.pitch>initial.pitch);
 s=showroom.applyAction(s,'left');assert.notEqual(s.yaw,initial.yaw);
 for(let i=0;i<30;i++)s=showroom.applyAction(s,'plus');
 assert.equal(s.distance,4.2);
 for(let i=0;i<30;i++)s=showroom.applyAction(s,'minus');
 assert.equal(s.distance,12);
 assert.deepEqual(showroom.applyAction(s,'reset'),initial);
});
test('software 3D renderer draws actual perspective geometry with visible colour and depth, including articulations',()=>{
 const width=240,height=144,state=showroom.defaultState();
 const frame=s=>showroom.softwareFrame(showroom.mesh(s,'#155ab5'),showroom.camera(s,width/height),width,height);
 const closed=frame(state);
 assert.equal(closed.length,width*height*4);
 let nonTransparent=0,painted=0;
 for(let i=0;i<closed.length;i+=4){if(closed[i+3])nonTransparent++;if(closed[i+2]>closed[i]+35&&closed[i+2]>closed[i+1]+25)painted++}
 assert.ok(nonTransparent>width*height*.2);
 assert.ok(painted>100,'blue painted body must be visible');
 assert.notDeepEqual(frame({...state,doors:[true,true,true,true]}),closed);
 assert.notDeepEqual(frame({...state,interior:true,pitch:.8}),closed);
 assert.notDeepEqual(frame({...state,lights:true}),closed);
 assert.notDeepEqual(frame({...state,yaw:state.yaw+Math.PI}),closed);
 const close=frame({...state,distance:4.2,pitch:.12});
 assert.ok(close.some((x,i)=>i%4===3&&x===255),'near plane clipping works at maximum zoom');
});
test('2D fallback paints into its own canvas, reuses buffer, and can resize',()=>{
 let images=0,puts=0,painted=0;
 const canvas={clientWidth:190,clientHeight:120,width:0,height:0,getContext(mode){assert.equal(mode,'2d');return {createImageData(w,h){images++;return {data:new Uint8ClampedArray(w*h*4)}},putImageData(frame,x,y){puts++;assert.equal(x,0);assert.equal(y,0);painted=frame.data.reduce((n,x,i)=>n+(i%4===3&&x===255?1:0),0)}}}};
 const engine=showroom.softwareRenderer(canvas);const s=showroom.defaultState();
 engine.draw(s,'#5b87ae');engine.draw({...s,lights:true},'#5b87ae');
 assert.equal(puts,2);assert.equal(images,1);assert.ok(painted>100);
 canvas.clientWidth=230;engine.draw(s,'#5b87ae');assert.equal(images,2);engine.destroy();
});
test('admin uses the public showroom theme loaded after base styles',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),theme=fs.readFileSync(path.join(__dirname,'../theme.css'),'utf8');
 assert.ok(html.indexOf('href="styles.css"')<html.indexOf('href="theme.css"'));
 assert.match(theme,/\.adminStudio\{\s*--studio-bg:#f3f4f7;--studio-side:#0d1324;--studio-card:#fff/);
 assert.match(theme,/\.adminStudio \.studio-primary\{background:#d44315/);
 assert.match(theme,/\.showHero\{/);
});
