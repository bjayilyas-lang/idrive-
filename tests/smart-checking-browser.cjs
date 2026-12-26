/* Guided departure, return, marker, comparison and PDF. No real data or external requests. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),jpeg=require('./checking-fixture.cjs');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css'},pixel=Buffer.from(jpeg.slice(23),'base64');
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(15000);
 await page.route('**/*',async r=>{const u=new URL(r.request().url()),name=u.pathname.slice(1),ext=path.extname(name),p=path.join(root,name);if(u.origin==='https://idrive.test'&&types[ext]&&fs.existsSync(p)&&fs.statSync(p).isFile())return r.fulfill({contentType:types[ext],body:fs.readFileSync(p)});if(/\.(jpg|jpeg|webp|png)$/i.test(u.pathname))return r.fulfill({contentType:'image/jpeg',body:pixel});return r.abort()});
 const fit=async()=>{const {w,sw}=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth}));assert.ok(sw<=w+2,'horizontal overflow '+w+' '+sw)};
 try{
  await page.goto('https://idrive.test/preview-checking.html');const sc=page.locator('.smartChecking');await sc.locator('.sc-dossier').first().waitFor();await fit();
  await sc.locator('[data-sc="filterStat"][data-id="return"]').click();assert.equal(await sc.locator('.sc-dossier').count(),1);assert.match(await sc.locator('.sc-dossier').innerText(),/DEMO-011/);await sc.locator('.sc-nav [data-sc="home"]').click();
  const preseed=sc.locator('.sc-dossier').filter({hasText:'DEMO-009'});await preseed.getByRole('button',{name:'Comparer',exact:true}).click();
  await sc.locator('.sc-compare').waitFor();await sc.locator('#scSplit').fill('75');assert.equal(await sc.locator('.sc-compare').evaluate(e=>e.style.getPropertyValue('--split')),'75%');const box=await sc.locator('.sc-compare').boundingBox();await sc.locator('.sc-compare').click({position:{x:Math.round(box.width*.3),y:Math.round(box.height*.5)}});assert.ok(Math.abs(Number(await sc.locator('#scSplit').inputValue())-30)<=2);await fit();
  await sc.locator('.sc-nav [data-sc="home"]').click();const r=sc.locator('.sc-dossier').filter({hasText:'DEMO-001'});
  await r.getByRole('button',{name:'Faire le départ →'}).click();await sc.locator('.sc-capture-grid').waitFor();
  assert.equal(await sc.getByRole('button',{name:'Continuer vers les relevés →'}).isEnabled(),false);
  await sc.getByRole('button',{name:'Remplir les 6 vues fictives'}).click();
  await sc.locator('#scPhoto').setInputFiles({name:'fixture.jpg',mimeType:'image/jpeg',buffer:pixel});await sc.getByText('Photo capturée.',{exact:true}).waitFor();
  await sc.getByRole('button',{name:'+ Localiser un dommage'}).click();await sc.locator('#scDamageNote').fill('Rayure test');await sc.locator('.sc-mark-image').click({position:{x:30,y:25}});await sc.getByText(/Rayure test/).waitFor();await fit();
  await sc.getByRole('button',{name:'Continuer vers les relevés →'}).click();await sc.locator('#scKm').fill('12000');await sc.locator('#scFuel').fill('100');await sc.locator('#scNotes').fill('Inspection de test');await sc.getByRole('button',{name:'Vérifier et signer →'}).click();
  await sc.getByRole('button',{name:'Signature fictive de test'}).click();await sc.locator('#scAck').check();await sc.getByRole('button',{name:'Signer et enregistrer →'}).click();
  await sc.getByText('État des lieux enregistré et verrouillé.',{exact:true}).waitFor();await fit();
  const download=page.waitForEvent('download');await sc.getByRole('button',{name:'Télécharger le rapport PDF ↓'}).click();const file=await download;assert.match(file.suggestedFilename(),/^DEMO-iDrive-etat-des-lieux-departure-/);const local=await file.path();assert.ok(fs.readFileSync(local).subarray(0,8).toString()==='%PDF-1.4');
  await sc.getByRole('button',{name:'Faire le retour →'}).click();await sc.getByRole('button',{name:'Remplir les 6 vues fictives'}).click();await sc.getByRole('button',{name:'Continuer vers les relevés →'}).click();await sc.locator('#scKm').fill('11999');await sc.locator('#scFuel').fill('75');await sc.getByRole('button',{name:'Vérifier et signer →'}).click();await sc.getByText(/Vérifiez le kilométrage/).waitFor();
  await sc.locator('#scKm').fill('12150');await sc.getByRole('button',{name:'Vérifier et signer →'}).click();await sc.getByRole('button',{name:'Signature fictive de test'}).click();await sc.locator('#scAck').check();await sc.getByRole('button',{name:'Signer et enregistrer →'}).click();await sc.getByText('État des lieux enregistré et verrouillé.',{exact:true}).waitFor();
  await sc.getByRole('button',{name:'Comparer départ / retour'}).click();await sc.locator('.sc-compare').waitFor();assert.match(await sc.locator('.sc-deltas').innerText(),/150\s*km/);await fit();
  await sc.locator('.sc-nav [data-sc="history"]').click();await sc.locator('.sc-history article').first().waitFor();assert.equal(await sc.locator('.sc-history article').count(),5);await fit();assert.deepEqual(errors,[]);console.log(width+'px départ, upload, dommage, signature, PDF, retour, historique et comparaison OK');
 }catch(e){console.error(width,errors,await page.locator('body').innerText().then(x=>x.slice(0,2500)));throw e}finally{await page.close()}
}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{for(const width of [1440,390])await run(browser,width)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
