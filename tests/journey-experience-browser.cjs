/* Offline browser tests; no Supabase, no real booking. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css'},pixel=Buffer.from(require('./checking-fixture.cjs').slice(23),'base64');
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(15000);
 await page.route('**/*',async r=>{const u=new URL(r.request().url()),ext=path.extname(u.pathname),p=path.join(root,u.pathname.slice(1));if(u.origin==='https://idrive.test'&&types[ext]&&fs.existsSync(p)&&fs.statSync(p).isFile())return r.fulfill({contentType:types[ext],body:fs.readFileSync(p)});if(/\.(webp|jpe?g|png)$/i.test(u.pathname))return r.fulfill({contentType:'image/jpeg',body:pixel});return r.abort()});
 const fit=async(label)=>{const d=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+3&&e.getBoundingClientRect().width>0).slice(0,8).map(e=>e.className)}));assert.ok(d.sw<=d.w+2,label+' '+JSON.stringify(d))};
 try{
  await page.goto('https://idrive.test/preview-experience.html#journeyExperience');const je=page.locator('.journey-experience');await je.waitFor();await fit('start');
  const action=(a,v)=>je.locator('[data-je-action="'+a+'"]'+(v?'[data-value="'+v+'"]':''));
  await action('theme','roadtrip').click();assert.match(await je.locator('h1').innerText(),/destination/);assert.match(await je.locator('[data-je-summary] h2').innerText(),/Road trip/);
  const start=await je.locator('[data-je-field="start"]').inputValue();await action('duration','3').click();const end=await je.locator('[data-je-field="end"]').inputValue();assert.notEqual(start,end);assert.match(await je.locator('[data-je-days]').innerText(),/3 jours/);
  await je.locator('[data-je-field="people"]').selectOption('5');await action('wish','photo').click();await action('wish','food').click();assert.match(await je.locator('[data-je-timeline]').innerText(),/Souvenirs photo/);assert.match(await je.locator('[data-je-timeline]').innerText(),/Pause gourmande/);
  await je.locator('[data-je-field="budget"]').fill('-9');assert.match(await je.locator('[data-je-error]').innerText(),/budget entier/);assert.equal(await action('book').isDisabled(),true);
  await je.locator('[data-je-field="budget"]').fill('10');assert.match(await je.locator('[data-je-vehicles]').innerText(),/Aucun véhicule/);assert.equal(await action('book').isDisabled(),true);
  await je.locator('[data-je-field="budget"]').fill('1000');assert.ok(await je.locator('.je-car').count()>0);await fit('personalized');
  for(const el of await je.locator('.je-car').all())assert.match(await el.innerText(),/[5-8] places/);
  await je.locator('.je-car').last().click();const selected=await je.locator('.je-car[aria-pressed=true] .je-car-copy strong').innerText();
  assert.ok((await je.locator('.je-selected').innerText()).includes(selected));assert.match(await je.locator('.je-price').innerText(),/Acompte indicatif 30 %/);
  const [dl]=await Promise.all([page.waitForEvent('download'),action('export').click()]);const content=fs.readFileSync(await dl.path(),'utf8');assert.match(content,/projet non réservé/);assert.match(content,/Souvenirs photo/);assert.ok(content.includes(selected));
  await je.locator('[data-je-field="end"]').fill(start);await je.locator('[data-je-field="end"]').blur();assert.equal(await action('book').isDisabled(),true);await action('duration','3').click();assert.equal(await action('book').isDisabled(),false);
  await action('book').click();await page.locator('#xDates').waitFor();assert.equal(await page.locator('#xStart').inputValue(),start);assert.equal(await page.locator('#xEnd').inputValue(),end);await fit('vehicle detail');
  await page.getByRole('link',{name:'Experience',exact:true}).click();await je.waitFor();assert.match(await je.locator('h1').innerText(),/destination/);await action('reset').click();assert.match(await je.locator('h1').innerText(),/prendre le large/);assert.equal(await je.locator('.je-wish[aria-pressed=true]').count(),0);
  await page.getByRole('link',{name:'Accueil',exact:true}).click();await page.getByRole('button',{name:'Composer mon expérience ↗'}).click();await je.waitFor();await fit('home CTA');assert.deepEqual(errors,[]);console.log(width+'px Experience theme, dates, budget, vehicle, wishes, download, route transfer and reset OK');
 }catch(e){console.error(width,errors,await page.locator('body').innerText().then(x=>x.slice(0,3500)));throw e}finally{await page.close()}
}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{for(const width of [1440,768,390,320])await run(browser,width)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
