/* Original Sportback-inspired design study, not a manufacturer model or a fleet vehicle.
   Native WebGL; no remote models, textures, SDK or tracking. */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveSignature=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)), vec=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
  const color=v=>/^#[\da-f]{6}$/i.test(v||'')?[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255):[.18,.40,.58];
  const steel=[.55,.61,.67],rim=[.31,.37,.42],rubber=[.037,.044,.052],trim=[.075,.09,.10],glass=[.085,.15,.19],inside=[.13,.14,.16],leather=[.22,.25,.29],red=[.84,.045,.08];
  const defaultState=()=>({yaw:.85,pitch:.20,distance:5.60,doors:[false,false,false,false],interior:false,lights:false});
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
    // Original four-door grand touring study. Low beltline, tapered fastback, curved shoulders.
    const dark=[.035,.040,.048], black=[.014,.016,.02], satin=[.28,.30,.34], cabin=[.13,.11,.095], warm=[.38,.29,.19];
    const paint2=body.map(x=>Math.min(1,x*1.14+.02)), paint3=body.map(x=>x*.72);
    function poly(points,shade,shine=.3,T=p=>p){const p=points.map(T);for(let i=1;i<p.length-1;i++)triangle(p[0],p[i],p[i+1],shade,shine)}
    function patch(rings,shade,shine=.6){
      for(let j=1;j<rings.length;j++)for(let i=1;i<rings[j].length;i++)quad(rings[j-1][i-1],rings[j][i-1],rings[j][i],rings[j-1][i],shade,shine)
    }
    function roundedCross(x,w,y,top){
      return [[x,y,-w*.82],[x,y+.065,-w*.97],[x,y+.22,-w],[x,top-.10,-w*.94],[x,top-.035,-w*.66],[x,top,0],[x,top-.035,w*.66],[x,top-.10,w*.94],[x,y+.22,w],[x,y+.065,w*.97],[x,y,w*.82]];
    }
    // Rocker sills, floor, aerodynamic front and rear with separated wheel arches.
    box(-2.27,2.25,.25,.37,-.73,.73,black);
    box(-1.38,1.35,.38,.53,-.90,.90,paint3,.6);
    const frontR=[[.73,.90,.48,1.02],[1.00,.94,.48,1.01],[1.25,.98,.48,.99],[1.56,1.0,.48,.96],[1.89,.96,.43,.90],[2.12,.88,.40,.82],[2.26,.78,.39,.73],[2.30,.67,.40,.68]];
    const rearR=[[-2.29,.74,.36,.83],[-2.24,.86,.37,.93],[-2.06,.96,.40,.99],[-1.80,.99,.43,1.01],[-1.45,.99,.48,1.03],[-1.15,.94,.48,1.04]];
    // Upper shells and shoulder surfaces; segmented side panels only above the wheel radius.
    for(const rings of [frontR,rearR]){
      patch(rings.map(([x,w,y,top])=>roundedCross(x,w,Math.max(y,.66),top).slice(3,8)),paint2,.8);
      for(const side of [-1,1]){
        const archX=rings===frontR?1.46:-1.48;
        for(let i=0;i<rings.length-1;i++){
          const [x0,w0,y0,t0]=rings[i],[x1,w1,y1,t1]=rings[i+1],steps=7;
          for(let j=0;j<steps;j++){
            const t=j/steps,u=(j+1)/steps,lerp=(a,b,k)=>a+(b-a)*k;
            const make=k=>{const x=lerp(x0,x1,k),w=lerp(w0,w1,k),top=lerp(t0,t1,k),low=lerp(y0,y1,k),d=Math.abs(x-archX),arch=d<.51?.45+Math.sqrt(.51*.51-d*d):low;return [[x,Math.min(top-.07,Math.max(low,arch)),side*w*.985],[x,top-.10,side*w*.94]]};
            const [a,b]=make(t),[c,d]=make(u);quad(a,c,d,b,body,.78);quad(a,[a[0],a[1]-.02,side*(Math.abs(a[2])-.09)],[c[0],c[1]-.02,side*(Math.abs(c[2])-.09)],c,dark,.08);
          }
        }
        // brushed rocker accent
        box(rings===frontR?1.98:-2.22,rings===frontR?2.22:-1.96,.37,.43,side*.77-.025,side*.77+.025,paint3,.5);
      }
    }
    // Sculpted end caps and full width black lower valances.
    for(const [x,w,y,top] of [frontR.at(-1),rearR[0]])poly(roundedCross(x,w,y,top),body,.6);
    box(2.07,2.29,.31,.52,-.72,.72,black,.15);box(-2.29,-2.05,.30,.49,-.78,.78,black,.12);
    // Cockpit floor, dashboard, contrast seats and centre tunnel.
    box(-1.30,.80,.52,.62,-.80,.80,dark);
    loft([[.49,.62,.65,.82,1.03,.59],[.74,.72,.65,.94,1.00,.62]],dark,.2);
    box(-1.08,.40,.62,.75,-.13,.13,black);
    for(const z of [-.40,.40]){
      loft([[-.17,.01,.68,.75,.80,.01],[.35,.01,.65,.75,.78,.01]],cabin,.12);
      box(-.12,.39,.65,.83,z-.21,z+.21,cabin,.1);
      box(-.24,-.07,.82,1.25,z-.22,z+.22,cabin,.12);
      box(-.23,-.09,1.22,1.36,z-.13,z+.13,warm,.16);
      box(-1.11,-.59,.65,.80,z-.23,z+.23,cabin,.1);
      box(-1.13,-.97,.80,1.26,z-.21,z+.21,cabin,.1);
      box(-1.11,-.99,1.23,1.35,z-.13,z+.13,warm,.1);
      box(-.11,.36,.82,.84,z-.19,z-.16,warm,.2);box(-.11,.36,.82,.84,z+.16,z+.19,warm,.2);
    }
    for(let i=0;i<36;i++){const a=i/36*2*Math.PI,b=(i+1)/36*2*Math.PI;
      quad([.45,1.02+.155*Math.cos(a),-.40+.155*Math.sin(a)],[.45,1.02+.155*Math.cos(b),-.40+.155*Math.sin(b)],[.45,1.02+.12*Math.cos(b),-.40+.12*Math.sin(b)],[.45,1.02+.12*Math.cos(a),-.40+.12*Math.sin(a)],black,.3)}
    box(.43,.48,.98,1.07,-.52,-.28,satin,.3);box(.35,.38,.91,1.07,-.10,.15,[.10,.28,.36],.45);
    box(.05,.18,.76,.80,-.08,.08,satin,.3);
    // Fastback roof and segmented windscreens, pillars. Cutaway exposes actual seats.
    if(!state.interior){
      const roof=[[-.99,.43,1.47],[-.81,.58,1.58],[-.48,.65,1.64],[-.08,.64,1.65],[.14,.59,1.61],[.30,.48,1.52]];
      patch(roof.map(([x,w,y])=>[[x,y-.08,-w],[x,y-.025,-w*.68],[x,y,0],[x,y-.025,w*.68],[x,y-.08,w]]),paint2,.9);
      patch([[[.80,1.045,-.82],[.80,1.075,0],[.80,1.045,.82]],[[.52,1.28,-.67],[.52,1.31,0],[.52,1.28,.67]],[[.30,1.44,-.48],[.30,1.52,0],[.30,1.44,.48]]],glass,.9);
      patch([[[-1.38,1.047,-.79],[-1.38,1.08,0],[-1.38,1.047,.79]],[[-1.14,1.30,-.60],[-1.14,1.33,0],[-1.14,1.30,.60]],[[-.99,1.39,-.43],[-.99,1.47,0],[-.99,1.39,.43]]],glass,.85);
      for(const side of [-1,1]){
        quad([.80,1.045,side*.82],[.72,1.04,side*.91],[.24,1.48,side*.55],[.30,1.52,side*.48],paint2,.70);
        quad([-1.38,1.04,side*.79],[-1.22,1.04,side*.91],[-.80,1.50,side*.58],[-.99,1.47,side*.43],paint2,.72);
        quad([-.35,1.02,side*.91],[-.27,1.02,side*.91],[-.26,1.58,side*.64],[-.35,1.58,side*.64],black,.35);
      }
    }
    // Four separately hinged sculpted door panels with glazing, dark reveals and handles.
    for(const side of [1,-1])for(let rear=0;rear<2;rear++){
      const index=(side===1?0:2)+rear,front=rear?-.34:.75,back=rear?-1.19:-.32,hinge=[front,side*.91],angle=-side*(rear?1.05:1.15)*(state.doorAngles?.[index]??Number(state.doors[index])),T=p=>turn(p,hinge,angle);
      const points=x=>[[x,.49,side*.86],[x,.60,side*.95],[x,.83,side*.965],[x,1.035,side*.903]].map(T);
      const a=points(back),b=points(front);for(let i=1;i<a.length;i++)quad(a[i-1],b[i-1],b[i],a[i],i===1?paint3:body,.78);
      quad(...[[back,.50,side*.78],[back,1.03,side*.82],[front,1.03,side*.82],[front,.50,side*.78]].map(T),cabin,.15);
      for(const x of [front,back])quad(...[[x,.49,side*.86],[x,.50,side*.78],[x,1.03,side*.82],[x,1.035,side*.903]].map(T),dark,.15);
      quad(...[[back,1.03,side*.82],[front,1.03,side*.82],[front,1.035,side*.903],[back,1.035,side*.903]].map(T),black,.3);
      if(!state.interior){
        const tf=rear?-.36:.24,tb=rear?-.81:-.29;
        poly([[back+.045,1.055,side*.90],[front-.045,1.055,side*.90],[tf,1.48+(rear?.08:0),side*(rear?.59:.54)],[tb,1.52,side*.59]],glass,.9,T);
      }
      box(back+.10,back+.27,.94,.977,side*.924-.014,side*.924+.014,satin,.55,T);
      if(!rear){box(front-.13,front-.05,1.06,1.14,side*.96-.05,side*.96+.05,black,.2,T);box(front-.20,front-.005,1.11,1.19,side*1.045-.09,side*1.045+.09,paint2,.8,T);}
    }
    // 20-inch-style alloys: tire shoulders, brake discs, split spokes and hub.
    for(const x of [-1.48,1.46])for(const side of [-1,1]){
      const z=side*.80,outer=side*1.005;
      disc(x,.45,z,.45,side*.18,rubber,.035,56);disc(x,.45,side*.972,.42,side*.045,rubber,.02,56);
      disc(x,.45,outer,.325,side*.016,satin,.35,48);disc(x,.45,outer+side*.017,.301,side*.012,black,.15,48);
      disc(x,.45,outer+side*.029,.253,side*.008,[.23,.24,.25],.46,40);
      box(x-.237,x-.185,.34,.55,outer+side*.04-.015,outer+side*.04+.015,[.49,.13,.075],.4);
      for(let i=0;i<10;i++){const a=i/10*2*Math.PI,point=(r,t)=>[x+r*Math.cos(t),.45+r*Math.sin(t),outer+side*.047];for(const d of [-.065,.065])quad(point(.075,a-.07),point(.29,a+d-.035),point(.31,a+d+.035),point(.075,a+.07),steel,.8)}
      disc(x,.45,outer+side*.05,.087,side*.013,black,.35,32);
    }
    // Modern light signatures, grille mesh, intakes, diffuser, tail lamps. No copied emblems.
    for(const side of [-1,1]){
      const z=side*.49;
      poly([[2.304,.65,z-side*.22],[2.27,.735,z+side*.13],[2.19,.775,z+side*.25],[2.24,.68,z+side*.27]],state.lights?[.94,.98,1]:[.48,.55,.61],state.lights?1:.8);
      poly([[2.306,.652,z-side*.21],[2.29,.696,z+side*.19],[2.275,.708,z+side*.21],[2.30,.665,z-side*.21]],state.lights?[1,1,1]:[.72,.78,.83],1);
      poly([[-2.296,.855,z-side*.23],[-2.28,.895,z+side*.15],[-2.27,.865,z+side*.25],[-2.30,.81,z-side*.23]],state.lights?[1,.10,.045]:[.58,.075,.04],.6);
      box(2.26,2.307,.46,.54,z-.13,z+.13,black,.14);box(-2.305,-2.28,.35,.41,z-.11,z+.11,satin,.45);
    }
    poly([[2.31,.61,-.36],[2.31,.61,.36],[2.31,.40,.27],[2.31,.40,-.27]],black,.2);
    for(let i=0;i<8;i++)box(2.312,2.316,.42+i*.021,.426+i*.021,-.245,.245,satin,.38);
    // Circular soft studio plinth and contact shadow (no grid, no box floor).
    for(let j=0;j<64;j++){const a=j*Math.PI/32,b=(j+1)*Math.PI/32;triangle([0,-.045,0],[3.25*Math.cos(a),-.045,2.1*Math.sin(a)],[3.25*Math.cos(b),-.045,2.1*Math.sin(b)],[.047,.050,.057],.09)}
    for(let j=0;j<64;j++){const a=j*Math.PI/32,b=(j+1)*Math.PI/32;triangle([0,-.035,0],[2.45*Math.cos(a),-.035,1.17*Math.sin(a)],[2.45*Math.cos(b),-.035,1.17*Math.sin(b)],[.018,.020,.023],.04)}
    return new Float32Array(vertices);
  }
  function multiply(a,b){const out=new Float32Array(16);for(let column=0;column<4;column++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)out[column*4+row]+=a[k*4+row]*b[column*4+k];return out}
  function camera(state,aspect){
    if(aspect<1.6)state={...state,distance:state.distance*Math.max(1,1.6/aspect)};
    const target=[0,.74,0],cp=Math.cos(state.pitch),eye=[target[0]+state.distance*cp*Math.sin(state.yaw),target[1]+state.distance*Math.sin(state.pitch),target[2]+state.distance*cp*Math.cos(state.yaw)];
    const z=norm(vec(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
    const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
    const f=1/Math.tan(Math.PI/9),near=.1,far=60,projection=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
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
    const fs=shader(gl,gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 vNormal;varying vec3 vPosition;varying vec3 vColor;varying float vShine;uniform vec3 uEye;void main(){vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;vec3 L=normalize(vec3(0.35,1.0,0.6));vec3 L2=normalize(vec3(-0.7,0.35,-0.5));vec3 V=normalize(uEye-vPosition);float diff=max(dot(n,L),0.0);float rimLight=max(dot(n,L2),0.0);float spec=pow(max(dot(n,normalize(L+V)),0.0),24.0)*vShine;float strip=pow(max(0.0,1.0-abs(reflect(-V,n).y-0.39)*2.5),12.0)*vShine;vec3 c=vColor*(0.46+0.66*diff+0.31*rimLight)+vec3(0.77,0.89,1.0)*spec*0.72+vec3(0.80,0.72,0.57)*strip*0.32;gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}');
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
    if(name==='left')s.yaw-=.30;if(name==='right')s.yaw+=.30;if(name==='front'){s.yaw=Math.PI/2;s.pitch=.18}if(name==='rear'){s.yaw=-Math.PI/2;s.pitch=.18}if(name==='side'){s.yaw=0;s.pitch=.15}
    if(name==='plus')s.distance=clamp(s.distance-.65,4.2,12);if(name==='minus')s.distance=clamp(s.distance+.65,4.2,12);
    if(name==='lights')s.lights=!s.lights;
    if(name==='all')s.doors.fill(!s.doors.every(Boolean));
    if(name==='interior'){s.interior=!s.interior;s.pitch=s.interior?.83:.20;s.distance=s.interior?7.25:5.60}
    return s;
  }
  const doorLabels=['Avant droite','Arrière droite','Avant gauche','Arrière gauche'];
  function mount(host,vehicle){
    if(!host)return ()=>{};
    host.innerHTML='<div class="sig-stage"><canvas tabindex="0" aria-label="Prototype 3D original. Glissez pour tourner, utilisez les flèches et plus ou moins pour zoomer."></canvas><div class="sig-stage-top"><span>ÉTUDE SPORTBACK</span><span>360° · INTERACTIF</span></div><div class="sig-stage-tip">Glissez pour tourner · zoom + / −</div></div><div class="sig-console"><div class="sig-controls"><div class="sig-control-row" role="group" aria-label="Angle de caméra"><button data-model="left" aria-label="Pivoter à gauche">←</button><button data-model="right" aria-label="Pivoter à droite">→</button><button data-model="front">Face</button><button data-model="side">Profil</button><button data-model="rear">Arrière</button><button data-model="minus" aria-label="Dézoomer">−</button><button data-model="plus" aria-label="Zoomer">+</button><button data-model="rotate" aria-pressed="false">Rotation auto</button><button data-model="reset">Réinitialiser</button></div><div class="sig-control-row" role="group" aria-label="Interaction"><button data-model="interior" aria-pressed="false">Habitacle (coupe)</button><button data-model="lights" aria-pressed="false">Phares</button><button data-model="all" aria-pressed="false">Toutes les portes</button>'+doorLabels.map((label,i)=>'<button data-door="'+i+'" aria-pressed="false">'+label+'</button>').join('')+'</div></div><div class="sig-paint" role="group" aria-label="Teinte du prototype"><span>Carrosserie</span>'+[['#526d91','Bleu acier'],['#81858b','Argent'],['#34363e','Graphite'],['#756044','Champagne']].map(([value,label],i)=>'<button data-paint="'+value+'" aria-label="'+label+'" aria-pressed="'+(i===0)+'" style="--swatch:'+value+'"></button>').join('')+'</div></div><p class="sig-status" aria-live="polite" data-model-status>Glissez ou choisissez un angle. Les portes et l’habitacle sont réellement modélisés.</p>';
    let canvas=host.querySelector('canvas');const status=host.querySelector('[data-model-status]');
    let engine,software=false;
    try{engine=renderer(canvas)}catch{
      // A canvas that already tried WebGL can refuse a second context type.
      const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;
      try{engine=softwareRenderer(canvas);software=true;status.textContent='Rendu 3D compatible sans WebGL. Glissez pour tourner le prototype.'}
      catch{host.innerHTML='<div class="studio-modelerror"><strong>La 3D n’est pas disponible sur cet appareil.</strong><p>Le navigateur ne permet pas de dessiner la maquette. La photo réelle reste accessible.</p></div>';return ()=>{}}
    }
    let s=defaultState(),drag=null,stopped=false,frame=0,paint=vehicle?.color||'#526d91',rotating=false,angles=[0,0,0,0],last=0;
    const reduce=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const schedule=()=>{if(stopped||frame)return;frame=root.requestAnimationFrame(now=>{frame=0;if(stopped)return;
      const dt=last?Math.min(50,now-last):16;last=now;if(rotating&&!drag)s.yaw+=dt*.00043;
      let moving=false;angles=angles.map((v,i)=>{const target=Number(s.doors[i]);if(software||reduce()||Math.abs(v-target)<.015)return target;moving=true;return v+(target-v)*Math.min(1,dt/90)});
      try{engine.draw({...s,doorAngles:angles},paint)}catch{stopped=true;status.textContent='Impossible de dessiner la maquette. La photo réelle reste disponible.';return}
      if(rotating||moving)schedule();else last=0;
    })};
    function update(message){
      for(const b of host.querySelectorAll('[data-door]'))b.setAttribute('aria-pressed',String(s.doors[Number(b.dataset.door)]));
      for(const k of ['interior','lights','all'])host.querySelector('[data-model="'+k+'"]').setAttribute('aria-pressed',String(k==='all'?s.doors.every(Boolean):s[k]));
      if(message)status.textContent=message;schedule();
    }
    function action(name){
      if(name==='rotate'){rotating=!rotating;host.querySelector('[data-model=rotate]').setAttribute('aria-pressed',String(rotating));update(rotating?'Rotation automatique en cours.':'Rotation arrêtée.');return}if(name==='reset'){rotating=false;host.querySelector('[data-model=rotate]').setAttribute('aria-pressed','false')}s=applyAction(s,name);
      update(name==='reset'?'Vue réinitialisée.':name==='interior'?(s.interior?'Toit et vitrages retirés pour voir l’habitacle.':'Vue extérieure.'):null);
    }
    const onClick=e=>{const b=e.target.closest('button[data-model],button[data-door],button[data-paint]');if(!b)return;if(b.dataset.paint){paint=b.dataset.paint;host.querySelectorAll('[data-paint]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));update('Teinte '+b.getAttribute('aria-label')+'.');return}if(b.dataset.door!=null){const i=Number(b.dataset.door);if(i>=0&&i<4){s.doors[i]=!s.doors[i];update('Porte '+doorLabels[i].toLowerCase()+(s.doors[i]?' ouverte.':' fermée.'))}}else action(b.dataset.model)};
    const down=e=>{if(e.button!==0&&e.pointerType==='mouse')return;rotating=false;host.querySelector('[data-model=rotate]').setAttribute('aria-pressed','false');drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)};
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
