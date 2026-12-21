import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as D from './developer-console.js';
import * as E from './engine.js';
const fresh=()=>C.newCampaign('Developer test',2);
const storage=()=>{
 const map=new Map();
 return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)}; // local storage double
}; // storage
function run(s,command){
 const parsed=D.parseDeveloperCommand(s,command,true);
 return C.developerCampaignEdit(s,parsed.edit,true);
} // validated command
function win(s,id){
 const accepted=C.acceptContract(s,id,['atlas','viper']),game=C.createBattle(accepted);E.forceBattleOutcome(game,'win');
 return C.settleContract(accepted,C.battleResult(accepted,game));
} // real engine settlement fixture

test('lookups discover unique IDs by normalized names, include hidden missions and installed instances',()=>{
 const s=fresh();
 assert.match(D.parseDeveloperCommand(s,'lookup missions blackout',true).message,/Operation Blackout — special-blackout — Available/);
 assert.match(D.parseDeveloperCommand(s,'lookup parts railgun',true).message,/Railgun — railgun — 0 spares/);
 assert.match(D.parseDeveloperCommand(s,'lookup installed atlas',true).message,/Atlas;/);
 assert.match(D.parseDeveloperCommand(s,'lookup pilots viper',true).message,/pilot-viper/);
 assert.match(D.parseDeveloperCommand(s,'lookup skills awareness',true).message,/Tactical Awareness — awareness/);
 assert.throws(()=>D.parseDeveloperCommand(s,'add part head',true),/Ambiguous parts/);
 assert.throws(()=>D.parseDeveloperCommand(s,'add mission invalid',true),/No matching missions/);
 assert.throws(()=>D.parseDeveloperCommand(s,'lookup constructor',true),/Unknown lookup/);
 assert.match(D.parseDeveloperCommand(null,'help all',true).message,/undo/);
 assert.throws(()=>D.parseDeveloperCommand(s,'status',false),/disabled/);
}); // lookups

test('credits and spare grants/removals are exact, ledger balanced, bounds enforced and installed inventory untouched',()=>{
 const s=fresh();
 let next=run(s,'add credits 4,500');assert.equal(next.credits,14500);
 assert.equal(next.ledger.at(-1).amount,4500);assert.match(next.ledger.at(-1).label,/Developer/);
 next=run(next,'remove credits 500');assert.equal(next.credits,14000);assert.equal(next.ledger.at(-1).amount,-500);
 next=run(next,'give part "Railgun" 3');assert.equal(next.spares.filter(p=>p==='railgun').length,3);
 next=run(next,'remove part railgun 2');assert.deepEqual(next.spares,['railgun']);assert.deepEqual(next.mechs,s.mechs);
 assert.throws(()=>run(next,'remove part railgun 2'),/Not enough spare/);
 for(const cmd of ['add credits -3','add credits 1.5','add credits 2,00','add credits 9007199254740992','add part railgun 1001']){
  assert.throws(()=>run(next,cmd),/positive whole/);
 } // invalid amounts
 assert.equal(s.credits,10000);assert.deepEqual(s.spares,[]);
}); // economy

test('reopen Blackout preserves previous payout and service records, replay settles once; hide/restore works',()=>{
 const done=win(fresh(),'special-blackout');
 assert.ok(done.completedMissions.includes('special-blackout'));
 const hidden=run(done,'remove mission Operation Blackout');
 assert.ok(!C.allContracts(hidden).some(c=>c.id==='special-blackout'));
 assert.match(D.parseDeveloperCommand(hidden,'lookup missions special-blackout',true).message,/Hidden/);
 assert.throws(()=>C.acceptContract(hidden,'special-blackout',['atlas']),/no longer available/);
 const reopened=run(hidden,'reopen mission blackout');
 assert.ok(!reopened.completedMissions.includes('special-blackout'));
 assert.equal(C.missionStatus(reopened,C.contractById(reopened,'special-blackout')),'Available');
 assert.deepEqual(reopened.ledger,done.ledger);assert.deepEqual(reopened.pilots,done.pilots);assert.deepEqual(reopened.mechs,done.mechs);
 const again=win(reopened,'special-blackout');
 assert.equal(again.completedMissions.filter(id=>id==='special-blackout').length,1);
 assert.equal(again.pilots['pilot-atlas'].missions,2);
}); // Blackout

test('locked main mission developer replay does not manufacture prerequisites; later completions retained; generated jobs hide and restore',()=>{
 let s=run(fresh(),'add mission Broken Signal');
 assert.equal(C.missionStatus(s,C.contractById(s,'main-broken-signal')),'Available');
 s=win(s,'main-broken-signal');
 assert.deepEqual(s.completedMissions,[]);assert.equal(C.missionStatus(s,C.contractById(s,'main-broken-signal')),'Completed (developer)');
 assert.match(C.missionStatus(s,C.contractById(s,'main-hold-the-line')),/Locked/);
 s=run(s,'complete mission first contract');s=run(s,'complete mission main-broken-signal');
 assert.equal(s.credits,win(run(fresh(),'add mission Broken Signal'),'main-broken-signal').credits);
 const replay=run(s,'reopen mission first contract');
 assert.ok(replay.completedMissions.includes('main-first-contract'));assert.ok(replay.completedMissions.includes('main-broken-signal'));
 const replayed=win(replay,'main-first-contract');assert.equal(replayed.completedMissions.length,2);
 const job=replayed.board[0].id,hidden=run(replayed,'remove mission '+job);
 assert.equal(C.allContracts(hidden).filter(c=>!c.category).length,2);
 assert.equal(C.allContracts(run(hidden,'add mission '+job)).filter(c=>!c.category).length,3);
 const rotated=run(hidden,'refresh jobs');assert.equal(rotated.board.length,3);assert.ok(!rotated.board.some(c=>c.id===job));
 assert.ok(!rotated.debugMissionStates[job]);
}); // developer story semantics

test('recruit refresh does not advance clock or reuse IDs; pilot skills, grants, assignments, repair and normal time',()=>{
 let s=fresh(),oldIds=s.recruitment.candidates.map(p=>p.id);
 s=run(s,'refresh recruits');assert.equal(s.minute,0);assert.equal(s.recruitment.nextRefreshMinute,4320);
 assert.ok(s.recruitment.candidates.every(p=>!oldIds.includes(p.id)));
 const candidate=s.recruitment.candidates[0];
 s=run(s,'hire recruit '+candidate.id);assert.equal(s.credits,10000);
 s=run(s,'add mech viper-factory');assert.ok(s.mechs['mech-1']);assert.equal(s.credits,10000);
 s=run(s,'assign pilot '+candidate.id+' to mech-1');assert.ok(C.deployable(s).includes('mech-1'));
 s=run(s,'set pilot '+candidate.id+' Tactical Awareness 100');assert.equal(s.pilots[candidate.id].ratings.awareness,100);
 s=run(s,'set pilot Viper Ballistics 95');assert.equal(s.pilots['pilot-viper'].salary,200);
 s.mechs['mech-1'].hp-=3;
 s=run(s,'repair all');assert.equal(s.mechs['mech-1'].hp,C.mechOffers()[0].armor);
 const prior=s.recruitment.candidates.map(p=>p.id);s=run(s,'advance time 72');
 assert.equal(s.minute,4320);assert.equal(s.recruitment.nextRefreshMinute,8640);assert.ok(!s.recruitment.candidates.some(p=>prior.includes(p.id)||p.id===candidate.id));
 assert.equal(s.credits,10000-3*C.payroll(s));
 s=run(s,'assign pilot '+candidate.id+' to reserve');assert.equal(s.pilots[candidate.id].mechId,null);
 s=run(s,'dismiss pilot '+candidate.id);assert.ok(s.mechs['mech-1']);assert.ok(!s.pilots[candidate.id]);
}); // personnel and fleet

test('transaction backup, persistence, undo across reload, stale tabs and ongoing deployment protection',()=>{
 const disk=storage(),s=fresh(),raw=C.writeCampaign(disk,s,null);
 const edit=D.parseDeveloperCommand(s,'add credits 4500',true).edit;
 assert.throws(()=>D.commitDeveloperEdit(disk,s,raw,edit,false),/disabled/);
 const next=D.commitDeveloperEdit(disk,s,raw,edit,true);assert.equal(C.readCampaign(disk).state.credits,14500);
 assert.ok(disk.getItem(D.debugUndoKey));
 assert.throws(()=>D.commitDeveloperEdit(disk,s,raw,edit,true),/another tab/);
 const restored=D.undoDeveloperEdit(disk,C.readCampaign(disk).state,next.raw,true);assert.deepEqual(restored.state,s);
 assert.throws(()=>D.undoDeveloperEdit(disk,s,restored.raw,true),/No developer change/);
 const again=D.commitDeveloperEdit(disk,s,restored.raw,edit,true),after=C.advanceClock(again.state,1),afterRaw=C.writeCampaign(disk,after,again.raw);
 assert.throws(()=>D.undoDeveloperEdit(disk,after,afterRaw,true),/changed since/);
 const active=C.acceptContract(after,after.board[0].id,['atlas']),activeRaw=C.writeCampaign(disk,active,afterRaw);
 assert.throws(()=>D.commitDeveloperEdit(disk,active,activeRaw,edit,true),/current contract/);
 assert.throws(()=>D.undoDeveloperEdit(disk,active,activeRaw,true),/current deployment/);
 assert.deepEqual(C.readCampaign(disk).state,active);
}); // transactional safeguards

test('twenty command history persists, bounded arrows and draft restoration',()=>{
 const disk=storage(),history=D.createDeveloperHistory(disk);
 for(let i=1;i<=25;i++)history.record('command '+i);
 let h=D.createDeveloperHistory(disk),value='unfinished';
 value=h.navigate(-1,value);assert.equal(value,'command 25');
 for(let i=0;i<30;i++)value=h.navigate(-1,value);
 assert.equal(value,'command 6');
 for(let i=0;i<20;i++)value=h.navigate(1,value);
 assert.equal(value,'unfinished');assert.equal(h.navigate(1,value),'unfinished');
 assert.equal(JSON.parse(disk.getItem(D.debugHistoryKey)).length,20);
}); // history

test('custom labels are searchable while an exact stable hull ID still wins',()=>{
 let s=C.renameMech(fresh(),'atlas','Iron Vanguard');
 s=C.renameMech(s,'viper','Atlas');
 s=C.renamePilot(s,'pilot-atlas','Night Hawk');
 assert.match(D.parseDeveloperCommand(s,'lookup pilots Night Hawk',true).message,/pilot-atlas/);
 assert.match(D.parseDeveloperCommand(s,'lookup mechs Iron Vanguard',true).message,/atlas/);
 assert.equal(D.parseDeveloperCommand(s,'repair atlas',true).edit.id,'atlas');
 assert.equal(D.parseDeveloperCommand(s,'repair viper',true).edit.id,'viper');
 assert.equal(D.parseDeveloperCommand(s,'repair Iron Vanguard',true).edit.id,'atlas');
}); // stable ID precedence
