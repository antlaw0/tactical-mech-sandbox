import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as R from './research.js';
import * as E from './engine.js';
import {partById} from './equipment.js';
import {report,newEntry} from './finance.js';

const fresh=()=>C.newCampaign('Research Corps',7);
const workers=(s=fresh(),n=5)=>C.changeWorkforce(s,'scientists',n);
const hire=(s=workers(),id='scientist-ion')=>C.assignLeader(C.hireSpecialist(s,id),'chiefScience',id);
const start=(s,id='field-maintenance')=>C.assignResearch(s,id);
const complete=(s,id)=>{
 const active=start(s,id),project=R.projectById(id);
 return C.advanceMinutes(active,R.researchMinutes(active,project));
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

test('unnamed hiring and dismissal, named chiefs, exclusive assignments and payroll',()=>{
 const original=fresh(),staff=workers(original),hired=hire(staff);
 assert.equal(original.credits,10000);assert.equal(staff.credits,9500);assert.equal(hired.credits,8000);
 assert.equal(C.payroll(hired),1250);assert.deepEqual(hired.research.workforce,{scientists:5,engineers:0});
 let s=start(hired);assert.equal(s.credits,7400);
 const p=R.projectById('field-maintenance');
 assert.equal(R.researchRate(staff,p),50);assert.equal(R.researchRate(s,p),85);
 assert.equal(R.researchMinutes(s,p),283);
 s=C.advanceClock(s,2);assert.equal(s.research.projects[p.id].work,170);
 s=C.pauseResearch(s);s=C.advanceClock(s,2);assert.equal(s.research.projects[p.id].work,170);
 s=hire(s,'scientist-flux');s=start(s,p.id);assert.equal(R.researchMinutes(s,p),220);
 s=C.advanceClock(s,1);assert.equal(s.research.projects[p.id].work,233);
 s=start(s,'supply-logistics');assert.equal(R.researchStatus(s,p),'Paused');
 const balance=s.credits;s=start(s,p.id);assert.equal(s.credits,balance);
 s=C.renameSpecialist(s,'scientist-ion','Specter');assert.equal(R.employedSpecialists(s)[0].callsign,'Specter');
 s=C.changeWorkforce(s,'engineers',3);s=C.assignLeader(s,'chiefEngineering','scientist-flux');
 assert.equal(s.research.leaders.chiefScience,null);assert.equal(R.researchRate(s,p),50);
 assert.equal(R.engineeringRate(s),39);
 s=C.dismissSpecialist(s,'scientist-flux');assert.equal(s.research.leaders.chiefEngineering,null);
 assert.equal(R.engineeringRate(s),30);assert.equal(s.research.active.projectId,p.id);
 s=C.changeWorkforce(s,'scientists',-5);assert.equal(s.research.active,null);
 assert.equal(s.research.projects[p.id].work,233);assert.equal(C.payroll(s),1210);
 assert.equal(s.ledger.filter(r=>r.reference==='research-'+p.id).length,1);
}); // leadership and headcounts are independent; removing a chief does not pause work

test('general scientists alone progress projects; leaders alone cannot research or manufacture',()=>{
 const p=R.projectById('field-maintenance'),chiefOnly=C.assignLeader(C.hireSpecialist(fresh(),'scientist-ion'),'chiefScience','scientist-ion');
 assert.equal(R.researchRate(chiefOnly,p),0);assert.equal(R.researchMinutes(chiefOnly,p),null);
 assert.throws(()=>start(chiefOnly),/general scientist/);
 const solo=workers(fresh(),4);
 assert.equal(R.researchRate(solo,p),40);assert.equal(R.researchMinutes(solo,p),600);
 const next=C.advanceClock(start(solo),10);assert.equal(next.research.projects[p.id].completedMinute,600);
 const engineering=C.assignLeader(chiefOnly,'chiefEngineering','scientist-ion');
 assert.equal(R.engineeringRate(engineering),0);
}); // leadership is optional and creates no work without employees

test('legacy v1 named scientists migrate to specialists, active chief and free workforce without losing funds or work',()=>{
 const old=fresh();
 const post=(label,amount,reference,category,entityId)=>{
  const row=newEntry(old,label,amount,reference,category,{entityId});old.ledger.push(row);old.credits=row.balance;
 }; // authentic legacy named recruitment and one-time project funding
 post('Hire Iris "Legacy" Vale',-1500,'hire-scientist-ion','scienceHire','scientist-ion');
 post('Research: Field maintenance protocols',-600,'research-field-maintenance','research','field-maintenance');
 delete old.timeVersion;old.hour=2;delete old.minute;
 old.recruitment.nextRefresh=old.recruitment.nextRefreshMinute/60;delete old.recruitment.nextRefreshMinute;
 for(const row of old.ledger){row.hour=row.minute/60;delete row.minute;} // old timestamp shape
 old.research={version:1,scientists:{'scientist-ion':{callsign:'Legacy'}},projects:{'field-maintenance':{work:170,startedHour:0,completedHour:null}},active:{projectId:'field-maintenance',scientistId:'scientist-ion'}};
 const disk=new Map([[C.campaignKey,JSON.stringify(old)]]),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
 const {state,migrationMessage}=C.readCampaign(storage);
 assert.match(migrationMessage,/100 CR daily wages/);
 assert.equal(state.research.version,3);assert.equal(state.credits,old.credits);
 assert.equal(state.research.workforce.scientists,5);assert.equal(state.research.leaders.chiefScience,'scientist-ion');
 assert.equal(R.employedSpecialists(state)[0].callsign,'Legacy');
 assert.deepEqual(state.research.projects,{'field-maintenance':{work:170,workRemainder:0,startedMinute:0,completedMinute:null}});
 assert.deepEqual(state.research.active,{projectId:'field-maintenance'});
 assert.equal(state.ledger.length,old.ledger.length);assert.equal(state.ledger.at(-1).balance,old.credits);
 assert.equal(state.ledger[1].category,'specialistHire');assert.equal(state.credits,7900);
 assert.deepEqual(C.readCampaign(storage).state,state);
 assert.equal(C.advanceClock(state,3).research.projects['field-maintenance'].completedMinute,283);
}); // one-time atomic migration, no duplicate hiring fees

test('minimum headcounts and completed prerequisites gate funding and resuming without double charges',()=>{
 const base=fresh(),field=R.projectById('field-maintenance'),armor=R.projectById('composite-materials');
 let s=workers(base,2);
 assert.match(R.researchStatus(s,field),/Locked.*hire 1 more general scientist/);
 assert.equal(R.researchMinutes(s,field),null);
 assert.throws(()=>start(s),/3 required/);
 assert.equal(s.research.projects[field.id],undefined);assert.equal(s.credits,9800);
 s=C.changeWorkforce(s,'scientists',3);
 assert.throws(()=>start(s,armor.id),/complete prerequisite research: Field maintenance protocols/);
 s=complete(s,field.id);assert.equal(R.researchStatus(s,field),'Completed');
 assert.throws(()=>start(s,armor.id),/hire 2 more general engineers/);
 s=C.changeWorkforce(s,'engineers',1);
 assert.equal(R.researchMinutes(s,armor),null);assert.throws(()=>start(s,armor.id),/hire 1 more general engineer/);
 s=C.changeWorkforce(s,'engineers',1);
 assert.equal(R.researchStatus(s,armor),'Available');assert.equal(R.researchMinutes(s,armor),600);
 s=C.advanceClock(start(s,armor.id),1);assert.equal(s.research.projects[armor.id].work,50);
 s=C.changeWorkforce(s,'engineers',-1);
 assert.equal(s.research.active,null);assert.match(R.researchStatus(s,armor),/Paused.*hire 1 more general engineer/);
 s=C.advanceClock(s,2);assert.equal(s.research.projects[armor.id].work,50);
 assert.throws(()=>start(s,armor.id),/Requirements unmet/);
 s=C.changeWorkforce(s,'engineers',1);assert.equal(s.research.active,null);
 const balance=s.credits;s=start(s,armor.id);assert.equal(s.credits,balance);
 s=C.changeWorkforce(s,'scientists',-1);assert.equal(s.research.active,null);
 assert.throws(()=>start(s,armor.id),/hire 1 more general scientist/);
 s=C.changeWorkforce(s,'scientists',1);s=complete(s,armor.id);
 s=C.changeWorkforce(s,'scientists',-5);s=C.changeWorkforce(s,'engineers',-2);
 assert.equal(R.researchStatus(s,armor),'Completed');assert.equal(R.researchMinutes(s,armor),0);
 assert.deepEqual(R.blueprints(s),['ceramic-plate']);assert.equal(s.spares.filter(id=>id==='ceramic-plate').length,1);
 assert.equal(s.ledger.filter(row=>row.reference==='research-'+armor.id).length,1);
}); // staff minima are ongoing gates, completion benefits remain permanent

test('v2 research save migration pauses only underqualified projects and never changes funds or progress',()=>{
 let qualified=C.advanceClock(start(workers(fresh(),3)),1);
 const legacy=clone(qualified);legacy.research.version=2;legacy.research.workforce.scientists=1;
 const disk=new Map([[C.campaignKey,JSON.stringify(legacy)]]),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
 const {state,migrationMessage}=C.readCampaign(storage);
 assert.equal(state.research.version,3);assert.equal(state.research.active,null);
 assert.match(migrationMessage,/Active research paused/);
 assert.deepEqual(state.research.projects,legacy.research.projects);
 assert.deepEqual(state.ledger,legacy.ledger);assert.equal(state.credits,legacy.credits);
 assert.equal(state.research.workforce.scientists,1);assert.deepEqual(C.readCampaign(storage).state,state);
 assert.equal(C.readCampaign(storage).migrationMessage,undefined);
 qualified.research.version=2;disk.set(C.campaignKey,JSON.stringify(qualified));
 assert.deepEqual(C.readCampaign(storage).state.research.active,{projectId:'field-maintenance'});
 const malformed=clone(qualified);malformed.research.workforce.scientists=0;disk.set(C.campaignKey,JSON.stringify(malformed));
 assert.throws(()=>C.readCampaign(storage),/Invalid legacy research/);
 assert.deepEqual(JSON.parse(disk.get(C.campaignKey)),malformed);
}); // schema upgrade is atomic and invalid old data is not silently repaired

test('locked projects, invalid quantities, insufficient credits, malformed records and pending battles reject without mutation',()=>{
 const s=hire(),original=clone(s);
 assert.throws(()=>start(s,'composite-materials'),/prerequisite/);
 assert.throws(()=>start(s,'unknown'),/valid project/);
 assert.throws(()=>C.hireSpecialist(s,'scientist-ion'),/unavailable/);assert.deepEqual(s,original);
 for(const n of [0,1.5,NaN,-6,101])assert.throws(()=>C.changeWorkforce(s,'scientists',n),/quantity|Workforce/);
 assert.throws(()=>C.changeWorkforce(s,'bogus',1),/quantity/);
 assert.throws(()=>C.assignLeader(s,'chiefEngineering','unknown'),/employed/);
 const broke=C.developerCampaignEdit(s,{type:'credits',amount:-s.credits},true);
 assert.throws(()=>start(broke),/Insufficient/);assert.throws(()=>hire(broke,'scientist-flux'),/Insufficient/);
 assert.throws(()=>C.changeWorkforce(broke,'engineers',1),/Insufficient/);
 const active=C.acceptContract(start(s),'contract-1',['atlas']);
 for(const mutation of [a=>C.pauseResearch(a),a=>start(a,'supply-logistics'),a=>C.dismissSpecialist(a,'scientist-ion'),a=>C.changeWorkforce(a,'engineers',1),a=>C.assignLeader(a,'chiefScience',null)])assert.throws(()=>mutation(active),/current contract/);
 const corrupt=clone(start(s));corrupt.research.projects['field-maintenance'].work=400;
 assert.throws(()=>C.validateCampaign(corrupt),/research/);
 const unpaid=clone(start(s));unpaid.research.projects['field-maintenance'].startedMinute=1;
 assert.throws(()=>C.validateCampaign(unpaid),/research/);
 const duplicate=clone(s);duplicate.research.leaders.chiefEngineering='scientist-ion';
 assert.throws(()=>C.validateCampaign(duplicate),/research/);
 const invalidHeadcount=clone(s);invalidHeadcount.research.workforce.engineers=-1;
 assert.throws(()=>C.validateCampaign(invalidHeadcount),/research/);
}); // model authority

test('mission time, payroll boundary, completion notification, prototype and actual repair discount',()=>{
 let s=hire();s=C.advanceClock(s,21);s=start(s);
 s=C.advanceClock(s,2);assert.equal(s.minute,1380);assert.equal(s.research.projects['field-maintenance'].work,170);
 s=C.acceptContract(s,'contract-1',['atlas']);const g=C.createBattle(s);
 g.units.find(u=>u.team==='friendly').hp-=10;
 E.forceBattleOutcome(g,'win');
 const result=C.battleResult(s,g),next=C.settleContract(s,result);
 assert.equal(next.minute,1560);assert.equal(next.research.projects['field-maintenance'].completedMinute,1543);
 assert.deepEqual(next.lastReport.researchCompleted,['field-maintenance']);assert.equal(next.lastReport.upkeep,1250);
 assert.equal(next.ledger.filter(r=>r.category==='scienceSalary').length,1);
 assert.equal(next.lastReport.condition[0].repairCost,120);assert.equal(C.repairQuote(next.mechs.atlas,next),120);
 const repaired=C.repairMech(next,'atlas');assert.equal(repaired.credits,next.credits-120);
 assert.throws(()=>C.settleContract(next,result),/matching active contract/);
 s=complete(C.changeWorkforce(repaired,'engineers',2),'composite-materials');assert.deepEqual(R.blueprints(s),['ceramic-plate']);
 assert.equal(s.spares.filter(id=>id==='ceramic-plate').length,1);
 const after=C.advanceClock(s,24);assert.deepEqual(after.spares,s.spares);
 assert.throws(()=>start(after,'composite-materials'),/already completed/);
 assert.equal(report(after,'all').costs.scienceSalary,200);assert.equal(report(after,'all').costs.specialistSalary,600);
}); // actual mission settlement, not a separate timer

test('procurement and munitions technologies apply to actual charges without altering existing inventory or factory prices',()=>{
 let s=hire(workers(),'scientist-vector');s=complete(s,'supply-logistics');
 const part=partById('head-tactical'),baseline=C.partPrice(part),price=C.partPrice(part,s);
 assert.equal(price,Math.round(baseline*.9));
 const choice=C.shopChoices(s,'atlas').find(p=>p.id===part.id);assert.equal(choice.price,price);
 let purchased=C.purchasePart(s,part.id);assert.equal(s.credits-purchased.credits,price);
 purchased=C.equipPart(purchased,'atlas',part.id,choice.mount,true);assert.equal(s.credits-purchased.credits,price);
 assert.equal(s.credits-C.equipPart(s,'atlas',part.id,choice.mount).credits,price);
 s=complete(C.changeWorkforce(s,'engineers',1),'munitions-logistics');
 s=C.acceptContract(s,'contract-1',['atlas']);const game=C.createBattle(s),unit=game.units[0];
 const weapon=E.weaponsFor(unit).find(w=>w.ammoType==='heavy');unit.magazines[weapon.id]-=1;
 E.forceBattleOutcome(game,'win');
 const result=C.battleResult(s,game),next=C.settleContract(s,result);
 assert.equal(next.lastReport.rows.find(r=>r.label.includes('heavy ammunition')).amount,-Math.round(C.ammoPrices.heavy*.9));
 assert.equal(C.mechOffers()[0].price,C.mechOffers(fresh())[0].price);
}); // current catalog and tactical protocol remain unchanged

test('developer time uses the same scheduler and saved research survives reload',()=>{
 const s=C.changeWorkforce(start(hire()),'engineers',2),next=C.developerCampaignEdit(s,{type:'time',hours:48},true);
 assert.equal(next.research.projects['field-maintenance'].completedMinute,283);
 assert.equal(next.ledger.filter(r=>r.category==='scienceSalary').length,2);
 assert.equal(report(next,'all').costs.engineeringSalary,80);assert.equal(report(next,'all').costs.specialistSalary,600);
 const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
 C.writeCampaign(storage,next,null);assert.deepEqual(C.readCampaign(storage).state,next);
}); // developer progression, not wall-clock
