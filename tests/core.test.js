const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('../core.js');
const car={id:'208',city:'Rennes',available:true,price:55};
test('civil dates, invalid date, leap year and DST boundaries',()=>{
  assert.equal(c.rentalDays('2026-03-28','2026-03-30'),2);
  assert.equal(c.rentalDays('2028-02-28','2028-03-01'),2);
  assert.equal(c.rentalDays('2026-02-30','2026-03-04'),0);
  assert.equal(c.rentalDays('2026-04-04','2026-04-04'),0);
  assert.equal(c.rentalDays('2026-04-05','2026-04-04'),0);
  assert.equal(c.addDays('2026-12-31',1),'2027-01-01');
});
test('price follows selected vehicle, dates and boolean options',()=>{
  assert.deepEqual(c.quote(car,'2027-01-01','2027-01-08',{optInsurance:true,optDriver:true,bogus:true}),{days:7,extra:18,rental:385,options:126,total:511});
  assert.equal(c.quote({...car,price:100},'2027-01-01','2027-01-03',{}).total,200);
  assert.equal(c.quote(car,'2027-01-01','2027-01-01'),null);
});
test('availability conflicts use half-open date ranges and cancelled records do not block',()=>{
  const r={id:'R',carId:'208',start:'2027-01-03',end:'2027-01-06',status:'Confirmée'};
  assert.equal(c.hasConflict([r],'208','2027-01-01','2027-01-03'),false);
  assert.equal(c.hasConflict([r],'208','2027-01-02','2027-01-04'),true);
  assert.equal(c.hasConflict([r],'208','2027-01-06','2027-01-07'),false);
  assert.equal(c.hasConflict([r],'208','2027-01-04','2027-01-05','R'),false);
  assert.equal(c.hasConflict([{...r,status:'Annulée'}],'208','2027-01-04','2027-01-05'),false);
});
test('booking rejects invalid city, past dates, unavailable vehicle and overlaps',()=>{
  const today='2027-01-01';
  assert.equal(c.canBook(car,'Rennes','2027-01-02','2027-01-04',[],null,today),'');
  assert.match(c.canBook(car,'Paris','2027-01-02','2027-01-04',[],null,today),/ville/);
  assert.match(c.canBook(car,'Rennes','2026-12-30','2027-01-04',[],null,today),/passée/);
  assert.match(c.canBook({...car,available:false},'Rennes','2027-01-02','2027-01-04',[],null,today),/indisponible/);
  assert.match(c.canBook(car,'Rennes','2027-01-02','2027-01-04',[{id:'X',carId:'208',start:'2027-01-03',end:'2027-01-07',status:'En attente'}],null,today),/déjà réservé/);
});
test('storage safely handles malformed JSON, invalid shape and browser denial',()=>{
  assert.deepEqual(c.readJSON({getItem:()=>'{broken'},'x',[]),[]);
  assert.deepEqual(c.readJSON({getItem:()=>'"bad"'},'x',[],Array.isArray),[]);
  assert.deepEqual(c.readJSON(null,'x',[]),[]);
  assert.equal(c.writeJSON(null,'x',[]),false);
  let saved;const store={setItem:(k,v)=>saved=v,getItem:()=>saved};
  assert.equal(c.writeJSON(store,'x',[{id:1}]),true);
  assert.deepEqual(c.readJSON(store,'x',[]),[{id:1}]);
});
test('demo roles isolate routes in UI',()=>{
  for(const route of c.ADMIN_ROUTES){assert.equal(c.routeAllowed('client',route),false);assert.equal(c.routeAllowed('admin',route),true)}
  assert.equal(c.routeAllowed('','home'),false);
  assert.equal(c.routeAllowed('admin','booking'),false);
  assert.equal(c.routeAllowed('client','booking'),true);
});
test('balances agree and preserve cents',()=>{
  assert.deepEqual(c.balance([{type:'in',amount:0.1},{type:'in',amount:0.2},{type:'out',amount:0.4}]),{income:0.3,expense:0.4,net:-0.1});
});
