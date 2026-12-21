import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import {facilityFinance} from './facility-finance.js';
import {campaignStorage} from './tools/campaign-fixtures.mjs';
const fresh=()=>C.newCampaign('Payback test',42);
const build=(id='commercial')=>C.constructFacility(fresh(),id);
const ready=()=>C.advanceMinutes(build(),360);
const staffed=(n=1)=>C.changeFacilityWorkers(ready(),'commercial',n);
function advanceTo(s,minute){
 while(s.minute<minute)s=C.advanceMinutes(s,Math.min(1440,minute-s.minute));
 return s;
} // use the public one-day maximum advance

test('prospective payback and marginal staffing estimates use actual catalog rates',()=>{
 const initial=facilityFinance(fresh(),'commercial');
 assert.equal(initial.invested,0);
 assert.equal(initial.oneNet,100);
 assert.equal(initial.oneWorkerDays,26);
 assert.equal(initial.fullNet,820);
 assert.equal(initial.fullStaffDays,2900/820);
 const three=facilityFinance(staffed(3),'commercial');
 assert.equal(three.nextWorkerNet,320);
 assert.equal(three.nextWorkerDays,100/320);
 assert.equal(facilityFinance(staffed(4),'commercial').nextWorkerDays,null);
}); // prospective and marginal estimates

test('cash break-even includes the first partial day and occurs only at midnight',()=>{
 const s=staffed(),f=facilityFinance(s,'commercial');
 assert.equal(f.invested,2600);
 assert.equal(f.operatingProfit,0);
 assert.equal(f.unrecovered,2600);
 assert.equal(f.breakEvenMinute,27*1440);
 const before=advanceTo(s,f.breakEvenMinute-1);
 assert.equal(facilityFinance(before,'commercial').recovered,false);
 const after=C.advanceMinutes(before,1),settled=facilityFinance(after,'commercial');
 assert.equal(settled.recovered,true);
 assert.equal(settled.operatingProfit,2675);
 assert.equal(settled.unrecovered,0);
}); // exact cash break-even

test('rehiring retains historical investment, operating losses and fractional carry',()=>{
 let s=C.advanceMinutes(ready(),1079);
 s=C.changeFacilityWorkers(s,'commercial',1);
 s=C.advanceMinutes(s,1);
 s=C.changeFacilityWorkers(s,'commercial',-1);
 const dismissed=facilityFinance(s,'commercial');
 assert.equal(dismissed.invested,2600);
 assert.equal(dismissed.operatingProfit,-75);
 assert.equal(dismissed.unrecovered,2675);
 assert.equal(dismissed.breakEvenMinute,null);
 s=C.changeFacilityWorkers(s,'commercial',1);
 s=C.advanceMinutes(s,503);
 const snapshot=structuredClone(s),f=facilityFinance(s,'commercial');
 assert.equal(f.invested,2700);
 assert.equal(f.unrecovered,2775);
 assert.deepEqual(s,snapshot);
 assert.deepEqual(f,facilityFinance(C.readCampaign(campaignStorage(s)).state,'commercial'));
 const before=advanceTo(s,f.breakEvenMinute-1);
 assert.equal(facilityFinance(before,'commercial').recovered,false);
 assert.equal(facilityFinance(C.advanceMinutes(before,1),'commercial').recovered,true);
}); // historical accounting and reload

test('unbuilt, construction, unstaffed and indirect-benefit facilities do not invent cash payback',()=>{
 for(const s of [fresh(),build(),ready()]){
  const f=facilityFinance(s,'commercial');
  assert.equal(f.breakEvenMinute,null);
  assert.equal(f.recovered,false);
 } // different project states
 for(const id of ['laboratory','workshop']){
  const s=C.changeFacilityWorkers(C.advanceMinutes(build(id),480),id,2);
  const f=facilityFinance(s,id);
  assert.equal(f.fullNet,-300);
  assert.equal(f.oneWorkerDays,null);
  assert.equal(f.fullStaffDays,null);
  assert.equal(f.breakEvenMinute,null);
 } // indirect productivity only
}); // no fictitious return
