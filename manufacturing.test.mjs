import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as M from './manufacturing.js';
import * as R from './research.js';
import * as E from './engine.js';
import {partById} from './equipment.js';
import {report} from './finance.js';

const part='ceramic-plate',recipe=M.recipeByPart(part);
const fresh=()=>C.newCampaign('Manufacturing Tests',7);
const clone=value=>JSON.parse(JSON.stringify(value));
const stock=s=>s.spares.filter(id=>id===part).length;
const research=(s,id)=>{
 const active=C.assignResearch(s,id);
 return C.advanceMinutes(active,R.researchMinutes(active,R.projectById(id)));
}; // same forecast as UI
const ready=()=>{
 let s=C.changeWorkforce(fresh(),'scientists',5);
 s=C.changeWorkforce(s,'engineers',2);
 s=research(s,'field-maintenance');
 return research(s,'composite-materials');
}; // authentic funded blueprint and prototype
const storageFor=s=>{
 const data=new Map([[C.campaignKey,JSON.stringify(s)]]);
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}; // localStorage adapter

test('blueprint, staffing, quantity, funds and single open order are enforced before funding',()=>{
 const original=fresh();
 assert.equal(C.partPrice(partById(part)),2400);
 assert.equal(recipe.unitCost,1400);assert.equal(recipe.minEngineers,2);
 assert.throws(()=>C.startManufacturing(original,part,1),/unlock the blueprint/);
 assert.throws(()=>C.startManufacturing(original,'unknown',1),/valid manufacturing blueprint/);
 const s=ready(),snapshot=clone(s),short=C.changeWorkforce(s,'engineers',-1);
 assert.equal(stock(s),1);assert.equal(M.productionMinutes(short,recipe,1),null);
 assert.throws(()=>C.startManufacturing(short,part,1),/hire 1 more general engineer/);
 for(const n of [0,-1,.5,NaN,11])assert.throws(()=>C.startManufacturing(s,part,n),/quantity/);
 const broke=C.developerCampaignEdit(s,{type:'credits',amount:-s.credits},true);
 assert.throws(()=>C.startManufacturing(broke,part,1),/Insufficient credits/);
 const active=C.startManufacturing(s,part,2);
 assert.deepEqual(s,snapshot);assert.equal(active.credits,s.credits-2800);
 assert.equal(report(active,'all').costs.manufacturing,2800);
 assert.equal(M.productionMinutes(active,recipe,2),600);
 assert.throws(()=>C.startManufacturing(active,part,1),/Finish the existing/);
 assert.throws(()=>C.startManufacturing(C.pauseManufacturing(active),part,1),/Finish the existing/);
}); // no payment on any rejected operation

test('per-unit deliveries, pause and resume, payroll and actual fitting use existing inventory',()=>{
 const s=ready(),start=C.startManufacturing(s,part,2);
 let next=C.advanceClock(start,4);assert.equal(M.openOrder(next).work,80);assert.equal(stock(next),1);
 const first=C.advanceClock(next,1);assert.equal(stock(first),2);
 assert.deepEqual(M.producedBetween(next,first),[{orderId:'manufacturing-1',quantity:1}]);
 next=C.pauseManufacturing(first);const afterWait=C.advanceClock(next,2);
 assert.equal(stock(afterWait),2);assert.equal(M.openOrder(afterWait).work,100);
 assert.equal(afterWait.credits,next.credits-C.payroll(next)); // crossed midnight
 const credits=afterWait.credits,resumed=C.resumeManufacturing(afterWait);
 assert.equal(resumed.credits,credits);
 next=C.advanceClock(resumed,5);assert.equal(stock(next),3);assert.equal(M.openOrder(next),null);
 assert.equal(next.manufacturing.orders[0].completedMinute,next.minute);
 assert.equal(next.ledger.filter(row=>row.category==='manufacturing').length,1);
 assert.deepEqual(M.producedBetween(resumed,next),[{orderId:'manufacturing-1',quantity:1}]);
 const disk=storageFor(next),loaded=C.readCampaign(disk).state;
 assert.deepEqual(loaded,next);assert.deepEqual(M.producedBetween(next,loaded),[]);
 assert.equal(stock(C.advanceClock(loaded,24)),3); // no double delivery across reload or idle time
 const choice=C.shopChoices(loaded,'atlas').find(c=>c.id===part&&c.spare);
 assert.ok(choice);const fitted=C.equipPart(loaded,'atlas',part,choice.mount,true);
 assert.equal(fitted.credits,loaded.credits);assert.equal(stock(fitted),2);
 assert.ok(fitted.mechs.atlas.loadout.items.some(item=>item.definitionId===part));
 assert.equal(C.startManufacturing(next,part,1).manufacturing.orders[1].id,'manufacturing-2');
}); // produced items really work in the garage

test('chief engineer boosts work, research and production progress independently through mission settlement',()=>{
 let s=ready();s=C.hireSpecialist(s,'scientist-flux');
 s=C.assignLeader(s,'chiefEngineering','scientist-flux');
 assert.equal(R.engineeringRate(s),26);
 s=C.startManufacturing(s,part,2);s=C.assignResearch(s,'supply-logistics');
 assert.equal(M.productionMinutes(s,recipe,2),462);
 s=C.advanceClock(s,1);
 assert.equal(M.openOrder(s).work,26);assert.equal(s.research.projects['supply-logistics'].work,50);
 s=C.acceptContract(s,'contract-1',['atlas']);
 for(const mutate of [C.pauseManufacturing,C.resumeManufacturing,v=>C.startManufacturing(v,part,1),v=>C.changeWorkforce(v,'engineers',-1)])assert.throws(()=>mutate(s),/current contract/);
 const g=C.createBattle(s);E.forceBattleOutcome(g,'win');
 const result=C.battleResult(s,g),next=C.settleContract(s,result);
 assert.equal(M.openOrder(next).work,104);assert.equal(stock(next),2);
 assert.deepEqual(next.lastReport.manufactured,[{orderId:'manufacturing-1',quantity:1}]);
 assert.equal(next.research.projects['supply-logistics'].work,200);
 assert.throws(()=>C.settleContract(next,result),/matching active contract/);
 const finished=C.advanceClock(next,4);
 assert.equal(M.openOrder(finished),null);assert.ok(R.hasResearch(finished,'supply-logistics'));assert.equal(stock(finished),3);
 assert.ok(recipe.unitCost<C.partPrice(partById(part),finished));
}); // same campaign clock, mission handoff and finance logic

test('engineer layoffs pause only affected production while independent scientific activity continues',()=>{
 let s=ready();
 s=C.startManufacturing(C.assignResearch(s,'supply-logistics'),part,1);
 s=C.advanceClock(s,2);s=C.changeWorkforce(s,'engineers',-1);
 assert.equal(M.openOrder(s).paused,true);assert.equal(M.openOrder(s).work,40);
 assert.equal(s.research.active.projectId,'supply-logistics');
 assert.throws(()=>C.resumeManufacturing(s),/hire 1 more general engineer/);
 const after=C.advanceClock(s,1);assert.equal(M.openOrder(after).work,40);
 assert.equal(after.research.projects['supply-logistics'].work,150);
 s=C.changeWorkforce(after,'engineers',1);assert.equal(M.openOrder(s).paused,true);
 s=C.resumeManufacturing(s);s=C.advanceClock(s,3);
 assert.equal(M.openOrder(s),null);assert.equal(stock(s),2);
}); // no auto-resume, no unpaid materials lost

test('save migration, corrupt order detection and developer time use the authoritative scheduler',()=>{
 const old=C.acceptContract(ready(),'contract-1',['atlas']);delete old.manufacturing;
 const disk=storageFor(old),migrated=C.readCampaign(disk).state;
 assert.deepEqual(migrated.manufacturing,M.newManufacturing());assert.deepEqual(migrated.active,old.active);
 assert.deepEqual(migrated.ledger,old.ledger);assert.equal(migrated.credits,old.credits);assert.deepEqual(migrated.spares,old.spares);
 assert.deepEqual(JSON.parse(disk.getItem(C.campaignKey)),migrated);
 const running=C.startManufacturing(ready(),part,1);
 for(const corrupt of [
  s=>{s.manufacturing.orders[0].quantity=2;}, // mismatched payment
  s=>{s.manufacturing.orders[0].partId='armor-plate';}, // no recipe
  s=>{s.manufacturing.orders[0].work=101;}, // exceeds funded work
  s=>{s.manufacturing.orders[0].completedMinute=s.minute;}, // invalid completion
  s=>{delete s.manufacturing;} // paid record must not disappear
 ]){
  const broken=clone(running);corrupt(broken);const d=storageFor(broken);
  assert.throws(()=>C.readCampaign(d),/manufacturing/);
  assert.deepEqual(JSON.parse(d.getItem(C.campaignKey)),broken);
 } // invalid saves never silently rewritten
 const advanced=C.developerCampaignEdit(running,{type:'time',hours:48},true);
 assert.equal(M.openOrder(advanced),null);assert.equal(stock(advanced),2);
 assert.equal(advanced.ledger.filter(row=>row.category==='manufacturing').length,1);
}); // migration and shared clock
