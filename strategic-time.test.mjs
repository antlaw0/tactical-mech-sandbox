import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as R from './research.js';
import * as M from './manufacturing.js';
import * as E from './engine.js';
import * as D from './developer-console.js';
import {dailyPlan,dailyHistory,missionProjection,report} from './finance.js';
import {workTicks,workMinutes} from './strategic-time.js';

const fresh=()=>C.newCampaign('Minute clock',42);
const recipe=M.recipeByPart('ceramic-plate');
const complete=(s,id)=>{
 const active=C.assignResearch(s,id);
 return C.advanceMinutes(active,R.researchMinutes(active,R.projectById(id)));
}; // use the actual forecast
const ready=()=>{
 let s=C.changeWorkforce(C.changeWorkforce(fresh(),'scientists',5),'engineers',2);
 s=complete(s,'field-maintenance');return complete(s,'composite-materials');
}; // authentic funded project and blueprint
const stock=s=>s.spares.filter(id=>id===recipe.partId).length;
const saveStorage=s=>{
 const data=new Map([[C.campaignKey,JSON.stringify(s)]]);
 return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
}; // localStorage double
function oldHours(state){
 const s=structuredClone(state);
 delete s.timeVersion;
 const convert=(record,minute,hour)=>{
  const v=record[minute];
  assert.ok(v===null||v%60===0);
  record[hour]=v===null?null:v/60;delete record[minute];
 }; // original hour-only shape
 convert(s,'minute','hour');
 convert(s.recruitment,'nextRefreshMinute','nextRefresh');
 for(const row of s.ledger)convert(row,'minute','hour');
 for(const record of [...Object.values(s.research.projects),...s.manufacturing.orders]){
  assert.equal(record.workRemainder,0);delete record.workRemainder;
  convert(record,'startedMinute','startedHour');convert(record,'completedMinute','completedHour');
 } // existing progress and completions
 return s;
} // faithful old persisted timestamps

test('formatting and restricted time-advance inputs; ceil only at final minute',()=>{
 assert.equal(C.clockText(0),'Day 1, 00:00');
 assert.equal(C.clockText(1439),'Day 1, 23:59');
 assert.equal(C.clockText(1440),'Day 2, 00:00');
 assert.equal(C.durationText(285),'4 hours, 45 minutes');
 assert.equal(C.durationText(1),'1 minute');
 assert.equal(C.durationText(60),'1 hour');
 // An exact 5% duration discount is 285 minutes; fractional work time is rounded up.
 assert.equal(300*.95,285);
 assert.equal(workMinutes(100,21),286);
 const s=fresh();
 for(const n of [0,-1,.5,NaN,Infinity,1441])assert.throws(()=>C.advanceMinutes(s,n),/Invalid time advance/);
 assert.equal(s.minute,0);
 assert.throws(()=>C.advanceMinutes(C.acceptContract(s,'contract-1',['atlas']),1),/current contract/);
}); // clock contract

test('research and production finish and deliver at exact minutes; aggregate versus stepped advancement is identical',()=>{
 let s=ready();
 s=C.assignLeader(C.hireSpecialist(s,'scientist-flux'),'chiefEngineering','scientist-flux');
 s=C.startManufacturing(C.assignResearch(s,'supply-logistics'),recipe.partId,2);
 assert.equal(R.engineeringRate(s),26);
 assert.equal(M.nextDeliveryMinutes(s),231);
 assert.equal(M.productionMinutes(s,recipe,2),462);
 const start=s.minute,first=C.advanceMinutes(s,230);
 assert.equal(stock(first),1);assert.equal(M.nextDeliveryMinutes(first),1);
 assert.equal(C.nextEventMinutes(first),1);
 const delivery=C.advanceMinutes(first,1);
 assert.equal(stock(delivery),2);assert.equal(workTicks(M.openOrder(delivery)),231*26);
 assert.equal(delivery.minute,start+231);
 const one=C.advanceMinutes(s,480);
 let many=s;for(let i=0;i<32;i++)many=C.advanceMinutes(many,15);
 assert.deepEqual(many,one);
 assert.equal(one.manufacturing.orders[0].completedMinute,start+462);
 assert.equal(one.research.projects['supply-logistics'].completedMinute,start+480);
 assert.equal(stock(one),3);
 assert.equal(one.ledger.filter(r=>r.category==='manufacturing').length,1);
}); // exact delivery, carry and simultaneous independent progression

test('partial work, pause, chief removal, reload and resume preserve exact accrued work',()=>{
 let s=ready();
 s=C.assignLeader(C.hireSpecialist(s,'scientist-flux'),'chiefEngineering','scientist-flux');
 s=C.startManufacturing(C.assignResearch(s,'supply-logistics'),recipe.partId,1);
 s=C.advanceMinutes(s,1);
 assert.equal(workTicks(M.openOrder(s)),26);assert.equal(workTicks(s.research.projects['supply-logistics']),50);
 const disk=saveStorage(s),raw=disk.getItem(C.campaignKey);
 const loaded=C.readCampaign(disk).state;assert.deepEqual(loaded,s);
 assert.equal(disk.getItem(C.campaignKey),raw);
 s=C.pauseManufacturing(C.pauseResearch(loaded));s=C.advanceMinutes(s,17);
 assert.equal(workTicks(M.openOrder(s)),26);assert.equal(workTicks(s.research.projects['supply-logistics']),50);
 s=C.assignLeader(s,'chiefEngineering',null);
 s=C.resumeManufacturing(C.assignResearch(s,'supply-logistics'));
 assert.equal(M.productionMinutes(s,recipe,1,M.openOrder(s)),299);
 s=C.advanceMinutes(s,298);assert.equal(stock(s),1);
 s=C.advanceMinutes(s,1);assert.equal(stock(s),2);assert.equal(M.openOrder(s),null);
 assert.equal(s.ledger.filter(r=>r.category==='manufacturing').length,1);
}); // no loss or invented rounding across pauses or leader changes

test('fractional day boundaries, recurring costs, exact recruitment refresh and mission estimates',()=>{
 let s=C.advanceMinutes(fresh(),1439);
 assert.equal(C.nextPayrollMinutes(s),1);assert.equal(dailyPlan(s,C.payroll(s)).minutesLeft,1);
 assert.equal(s.ledger.length,1);assert.equal(report(s,'today').expense,0);
 s=C.advanceMinutes(s,1);assert.equal(s.minute,1440);assert.equal(s.ledger.length,4);
 assert.equal(s.ledger.at(-1).minute,1440);assert.equal(report(s,'today').expense,850);
 assert.equal(dailyHistory(s).days[0].minute,1439);
 const original=s.recruitment.candidates;
 s=C.advanceClock(s,24);s=C.advanceMinutes(s,1439);
 assert.deepEqual(s.recruitment.candidates,original);
 s=C.advanceMinutes(s,1);assert.equal(s.minute,4320);assert.equal(s.recruitment.nextRefreshMinute,8640);
 assert.notDeepEqual(s.recruitment.candidates,original);assert.equal(s.credits,10000-3*850);
 const c=s.board[0];
 assert.equal(missionProjection(1259,c).remainingMinutes,1);
 assert.equal(missionProjection(1260,c).remainingMinutes,0);
 assert.equal(missionProjection(1261,c).payrollDue,true);
 s=C.advanceMinutes(s,15);
 const a=C.acceptContract(s,c.id,['atlas']),g=C.createBattle(a);E.forceBattleOutcome(g,'win');
 const end=C.settleContract(a,C.battleResult(a,g));
 assert.equal(end.minute,s.minute+180);assert.equal(C.clockText(end.minute),'Day 4, 03:15');
}); // exact time accounting without changing mission economics

test('legacy hour saves with paid production, active research, and pending deployment migrate once without gameplay changes',()=>{
 let s=ready();
 s=C.startManufacturing(C.assignResearch(s,'supply-logistics'),recipe.partId,2);
 s=C.advanceClock(s,5); // delivered 1 of 2; partial research
 s=C.acceptContract(s,'contract-1',['atlas']);
 const old=oldHours(s),disk=saveStorage(old);
 const {state,raw}=C.readCampaign(disk);
 assert.deepEqual(state,s);
 assert.deepEqual(C.readCampaign(disk).state,state);
 assert.equal(disk.getItem(C.campaignKey),raw);
 const game=C.createBattle(state);E.forceBattleOutcome(game,'win');
 assert.deepEqual(C.settleContract(state,C.battleResult(state,game)),C.settleContract(s,C.battleResult(s,game)));
 for(const corrupt of [
  x=>{x.hour=1.5;},
  x=>{x.ledger[0].hour=-1;},
  x=>{x.recruitment.nextRefresh=73;},
  x=>{x.manufacturing.orders[0].startedHour=9999;}
 ]){
  const malformed=structuredClone(old);corrupt(malformed);const storage=saveStorage(malformed),before=storage.getItem(C.campaignKey);
  assert.throws(()=>C.readCampaign(storage));assert.equal(storage.getItem(C.campaignKey),before);
 } // reject rather than overwrite malformed old saves
 const bad=structuredClone(s);bad.manufacturing.orders[0].workRemainder=60;
 assert.throws(()=>C.validateCampaign(bad),/manufacturing/);
}); // no extra costs, free deliveries or lost pending battle

test('legacy developer undo survives a migration but never overwrites later actions; explicit minute command',()=>{
 const before=fresh(),after=C.advanceClock(before,1),disk=saveStorage(oldHours(after));
 disk.setItem(D.debugUndoKey,JSON.stringify({before:JSON.stringify(oldHours(before)),after:JSON.stringify(oldHours(after))}));
 const migrated=C.readCampaign(disk),restored=D.undoDeveloperEdit(disk,migrated.state,migrated.raw,true);
 assert.deepEqual(restored.state,before);
 const command=D.parseDeveloperCommand(before,'advance time 15 minutes',true);
 assert.deepEqual(command.edit,{type:'time',minutes:15});
 const advanced=D.commitDeveloperEdit(disk,before,restored.raw,command.edit,true);
 assert.equal(advanced.state.minute,15);
 assert.deepEqual(D.undoDeveloperEdit(disk,advanced.state,advanced.raw,true).state,before);
 const stale=saveStorage(oldHours(after));
 stale.setItem(D.debugUndoKey,JSON.stringify({before:JSON.stringify(oldHours(before)),after:JSON.stringify(oldHours(after))}));
 const first=C.readCampaign(stale),next=C.advanceMinutes(first.state,1),raw=C.writeCampaign(stale,next,first.raw);
 assert.throws(()=>D.undoDeveloperEdit(stale,next,raw,true),/changed since/);
}); // undo lease remains strict

test('research completion, delivery, payroll, and recruitment can share the exact same minute',()=>{
 let s=ready();
 s=C.developerCampaignEdit(s,{type:'time',hours:64-s.minute/60},true);
 s=C.assignResearch(s,'supply-logistics');
 s=C.advanceClock(s,3);
 s=C.startManufacturing(s,recipe.partId,1);
 const next=C.advanceMinutes(s,299);
 assert.equal(next.minute,4319);
 assert.equal(C.nextEventMinutes(next),1);assert.equal(stock(next),1);
 assert.equal(R.hasResearch(next,'supply-logistics'),false);
 const event=C.advanceMinutes(next,1);
 assert.equal(event.minute,4320);
 assert.equal(event.research.projects['supply-logistics'].completedMinute,4320);
 assert.equal(event.manufacturing.orders[0].completedMinute,4320);
 assert.equal(stock(event),2);
 assert.equal(event.credits,next.credits-C.payroll(next));
 assert.equal(event.ledger.filter(r=>r.reference==='day-3').length,5);
 assert.notDeepEqual(event.recruitment.candidates,next.recruitment.candidates);
 assert.deepEqual(C.advanceMinutes(s,300),event);
}); // simultaneous scheduled events are processed exactly once
