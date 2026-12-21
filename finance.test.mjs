import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as E from './engine.js';
import {report,history,dailyPlan,dailyHistory,missionProjection} from './finance.js';
const fresh=()=>C.newCampaign('Finance',2);
test('capital is not income; adjustments, salaries and upkeep reconcile by period',()=>{
 let s=fresh();assert.equal(report(s).income,0);assert.equal(report(s).capital,10000);
 s=C.developerCampaignEdit(s,{type:'credits',amount:1234},true);
 for(let i=0;i<8;i++)s=C.advanceClock(s,24);
 const all=report(s),week=report(s,'7');
 assert.equal(all.expense,8*850);assert.equal(all.costs.salary,8*400);assert.equal(all.costs.upkeep,8*450);
 assert.equal(all.adjustment,1234);assert.equal(all.closing,s.credits);assert.equal(week.start,1440);assert.equal(week.expense,8*850);
 assert.equal(week.opening,11234);assert.equal(week.closing,s.credits);assert.equal(week.trend.at(-1).net,week.net);
 assert.equal(history(all.rows,{type:'expense',sort:'amount-low'})[0].amount,-450);
 assert.equal(history(all.rows,{category:'salary'}).length,16);
}); // period boundary inclusive
test('legacy v2 records are preserved, classified deterministically and migrated before pending battle settlement',()=>{
 let s=C.acceptContract(fresh(),'main-first-contract',['atlas']);
 delete s.financeVersion;delete s.timeVersion;s.hour=s.minute/60;delete s.minute;s.recruitment.nextRefresh=s.recruitment.nextRefreshMinute/60;delete s.recruitment.nextRefreshMinute;s.ledger=s.ledger.map(({minute,label,amount,reference})=>({hour:minute/60,label,amount,reference}));
 s.ledger.push({hour:0,label:'Unknown legacy charge',amount:-25,reference:'unknown'});s.credits-=25;
 const data=new Map([[C.campaignKey,JSON.stringify(s)]]),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 let migrated=C.readCampaign(storage).state;assert.equal(migrated.financeVersion,1);assert.deepEqual(migrated.active,s.active);
 assert.equal(migrated.ledger[1].category,'otherExpense');assert.equal(migrated.ledger[1].balance,9975);
 assert.deepEqual(C.readCampaign(storage).state,migrated);
 const game=C.createBattle(migrated);E.forceBattleOutcome(game,'win');
 const result=C.battleResult(migrated,game);migrated=C.settleContract(migrated,result);
 assert.equal(migrated.ledger.find(r=>r.outcome==='victory').category,'main');
 assert.equal(report(migrated).closing,migrated.credits);
 assert.throws(()=>C.settleContract(migrated,result),/No matching/);
}); // migrate with active snapshot
test('reject damaged metadata and preserve negative adjustment and informational rows',()=>{
 let s=C.developerCampaignEdit(fresh(),{type:'credits',amount:-20000},true);
 assert.equal(report(s).closing,-10000);assert.equal(report(s).expense,0);
 const bad=structuredClone(s);bad.ledger[1].balance=0;assert.throws(()=>C.validateCampaign(bad),/ledger/);
 s=C.acceptContract(s,s.board[0].id,['atlas']);s=C.settleContract(s,C.battleResult(s,C.createBattle(s),true));
 assert.equal(s.ledger.find(r=>r.outcome==='abandoned').classification,'information');
 assert.equal(report(s).income,0);assert.equal(report(s).closing,s.credits);
}); // zero reward and no invented income

test('today starts at strategic midnight; next payroll projection stays separate from actual daily profit',()=>{
 let s=fresh();
 s=C.developerCampaignEdit(s,{type:'credits',amount:-9500},true);
 s=C.advanceClock(s,23);
 let p=dailyPlan(s,C.payroll(s));
 assert.equal(p.today.start,0);assert.equal(p.today.income,0);assert.equal(p.today.expense,0);
 assert.equal(p.today.net,0);assert.equal(p.minutesLeft,60);assert.equal(p.afterPayroll,-350);assert.equal(p.payrollGap,350);
 s=C.advanceClock(s,1);p=dailyPlan(s,C.payroll(s));
 assert.equal(p.today.start,1440);assert.equal(p.today.opening,500);assert.equal(p.today.expense,850);
 assert.equal(p.today.costs.salary,400);assert.equal(p.today.costs.upkeep,450);
 assert.equal(p.today.net,-850);assert.equal(p.breakEvenGap,850);
 assert.equal(p.minutesLeft,1440);assert.equal(p.afterPayroll,-1200);
 assert.equal(p.today.capital,0);assert.equal(p.today.adjustment,0);
 assert.equal(report(s,'1').start,0);assert.equal(report(s,'1').adjustment,-9500);
 const accepted=C.acceptContract(s,s.board[0].id,['atlas']),g=C.createBattle(accepted);E.forceBattleOutcome(g,'win');
 s=C.settleContract(accepted,C.battleResult(accepted,g));p=dailyPlan(s,C.payroll(s));
 assert.equal(p.today.sources.jobs,4000);assert.equal(p.today.net,3150);assert.equal(p.breakEvenGap,0);
 assert.equal(p.payrollGap,0);assert.equal(p.minutesLeft,1260);
}); // daily cash decisions without changing settlement rules

test('completed daily history includes quiet days and excludes current day, capital and developer adjustments',()=>{
 let s=fresh();assert.deepEqual(dailyHistory(s).days,[]);assert.equal(dailyHistory(s).average,null);
 const mission=C.acceptContract(s,s.board[0].id,['atlas']),g=C.createBattle(mission);E.forceBattleOutcome(g,'win');
 s=C.settleContract(mission,C.battleResult(mission,g));
 s=C.advanceClock(s,21); // day 2 midnight, payroll is posted to day 2
 s=C.developerCampaignEdit(s,{type:'credits',amount:5000},true);
 const one=dailyHistory(s);
 assert.deepEqual(one.days,[{day:1,minute:1439,income:4000,expense:0,net:4000}]);
 assert.deepEqual(one.average,{income:4000,expense:0,net:4000});
 s=C.advanceClock(s,24);const two=dailyHistory(s);
 assert.equal(two.count,2);assert.deepEqual(two.days[1],{day:2,minute:2879,income:0,expense:850,net:-850});
 assert.deepEqual(two.average,{income:2000,expense:425,net:1575});
 assert.deepEqual(dailyHistory(s,1).average,{income:0,expense:850,net:-850});
 assert.equal(dailyHistory({...s,ledger:[],minute:2880}).days[0].net,0); // quiet days remain part of denominator
}); // calendar-day comparisons
test('mission projection uses gross base reward and inclusive payroll deadline',()=>{
 const c={reward:7000,hours:4,bonuses:{survivors:400}};
 assert.deepEqual(missionProjection(1140,c),{grossPerHour:1750,returnMinute:1380,minutesLeft:300,remainingMinutes:60,payrollDue:false});
 assert.equal(missionProjection(1200,c).payrollDue,true);assert.equal(missionProjection(1200,c).remainingMinutes,0);
 assert.equal(missionProjection(1260,c).remainingMinutes,-60);assert.equal(missionProjection(1260,c).returnMinute,1500);
 assert.equal(missionProjection(1440,c).minutesLeft,1440);assert.equal(missionProjection(1440,c).payrollDue,false);
}); // midnight and exactly-due cases
