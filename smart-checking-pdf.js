/* Native PDF 1.4 export. No CDN, external network call, or browser print dialog. */
(function(root,factory){const p=factory();if(typeof module==='object'&&module.exports)module.exports=p;else root.DriveCheckingPDF=p})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const encoder=new TextEncoder(),ascii=s=>encoder.encode(s),W=595,H=842;
const winAnsi={'€':128,'’':146,'‘':145,'“':147,'”':148,'…':133,'–':150,'—':151,'œ':156,'Œ':140,'•':149,' ':32,' ':32};
function hex(s){return Array.from(String(s??''),c=>(winAnsi[c]??(c.charCodeAt(0)>=32&&c.charCodeAt(0)<=255?c.charCodeAt(0):63)).toString(16).padStart(2,'0')).join('')}
function wrap(s,max=84){const out=[];for(const line of String(s??'').split(/\r?\n/)){let b='';for(const word of line.split(/\s+/)){const fragments=word.length>max?word.match(new RegExp('.{1,'+max+'}','g')):[word];for(const f of fragments){if(b.length+f.length+1>max){out.push(b);b=f}else b+=(b?' ':'')+f}}out.push(b)}return out}
function jpegBytes(src){if(typeof src!=='string'||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(src)||src.length>450000)throw Error('JPEG invalide');return Uint8Array.from(atob(src.slice(23)),x=>x.charCodeAt(0))}
function jpegSize(b){if(b[0]!==255||b[1]!==216)throw Error('JPEG invalide');for(let i=2;i<b.length-9;){if(b[i++]!==255)throw Error('segment invalide');let marker=b[i++];while(marker===255)marker=b[i++];if(marker===216||marker===1||marker>=208&&marker<=215)continue;if(marker===217||marker===218)break;const l=b[i]*256+b[i+1];if(l<2||i+l>b.length)throw Error('segment invalide');if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){const height=b[i+3]*256+b[i+4],width=b[i+5]*256+b[i+6],channels=b[i+7];if(width<1||width>1600||height<1||height>1600||![1,3].includes(channels))throw Error('Dimensions invalides');return {width,height,channels}}i+=l}throw Error('Dimensions JPEG introuvables')}
function build(record,meta){
 const objects=[null],reserve=()=>{objects.push(null);return objects.length-1},set=(id,...parts)=>{objects[id]=parts.map(p=>typeof p==='string'?ascii(p):p)},add=(...p)=>{const id=reserve();set(id,...p);return id};
 const catalog=reserve(),pages=reserve(),regular=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),bold=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'),ids=[];
 const image=src=>{const bytes=jpegBytes(src),{width,height,channels}=jpegSize(bytes),id=add('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /'+(channels===1?'DeviceGray':'DeviceRGB')+' /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n',bytes,'\nendstream');return {id,width,height}};
 let ops=[],resources=[],pageNumber=0;
 const color=(r,g,b)=>[r,g,b].join(' ');
 const ink=color(.13,.16,.17),gold=color(.62,.42,.18),muted=color(.36,.39,.39),light=color(.94,.93,.91),green=color(.1,.45,.32),red=color(.7,.19,.3);
 const rect=(x,y,w,h,fill=light)=>ops.push(fill+' rg '+x+' '+(H-y-h)+' '+w+' '+h+' re f');
 const line=(x,y,x2,y2,c=light)=>ops.push(c+' RG 0.7 w '+x+' '+(H-y)+' m '+x2+' '+(H-y2)+' l S');
 const text=(x,y,s,size=11,weight=false,c=ink)=>ops.push('BT /'+(weight?'F2':'F1')+' '+size+' Tf '+c+' rg 1 0 0 1 '+x+' '+(H-y)+' Tm <'+hex(s)+'> Tj ET');
 function picture(img,x,y,w,h,marks=[]){const scale=Math.min(w/img.width,h/img.height),iw=img.width*scale,ih=img.height*scale,ix=x+(w-iw)/2,iy=y+(h-ih)/2,name='I'+resources.length;resources.push([name,img.id]);rect(x,y,w,h,light);ops.push('q '+iw+' 0 0 '+ih+' '+ix+' '+(H-iy-ih)+' cm /'+name+' Do Q');for(const m of marks){const d=m.d;if(!(d.x>=0&&d.x<=100&&d.y>=0&&d.y<=100))continue;const px=Math.max(ix+6,Math.min(ix+iw-6,ix+iw*d.x/100)),py=Math.max(iy+6,Math.min(iy+ih-6,iy+ih*d.y/100));rect(px-7,py-7,14,14,d.status==='new'?red:gold);text(px-4,py+3,String(m.i+1),8,true,'1 1 1')}}
 function begin(title){pageNumber++;ops=[];resources=[];rect(0,0,W,105,'0.08 0.11 0.12');text(39,30,'iDrive  |  SMART CHECKING',12,true,'0.9 0.75 0.48');text(39,58,title,23,true,'1 1 1');text(39,82,meta.preview?'DÉMONSTRATION - IMAGES ET SIGNATURE FICTIVES':'État des lieux enregistré - registre interne',10,false,'0.84 0.86 0.86')}
 function finish(){line(39,799,556,799);text(39,816,'iDrive  |  '+String(record.id),8,false,muted);text(525,816,'p. '+pageNumber,8,false,muted);const stream=ascii(ops.join('\n')+'\n'),cid=add('<< /Length '+stream.length+' >>\nstream\n',stream,'endstream'),pid=add('<< /Type /Page /Parent '+pages+' 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 '+regular+' 0 R /F2 '+bold+' 0 R >> /XObject << '+resources.map(([n,id])=>'/'+n+' '+id+' 0 R').join(' ')+' >> >> /Contents '+cid+' 0 R >>');ids.push(pid)}
 const zLabels={front:'Face avant',rear:'Face arrière',left:'Profil gauche',right:'Profil droit',interior:'Habitacle',dash:'Compteurs'},types={scratch:'Rayure',dent:'Enfoncement',chip:'Éclat / fissure',stain:'Tache / salissure',other:'Autre'},severity={minor:'Léger',moderate:'Modéré',major:'Important'},status={existing:'Déjà présent',new:'Nouveau constaté',unassessed:'À examiner'};
 const stage=record.stage==='return'?'RETOUR':'DÉPART',date=new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(new Date(record.created_at));
 begin('Rapport d’inspection · '+stage);let y=136;
 for(const [label,value] of [['Véhicule',meta.vehicle],['Client',meta.customer],['Réservation',record.reservation_id],['Période',(meta.start||'—')+' → '+(meta.end||'—')],['Enregistrement',date],['Opérateur',record.created_by||'Administration démo']]){text(39,y,label,10,true,muted);for(const l of wrap(value,62)){text(145,y,l,10,true);y+=14}line(39,y-4,556,y-4);y+=11}
 y+=8;rect(39,y,250,59);rect(303,y,253,59);text(51,y+19,'KILOMÉTRAGE',9,true,muted);text(51,y+43,new Intl.NumberFormat('fr-FR').format(record.odometer_km)+' km',20,true);text(315,y+19,'CARBURANT / CHARGE',9,true,muted);text(315,y+43,record.fuel_pct+' %',20,true,green);y+=83;
 text(39,y,'Signature et lecture du document',15,true);y+=21;text(39,y,'Signataire : '+String(record.signer_name).slice(0,100),10,true);y+=10;
 try{picture(image(record.signature),39,y,340,102)}catch{text(39,y+30,'Signature non rendue - consultez le registre.',10,false,red)}
 y+=125;for(const l of wrap('Le signataire a confirmé avoir consulté cet état des lieux, les photos et les observations consignées. La signature manuscrite recueillie à l’écran n’est pas une signature électronique qualifiée. Les photos et observations ne constituent pas une expertise automatique.',93)){text(39,y,l,9,false,muted);y+=12}
 finish();
 begin('Photographies · '+stage);text(39,125,'6 vues guidées  |  Repères numérotés détaillés dans le relevé des dommages.',10,false,muted);
 const damage=(record.damages||[]).map((d,i)=>({d,i}));
 Object.entries(zLabels).forEach(([zone,label],i)=>{const x=39+(i%2)*265,y=150+Math.floor(i/2)*209;rect(x,y,252,185,light);text(x+10,y+17,label,11,true);try{picture(image(record.photos[zone].image),x+8,y+26,236,150,damage.filter(m=>m.d.zone===zone))}catch{text(x+10,y+80,'Photo indisponible',10,false,red)}});finish();
 begin('Constats et observations');y=135;
 const check=(height)=>{if(y+height>775){finish();begin('Constats et observations · suite');y=135}};
 text(39,y,'Dommages signalés : '+damage.length,15,true);y+=24;
 if(!damage.length){text(39,y,'Aucun dommage signalé lors de cette inspection.',11);y+=22}
 for(const {d,i} of damage){const notes=wrap(d.note||'Aucune précision.',83);check(49+notes.length*13);rect(39,y-12,517,32,light);text(49,y+2,(i+1)+'. '+(zLabels[d.zone]||'Photo')+' · '+(types[d.type]||'Autre')+' · '+(severity[d.severity]||''),11,true);text(49,y+16,status[d.status]||'À examiner',9,true,d.status==='new'?red:gold);y+=31;for(const l of notes){text(49,y,l,10);y+=13}y+=12}
 check(38);text(39,y,'Observations complémentaires',15,true);y+=22;for(const l of wrap(record.notes||'Aucune observation.',90)){check(16);text(39,y,l,10);y+=14}
 check(45);y+=10;for(const l of wrap('Constats manuels effectués à la date d’enregistrement. La qualification des dommages et toute responsabilité éventuelle nécessitent une vérification humaine.',94)){check(13);text(39,y,l,9,false,muted);y+=12}
 finish();set(pages,'<< /Type /Pages /Kids ['+ids.map(id=>id+' 0 R').join(' ')+'] /Count '+ids.length+' >>');set(catalog,'<< /Type /Catalog /Pages '+pages+' 0 R >>');
 const parts=[ascii('%PDF-1.4\n'),new Uint8Array([37,226,227,207,211,10])],offsets=[0];let pos=parts.reduce((n,b)=>n+b.length,0);
 for(let i=1;i<objects.length;i++){offsets[i]=pos;const bytes=[ascii(i+' 0 obj\n'),...objects[i],ascii('\nendobj\n')];for(const chunk of bytes){parts.push(chunk);pos+=chunk.length}}
 const xref=pos,tail='xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objects.length+' /Root '+catalog+' 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';parts.push(ascii(tail));const total=parts.reduce((n,b)=>n+b.length,0),out=new Uint8Array(total);let offset=0;for(const part of parts){out.set(part,offset);offset+=part.length}return out
}
function download(record,meta){const bytes=build(record,meta),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=(meta.preview?'DEMO-':'')+'iDrive-etat-des-lieux-'+record.stage+'-'+String(record.reservation_id).replace(/[^a-zA-Z0-9-]/g,'').slice(0,36)+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
return {build,download,jpegSize};
});
