/* Original generic 3D study model. It is not a manufacturer CAD asset.
   Native WebGL; no remote models, textures, SDK or tracking. */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveShowroom=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)), vec=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
  const color=v=>/^#[\da-f]{6}$/i.test(v||'')?[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255):[.18,.40,.58];
  const steel=[.55,.61,.67],rim=[.31,.37,.42],rubber=[.037,.044,.052],trim=[.075,.09,.10],glass=[.085,.15,.19],inside=[.13,.14,.16],leather=[.22,.25,.29],red=[.84,.045,.08];
  const defaultState=()=>({yaw:.83,pitch:.32,distance:7.3,doors:[false,false,false,false],interior:false,lights:false});
  function turn(p,hinge,angle){const x=p[0]-hinge[0],z=p[2]-hinge[1];return [hinge[0]+x*Math.cos(angle)-z*Math.sin(angle),p[1],hinge[1]+x*Math.sin(angle)+z*Math.cos(angle)]}
  function mesh(state,paint){
    const vertices=[],body=color(paint).map(v=>Math.max(.065,v)),metal=body.map(v=>.12+v*.78),light=state.lights?[.82,1,1]:[.30,.42,.49];
    function triangle(a,b,c,shade,shine=.12){
      const n=norm(cross(vec(b,a),vec(c,a)));
      if(![...a,...b,...c,...n].every(Number.isFinite))throw Error('invalid mesh');
      for(const p of [a,b,c])vertices.push(...p,...n,...shade,shine);
    }
    function quad(a,b,c,d,shade,shine){triangle(a,b,c,shade,shine);triangle(a,c,d,shade,shine)}
    function box(x0,x1,y0,y1,z0,z1,shade,shine=.12,T=p=>p){
      const p=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]].map(T);
      for(const [a,b,c,d] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]])quad(p[a],p[b],p[c],p[d],shade,shine);
    }
    function loft(rings,shade,shine=.28){
      const points=rings.map(([x,w,low,mid,top,upper])=>[[x,low,-w*.86],[x,mid,-w],[x,top,-upper],[x,top,upper],[x,mid,w],[x,low,w*.86]]);
      for(let j=1;j<points.length;j++)for(let i=0;i<6;i++)quad(points[j-1][i],points[j-1][(i+1)%6],points[j][(i+1)%6],points[j][i],shade,shine);
      for(const ring of [points[0],points.at(-1)])for(let i=1;i<5;i++)triangle(ring[0],ring[i],ring[i+1],shade,shine);
    }
    function disc(x,y,z,r,depth,shade,shine=.1,segments=32){
      const center=[x,y,z],back=z+depth;
      for(let i=0;i<segments;i++){
        const a=i/segments*2*Math.PI,b=(i+1)/segments*2*Math.PI;
        const p=[x+r*Math.cos(a),y+r*Math.sin(a),z],q=[x+r*Math.cos(b),y+r*Math.sin(b),z],p2=[p[0],p[1],back],q2=[q[0],q[1],back];
        triangle(center,p,q,shade,shine);triangle([x,y,back],q2,p2,shade,shine);quad(p,q,q2,p2,shade,shine);
      }
    }
    // Chassis and sculpted nose/rear. The side openings remain empty below the roof.
    box(-2.12,2.13,.42,.59,-.76,.76,trim);
    for(const side of [-1,1]){
      const zz=side*.82;box(-1.28,.72,.56,.67,zz-.095,zz+.095,metal,.3);
    }
    loft([[-2.25,.68,.57,.89,.99,.48],[-2.04,.87,.55,1.02,1.15,.68],[-1.40,.89,.57,1.06,1.16,.71],[-1.23,.84,.59,1.07,1.15,.69]],body);
    loft([[.73,.85,.58,1.07,1.17,.71],[1.27,.91,.55,1.03,1.14,.73],[1.82,.88,.55,.98,1.06,.69],[2.18,.73,.60,.86,.96,.53],[2.25,.63,.63,.80,.91,.46]],body);
    // Cockpit: visible when doors or roof are opened.
    box(-1.24,.75,.60,.69,-.78,.78,inside);
    box(.48,.78,.70,1.14,-.69,.69,trim);
    box(-.98,.49,.69,.79,-.12,.12,inside);
    for(const z of [-.43,.43]){
      box(-.08,.40,.72,.89,z-.22,z+.22,leather,.04);
      box(-.18,-.02,.84,1.33,z-.22,z+.22,leather,.05);
      box(-.19,-.02,1.31,1.47,z-.12,z+.12,inside);
      box(-1.15,-.54,.70,.87,z-.25,z+.25,leather);
      box(-1.20,-1.03,.86,1.35,z-.23,z+.23,leather);
      box(-1.20,-1.05,1.32,1.44,z-.12,z+.12,inside);
    }
    // Steering wheel, screen, and centre console.
    for(let i=0;i<24;i++){const a=i/24*2*Math.PI,b=(i+1)/24*2*Math.PI;
      quad([.46,1.11+.17*Math.cos(a),-.43+.17*Math.sin(a)],[.46,1.11+.17*Math.cos(b),-.43+.17*Math.sin(b)],[.46,1.11+.135*Math.cos(b),-.43+.135*Math.sin(b)],[.46,1.11+.135*Math.cos(a),-.43+.135*Math.sin(a)],steel,.15)}
    box(.44,.49,1.08,1.14,-.57,-.29,inside);box(.32,.43,.98,1.13,-.11,.12,[.08,.24,.28]);box(-.12,.23,.79,.92,-.10,.10,trim);
    // Pillars and roof. The cutaway hides roof/glass only, not the seats.
    if(!state.interior){
      loft([[-.87,.56,1.62,1.72,1.78,.44],[-.60,.62,1.68,1.82,1.86,.50],[.12,.61,1.68,1.81,1.86,.50],[.39,.53,1.62,1.73,1.78,.43]],metal,.45);
      quad([.75,1.17,-.70],[.75,1.17,.70],[.37,1.73,.53],[.37,1.73,-.53],glass,.53);
      quad([-1.26,1.15,.70],[-1.26,1.15,-.70],[-.86,1.73,-.55],[-.86,1.73,.55],glass,.47);
      for(const side of [-1,1])quad([-.28,1.15,side*.85],[-.20,1.15,side*.85],[-.19,1.75,side*.60],[-.28,1.75,side*.60],metal,.2);
    }
    // Separate hinged front and rear doors and their glass; local hinge coordinates.
    for(const side of [1,-1])for(let rear=0;rear<2;rear++){
      const index=(side===1?0:2)+rear,front=rear?-.29:.72,back=rear?-1.22:-.24,hinge=[front,side*.87],angle=state.doors[index]?-side*(rear?1.05:1.13):0,T=p=>turn(p,hinge,angle);
      const outer=side*.88,inner=side*.79;
      const panel=[ [back,.66,outer],[front,.66,outer],[front,1.15,outer],[back,1.15,outer] ].map(T);
      quad(...panel,body,.42);quad(...[[back,.66,inner],[back,1.15,inner],[front,1.15,inner],[front,.66,inner]].map(T),inside,.1);
      for(const x of [front,back])quad(...[[x,.66,outer],[x,.66,inner],[x,1.15,inner],[x,1.15,outer]].map(T),metal,.3);
      quad(...[[back,1.15,inner],[front,1.15,inner],[front,1.15,outer],[back,1.15,outer]].map(T),trim);
      const topFront=rear?front+.01:.36,topBack=rear?-.86:back;
      if(!state.interior){
        quad(...[[back+.055,1.17,side*.86],[front-.055,1.17,side*.86],[topFront,1.70,side*.56],[topBack,1.70,side*.56]].map(T),glass,.42);
      }
      box(back+.12,back+.29,1.055,1.10,outer-.023,outer+.023,steel,.4,T);
      if(!rear)box(front-.16,front-.02,1.19,1.29,side*.94-.09,side*.94+.09,metal,.35,T);
    }
    // Wheels, machined hubs, individual spokes. No manufacturer emblems.
    for(const x of [-1.43,1.43])for(const side of [-1,1]){
      const z=side*.89,outer=z+side*.12;
      disc(x,.46,z,.46,side*.18,rubber,.015,40);disc(x,.46,outer+side*.063,.31,side*.013,rim,.3,32);
      for(let i=0;i<10;i++){
        const a=i/10*2*Math.PI,delta=.055;
        const point=(r,t)=>[x+r*Math.cos(t),.46+r*Math.sin(t),outer+side*.079];
        quad(point(.075,a-delta),point(.28,a-delta),point(.28,a+delta),point(.075,a+delta),steel,.4);
      }
      disc(x,.46,outer+side*.081,.095,side*.018,trim,.3,20);
    }
    // Sculpted light strips and grille.
    for(const side of [-1,1]){
      const z=side*.43;
      quad([2.257,.87,z-.18],[2.257,.87,z+.18],[2.275,.80,z+.17],[2.275,.80,z-.17],light,state.lights?1:.45);
      quad([-2.259,.91,z-.18],[-2.259,.91,z+.18],[-2.268,.81,z+.17],[-2.268,.81,z-.17],state.lights?[1,.13,.16]:red,state.lights?.95:.2);
    }
    box(2.19,2.27,.63,.79,-.42,.42,trim,.1);
    for(let i=0;i<5;i++)box(2.265,2.275,.645+i*.024,.655+i*.024,-.40,.40,steel,.15);
    box(-2.27,-2.20,.62,.75,-.30,.30,trim);
    // A restrained ground plane and grid for visual depth.
    box(-4,4,-.055,-.05,-3.5,3.5,[.027,.049,.059],.01);
    for(let i=-3;i<=3;i++){box(-3.8,3.8,-.049,-.048,i-.008,i+.008,[.058,.09,.10],0);box(i-.008,i+.008,-.049,-.048,-3.4,3.4,[.058,.09,.10],0)}
    return new Float32Array(vertices);
  }
  function multiply(a,b){const out=new Float32Array(16);for(let column=0;column<4;column++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)out[column*4+row]+=a[k*4+row]*b[column*4+k];return out}
  function camera(state,aspect){
    const target=[0,.91,0],cp=Math.cos(state.pitch),eye=[target[0]+state.distance*cp*Math.sin(state.yaw),target[1]+state.distance*Math.sin(state.pitch),target[2]+state.distance*cp*Math.cos(state.yaw)];
    const z=norm(vec(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
    const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
    const f=1/Math.tan(Math.PI/8),near=.1,far=60,projection=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
    return {viewProjection:multiply(projection,view),eye};
  }
  function shader(gl,kind,source){
    const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('3D shader unavailable')}return s;
  }
  function renderer(canvas){
    const gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:false});
    if(!gl)throw Error('WebGL unavailable');
    const vs=shader(gl,gl.VERTEX_SHADER,'attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;attribute float aShine;uniform mat4 uMatrix;varying vec3 vNormal;varying vec3 vPosition;varying vec3 vColor;varying float vShine;void main(){vNormal=aNormal;vPosition=aPosition;vColor=aColor;vShine=aShine;gl_Position=uMatrix*vec4(aPosition,1.0);}');
    const fs=shader(gl,gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 vNormal;varying vec3 vPosition;varying vec3 vColor;varying float vShine;uniform vec3 uEye;void main(){vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;vec3 L=normalize(vec3(0.35,1.0,0.6));vec3 L2=normalize(vec3(-0.7,0.35,-0.5));vec3 V=normalize(uEye-vPosition);float diff=max(dot(n,L),0.0);float rimLight=max(dot(n,L2),0.0);float spec=pow(max(dot(n,normalize(L+V)),0.0),24.0)*vShine;vec3 c=vColor*(0.40+0.60*diff+0.28*rimLight)+vec3(0.77,0.94,1.0)*spec*0.52;gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}');
    const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);throw Error('3D program unavailable')}
    const buf=gl.createBuffer();gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    for(const [name,size,offset] of [['aPosition',3,0],['aNormal',3,3],['aColor',3,6],['aShine',1,9]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,offset*4)}
    const matrix=gl.getUniformLocation(program,'uMatrix'),eye=gl.getUniformLocation(program,'uEye');
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
    return {draw(state,paint){
      const width=Math.max(1,Math.floor(canvas.clientWidth*Math.min(root.devicePixelRatio||1,2))),height=Math.max(1,Math.floor(canvas.clientHeight*Math.min(root.devicePixelRatio||1,2)));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
      gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const c=camera(state,width/height),vertices=mesh(state,paint);gl.uniformMatrix4fv(matrix,false,c.viewProjection);gl.uniform3fv(eye,c.eye);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,vertices.length/10);
    },destroy(){gl.deleteBuffer(buf);gl.deleteProgram(program)}};
  }
  // Software rasterizer for browsers with no usable WebGL context. It shares the
  // same model and perspective camera; a per-pixel depth buffer keeps doors,
  // glass and seats correctly occluded, including when the view is rotated.
  function clipVertex(p,m){
    const [x,y,z]=p;
    return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m[3]*x+m[7]*y+m[11]*z+m[15]];
  }
  function clipPoly(points,plane){
    const result=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],da=plane(a),db=plane(b);
      if(da>=0)result.push(a);
      if((da>=0)!==(db>=0)){const t=da/(da-db);result.push(a.map((x,k)=>x+(b[k]-x)*t))}
    }
    return result;
  }
  function rasterTriangle(a,b,c,rgb,width,height,pixels,depth){
    const edge=(u,v,x,y)=>(v[0]-u[0])*(y-u[1])-(v[1]-u[1])*(x-u[0]);
    const area=edge(a,b,c[0],c[1]);
    if(Math.abs(area)<1e-8||!Number.isFinite(area))return;
    const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    const inv=1/area;
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const w0=edge(b,c,x+.5,y+.5)*inv,w1=edge(c,a,x+.5,y+.5)*inv,w2=1-w0-w1;
      if(w0<-.00001||w1<-.00001||w2<-.00001)continue;
      const d=w0*a[2]+w1*b[2]+w2*c[2],i=y*width+x;
      if(d>depth[i]||!Number.isFinite(d))continue;
      depth[i]=d;const k=i*4;pixels[k]=rgb[0];pixels[k+1]=rgb[1];pixels[k+2]=rgb[2];pixels[k+3]=255;
    }
  }
  function softwareFrame(vertices,cam,width,height,pixels=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height)){
    pixels.fill(0);depth.fill(Infinity);
    const m=cam.viewProjection,eye=cam.eye,L=norm([.35,1,.6]),L2=norm([-.7,.35,-.5]),specColor=[.77,.94,1];
    // Clip against near/far and viewport planes before perspective division.
    const planes=[p=>p[3]+p[2],p=>p[3]-p[2],p=>p[3]+p[0],p=>p[3]-p[0],p=>p[3]+p[1],p=>p[3]-p[1]];
    const screen=p=>[(p[0]/p[3]+1)*.5*width,(1-p[1]/p[3])*.5*height,p[2]/p[3]];
    for(let i=0;i<vertices.length;i+=30){
      const a=Array.from(vertices.subarray(i,i+3)),b=Array.from(vertices.subarray(i+10,i+13)),c=Array.from(vertices.subarray(i+20,i+23));
      let n=Array.from(vertices.subarray(i+3,i+6));
      const center=a.map((x,k)=>(x+b[k]+c[k])/3),V=norm(vec(eye,center));
      if(dot(n,V)<0)n=n.map(x=>-x);
      const diffuse=Math.max(dot(n,L),0),rimLight=Math.max(dot(n,L2),0),half=norm(L.map((x,k)=>x+V[k]));
      const spec=Math.pow(Math.max(dot(n,half),0),24)*vertices[i+9]*.52;
      const rgb=Array.from(vertices.subarray(i+6,i+9),(x,k)=>Math.round(255*clamp(x*(.40+.60*diffuse+.28*rimLight)+specColor[k]*spec,0,1)));
      let points=[clipVertex(a,m),clipVertex(b,m),clipVertex(c,m)];
      for(const plane of planes){points=clipPoly(points,plane);if(points.length<3)break}
      if(points.length<3||points.some(p=>p[3]<=0))continue;
      const out=points.map(screen);
      for(let j=1;j<out.length-1;j++)rasterTriangle(out[0],out[j],out[j+1],rgb,width,height,pixels,depth);
    }
    return pixels;
  }
  function softwareRenderer(canvas){
    const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Canvas 2D unavailable');
    let image,depth;
    return {draw(state,paint){
      // Cap the software buffer for responsiveness on mobile/older devices.
      const cssWidth=Math.max(1,canvas.clientWidth),cssHeight=Math.max(1,canvas.clientHeight),scale=Math.min(root.devicePixelRatio||1,1.35,900/cssWidth,540/cssHeight);
      const width=Math.max(1,Math.round(cssWidth*scale)),height=Math.max(1,Math.round(cssHeight*scale));
      if(!image||canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;image=ctx.createImageData(width,height);depth=new Float32Array(width*height)}
      softwareFrame(mesh(state,paint),camera(state,width/height),width,height,image.data,depth);ctx.putImageData(image,0,0);
    },destroy(){image=null;depth=null}};
  }
  function applyAction(value,name){
    if(name==='reset')return defaultState();
    const s={...value,doors:[...value.doors]};
    if(name==='left')s.yaw-=.30;if(name==='right')s.yaw+=.30;
    if(name==='plus')s.distance=clamp(s.distance-.65,4.2,12);if(name==='minus')s.distance=clamp(s.distance+.65,4.2,12);
    if(name==='lights')s.lights=!s.lights;
    if(name==='all')s.doors.fill(!s.doors.every(Boolean));
    if(name==='interior'){s.interior=!s.interior;s.pitch=s.interior?.75:.32;s.distance=s.interior?6.6:7.3}
    return s;
  }
  const doorLabels=['Avant droite','Arrière droite','Avant gauche','Arrière gauche'];
  function mount(host,vehicle){
    if(!host)return ()=>{};
    host.innerHTML='<div class="studio-canvaswrap"><canvas tabindex="0" aria-label="Maquette 3D générique. Glissez pour tourner, flèches du clavier pour tourner, plus ou moins pour zoomer."></canvas><div class="studio-canvaslabel">Maquette 3D interactive</div></div><div class="studio-3dcontrols" role="group" aria-label="Commandes de la maquette"><button data-model="left" aria-label="Pivoter à gauche">←</button><button data-model="right" aria-label="Pivoter à droite">→</button><button data-model="minus" aria-label="Dézoomer">−</button><button data-model="plus" aria-label="Zoomer">+</button><button data-model="reset">Réinitialiser</button><button data-model="interior" aria-pressed="false">Habitacle</button><button data-model="lights" aria-pressed="false">Phares</button><button data-model="all" aria-pressed="false">Toutes les portes</button></div><div class="studio-doorcontrols" role="group" aria-label="Ouvrir ou fermer les portes">'+doorLabels.map((label,i)=>'<button data-door="'+i+'" aria-pressed="false">'+label+'</button>').join('')+'</div><p class="studio-caption" aria-live="polite" data-model-status>Glissez pour tourner la voiture.</p>';
    let canvas=host.querySelector('canvas');const status=host.querySelector('[data-model-status]');
    let engine;
    try{engine=renderer(canvas)}catch{
      // A canvas that already tried WebGL can refuse a second context type.
      const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;
      try{engine=softwareRenderer(canvas);host.querySelector('.studio-canvaslabel').textContent='Maquette 3D · rendu logiciel';status.textContent='Rendu 3D compatible sans WebGL. Glissez pour tourner la voiture.'}
      catch{host.innerHTML='<div class="studio-modelerror"><strong>La 3D n’est pas disponible sur cet appareil.</strong><p>Le navigateur ne permet pas de dessiner la maquette. La photo réelle reste accessible.</p></div>';return ()=>{}}
    }
    let s=defaultState(),drag=null,stopped=false,frame=0;
    const schedule=()=>{if(stopped||frame)return;frame=root.requestAnimationFrame(()=>{frame=0;if(!stopped){try{engine.draw(s,vehicle?.color)}catch{stopped=true;status.textContent='Impossible de dessiner la maquette. La photo réelle reste disponible.'}}})};
    function update(message){
      for(const b of host.querySelectorAll('[data-door]'))b.setAttribute('aria-pressed',String(s.doors[Number(b.dataset.door)]));
      for(const k of ['interior','lights','all'])host.querySelector('[data-model="'+k+'"]').setAttribute('aria-pressed',String(k==='all'?s.doors.every(Boolean):s[k]));
      if(message)status.textContent=message;schedule();
    }
    function action(name){
      s=applyAction(s,name);
      update(name==='reset'?'Vue réinitialisée.':name==='interior'?(s.interior?'Toit et vitrages retirés pour voir l’habitacle.':'Vue extérieure.'):null);
    }
    const onClick=e=>{const b=e.target.closest('button[data-model],button[data-door]');if(!b)return;if(b.dataset.door!=null){const i=Number(b.dataset.door);if(i>=0&&i<4){s.doors[i]=!s.doors[i];update('Porte '+doorLabels[i].toLowerCase()+(s.doors[i]?' ouverte.':' fermée.'))}}else action(b.dataset.model)};
    const down=e=>{if(e.button!==0&&e.pointerType==='mouse')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)};
    const move=e=>{if(!drag||e.pointerId!==drag.id)return;s.yaw-=(e.clientX-drag.x)*.012;s.pitch=clamp(s.pitch+(e.clientY-drag.y)*.009,.12,1.28);drag={id:e.pointerId,x:e.clientX,y:e.clientY};schedule()};
    const up=e=>{if(drag?.id===e.pointerId)drag=null};
    const keys=e=>{const actions={ArrowLeft:'left',ArrowRight:'right','+':'plus','=':'plus','-':'minus'};if(actions[e.key]){e.preventDefault();action(actions[e.key])}else if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();s.pitch=clamp(s.pitch+(e.key==='ArrowUp'?.12:-.12),.12,1.28);schedule()}};
    const wheel=e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();s.distance=clamp(s.distance+e.deltaY*.012,4.2,12);schedule()};
    const lost=e=>{e.preventDefault();status.textContent='Contexte 3D perdu. Revenez à la photo, puis relancez la 3D.'};
    host.addEventListener('click',onClick);canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('keydown',keys);canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('webglcontextlost',lost);
    const resize=root.ResizeObserver?new root.ResizeObserver(schedule):null;resize?.observe(canvas);root.addEventListener?.('resize',schedule);schedule();
    return ()=>{stopped=true;if(frame)root.cancelAnimationFrame(frame);resize?.disconnect();root.removeEventListener?.('resize',schedule);host.removeEventListener('click',onClick);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);canvas.removeEventListener('keydown',keys);canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('webglcontextlost',lost);engine.destroy()};
  }
  return {mount,mesh,camera,turn,defaultState,color,applyAction,softwareFrame,softwareRenderer};
});
