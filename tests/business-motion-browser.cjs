/* Business Center motion — deterministic local assets, no real financial or network operations. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZsAAAAASUVORK5CYII=','base64');
async function open(browser,width,reducedMotion='no-preference'){
 const page=await browser.newPage({viewport:{width,height:800},reducedMotion}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(12000);
 await page.route('**/*',async r=>{const u=new URL(r.request().url()),name=u.pathname.slice(1),ext=path.extname(name),p=path.join(root,name);if(u.origin==='https://idrive.test'&&types[ext]&&fs.existsSync(p)&&fs.statSync(p).isFile())return r.fulfill({contentType:types[ext],body:fs.readFileSync(p)});if(/\.(jpg|jpeg|webp|png)$/i.test(u.pathname))return r.fulfill({contentType:'image/png',body:pixel});return r.abort()});
 await page.goto('https://idrive.test/preview-business.html');await page.locator('.businessCenter .bc-kpi').first().waitFor({state:'attached'});return {page,errors,bc:page.locator('.businessCenter')};
}
async function animated(browser,width){
 const {page,bc,errors}=await open(browser,width);
 try{
  assert.equal(await bc.getAttribute('data-bc-motion'),'on');
  const kpi=bc.locator('.bc-kpi .bc-count').first(),final=await kpi.innerText(),target=Number(await kpi.getAttribute('data-bc-count'));
  assert.ok(target!==0,'preview should have nonzero receipts');
  const lower=bc.locator('.bc-two.equal .bc-panel').last();
  assert.equal(await lower.getAttribute('data-bc-reveal'),'pending','below-fold content waits for scroll');
  await kpi.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.bc-kpi .bc-count').dataset.bcCounting==='true');
  const initial=await kpi.locator('.bc-count-visual').getAttribute('data-value');
  assert.notEqual(initial,final,'counter begins at an intermediate value');
  assert.equal(await kpi.innerText(),final,'accessible and copied data remains exact');
  await page.waitForFunction(()=>{const n=document.querySelector('.bc-kpi .bc-count');return n.dataset.bcCounting==='false'&&n.querySelector('.bc-count-visual').dataset.value===n.querySelector('.bc-count-final').textContent});
  assert.equal(await kpi.innerText(),final);
  const chart=bc.locator('.bc-chart');
  await chart.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.bc-chart').closest('.bc-panel').dataset.bcPlay==='true');
  assert.equal(await chart.locator('.bc-bar').first().evaluate(n=>getComputedStyle(n).animationName),'bc-grow');
  await lower.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.bc-two.equal .bc-panel:last-child').dataset.bcReveal==='shown');
  assert.equal(await lower.getAttribute('data-bc-play'),'true');
  await page.waitForFunction(()=>document.querySelector('.bc-two.equal .bc-panel:last-child [data-bc-reveal="shown"]'));
  // After drawing the selected period, the same settled metrics and reveal states are retained.
  await bc.locator('.bc-chart-bin').first().click();
  assert.equal(await kpi.innerText(),final);assert.equal(await kpi.getAttribute('data-bc-counting'),'false');
  assert.equal(await lower.getAttribute('data-bc-reveal'),'shown');assert.equal(await lower.getAttribute('data-bc-play'),null);
  const toggle=bc.locator('[data-bc="motion"]');await toggle.click();
  assert.equal(await bc.getAttribute('data-bc-motion'),'off');assert.equal(await bc.locator('[data-bc-reveal="pending"]').count(),0);
  assert.equal(await bc.locator('.bc-kpi').first().evaluate(n=>getComputedStyle(n,'::after').animationName),'none');
  await toggle.click();assert.equal(await bc.getAttribute('data-bc-motion'),'on');
  await bc.locator('[data-bc="tab"][data-id="forecast"]').click();
  assert.equal(await bc.locator('.bc-forecast article').count(),3);
  await bc.locator('.bc-kpi').first().scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.bc-kpi'),'::after').animationName==='bc-glass-sweep');
  assert.deepEqual(errors,[]);
  console.log(width+'px : compteurs exacts, révélation au scroll, graphique, état conservé et pause OK');
 }finally{await page.close()}
}
async function reduced(browser){
 const {page,bc,errors}=await open(browser,390,'reduce');
 try{
  assert.equal(await bc.getAttribute('data-bc-motion'),'off');
  assert.equal(await bc.locator('[data-bc-reveal="pending"]').count(),0);
  assert.equal(await bc.locator('[data-bc-counting="true"]').count(),0);
  assert.equal(await bc.locator('.bc-bar').first().evaluate(n=>getComputedStyle(n).animationName),'none');
  await bc.locator('[data-bc="motion"]').click();assert.equal(await bc.getAttribute('data-bc-motion'),'on');
  assert.deepEqual(errors,[]);console.log('Préférence mouvement réduit et activation volontaire OK');
 }finally{await page.close()}
}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{await animated(browser,1440);await animated(browser,390);await reduced(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
