/* Recette navigateur hors ligne : aucune connexion aux comptes ni mutation réelle.
 * npm install --no-save playwright@1.62.1 ; npx playwright install chromium
 * node tests/phase4-browser.cjs (CHROMIUM_PATH optionnel)
 */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const html='<!doctype html><html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="loader"></div><div id="loginGate"></div><div id="app"></div><button id="chatOpen"></button><div id="chatPanel"></div></body></html>';
const icon=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZsAAAAASUVORK5CYII=','base64');
async function setup(browser,width,role){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
 page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(String(e)));
 // The only non-document requests permitted are a tiny synthetic image fixture.
 await page.route('**/*',r=>r.abort());await page.route('**/*.{webp,jpg,jpeg,png}',r=>r.fulfill({contentType:'image/png',body:icon}));await page.route('https://idrive.test/',r=>r.fulfill({contentType:'text/html',body:html}));await page.goto('https://idrive.test/');
 for(const f of ['styles.css','theme.css','experience.css'])await page.addStyleTag({content:fs.readFileSync(path.join(root,f),'utf8')});
 for(const f of ['core.js','backend.js','vehicle-media.js','admin-dashboard.js','manual-quotes.js','payments.js','fleet-data.js','experience.js','connected.js'])await page.addScriptTag({path:path.join(root,f)});
 await page.evaluate(async role=>{
  window.calls=[];let me=role==='admin'?{id:'admin-test',name:'Admin test',email:'admin@example.invalid',role:'admin'}:null,res=[];
  const rows=DriveExperience.reference(DriveFleet,true),today=new Date();const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(today).map(x=>[x.type,x.value]));const day=parts.year+'-'+parts.month+'-'+parts.day;
  if(role==='admin'){const car=rows.find(v=>/RS3/.test(v.model));res=[{id:'test-reservation',vehicle_id:car.id,customer_id:'customer-test',start_date:day,end_date:DriveCore.addDays(day,3),daily_rate_cents:car.daily_rate_cents,option_daily_cents:0,total_cents:car.daily_rate_cents*3,status:'pending',options:[],created_at:new Date().toISOString(),vehicle:car,customer:{display_name:'Client fictif'}}];location.hash='admin'}
  const api={identity:async()=>me,data:async()=>{calls.push('private');return {vehicles:rows,favorites:[],reservations:res}},manualQuotes:async()=>[],testPayments:async()=>[],onAuthChange(){},signIn:async()=>{me={id:'u1',name:'Test',email:'test@example.invalid',role:'client'}},availability:async()=>{calls.push('availability');return rows.filter(v=>!v.on_request).map(v=>v.id)},quote:async p=>{let v=rows.find(x=>x.id===p.vehicleId),q=DriveBackend.estimate(v,p.start,p.end,p.options,DriveCore);return {...q,dailyRate:v.daily_rate_cents,optionDaily:q.extras/q.days}},reserveQuoted:async p=>{calls.push('reserve');let r={id:'r1',vehicle_id:p.vehicleId,customer_id:'u1',start_date:p.start,end_date:p.end,daily_rate_cents:p.quote.dailyRate,option_daily_cents:p.quote.optionDaily,total_cents:p.quote.total,status:'pending',options:p.options,created_at:new Date().toISOString(),vehicle:rows.find(v=>v.id===p.vehicleId)};res=[r];return r},reservationEvents:async()=>[]};await startConnectedIDrive(api)
 },role);
 const fit=async(label)=>{let dim=await page.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(dim.scroll<=dim.w+2,`${label} ${width}px overflow ${JSON.stringify(dim)}`)};
 return {page,errors,fit};
}
async function client(browser,width){const {page,errors,fit}=await setup(browser,width,'client');try{
 await page.getByRole('heading',{name:'La route. À votre façon.'}).waitFor();await fit('guest home');assert.deepEqual(await page.evaluate(()=>calls),[]);
 await page.getByRole('button',{name:'Explorer le catalogue',exact:true}).click();await page.getByLabel('Rechercher un modèle').fill('audi rs3');await page.locator('#xResults .x-card').first().waitFor();assert.equal(await page.locator('#xResults .x-card').count(),4);await fit('guest catalogue');
 await page.locator('#xResults [data-x-compare]').first().click();await page.getByRole('link',{name:'Comparer (1)'}).click();await page.locator('.x-compare').waitFor();await fit('guest comparison');
 await page.getByRole('button',{name:'Voir les dates'}).click();await page.locator('#xDates').waitFor();await fit('guest detail');
 const start=await page.locator('#xStart').inputValue(),end=await page.locator('#xEnd').inputValue();assert.match(await page.locator('#xGuestEstimate').innerText(),/30 %/);
 await page.getByRole('button',{name:'Se connecter pour réserver'}).click();assert.deepEqual(await page.evaluate(()=>calls),[]);await page.getByLabel('Email',{exact:true}).fill('test@example.invalid');await page.getByLabel('Mot de passe',{exact:true}).fill('not-real');await page.getByRole('button',{name:'Se connecter',exact:true}).click();
 await page.getByRole('heading',{name:'Dates et véhicule'}).waitFor();assert.equal(await page.locator('#bStart').inputValue(),start);assert.equal(await page.locator('#bEnd').inputValue(),end);await fit('connected booking');assert.equal(await page.evaluate(()=>calls.filter(x=>x==='private').length),1);
 await page.getByRole('button',{name:'Vérifier la disponibilité'}).click();await page.getByRole('heading',{name:'Options',exact:true}).waitFor();await fit('options');await page.getByRole('button',{name:'Obtenir mon devis'}).click();await page.getByRole('heading',{name:'Vérifiez votre demande'}).waitFor();await fit('review');await page.getByRole('button',{name:'Accepter le devis et envoyer'}).click();await page.getByRole('heading',{name:'Demande enregistrée'}).waitFor();assert.equal(await page.evaluate(()=>calls.filter(x=>x==='reserve').length),1);
 await page.getByRole('button',{name:'Mes réservations',exact:true}).click();await page.getByText('En validation',{exact:false}).first().waitFor();await fit('client');assert.deepEqual(errors,[]);console.log(`${width}px guest → compare → login → booking → client OK`)
 }finally{await page.close()}}
async function admin(browser,width){const {page,errors,fit}=await setup(browser,width,'admin');try{
 await page.getByRole('heading',{name:'Vue d’ensemble',exact:true}).waitFor();await fit('admin studio');await page.getByRole('button',{name:'Planning',exact:true}).click();await page.getByLabel('Rechercher un véhicule').fill('Audi RS3');await page.getByRole('button',{name:'Filtrer',exact:true}).click();await fit('admin planning');await page.getByRole('button',{name:/Voir la réservation/}).first().click();await page.getByText('Réf. test-reservation',{exact:false}).first().waitFor();await fit('admin reservations');assert.equal(await page.evaluate(()=>calls.includes('reserve')),false);assert.deepEqual(errors,[]);console.log(`${width}px admin → planning filtré → réservation OK`)
 }finally{await page.close()}}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{for(const width of [1440,390,320]){await client(browser,width);await admin(browser,width)}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
