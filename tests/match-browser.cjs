/* Local fixture: test all steps, strict constraints, comparisons and actual booking route, no API. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css'},pixel=Buffer.from(require('./checking-fixture.cjs').slice(23),'base64');
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(15000);
 await page.route('**/*',async r=>{const u=new URL(r.request().url()),ext=path.extname(u.pathname),p=path.join(root,u.pathname.slice(1));if(u.origin==='https://idrive.test'&&types[ext]&&fs.existsSync(p)&&fs.statSync(p).isFile())return r.fulfill({contentType:types[ext],body:fs.readFileSync(p)});if(/\.(webp|jpe?g|png)$/i.test(u.pathname))return r.fulfill({contentType:'image/jpeg',body:pixel});return r.abort()});
 const fit=async(label)=>{const d=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+3&&e.getBoundingClientRect().width>0).slice(0,8).map(e=>e.className)}));assert.ok(d.sw<=d.w+2,label+' '+JSON.stringify(d))};
 try{
  await page.goto('https://idrive.test/preview-match.html#match');const mk=page.locator('.match-ui');await mk.waitFor();await fit('start');
  const choose=(key,value)=>mk.locator('[data-m-action="choose"][data-key="'+key+'"][data-value="'+value+'"]').click(),next=()=>mk.locator('[data-m-action="next"]').click();
  await choose('style','sport');assert.equal(await mk.locator('[data-key="style"][data-value="sport"]').getAttribute('aria-pressed'),'true');await next();
  await choose('seats',5);await fit('seats');await next();
  await mk.locator('[data-m-budget]').fill('-1');assert.equal(await mk.locator('[data-m-action="next"]').isDisabled(),true);
  await mk.locator('[data-m-budget]').fill('1');assert.match(await mk.locator('[data-m-count]').innerText(),/0 modèle/);await next();await fit('budget');
  await choose('fuel','essence');await choose('gear','automatique');await next();await mk.getByRole('heading',{name:'Aucun modèle correspondant.'}).waitFor();await fit('empty');
  await mk.getByRole('button',{name:'Modifier mon budget'}).click();await choose('budget',300);assert.doesNotMatch(await mk.locator('[data-m-count]').innerText(),/^0 modèle/);await next();await next();
  await mk.getByRole('heading',{name:'Votre sélection personnalisée.'}).waitFor();
  assert.equal(await mk.locator('.mk-result-card').count(),3);assert.match(await mk.locator('.mk-best').innerText(),/100%/);assert.match(await mk.locator('.mk-best h3').innerText(),/Golf|RS3|A 45|CLA|S6/);await fit('results');
  await mk.getByRole('button',{name:/Comparer les 3 premiers/}).click();await mk.locator('.mk-comparison table').waitFor();await fit('comparison');assert.equal(await mk.locator('.mk-comparison thead th').count(),4);
  await mk.getByRole('button',{name:/Masquer le comparatif/}).click();await mk.getByRole('button',{name:/Afficher plus de modèles/}).click();assert.ok(await mk.locator('.mk-result-card').count()>3);await fit('expanded results');
  const model=await mk.locator('.mk-best h3').innerText();await mk.locator('.mk-best').getByRole('button',{name:'Voir la fiche et les dates ↗'}).click();await page.locator('#xDates').waitFor();assert.ok((await page.locator('.x-detail-summary h1').innerText()).includes(model));assert.match(await page.locator('#xGuestEstimate').innerText(),/30 %/);await fit('vehicle detail');
  await page.getByRole('link',{name:'Match',exact:true}).click();await mk.getByRole('heading',{name:'Votre sélection personnalisée.'}).waitFor();await mk.getByRole('button',{name:'Recommencer'}).click();await mk.getByRole('heading',{name:'Quelle ambiance vous attire ?'}).waitFor();
  await page.getByRole('link',{name:'Accueil',exact:true}).click();await page.getByRole('button',{name:'Trouver mon véhicule ↗'}).click();await mk.waitFor();await fit('home CTA');
  assert.deepEqual(errors,[]);console.log(width+'px Match style, places, budget strict, personnalisation, résultats, comparaison, détails et retour OK')
 }catch(e){console.error(width,errors,await page.locator('body').innerText().then(x=>x.slice(0,2500)));throw e}finally{await page.close()}
}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{for(const width of [1440,768,390,320])await run(browser,width)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
