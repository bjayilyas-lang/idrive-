/* Premium storefront — local fixture only, no backend writes. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css'},pixel=Buffer.from(require('./checking-fixture.cjs').slice(23),'base64');
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(15000);
 await page.route('**/*',async r=>{const u=new URL(r.request().url()),ext=path.extname(u.pathname),p=path.join(root,u.pathname.slice(1));if(u.origin==='https://idrive.test'&&types[ext]&&fs.existsSync(p)&&fs.statSync(p).isFile())return r.fulfill({contentType:types[ext],body:fs.readFileSync(p)});if(/\.(webp|jpe?g|png)$/i.test(u.pathname))return r.fulfill({contentType:'image/jpeg',body:pixel});return r.abort()});
 const fit=async(label)=>{const d=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+3&&e.getBoundingClientRect().width>0).slice(0,8).map(e=>e.className)}));assert.ok(d.sw<=d.w+2,label+' '+JSON.stringify(d))};
 try{
  await page.goto('https://idrive.test/preview-premium.html#home');
  await page.locator('.ps-home .iu-hero').waitFor();
  await fit('home');
  assert.equal(await page.locator('.ps-collection-grid .x-card').count(),3);
  assert.match(await page.locator('.ps-collection-grid').innerText(),/RS6/);
  assert.match(await page.locator('.ps-collection-grid').innerText(),/Huracán/);
  assert.match(await page.locator('.ps-collection-grid').innerText(),/M4/);
  const scene=await page.locator('.ps-home .x-hero-media').boundingBox(),copy=await page.locator('.ps-home .x-hero-content').boundingBox();
  assert.ok(scene&&copy);
  if(width>850)assert.ok(scene.x<=copy.x+1&&scene.y<=copy.y+1&&scene.y+scene.height>=copy.y+copy.height-1,'desktop photographic layout');
  else assert.ok(copy.y>=scene.y+scene.height-1,'responsive stacked composition');
  assert.equal(await page.locator('.ps-discovery>section').count(),2);
  assert.equal(await page.locator('.ps-nav nav a[aria-current=page]').innerText(),'Accueil');
  await page.locator('.ps-footer a[href="#fleet"]').click();await page.locator('#xResults').waitFor();await fit('catalogue');
  await page.locator('#xQuery').fill('RS3');await page.waitForFunction(()=>document.querySelector('#xCount')?.textContent?.includes('1 véhicule')||[...document.querySelectorAll('#xResults .x-card')].every(e=>e.textContent.includes('RS3')));
  await page.locator('#xResults .x-card-photo').first().click();await page.locator('#xDates').waitFor();await fit('detail');
  assert.match(await page.locator('.x-detail-summary h1').innerText(),/RS3/);
  assert.match(await page.locator('#xGuestEstimate').innerText(),/30 %/);
  await page.getByRole('button',{name:'Mode sombre'}).click();await fit('light detail');assert.equal(await page.locator('html').getAttribute('data-idrive-theme'),'light');
  await page.getByRole('button',{name:'Se connecter pour réserver'}).click();await page.getByRole('dialog',{name:'Aperçu de design'}).waitFor();
  assert.deepEqual(errors,[]);console.log(width+'px Premium Signature, collection, responsive hero, filters, details, 30% and isolated preview OK');
 }catch(e){console.error(width,errors,await page.locator('body').innerText().then(x=>x.slice(0,1800)));throw e}finally{await page.close()}
}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{for(const width of [1440,768,390,320])await run(browser,width)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
