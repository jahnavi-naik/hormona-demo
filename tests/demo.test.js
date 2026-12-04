import {test} from 'node:test';
import assert from 'node:assert/strict';
import {demoData,insights,localDate,cycleInfo,patternResearch} from '../src/domain.js';
test('fictional Sofia records preserve the rehearsed comparison and vary daily context',()=>{
 const data=demoData(),logs=Object.values(data.logs);
 assert.equal(data.products.length,3);
 assert.ok(data.products.every(p=>p.ingredients.length>0));
 assert.ok(logs.every(log=>log.products.every(id=>data.products.some(product=>product.id===id))));
 assert.equal(data.demo,true);assert.equal(data.profile.name,'Sofia');
 assert.equal(logs.length,27);assert.equal(data.logs[localDate()],undefined);
 assert.match(insights(data).find(s=>s.product?.id==='demo-cream'&&s.symptom==='Breakouts').body,/9 of 13.*0 of 14/);
 const rash=insights(data).find(s=>s.symptom==='Itchy rash'&&s.product?.id==='demo-fragrance');
 assert.match(rash.body,/8 of 11.*0 of 16/);
 assert.equal(patternResearch(rash,data)[0].ingredient,'Fragrance');
 assert.ok(new Set(logs.map(l=>l.sleep)).size>3);
 assert.ok(new Set(logs.map(l=>l.mood)).size>2);
 assert.ok(logs.filter(l=>l.notes).length>=6);
 for(const log of logs){if(log.flow!=='None')assert.equal(cycleInfo(log.date,data.profile).phase,'Menstrual');}
 data.logs[localDate()]={date:localDate(),symptoms:{Breakouts:1},products:['demo-cream'],sleep:7,energy:3,mood:'Okay',flow:'None',notes:''};
 assert.match(insights(data).find(s=>s.product?.id==='demo-cream'&&s.symptom==='Breakouts').body,/10 of 14.*0 of 14/);
 assert.equal(Object.keys(demoData().logs).length,27);
});
