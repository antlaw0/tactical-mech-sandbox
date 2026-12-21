import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as B from './facilities.js';
import * as R from './research.js';
import * as E from './engine.js';
import * as D from './developer-console.js';
import {report,dailyPlan} from './finance.js';
import {campaignStorage} from './tools/campaign-fixtures.mjs';
const fresh=()=>C.newCampaign('Base test',42);
const complete=(s,id)=>C.advanceMinutes(C.constructFacility(s,id),B.facilityById(id).minutes);
const staffed=(s,id,n)=>C.changeFacilityWorkers(complete(s,id),id,n);
test('legacy save migration preserves cash, ledger and accepted deployment',()=>{
 const s=C.acceptContract(fresh(),fresh().board[0].id,['atlas']);
 const old=structuredClone(s);delete old.base;
 const disk=campaignStorage();disk.setItem(C.campaignKey,JSON.stringify(old));
 const result=C.readCampaign(disk);
 assert.deepEqual(result.state,s);assert.equal(C.readCampaign(disk).raw,result.raw);
 assert.equal(C.payroll(result.state),850);
 assert.throws(()=>C.constructFacility(result.state,'commercial'),/deployment|contract/i);
}); // migration and lock
test('construction is funded once and completes exactly at the scheduled minute',()=>{
 const s=fresh(),building=C.constructFacility(s,'commercial');
 assert.equal(building.credits,7500);assert.equal(s.credits,10000);
 assert.equal(C.nextEventMinutes(building),360);
 assert.throws(()=>C.constructFacility(building,'commercial'),/unbuilt/);
 assert.throws(()=>C.changeFacilityWorkers(building,'commercial',1),/construction/);
 const early=C.advanceMinutes(building,359);
 assert.equal(B.built(early,'commercial'),false);assert.equal(C.nextEventMinutes(early),1);
 const ready=C.advanceMinutes(early,1);assert.equal(B.built(ready,'commercial'),true);
 assert.deepEqual(B.completedBetween(early,ready).map(f=>f.id),['commercial']);
 assert.deepEqual(B.rates(ready,'commercial'),{income:0,wages:0,upkeep:100});
 assert.deepEqual(ready.base.facilities.commercial.ticks,{income:0,wages:0,upkeep:0});
}); // exact event
test('staffing is bounded, funded, scaled and applies full staffing bonus only at capacity',()=>{
 let s=complete(fresh(),'commercial');
 s=C.changeFacilityWorkers(s,'commercial',1);assert.equal(s.credits,7400);
 assert.deepEqual(B.rates(s,'commercial'),{income:300,wages:100,upkeep:100});
 s=C.changeFacilityWorkers(s,'commercial',3);
 assert.deepEqual(B.rates(s,'commercial'),{income:1320,wages:400,upkeep:100});
 assert.throws(()=>C.changeFacilityWorkers(s,'commercial',1),/capacity/);
 assert.throws(()=>C.changeFacilityWorkers(s,'commercial',-5),/capacity/);
 assert.throws(()=>C.changeFacilityWorkers(s,'commercial',0.5),/capacity/);
 s=C.changeFacilityWorkers(s,'commercial',-1);
 assert.equal(B.rates(s,'commercial').income,900);
 const broke=C.developerCampaignEdit(s,{type:'credits',amount:-s.credits},true);
 assert.throws(()=>C.changeFacilityWorkers(broke,'commercial',1),/Insufficient/);
 assert.throws(()=>C.constructFacility(broke,'laboratory'),/Insufficient/);
}); // staffing
test('prorated flows and fractional carry are independent of time step size and save/reload',()=>{
 let s=staffed(fresh(),'commercial',4);
 const expected=C.advanceMinutes(s,1080);
 assert.equal(C.nextPassiveIncome(s),990);
 assert.equal(C.payroll(s),1225);
 assert.equal(dailyPlan(s,C.payroll(s),C.nextPassiveIncome(s)).afterPayroll,expected.credits);
 for(let i=0;i<72;i++)s=C.advanceMinutes(s,15);
 assert.deepEqual(s,expected);
 const r=report(s,'today');assert.equal(r.sources.facilityIncome,990);assert.equal(r.costs.facilitySalary,300);assert.equal(r.costs.facilityUpkeep,75);
 s=C.advanceMinutes(s,1);const disk=campaignStorage(s);s=C.readCampaign(disk).state;
 assert.deepEqual(C.advanceMinutes(s,1439),C.advanceMinutes(expected,1440));
}); // accounting
test('late hiring cannot collect full-day income, dismissal cannot erase accrued wages',()=>{
 let s=complete(fresh(),'commercial');
 s=C.advanceMinutes(s,1079);s=C.changeFacilityWorkers(s,'commercial',4);
 s=C.advanceMinutes(s,1);
 assert.equal(report(s,'today').sources.facilityIncome??0,0);
 assert.equal(s.base.facilities.commercial.ticks.income,1320);
 s=C.advanceMinutes(s,144);s=C.changeFacilityWorkers(s,'commercial',-4);
 const due=B.midnightFlows(s,true)[0];assert.equal(due.wages,40);assert.equal(due.income,132);
 s=C.advanceMinutes(s,1296);assert.equal(report(s,'today').costs.facilitySalary,40);
}); // abuse regression
test('research and manufacturing bonuses scale without bypassing actual R&D staffing',()=>{
 let s=complete(fresh(),'laboratory');s=C.changeFacilityWorkers(s,'laboratory',2);
 const p=R.projectById('field-maintenance');
 assert.equal(R.researchRate(s,p),0);assert.throws(()=>C.assignResearch(s,p.id),/Requirements/);
 s=C.changeWorkforce(s,'scientists',5);assert.equal(R.researchRate(s,p),58);
 s=C.changeFacilityWorkers(s,'laboratory',-1);assert.equal(R.researchRate(s,p),53);
 s=C.developerCampaignEdit(s,{type:'credits',amount:10000},true);
 s=staffed(s,'workshop',2);s=C.changeWorkforce(s,'engineers',2);
 assert.equal(R.engineeringRate(s),23);
 s=C.changeFacilityWorkers(s,'workshop',-2);assert.equal(R.engineeringRate(s),20);
}); // real rates and prerequisites
test('mission settlement crossing midnight separates positive passive income from expenses',()=>{
 let s=staffed(fresh(),'commercial',4);s=C.advanceMinutes(s,960);
 const accepted=C.acceptContract(s,s.board[0].id,['atlas']);
 assert.throws(()=>C.changeFacilityWorkers(accepted,'commercial',-1),/contract/);
 const next=C.settleContract(accepted,C.battleResult(accepted,C.createBattle(accepted),true));
 assert.equal(next.lastReport.passiveIncome,990);assert.equal(next.lastReport.upkeep,1225);
 assert.ok(next.credits>=0);
}); // tactical boundary
test('invalid facility state is rejected and migrated developer undo remains usable',()=>{
 const s=complete(fresh(),'commercial'),bad=structuredClone(s);bad.base.facilities.commercial.workers=5;
 assert.throws(()=>C.validateCampaign(bad),/facility/);
 const before=fresh(),after=C.developerCampaignEdit(before,{type:'credits',amount:100},true);
 delete before.base;delete after.base;
 const disk=campaignStorage();disk.setItem(C.campaignKey,JSON.stringify(after));
 disk.setItem(D.debugUndoKey,JSON.stringify({before:JSON.stringify(before),after:JSON.stringify(after)}));
 const loaded=C.readCampaign(disk);
 assert.deepEqual(D.undoDeveloperEdit(disk,loaded.state,loaded.raw,true).state,fresh());
}); // integrity and prior undo
