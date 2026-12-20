import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as R from './research.js';
import * as E from './engine.js';
import {partById} from './equipment.js';
import {report} from './finance.js';

const fresh=()=>C.newCampaign('Research Corps',7);
const hire=(s=fresh(),id='scientist-ion')=>C.hireScientist(s,id);
const start=(s,id='field-maintenance',scientist='scientist-ion')=>C.assignResearch(s,id,scientist);
const complete=(s,id,scientist='scientist-ion')=>{
 const active=start(s,id,scientist),project=R.projectById(id);
 return C.advanceClock(active,R.researchHours(active,project,R.scientistById(scientist)));
}; // same forecast used in UI
const clone=s=>JSON.parse(JSON.stringify(s));

test('old saves migrate without additional expenses, staff or altered pending deployments',()=>{
 const old=C.acceptContract(fresh(),'contract-1',['atlas']);delete old.research;
 const disk=new Map([[C.campaignKey,JSON.stringify(old)]]),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
 const {state}=C.readCampaign(storage);
 assert.deepEqual(state.research,R.newResearch());
 assert.equal(C.payroll(state),850);assert.equal(state.credits,old.credits);
 assert.deepEqual(state.active,old.active);assert.deepEqual(state.ledger,old.ledger);
 assert.deepEqual(JSON.parse(disk.get(C.campaignKey)),state);
 const malformed=clone(state);malformed.research.version=999;disk.set(C.campaignKey,JSON.stringify(malformed));
 assert.throws(()=>C.readCampaign(storage),/research/);assert.deepEqual(JSON.parse(disk.get(C.campaignKey)),malformed);
}); // migration is additive and atomic

test('hire, rank-based rate, pause, reassign, switch and dismiss retain funded work',()=>{
 const original=fresh(),hired=hire(original);
 assert.equal(original.credits,10000);assert.equal(hired.credits,8500);assert.equal(C.payroll(hired),1150);
 let s=start(hired);assert.equal(s.credits,7900);
 const p=R.projectById('field-maintenance');
 assert.equal(R.researchHours(s,p,R.scientistById('scientist-ion')),5);
 s=C.advanceClock(s,2);assert.equal(s.research.projects[p.id].work,170);
 s=C.pauseResearch(s);s=C.advanceClock(s,2);assert.equal(s.research.projects[p.id].work,170);
 s=hire(s,'scientist-flux');s=start(s,p.id,'scientist-flux');assert.equal(R.researchHours(s,p,R.scientistById('scientist-flux')),4);
 s=C.advanceClock(s,1);assert.equal(s.research.projects[p.id].work,233);
 s=start(s,'supply-logistics','scientist-flux');assert.equal(R.researchStatus(s,p),'Paused');
 const balance=s.credits;s=start(s,p.id,'scientist-ion');assert.equal(s.credits,balance);
 s=C.renameScientist(s,'scientist-ion','Specter');assert.equal(R.employedScientists(s)[0].callsign,'Specter');
 s=C.dismissScientist(s,'scientist-ion');assert.equal(s.research.active,null);assert.equal(s.research.projects[p.id].work,233);
 assert.equal(C.payroll(s),1000);assert.equal(s.ledger.filter(r=>r.reference==='research-'+p.id).length,1);
}); // assignments, one-time funding and salary responsibility

test('locked projects, insufficient credits, malformed records and pending battles reject without mutation',()=>{
 const s=hire(),original=clone(s);
 assert.throws(()=>start(s,'composite-materials'),/prerequisite/);
 assert.throws(()=>start(s,'unknown'),/valid project/);assert.throws(()=>start(s,'field-maintenance','scientist-flux'),/employed/);
 assert.throws(()=>C.hireScientist(s,'scientist-ion'),/unavailable/);assert.deepEqual(s,original);
 const broke=C.developerCampaignEdit(s,{type:'credits',amount:-s.credits},true);
 assert.throws(()=>start(broke),/Insufficient/);assert.throws(()=>hire(broke,'scientist-flux'),/Insufficient/);
 const active=C.acceptContract(start(s),'contract-1',['atlas']);
 for(const mutation of [a=>C.pauseResearch(a),a=>C.assignResearch(a,'supply-logistics','scientist-ion'),a=>C.dismissScientist(a,'scientist-ion'),a=>hire(a,'scientist-flux')])assert.throws(()=>mutation(active),/current contract/);
 const corrupt=clone(start(s));corrupt.research.projects['field-maintenance'].work=400;
 assert.throws(()=>C.validateCampaign(corrupt),/research/);
 const unpaid=clone(start(s));unpaid.research.projects['field-maintenance'].startedHour=1;
 assert.throws(()=>C.validateCampaign(unpaid),/research/);
}); // model authority

test('mission time, payroll boundary, completion notification, prototype and actual repair discount',()=>{
 let s=hire();s=C.advanceClock(s,21);s=start(s);
 s=C.advanceClock(s,2);assert.equal(s.hour,23);assert.equal(s.research.projects['field-maintenance'].work,170);
 s=C.acceptContract(s,'contract-1',['atlas']);const g=C.createBattle(s);
 g.units.find(u=>u.team==='friendly').hp-=10;
 E.forceBattleOutcome(g,'win');
 const result=C.battleResult(s,g),next=C.settleContract(s,result);
 assert.equal(next.hour,26);assert.equal(next.research.projects['field-maintenance'].completedHour,26);
 assert.deepEqual(next.lastReport.researchCompleted,['field-maintenance']);assert.equal(next.lastReport.upkeep,1150);
 assert.equal(next.ledger.filter(r=>r.category==='scienceSalary').length,1);
 assert.equal(next.lastReport.condition[0].repairCost,120);assert.equal(C.repairQuote(next.mechs.atlas,next),120);
 const repaired=C.repairMech(next,'atlas');assert.equal(repaired.credits,next.credits-120);
 assert.throws(()=>C.settleContract(next,result),/matching active contract/);
 s=complete(repaired,'composite-materials');assert.deepEqual(R.blueprints(s),['ceramic-plate']);
 assert.equal(s.spares.filter(id=>id==='ceramic-plate').length,1);
 const after=C.advanceClock(s,24);assert.deepEqual(after.spares,s.spares);
 assert.throws(()=>start(after,'composite-materials'),/already completed/);
 assert.equal(report(after,'all').costs.scienceSalary,600);
}); // actual mission settlement, not a separate timer

test('procurement and munitions technologies apply to actual charges without altering existing inventory or factory prices',()=>{
 let s=hire(fresh(),'scientist-vector');s=complete(s,'supply-logistics','scientist-vector');
 const part=partById('head-tactical'),baseline=C.partPrice(part),price=C.partPrice(part,s);
 assert.equal(price,Math.round(baseline*.9));
 const choice=C.shopChoices(s,'atlas').find(p=>p.id===part.id);assert.equal(choice.price,price);
 let purchased=C.purchasePart(s,part.id);assert.equal(s.credits-purchased.credits,price);
 purchased=C.equipPart(purchased,'atlas',part.id,choice.mount,true);assert.equal(s.credits-purchased.credits,price);
 assert.equal(s.credits-C.equipPart(s,'atlas',part.id,choice.mount).credits,price);
 s=complete(s,'munitions-logistics','scientist-vector');
 s=C.acceptContract(s,'contract-1',['atlas']);const game=C.createBattle(s),unit=game.units[0];
 const weapon=E.weaponsFor(unit).find(w=>w.ammoType==='heavy');unit.magazines[weapon.id]-=1;
 E.forceBattleOutcome(game,'win');
 const result=C.battleResult(s,game),next=C.settleContract(s,result);
 assert.equal(next.lastReport.rows.find(r=>r.label.includes('heavy ammunition')).amount,-Math.round(C.ammoPrices.heavy*.9));
 assert.equal(C.mechOffers()[0].price,C.mechOffers(fresh())[0].price);
}); // current catalog and tactical protocol remain unchanged

test('developer time uses the same scheduler and saved research survives reload',()=>{
 const s=start(hire()),next=C.developerCampaignEdit(s,{type:'time',hours:48},true);
 assert.equal(next.research.projects['field-maintenance'].completedHour,5);
 assert.equal(next.ledger.filter(r=>r.category==='scienceSalary').length,2);
 const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
 C.writeCampaign(storage,next,null);assert.deepEqual(C.readCampaign(storage).state,next);
}); // developer progression, not wall-clock
