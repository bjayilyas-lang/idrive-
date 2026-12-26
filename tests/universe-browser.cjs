/* Immersive Universe, preview only — no real backend or write operations. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css'},pixel=Buffer.from(require('./checking-fixture.cjs').slice(23),'base64');
async function run(browser,width,motion='reduce'){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:motion}),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(15000);
 await page.route('**/*',async r=>{const u=new URL(r.request().url()),ext=path.extname(u.pathname),p=path.join(root,u.pathname.slice(1));if(u.origin==='https://idrive.test'&&types[ext]&&fs.existsSync(p)&&fs.statSync(p).isFile())return r.fulfill({contentType:types[ext],body:fs.readFileSync(p)});if(/\.(webp|jpe?g|png)$/i.test(u.pathname))return r.fulfill({contentType:'image/jpeg',body:pixel});return r.abort()});
 const fit=async(label)=>{const d=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+3&&e.getBoundingClientRect().width>0).slice(0,8).map(e=>e.className)}));assert.ok(d.sw<=d.w+2,label+' '+JSON.stringify(d))};
 try{
  await page.goto('https://idrive.test/preview-immersive.html');const hero=page.locator('.iu-hero');await hero.waitFor();await fit('home');
  assert.match(await hero.locator('.x-hero-slide:not([hidden]) .x-hero-car').innerText(),/RS3/);
  assert.equal(await hero.getAttribute('data-iu-accent'),'ice');
  if(motion==='no-preference'){await hero.getByRole('button',{name:'Mettre le défilé en pause'}).waitFor();await page.waitForFunction(()=>document.querySelector('.iu-hero').dataset.index==='1',{},{timeout:11000});await hero.getByRole('button',{name:'Mettre le défilé en pause'}).click()}
  else assert.equal(await hero.getAttribute('data-playing'),null);
  const tabs=hero.locator('[data-x-cinema-index]');assert.equal(await tabs.count(),4);
  await tabs.nth(1).click();assert.equal(await hero.getAttribute('data-index'),'1');assert.equal(await hero.getAttribute('data-iu-accent'),'silver');assert.equal(await tabs.nth(1).getAttribute('aria-pressed'),'true');assert.match(await hero.locator('[data-iu-scene-name]').innerText(),/Huracán/);
  await tabs.nth(0).click();assert.equal(await hero.getAttribute('data-iu-accent'),'ice');await fit('direct selection');
  const studio=page.locator('[data-iu-studio]');await studio.scrollIntoViewIfNeeded();
  await studio.getByLabel('Choisir un véhicule dans le studio').selectOption({label:'Audi RS6 Avant — gris mat'});
  assert.match(await studio.locator('[data-iu-model]').innerText(),/RS6/);assert.equal(await studio.locator('.iu-studio-panel').getAttribute('data-iu-accent'),'silver');
  let photo=studio.locator('.iu-studio-photo img'),src=await photo.getAttribute('src');assert.match(src,/75c5fb/);
  await studio.getByRole('button',{name:'Angle suivant',exact:true}).click();assert.notEqual(await photo.getAttribute('src'),src);
  await studio.getByRole('button',{name:'Afficher Arrière de face',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.iu-studio-stage')?.getAttribute('aria-busy')==='false');assert.match(await photo.getAttribute('src'),/4cd8fa/);assert.match(await studio.locator('[data-iu-angle-label]').innerText(),/Arrière de face/);await fit('studio');
  await studio.getByRole('button',{name:'Explorer en grand'}).click();const modal=page.getByRole('dialog',{name:'Showroom photo multi-angles'});await modal.waitFor();assert.match(await modal.locator('[data-tour-name]').innerText(),/RS6/);await modal.getByRole('button',{name:'Fermer le showroom'}).click();
  await studio.getByLabel('Choisir un véhicule dans le studio').selectOption({label:'Volkswagen Polo R-Line — bleu'});assert.equal(await studio.locator('[data-iu-angle]').count(),1);assert.equal(await studio.locator('[data-iu-step]').count(),0);
  await studio.getByLabel('Choisir un véhicule dans le studio').selectOption({label:'Audi RS3 Sportback — bleu'});await studio.getByRole('button',{name:'Voir la fiche ↗'}).click();
  await page.locator('#xDates').waitFor();assert.match(await page.locator('.iu-gallery-heading strong').innerText(),/RS3/);await page.getByRole('button',{name:'Habitacle',exact:true}).click();assert.match(await page.locator('[data-x-gallery-count]').innerText(),/Poste de conduite/);await fit('detail');assert.match(await page.locator('#xGuestEstimate').innerText(),/30 %/);
  await page.getByRole('button',{name:'Mode sombre'}).click();assert.equal(await page.locator('html').getAttribute('data-idrive-theme'),'light');await fit('light detail');
  await page.getByRole('button',{name:'Se connecter pour réserver'}).click();await page.getByRole('dialog',{name:'Aperçu de design'}).waitFor();assert.deepEqual(errors,[]);
  console.log(width+'px '+motion+' hero, ambiance, studio photo, modèle sans autres angles, vraie référence et réservation isolée OK')
 }catch(e){console.error(width,errors,await page.locator('body').innerText().then(x=>x.slice(0,2500)));throw e}finally{await page.close()}
}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{await run(browser,1440,'no-preference');for(const width of [1440,768,390,320])await run(browser,width)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
