/* The demo and connected modes are mutually exclusive. Never fall back to
   the public demo accounts if a configured Supabase project is unavailable. */
(function(){
  const cfg=window.IDRIVE_CONFIG;
  function showError(){
    document.getElementById('loader').classList.add('hide');
    document.getElementById('loginGate').classList.remove('hide');
    document.getElementById('loginGate').innerHTML='<div class="loginCard"><h2>iDrive indisponible</h2><p>Vérifiez la configuration et la connexion, puis réessayez.</p><button class="loginSubmit clickable" id="bootRetry">Réessayer</button></div>';
    document.getElementById('bootRetry').onclick=()=>location.reload();
  }
  function script(src){return new Promise((resolve,reject)=>{
    const el=document.createElement('script');el.src=src;el.onload=resolve;el.onerror=reject;document.head.appendChild(el);
  });}
  async function boot(){
    if(cfg?.mode==='demo'){
      const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(css);
      try{await script('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js')}catch{/* Map fallback in the demo */}
      await script('fleet-data.js');
      await script('app.js');return;
    }
    if(cfg?.mode!=='supabase') throw Error('Mode invalide');
    DriveBackend.validateConfig(cfg);
    // Exact released version. Download/self-host this dependency for a production CSP.
    await script('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0');
    await script('fleet-data.js'); // public reference catalogue only; never loads demo app
    await script('connected.js');
    await window.startConnectedIDrive(DriveBackend.createAdapter(window.supabase,cfg));
  }
  boot().catch(showError);
})();
