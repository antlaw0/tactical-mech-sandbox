import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as E from './engine.js';
import {deriveBuild} from './equipment.js';
import {inspectLoadout,loadoutStatRows} from './loadout-stats.js';

const fresh=()=>C.newCampaign('Test Company',2);
const accept=(s=fresh(),ids=['atlas','viper'])=>C.acceptContract(s,s.board[0].id,ids);
const storage=()=>{
 const values=new Map();
 return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}; // local storage double
}; // storage

test('new company has deterministic, replenishing board and isolated initial loadouts',()=>{
 const s=fresh();assert.deepEqual(s,fresh());
 assert.equal(s.credits,10000);
 assert.deepEqual(s.board.map(c=>c.tier),[0,1,2]);
 assert.equal(new Set(s.board.map(c=>c.id)).size,3);
 for(const c of s.board){
  const g=C.createBattle(C.acceptContract(s,c.id,['atlas','viper']));
  assert.equal(g.units.filter(u=>u.team==='enemy').length,c.enemies.length);
 } // each generated tier launches
 assert.throws(()=>C.newCampaign(' '),/company name/);
}); // company
test('clock handles chronological recurring expenses once across save and reload',()=>{
 let s=C.advanceClock(fresh(),23);
 assert.equal(s.credits,10000);assert.equal(C.nextPayrollMinutes(s),60);
 s=C.advanceClock(s,2);assert.equal(s.minute,1500);assert.equal(s.credits,9150);
 const disk=storage(),raw=C.writeCampaign(disk,s,null);s=C.readCampaign(disk).state;
 assert.equal(s.ledger.filter(r=>r.reference==='day-1').length,3);
 s=C.advanceClock(s,23);assert.equal(s.minute,2880);assert.equal(s.credits,8300);
 C.writeCampaign(disk,s,raw);
 assert.throws(()=>C.writeCampaign(disk,s,raw),/another tab/);
}); // clock
test('save validation and failing writes preserve prior state',()=>{
 const disk=storage(),s=fresh(),raw=C.writeCampaign(disk,s,null);
 assert.deepEqual(C.readCampaign(disk).state,s);
 assert.throws(()=>C.writeCampaign(disk,{...s,credits:1},raw),/ledger/);
 assert.equal(disk.getItem(C.campaignKey),raw);
 disk.setItem(C.campaignKey,'broken');
 assert.throws(()=>C.readCampaign(disk));
 assert.equal(disk.getItem(C.campaignKey),'broken');
}); // saves
test('deployment freezes strategy; accepted mission resumes at exact initial conditions',()=>{
 const s=accept(),disk=storage();
 C.writeCampaign(disk,s,null);
 const loaded=C.readCampaign(disk).state,g=C.createBattle(s),resumed=C.createBattle(loaded);
 assert.equal(g.seed,resumed.seed);assert.deepEqual(g.units,resumed.units);
 assert.throws(()=>C.advanceClock(s,1),/current contract/);
 assert.throws(()=>C.acceptContract(s,s.board[1].id,['atlas']),/current contract/);
 assert.throws(()=>C.repairMech(s,'atlas'),/current contract/);
 assert.throws(()=>C.battleResult(s,g),/not complete/);
 g.campaignMissionId='other';
 assert.throws(()=>C.battleResult(s,g,true),/does not match/);
}); // handoff
test('real engine ammo accounting excludes reloads and energy; settlement occurs once',()=>{
 const s=accept(),g=C.createBattle(s),atlas=g.units[0],heavy=E.weaponsFor(atlas).find(w=>w.ammoType==='heavy');
 // Use actual attack resolution against a nearby target; tactical coordinates changed only in fixture.
 const enemy=g.units.find(u=>u.team==='enemy');
 enemy.x=atlas.x+1;enemy.y=atlas.y;
 const shot=E.resolveAction(g,atlas,{type:'attack',weapon:heavy,target:enemy});
 assert.ok(shot.ok,shot.reasons?.join(','));
 const loaded=atlas.magazines[heavy.id],energy=E.weaponsFor(atlas).find(w=>w.energyCost);
 atlas.ap=atlas.maxAP;
 const reload=E.resolveAction(g,atlas,{type:'reload',weapon:heavy});
 assert.ok(reload.ok,reload.reasons?.join(','));
 assert.ok(atlas.magazines[heavy.id]>loaded);
 atlas.ap=atlas.maxAP;
 if(enemy.hp>0)assert.ok(E.resolveAction(g,atlas,{type:'attack',weapon:energy,target:enemy}).ok);
 // Independent fixture for terminal state; browser smoke tests exercise the visible tactical handoff.
 for(const u of g.units.filter(v=>v.team==='enemy'))u.hp=0;
 atlas.hp-=10;
 const result=C.battleResult(s,g),next=C.settleContract(s,result);
 assert.equal(next.credits,s.credits+s.board[0].reward-heavy.ammoCost*C.ammoPrices.heavy);
 assert.equal(next.mechs.atlas.hp,atlas.hp);
 assert.equal(next.lastReport.condition[0].repairCost,150);
 assert.notEqual(next.board[0].id,s.board[0].id);
 assert.equal(next.board[1].id,s.board[1].id);
 assert.equal(next.active,null);assert.equal(next.minute,180);
 assert.throws(()=>C.settleContract(next,result),/matching active contract/);
 const repaired=C.repairMech(next,'atlas');
 assert.equal(repaired.credits,next.credits-150);assert.equal(repaired.mechs.atlas.hp,atlas.max);
}); // ammunition and settlement
test('abandonment and defeat preserve consequences, recovery remains possible',()=>{
 const s=accept(C.advanceClock(fresh(),23),['atlas']),g=C.createBattle(s);
 const abandoned=C.settleContract(s,C.battleResult(s,g,true));
 assert.equal(abandoned.lastReport.outcome,'abandoned');assert.equal(abandoned.lastReport.net,0);
 assert.equal(abandoned.credits,9150);assert.equal(abandoned.minute,1560);
 let both=accept(),lost=C.createBattle(both);
 for(const u of lost.units.filter(v=>v.team==='friendly'))u.hp=0;
 both=C.settleContract(both,C.battleResult(both,lost));
 assert.equal(both.lastReport.outcome,'defeat');assert.equal(both.mechs.atlas.hp,0);
 assert.throws(()=>C.acceptContract(both,both.board[0].id,['atlas']),/operational/);
 for(let i=0;i<15;i++)both=C.advanceClock(both,24);
 assert.ok(both.credits<0);
 both=C.repairMech(both,'atlas');assert.ok(both.mechs.atlas.hp>0);both=C.assignPilot(both,'pilot-atlas','atlas');
 assert.ok(C.createBattle(C.acceptContract(both,both.board[0].id,['atlas'])));
}); // recovery
test('fixture settlement validates all deltas, leaves original state untouched',()=>{
 const s=accept(),g=C.createBattle(s),result=C.battleResult(s,g,true);
 result.units[0].ammo.heavy=999999;
 assert.throws(()=>C.settleContract(s,result),/consumption/);
 assert.equal(s.credits,10000);assert.ok(s.active);
 result.units[0].ammo.heavy=0;result.units[0].hp=-1;
 assert.throws(()=>C.settleContract(s,result),/condition/);
}); // atomic pure transitions
test('shop purchases and spare fitting use existing build rules and do not mutate sandbox',()=>{
 const s=fresh(),old=s.mechs.atlas.loadout.items.find(i=>i.slots.includes('head')),choice=C.shopChoices(s,'atlas').find(p=>p.id==='head-tactical');
 assert.ok(choice);
 const upgraded=C.equipPart(s,'atlas',choice.id,choice.mount);
 assert.equal(upgraded.credits,s.credits-choice.price);
 assert.ok(upgraded.spares.includes(old.definitionId));
 const fit=C.shopChoices(upgraded,'atlas').find(p=>p.id===old.definitionId&&p.spare);
 const restored=C.equipPart(upgraded,'atlas',fit.id,fit.mount,true);
 assert.equal(restored.credits,upgraded.credits);
 assert.ok(restored.spares.includes(choice.id));
 assert.ok(deriveBuild(restored.mechs.atlas.loadout.items).valid);
 assert.deepEqual(s.mechs.atlas.loadout,E.defaultLoadout('atlas'));
 assert.throws(()=>C.equipPart(s,'atlas','invalid',0),/Invalid equipment/);
}); // inventory
test('loaded garage readout and installation preview match authoritative campaign builds',()=>{
 const s=fresh(),original=JSON.stringify(s);
 for(const id of C.pilotIds){
  const mech=s.mechs[id],unit=E.buildUnit({id,team:'friendly'},mech.loadout.items,mech.loadout),stats=inspectLoadout(id,mech.loadout);
  assert.equal(stats.weight,unit.build.weight);
  assert.equal(stats.maxMP,unit.maxMP);
  assert.equal(stats.ammoWeight,E.ammoWeight(unit));
  assert.equal(stats.usedStorage,E.reserveStorage(unit));
  assert.ok(stats.weight>deriveBuild(mech.loadout.items).weight,'loaded weight includes ammunition');
  const rows=new Map(loadoutStatRows(stats,mech.hp+' of '+stats.armor));
  assert.equal(rows.get('Loaded weight'),unit.build.weight+' of '+unit.build.capacity);
  assert.equal(rows.get('Armor'),mech.hp+' of '+unit.max);
 } // both current mechs use real engine values
 const choices=C.shopChoices(s,'atlas');
 for(const choice of choices){
  const preview=C.previewPart(s,'atlas',choice.id,choice.mount);
  const installed=C.equipPart(s,'atlas',choice.id,choice.mount);
  assert.deepEqual(preview.loadout,installed.mechs.atlas.loadout);
  assert.equal(preview.hp,installed.mechs.atlas.hp);
  assert.deepEqual(preview.removed,installed.spares);
  const projected=inspectLoadout('atlas',preview.loadout),actual=E.buildUnit({id:'atlas',team:'friendly'},installed.mechs.atlas.loadout.items,installed.mechs.atlas.loadout);
  assert.equal(projected.weight,actual.build.weight);
  assert.equal(projected.maxMP,actual.maxMP);
 } // every legal Atlas catalog choice, including multi-slot replacements
 assert.equal(JSON.stringify(s),original,'preview does not mutate saved state or credits');
 assert.throws(()=>C.previewPart(accept(s),'atlas','head-tactical',0),/Complete or abandon/);
}); // exact installation previews
test('mission injuries persist on launch and all refits preserve absolute damage',()=>{
 const s=accept(),g=C.createBattle(s);
 g.units[0].hp-=5;
 g.units[1].hp-=30;
 const next=C.settleContract(s,C.battleResult(s,g,true)),original=JSON.stringify(next);
 for(const id of C.pilotIds){
  const mech=next.mechs[id],damage=deriveBuild(mech.loadout.items).armor-mech.hp,choices=C.shopChoices(next,id);
  assert.ok(choices.length,'damaged mechs retain compatible equipment choices');
  for(const choice of choices){
   const preview=C.previewPart(next,id,choice.id,choice.mount);
   const projectedMax=deriveBuild(preview.loadout.items).armor;
   if(preview.blockedReason){
    assert.ok(projectedMax<=damage);
    assert.throws(()=>C.equipPart(next,id,choice.id,choice.mount),/zero armor/);
    continue;
   } // no refit may create an unrecoverable or damage-erasing hull
   const bought=C.equipPart(next,id,choice.id,choice.mount),installed=bought.mechs[id];
   assert.equal(projectedMax-installed.hp,damage);
   assert.equal(installed.hp,preview.hp);
   assert.equal(C.repairQuote(installed),C.repairQuote(mech),'installation does not discount repair');
  } // exhaust all legal choices for both wounded mechs
 } // damage preservation across armor increases and decreases
 assert.equal(JSON.stringify(next),original);
 const again=C.createBattle(C.acceptContract(next,next.board[0].id,['atlas']));
 assert.equal(again.units[0].hp,g.units[0].hp);
}); // persistent damage
test('purchase-only preserves loadouts, condition and installation IDs; spares can be fitted afterward',()=>{
 const s=fresh();s.mechs.viper.hp=34;
 const before=JSON.stringify(s),choice=C.shopChoices(s,'viper').find(p=>p.id==='head-standard');
 const purchased=C.purchasePart(s,choice.id);
 assert.deepEqual(purchased.mechs,s.mechs);
 assert.equal(purchased.nextPart,s.nextPart);
 assert.equal(purchased.credits,s.credits-choice.price);
 assert.deepEqual(purchased.spares,[choice.id]);
 assert.equal(JSON.stringify(s),before);
 const fitted=C.equipPart(purchased,'viper',choice.id,choice.mount,true);
 assert.equal(fitted.credits,purchased.credits);
 assert.equal(fitted.mechs.viper.hp,38,'four additional armor points do not erase damage');
 assert.ok(fitted.spares.includes('head-tactical'));
 assert.throws(()=>C.purchasePart(s,'invalid'),/Unknown equipment/);
 assert.throws(()=>C.purchasePart(accept(s),choice.id),/Complete or abandon/);
 const poor={...s,credits:0,ledger:[]};
 assert.throws(()=>C.purchasePart(poor,choice.id),/Insufficient credits/);
}); // independent purchase and fit
test('wrecks and critically damaged mechs remain browsable but cannot revive or erase damage by refitting',()=>{
 const s=fresh();s.mechs.atlas.hp=1;s.mechs.viper.hp=0;s.pilots['pilot-viper'].mechId=null;
 assert.ok(C.shopChoices(s,'atlas').some(p=>p.id==='head-tactical'));
 const reduced=C.previewPart(s,'atlas','head-tactical',0);
 assert.equal(reduced.hp,0);assert.match(reduced.blockedReason,/zero armor/);
 assert.throws(()=>C.equipPart(s,'atlas','head-tactical',0),/zero armor/);
 const choices=C.shopChoices(s,'viper');assert.ok(choices.length);
 const part=choices.find(p=>p.id==='head-standard'),wreck=C.previewPart(s,'viper',part.id,part.mount);
 assert.equal(wreck.hp,0);assert.match(wreck.blockedReason,/Recover/);
 const purchased=C.purchasePart(s,part.id);
 assert.throws(()=>C.equipPart(purchased,'viper',part.id,part.mount,true),/Recover/);
 assert.equal(purchased.mechs.viper.hp,0);
 const recovered=C.repairMech(purchased,'viper');
 const fitted=C.equipPart(recovered,'viper',part.id,part.mount,true);
 assert.equal(fitted.mechs.viper.hp,deriveBuild(fitted.mechs.viper.loadout.items).armor);
}); // zero-armor cases preserve recovery requirement

import {campaignCues} from './campaign-ui.js';
test('strategic effects distinguish committed charges, payment, repair and installation',()=>{
 const s=fresh();
 assert.deepEqual(campaignCues(null,s),['cash-register']);
 const hour=C.advanceClock(s,1),day=C.advanceClock(hour,24);
 assert.deepEqual(campaignCues(s,hour),[]);
 assert.deepEqual(campaignCues(hour,day),['cash-register']);
 const bought=C.equipPart(s,'atlas','head-tactical',0);
 assert.deepEqual(campaignCues(s,bought,['install']),['cash-register','install']);
 assert.deepEqual(campaignCues(s,C.purchasePart(s,'head-tactical')),['cash-register']);
 const fitted=C.equipPart(bought,'atlas','head-standard',0,true);
 assert.deepEqual(campaignCues(bought,fitted,['install']),['install']);
 const active=accept(s),g=C.createBattle(active);
 g.units[0].hp-=10;
 E.forceBattleOutcome(g,'win');
 const settled=C.settleContract(active,C.battleResult(active,g));
 assert.deepEqual(campaignCues(active,settled),['cash-register']);
 const repaired=C.repairMech(settled,'atlas');
 assert.deepEqual(campaignCues(settled,repaired,['repair']),['cash-register','repair']);
 assert.equal(repaired.mechs.atlas.hp,deriveBuild(repaired.mechs.atlas.loadout.items).armor);
}); // credit ledger effects

test('developer simulation continues live battle state, deterministically settles campaign and respects forced outcomes',()=>{
 const s=accept(),simulate=()=>{
  const game=C.createBattle(s);
  const u=game.units[0];
  u.hp-=10;u.ap=0;u.mp=0; // do not reset the partially used current friendly turn
  const actions=[];
  game.onAction=event=>actions.push(event);
  const outcome=E.resolveRemainingBattle(game);
  assert.match(outcome,/^(Victory|Defeat|Draw)/);
  assert.ok(actions.length>0);
  assert.ok(game.round<=31);
  assert.ok(actions.every(e=>e.result.ok),'AI actions remain legal');
  assert.ok(!actions.some(e=>e.actor===u.id&&e.round===1&&e.type==='attack'),'spent AP is not reset in current turn');
  const result=C.battleResult(s,game);
  const next=C.settleContract(s,result);
  assert.equal(next.active,null);
  assert.throws(()=>C.settleContract(next,result),/No matching/);
  return {outcome,result,next} /* deterministic terminal state */;
 }; // simulation run
 assert.deepEqual(simulate(),simulate());
 for(const [mode,outcome] of [['win','victory'],['lose','defeat']]){
  const g=C.createBattle(s);
  assert.equal(E.forceBattleOutcome(g,mode),true);
  const result=C.battleResult(s,g);
  assert.equal(result.outcome,outcome);
  assert.equal(E.forceBattleOutcome(g,mode),false);
  assert.ok(result.units.every(u=>Object.values(u.ammo).every(n=>n===0)));
  assert.equal(C.settleContract(s,result).active,null);
 } // forced outcomes use ordinary campaign settlement
}); // in-place engine resolution

test('authored missions are ordered, never reroll jobs, and old v1 saves remain readable',()=>{
 const old=fresh();delete old.completedMissions;
 const disk=storage();C.writeCampaign(disk,old,null);
 let s=C.readCampaign(disk).state;
 const main=C.allContracts(s).filter(c=>c.category==='main'),special=C.allContracts(s).find(c=>c.category==='special');
 assert.equal(main.length,3);assert.equal(C.factions.length,3);
 assert.ok(C.availableContracts(s).includes(special));
 assert.throws(()=>C.acceptContract(s,main[1].id,['atlas']),/no longer available/);
 const board=structuredClone(s.board);
 for(const m of main){
  s=C.acceptContract(s,m.id,['atlas','viper']);
  const g=C.createBattle(s);assert.ok(E.forceBattleOutcome(g,'win'));
  s=C.settleContract(s,C.battleResult(s,g));
  assert.equal(C.missionStatus(s,m),'Completed');
  assert.deepEqual(s.board,board);
  assert.throws(()=>C.acceptContract(s,m.id,['atlas']),/no longer available/);
 } // complete story exactly once
 assert.deepEqual(s.completedMissions,main.map(m=>m.id));
}); // story progression and compatibility

test('authored failure retries use distinct deployment attempts and charge real damage',()=>{
 const id='main-first-contract',s=C.acceptContract(fresh(),id,['atlas','viper']),g=C.createBattle(s);
 g.units[0].hp-=12;
 const result=C.battleResult(s,g,true),after=C.settleContract(s,result);
 assert.equal(after.lastReport.outcome,'abandoned');
 assert.equal(after.mechs.atlas.hp,s.mechs.atlas.hp-12);
 assert.equal(after.minute,s.minute+180);
 const retry=C.acceptContract(after,id,['atlas','viper']);
 assert.notEqual(retry.active.attempt,s.active.attempt);
 assert.throws(()=>C.settleContract(retry,result),/matching active contract/);
 assert.throws(()=>C.battleResult(retry,g,true),/does not match/);
}); // prevent stale result settlement

test('assassination ends with surviving enemies, survival ends only after a completed hostile phase',()=>{
 const s=fresh();s.completedMissions=['main-first-contract'];
 const g=C.createBattle(C.acceptContract(s,'main-broken-signal',['atlas','viper']));
 g.units.find(u=>u.id==='enemy-2').hp=0;
 assert.equal(E.outcome(g),''); // escort is not the designated target
 g.units.find(u=>u.id==='enemy-2').hp=10;
 g.units.find(u=>u.id==='enemy-1').hp=0;
 assert.match(E.outcome(g),/^Victory/);
 s.completedMissions.push('main-broken-signal');
 const h=C.createBattle(C.acceptContract(s,'main-hold-the-line',['atlas','viper']));
 // Disable all hostile attacks in a fixture; the real enemyRound still advances each full phase.
 for(const enemy of h.units.filter(u=>u.team==='enemy')){
  enemy.maxAP=0;enemy.ap=0;enemy.maxMP=0;enemy.mp=0;
 } // no hostile action during this boundary check
 E.enemyRound(h,()=>{});E.enemyRound(h,()=>{});
 assert.equal(h.completedRounds,2);assert.equal(E.outcome(h),'');
 E.enemyRound(h,()=>{});
 assert.equal(h.completedRounds,3);assert.match(E.outcome(h),/^Victory/);
}); // distinct objective completion conditions

test('Blackout mission objects are separate, targetable, blocking and damaged by direct and splash attacks',()=>{
 const s=C.acceptContract(fresh(),'special-blackout',['atlas','viper']),g=C.createBattle(s);
 assert.equal(g.units.filter(u=>u.team==='enemy').length,5);
 assert.equal(g.objects.length,3);
 assert.ok(g.objects.every(o=>E.blocked(g,o.x,o.y)&&E.squareTarget(g,o.x,o.y)===o));
 // Move fixture combatants out of the firing lanes; retain actual attack resolution and ammunition.
 g.terrain.clear();g.walls.clear();
 for(const u of g.units.filter(u=>u.team==='enemy'))u.hp=0;
 assert.equal(E.outcome(g),'','demolition cannot be won by elimination');
 const atlas=g.units[0],laser=E.weaponsFor(atlas).find(w=>w.energyCost&&w.max>=2);
 assert.ok(laser);
 const first=g.objects[0];atlas.x=first.x-1;atlas.y=first.y;
 atlas.ap=atlas.maxAP;atlas.energy=atlas.maxEnergy;
 let result=E.resolveAction(g,atlas,{type:'attack',weapon:laser,target:first},()=>0);
 assert.ok(result.ok,result.reasons?.join('; '));assert.ok(first.hp<first.max);
 while(first.hp>0){
  atlas.ap=atlas.maxAP;atlas.energy=atlas.maxEnergy;
  result=E.resolveAction(g,atlas,{type:'attack',weapon:laser,target:first},()=>0);
  assert.ok(result.ok);
 } // fire until actual destruction
 assert.equal(E.objectAt(g,first.x,first.y),undefined);
 assert.equal(E.blocked(g,first.x,first.y),false);
 assert.equal(E.outcome(g),'');
 const second=g.objects[1],missile=E.weaponsFor(atlas).find(w=>w.blastRadius>0);
 atlas.x=second.x-missile.min;atlas.y=second.y;atlas.ap=atlas.maxAP;atlas.energy=atlas.maxEnergy;
 const splash=E.resolveAction(g,atlas,{type:'attack',weapon:missile,target:second},()=>0);
 assert.ok(splash.ok,splash.reasons?.join('; '));assert.ok(second.hp<second.max);
 for(const o of g.objects.filter(E.alive)){
  atlas.x=o.x-1;atlas.y=o.y;
  while(o.hp>0){
   atlas.ap=atlas.maxAP;atlas.energy=atlas.maxEnergy;
   assert.ok(E.resolveAction(g,atlas,{type:'attack',weapon:laser,target:o},()=>0).ok);
  } // remaining actual object attacks
 } // mission goals
 assert.match(E.outcome(g),/^Victory/);
 assert.match(E.objectiveStatus(g),/3 of 3 destroyed/);
 const next=C.settleContract(s,C.battleResult(s,g));
 assert.ok(next.completedMissions.includes('special-blackout'));
 assert.equal(next.lastReport.rows.filter(r=>r.label.startsWith('Bonus:')).length,2);
 assert.throws(()=>C.acceptContract(next,'special-blackout',['atlas']),/no longer available/);
}); // demolition and bonuses


test('installed part removal returns one spare without charge, keeps damage and remaining ammunition, and persists',()=>{
 const s=fresh(),mech=s.mechs.atlas,part=mech.loadout.items.find(i=>i.slots.includes('rightHand'));
 mech.hp-=8;
 const laser=mech.loadout.items.find(i=>i.slots.includes('leftHand'));
 const missile=mech.loadout.items.find(i=>i.slots.includes('rightShoulder'));
 mech.loadout.magazines[part.instanceId]=1;
 mech.loadout.magazines[missile.instanceId]=1;
 const before=JSON.stringify(s),preview=C.previewRemoval(s,'atlas','rightHand');
 const next=C.removeInstalledPart(s,'atlas','rightHand'),m=next.mechs.atlas;
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(m.loadout,preview.loadout);
 assert.equal(m.hp,preview.hp);
 assert.equal(deriveBuild(m.loadout.items).armor-m.hp,8);
 assert.deepEqual(next.spares,[part.definitionId]);
 assert.deepEqual(next.ledger,s.ledger);
 assert.equal(next.credits,s.credits);
 assert.equal(next.minute,s.minute);
 assert.equal(next.nextPart,s.nextPart);
 assert.deepEqual(m.loadout.reserves,mech.loadout.reserves);
 assert.deepEqual(m.loadout.magazines,{[missile.instanceId]:1}); // no remaining magazine refilled
 assert.ok(m.loadout.items.some(i=>i.instanceId===laser.instanceId));
 assert.ok(C.deployable(next).includes('atlas'));
 const disk=storage();C.writeCampaign(disk,next,null);
 assert.deepEqual(C.readCampaign(disk).state,next);
 assert.throws(()=>C.removeInstalledPart(next,'atlas','rightHand'),/occupied/);
 assert.throws(()=>C.removeInstalledPart(accept(s),'atlas','rightHand'),/Complete or abandon/);
 assert.throws(()=>C.removeInstalledPart(s,'unknown','rightHand'),/Unknown mech/);
}); // optional part removal, undo via existing inventory path

test('removing either mount of a two-handed part removes exactly one instance and opens both slots',()=>{
 const s=fresh();
 // Atlas has sufficient capacity for the sniper; use its actual catalog mounting.
 const atlasChoice=C.shopChoices(s,'atlas').find(p=>p.id==='sniper');
 assert.ok(atlasChoice);
 const fitted=C.equipPart(s,'atlas',atlasChoice.id,atlasChoice.mount),before=fitted.spares.length;
 for(const slot of ['leftHand','rightHand']){
  const next=C.removeInstalledPart(fitted,'atlas',slot);
  assert.equal(next.spares.length,before+1);
  assert.equal(next.spares.at(-1),'sniper');
  assert.ok(!next.mechs.atlas.loadout.items.some(i=>i.slots.some(slot=>['leftHand','rightHand'].includes(slot))));
 } // either slot identifies the same mounted instance
}); // multi-slot removal

test('incomplete structural loadouts survive save and reload, cannot deploy, and can be rebuilt using spares',()=>{
 const s=fresh(),old=s.mechs.atlas;
 const partial=C.removeInstalledPart(C.removeInstalledPart(s,'atlas','core'),'atlas','mobility');
 assert.match(C.deploymentIssue(partial.mechs.atlas),/Missing Core/);
 assert.ok(!C.deployable(partial).includes('atlas'));
 assert.equal(C.assignedPilot(partial,'atlas').id,C.assignedPilot(s,'atlas').id);
 assert.throws(()=>C.acceptContract(partial,s.board[0].id,['atlas']),/operational/);
 assert.doesNotThrow(()=>C.createBattle(C.acceptContract(partial,s.board[0].id,['viper'])));
 const disk=storage();C.writeCampaign(disk,partial,null);
 const restored=C.readCampaign(disk).state;
 assert.deepEqual(restored,partial);
 const intermediate=C.equipPart(restored,'atlas','core-standard',0,true);
 assert.match(C.deploymentIssue(intermediate.mechs.atlas),/Missing Mobility/);
 const rebuilt=C.equipPart(intermediate,'atlas','mobility-standard',0,true);
 assert.equal(rebuilt.credits,s.credits);
 assert.deepEqual(rebuilt.spares,[]);
 assert.equal(rebuilt.mechs.atlas.hp,old.hp);
 assert.equal(C.deploymentIssue(rebuilt.mechs.atlas),null);
 assert.doesNotThrow(()=>C.createBattle(C.acceptContract(rebuilt,s.board[0].id,['atlas'])));
 const corrupt=structuredClone(partial);corrupt.mechs.atlas.loadout.items[0].slots=['leftHand'];
 assert.throws(()=>C.validateCampaign(corrupt),/incompatible mounting/);
}); // incomplete garage states are not malformed tactical builds

test('removal does not evade critical damage or wreck recovery',()=>{
 const s=fresh();s.mechs.atlas.hp=1;
 assert.match(C.previewRemoval(s,'atlas','core').blockedReason,/zero armor/);
 assert.throws(()=>C.removeInstalledPart(s,'atlas','core'),/zero armor/);
 const wreck=fresh();wreck.mechs.atlas.hp=0;wreck.pilots['pilot-atlas'].mechId=null;
 assert.throws(()=>C.removeInstalledPart(wreck,'atlas','head'),/Recover/);
}); // preserve established damage and recovery rules
