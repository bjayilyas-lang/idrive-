const test=require('node:test'),a=require('node:assert/strict'),J=require('../journey-experience.js'),C=require('../core.js');
const today='2026-12-26',base=J.fresh(today);
const car=(id,config={})=>({id,brand:'Test',model:id,seats:5,category:'Sportive',daily_rate_cents:24999,is_active:true,...config});
test('date interval and budget validation are strict including leap dates',()=>{
 a.equal(J.validate(base,today).days,2);a.equal(J.validate({...base,start:'2026-12-25'},today).ok,false);
 for(const end of ['2026-12-26','2026-12-25','2027-12-27','2027-02-29',''])a.equal(J.validate({...base,end},today).ok,false,end);
 for(const budget of ['-2','0','12.5','1000001','abc'])a.equal(J.validate({...base,budget},today).ok,false,budget);
 a.equal(J.validate({...base,budget:'500'},today).ok,true);a.equal(J.validate({...base,people:9},today).ok,false);
});
test('base cents and 30/70 rounded exactly, no on-request price',()=>{
 a.deepEqual(J.estimate(car('a'),2),{total:49998,deposit:14999,balance:34999,daily:24999,days:2});
 a.equal(J.estimate(car('q',{on_request:true}),2),null);a.equal(J.estimate(car('zero',{daily_rate_cents:0}),2),null);a.equal(J.estimate(car('a'),366),null);
});
test('hard total cap, seats, active status, missing rates and duplicates are handled',()=>{
 const rows=[car('fit'),car('tooMuch',{daily_rate_cents:25001}),car('small',{seats:2}),car('inactive',{is_active:false}),car('quote',{on_request:true}),car('unknown',{daily_rate_cents:null}),car('fit')];
 const rowsFit=J.candidates(rows,{...base,people:5,budget:'500'},today);a.deepEqual(rowsFit.map(r=>r.v.id),['fit']);a.ok(J.candidates(rows,{...base,people:5},today).some(r=>r.v.id==='quote'));a.equal(J.candidates(rows,{...base,budget:'10'},today).length,0);
});
test('occasion orders real category suggestions differently, no availability inference',()=>{
 const rows=[car('sports'),car('berline',{category:'Premium berline'}),car('suv',{category:'Premium SUV'}),car('event',{category:'Événement',on_request:true})];
 a.equal(J.candidates(rows,base,today)[0].v.id,'sports');a.equal(J.candidates(rows,{...base,theme:'roadtrip'},today)[0].v.id,'suv');a.equal(J.candidates(rows,{...base,theme:'wedding'},today)[0].v.id,'berline');
});
test('itinerary reacts to selected wishes and carnet is not a reservation',()=>{
 const p={...base,theme:'wedding',wishes:['photo','food','bogus','photo']},r=J.candidates([car('one')],p,today)[0];const steps=J.itinerary(p);a.equal(steps.length,5);a.equal(steps[0].name,'Les préparatifs');a.equal(steps.filter(s=>s.name==='Souvenirs photo').length,1);a.equal(steps.at(-1).name,'Après la fête');
 const text=J.planText(p,r,today);a.match(text,/projet non réservé/);a.match(text,/30 %/);a.match(text,/Ni disponibilité ni service confirmé/);a.match(text,/Souvenirs photo/);a.ok(!text.includes('bogus'));a.equal(J.planText({...p,start:'2026-12-25'},r,today),'');
});
