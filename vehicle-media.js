/* One photo renderer shared by demo and connected mode. No generic vehicle is substituted. */
(function(root,factory){
  const media=factory();
  if(typeof module==='object'&&module.exports)module.exports=media;
  else {
    root.DriveMedia=media;
    document.addEventListener('error',event=>{
      const img=event.target;
      if(img?.matches?.('img.vehicle-photo')){
        img.hidden=true;
        const fallback=img.nextElementSibling;
        if(fallback)fallback.hidden=false;
      }
    },true);
  }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function safeUrl(value){
    if(typeof value!=='string'||value.length>2048)return '';
    try{
      const u=new URL(value);
      return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password?u.href:'';
    }catch{return ''}
  }
  function photo(car){
    const src=safeUrl(car.imageUrl??car.image_url);
    const alt=escape([car.brand,car.name??car.model].filter(Boolean).join(' '));
    return '<div class="vehicle-media">'+(src?'<img class="vehicle-photo" src="'+escape(src)+'" alt="'+alt+'" loading="lazy" decoding="async" referrerpolicy="no-referrer">':'')+'<span class="vehicle-photo-fallback" '+(src?'hidden':'')+'>Photo indisponible</span></div>';
  }
  function credit(car){
    const href=safeUrl(car.sourceUrl??car.source_url);
    return href?'<a class="vehicle-photo-credit" href="'+escape(href)+'" target="_blank" rel="noopener noreferrer">Photo et fiche de référence'+(new URL(href).hostname==='breizhcarlocation.fr'?' · Breizh Car Location':'')+'</a>':'';
  }
  return {safeUrl,photo,credit};
});
