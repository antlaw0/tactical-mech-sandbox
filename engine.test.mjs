import assert from 'node:assert/strict';
import * as E from './engine.js';
import * as P from './equipment.js';
const g=E.newGame(12345),a=g.units[0],b=g.units[2];
assert.equal(E.distance(a,b),7);
assert.equal(E.coord(a.x,a.y),'H2');
assert.equal(E.reachable(g,a).every(p=>p.cost<=4&&!E.blocked(g,p.x,p.y)),true);
assert.equal(E.move(g,a,3,3),false);
assert.equal(E.move(g,a,1,6),true);
assert.equal(a.mp,a.maxMP-1);
assert.equal(E.sight({x:2,y:3},{x:4,y:3}),false);
const attacker={team:'friendly',x:0,y:0,hp:100,ap:2,name:'A'};
const defender={team:'enemy',x:1,y:0,hp:50,name:'B'};
assert.ok(E.fire(attacker,defender,E.weapons[0],undefined,()=>0));
assert.equal(defender.hp,28);
assert.equal(attacker.ap,1);
E.enemyRound(g,()=>{});
assert.equal(g.round,2);
assert.equal(a.mp,a.maxMP);
assert.equal(a.ap,a.maxAP);
assert.equal(E.coord(4,3),'D5');
assert.deepEqual(E.sightBlockers({x:2,y:3},{x:4,y:3}).map(p=>[E.coord(p.x,p.y),p.type]),[['D4','concrete barrier']]);
const shooter={id:'a',team:'friendly',x:0,y:0,hp:100,ap:2};
const victim={id:'b',team:'enemy',x:2,y:0,hp:100};
const ally={id:'c',team:'friendly',name:'Viper',x:1,y:0,hp:80};
const testGame={units:[shooter,victim,ally]};
assert.equal(E.sightBlockers(shooter,victim,testGame)[0].type,'friendly mech Viper');
assert.equal(E.canFire(shooter,victim,E.weapons[0],testGame),false);
ally.hp=0;
assert.equal(E.canFire(shooter,victim,E.weapons[0],testGame),true);
const miss=E.fire(attacker,defender,E.weapons[0],undefined,()=>0.99);
assert.match(miss,/Miss\. Zero damage/);
assert.equal(defender.hp,28);
assert.equal(attacker.ap,0);
// Directional cover: D4 barrier is west of D5.
const covered=E.createUnit({id:'cover',name:'Cover test',team:'enemy',x:4,y:3,hp:100,max:100});
assert.equal(E.cover(covered,{x:0,y:3}),false);
assert.equal(E.cover(covered,{x:8,y:3}),true); // intervening scrap barricade
const unit=E.createUnit({id:'custom',name:'Custom',team:'friendly',x:0,y:0,hp:100,max:100,maxMP:7,maxAP:3,weaponIds:['laser']});
assert.equal(unit.mp,7);
assert.equal(unit.ap,3);
assert.deepEqual(E.weaponsFor(unit).map(w=>w.id),['laser']);
const enemy=E.createUnit({id:'enemy',name:'Enemy',team:'enemy',x:1,y:0,hp:80,max:80,resistances:{energy:.25},evasion:.1});
const scenario={done:false,units:[unit,enemy],random:()=>0};
const invalid=E.resolveAction(scenario,unit,{type:'attack',target:enemy,weapon:E.weapons[0]});
assert.equal(invalid.ok,false);
assert.equal(unit.ap,3);
const preview=E.attackPreview(unit,enemy,E.weapons[1],scenario);
assert.equal(preview.damage,12);
assert.equal(preview.chance,.8);
const hit=E.resolveAction(scenario,unit,{type:'attack',target:enemy,weapon:E.weapons[1]});
assert.equal(hit.hit,true);
assert.equal(hit.damage,preview.damage);
assert.equal(enemy.hp,68);
assert.equal(unit.ap,2);
const motion=E.resolveAction(scenario,unit,{type:'move',x:0,y:1});
assert.equal(motion.ok,true);
assert.equal(unit.mp,6);
// AI evaluates all targets, not only the closest one.
const ai=E.createUnit({id:'ai',name:'AI',team:'enemy',x:2,y:3,hp:90,max:90,maxMP:0,maxAP:1});
const hidden=E.createUnit({id:'hidden',name:'Hidden',team:'friendly',x:4,y:3,hp:80,max:80});
const exposed=E.createUnit({id:'exposed',name:'Exposed',team:'friendly',x:2,y:0,hp:80,max:80});
const aiGame={done:false,units:[ai,hidden,exposed]};
assert.equal(E.choosePlan(aiGame,ai).target.id,'exposed');
const rng1=E.seededRandom(42),rng2=E.seededRandom(42);
assert.deepEqual(Array.from({length:20},rng1),Array.from({length:20},rng2));
console.log('Engine combat foundation tests passed.');

for(const [id,parts] of Object.entries(P.presets)){
 const build=P.deriveBuild(P.presetBuild(id,parts));
 assert.equal(build.valid,true,id+': '+build.errors.join(', '));
} // all presets
const base=P.presetBuild('test',P.presets.atlas.slice(0,5));
const dual=[...base,P.makeInstance('laser',['leftHand'],'left'),P.makeInstance('laser',['rightHand'],'right')];
const built=P.deriveBuild(dual);
assert.equal(built.valid,true);
assert.equal(built.weapons.length,2);
assert.notEqual(built.weapons[0].id,built.weapons[1].id);
assert.equal(built.armor,P.deriveBuild(base).armor+6);
const doubleMount=P.deriveBuild([...base,P.makeInstance('artillery',['leftShoulder','rightShoulder'],'big')]);
assert.equal(doubleMount.valid,true);
assert.equal(doubleMount.weight,P.deriveBuild(base).weight+40);
assert.equal(doubleMount.armor,P.deriveBuild(base).armor+10);
assert.equal(P.deriveBuild([...dual,P.makeInstance('sniper',['leftHand','rightHand'],'overlap')]).valid,false);
assert.equal(P.deriveBuild([...base,P.makeInstance('artillery',['leftShoulder'],'bad')]).valid,false);
assert.equal(P.deriveBuild(base.slice(1)).valid,false);
assert.equal(P.movementFor(6,110,100).movement,5);
assert.equal(P.movementFor(6,125,100).movement,4);
assert.equal(P.movementFor(6,150,100).movement,3);
assert.equal(P.movementFor(2,200,100).movement,1);
assert.equal(P.deriveBuild(P.presetBuild('viper',P.presets.viper)).maxAP,8);
assert.equal(E.weaponsFor(E.newGame(1).units[0]).length,3);
console.log('Equipment tests passed.');

const rangeGame=E.newGame(12);
const atlas=rangeGame.units[0],laser=E.weaponsFor(atlas).find(w=>w.definitionId==='laser');
const rangeAttacker={...atlas,x:0,y:0},near={id:'range-target',team:'enemy',x:1,y:0,hp:100},far={...near,x:6};
const nearShot=E.attackPreview(rangeAttacker,near,laser,{units:[rangeAttacker,near]});
const farShot=E.attackPreview(rangeAttacker,far,laser,{units:[rangeAttacker,far]});
assert.equal(nearShot.available,true);
assert.equal(farShot.available,true);
assert.equal(Math.round(nearShot.chance*100),80);
assert.equal(Math.round(farShot.chance*100),55);
assert.equal(farShot.rangePenalty,.25);
assert.equal(E.attackPreview(rangeAttacker,{...far,x:7},laser,{units:[rangeAttacker,{...far,x:7}]}).available,false);
console.log('Range accuracy tests passed.');

const rg=E.newGame(99),ra=rg.units[0],mw=E.weaponsFor(ra).find(w=>w.definitionId==='missile'),lw=E.weaponsFor(ra).find(w=>w.definitionId==='laser');
const rt={id:'resource-target',team:'enemy',name:'Target',hp:999,x:3,y:0};
ra.x=0;ra.y=0;const battle={units:[ra,rt],done:false};
const initialWeight=ra.build.weight,initialMP=ra.mp;
assert.equal(E.resolveAction(battle,ra,{type:'attack',target:rt,weapon:mw},()=>.999).hit,false);
assert.equal(ra.magazines[mw.id],1);
assert.equal(ra.build.weight,initialWeight-2);
assert.equal(ra.mp,initialMP);
assert.equal(E.resolveAction(battle,ra,{type:'attack',target:rt,weapon:mw},()=>0).ok,true);
assert.equal(ra.magazines[mw.id],0);
ra.ap=6;
assert.equal(E.attackPreview(ra,rt,mw,battle).available,false);
const beforeReload=ra.build.weight;
assert.equal(E.resolveAction(battle,ra,{type:'reload',weapon:mw}).ok,true);
assert.equal(ra.magazines[mw.id],2);
assert.equal(ra.reserves.missile,1);
assert.equal(ra.ap,2);
assert.equal(ra.build.weight,beforeReload);
ra.energy=14;
assert.equal(E.attackPreview(ra,rt,lw,battle).available,false);
ra.energy=15;
assert.equal(E.resolveAction(battle,ra,{type:'attack',target:rt,weapon:lw},()=>.999).ok,true);
assert.equal(ra.energy,0);
assert.equal(ra.ap,0);
assert.equal(E.reloadPreview(ra,mw,battle).available,false);
const cornerA={id:'ca',x:2,y:3},cornerB={id:'cb',x:3,y:2};
assert.equal(E.sight(cornerA,cornerB),true);
assert.equal(E.partialCover(cornerA,cornerB),false);
assert.equal(E.sight({x:2,y:3},{x:4,y:3}),false);
assert.throws(()=>E.buildUnit({id:'bad'},P.presetBuild('bad',P.presets.atlas),{reserves:{missile:100}}),/storage exceeded/);
const reloadAI=E.newGame(17),titan=reloadAI.units.find(u=>u.id==='titan');
for(const w of E.weaponsFor(titan))titan.magazines[w.id]=0;
assert.ok(E.choosePlan(reloadAI,titan).reload);
console.log('Combat resource and corner cover tests passed.');

const coverA={id:'ca',team:'friendly',name:'A',x:7,y:0,hp:100,ap:6},coverB={id:'cb',team:'enemy',name:'B',x:7,y:4,hp:100};
const cg={units:[coverA,coverB]};
const cp=E.attackPreview(coverA,coverB,E.weapons[0],cg);
assert.equal(cp.available,true);
assert.equal(cp.low.length,2);
assert.equal(cp.chance,.225);
assert.equal(cp.damage,22);
assert.equal(E.sight({x:2,y:3},{x:4,y:3}),false);
const bg=E.newGame(13),ba=bg.units[0],bm=E.weaponsFor(ba).find(w=>w.definitionId==='missile');
ba.x=0;ba.y=0;
const center={id:'center',name:'Center',team:'enemy',x:3,y:0,hp:100};
const adjacent={id:'adjacent',name:'Adjacent',team:'friendly',x:3,y:1,hp:100};
const diagonal={id:'diagonal',name:'Diagonal',team:'enemy',x:4,y:1,hp:100};
const blastGame={units:[ba,center,adjacent,diagonal],done:false};
const bp=E.attackPreview(ba,center,bm,blastGame);
assert.equal(bp.blast.length,2);
assert.equal(bp.blast.find(e=>e.unit===adjacent).damage,15);
assert.equal(E.resolveAction(blastGame,ba,{type:'attack',target:center,weapon:bm},()=>0).ok,true);
assert.equal(center.hp,70);
assert.equal(adjacent.hp,85);
assert.equal(diagonal.hp,100);
const square=E.squareTarget(blastGame,2,1);
assert.equal(square.square,true);
assert.equal(E.attackPreview(ba,square,bm,blastGame).available,true);
const wallVictim={id:'wall-victim',team:'enemy',x:4,y:3,hp:100};
assert.equal(E.blastPreview({x:2,y:3},{x:3,y:3},{...bm,blastRadius:2},{units:[wallVictim]}).length,0);
const lowVictim={id:'low-victim',team:'enemy',x:7,y:4,hp:100};
assert.equal(E.blastPreview({x:7,y:0},{x:7,y:2},{...bm,blastRadius:2},{units:[lowVictim]})[0].damage,1);
console.log('Terrain and splash tests passed.');

const custom=E.defaultLoadout('atlas');
custom.items=custom.items.filter(i=>!i.slots.includes('leftHand'));
custom.items.push(P.makeInstance('pistol',['leftHand'],'custom-pistol'));
custom.reserves={light:10,heavy:0,missile:0,artillery:0};
custom.magazines={'custom-pistol':4};
const customized=E.newGame(25,{atlas:custom}),ca=customized.units[0];
assert.equal(ca.magazines['custom-pistol'],4);
assert.equal(ca.reserves.light,10);
assert.ok(E.weaponsFor(ca).some(w=>w.definitionId==='pistol'));
ca.magazines['custom-pistol']=0;ca.reserves.light=0;ca.items[0].slots[0]='changed';ca.hp=1;
const repeat=E.newGame(25,{atlas:custom}).units[0];
assert.equal(repeat.magazines['custom-pistol'],4);
assert.equal(repeat.reserves.light,10);
assert.equal(repeat.items[0].slots[0],'head');
assert.equal(repeat.hp,repeat.max);
assert.throws(()=>E.newGame(1,{atlas:{...custom,reserves:{missile:100}}}),/storage exceeded/);
console.log('Custom deployment and restart isolation tests passed.');

const ug=E.newGame(41),ua=ug.units[0],uv=ug.units[1];
const original={x:ua.x,y:ua.y,mp:ua.mp};
const first=E.reachable(ug,ua)[0];
assert.ok(E.move(ug,ua,first.x,first.y));
const second=E.reachable(ug,uv)[0];
assert.ok(E.move(ug,uv,second.x,second.y));
assert.equal(E.undoMovement(ug).unit.id,uv.id);
assert.equal(E.undoMovement(ug).unit.id,ua.id);
assert.deepEqual({x:ua.x,y:ua.y,mp:ua.mp},original);
assert.equal(E.undoMovement(ug).ok,false);
assert.ok(E.move(ug,ua,first.x,first.y));
E.enemyRound(ug,()=>{});
assert.equal(E.undoMovement(ug).ok,false);
const dg=E.newGame(42),du=dg.units[0],before=JSON.stringify(dg.units);
const assessment=E.assessThreat(dg,du,du.x,du.y);
assert.equal(assessment.available,true);
assert.equal(JSON.stringify(dg.units),before);
assert.equal(E.assessThreat(dg,du,3,3).available,false);
const isolated={id:'test-target',team:'friendly',name:'Target',x:0,y:0,hp:100,max:100};
const dangerShooter=E.createUnit({id:'test-shooter',team:'enemy',name:'Shooter',x:3,y:0,hp:100,maxMP:0,maxAP:1,weaponIds:['autocannon']});
const dangerGame={units:[isolated,dangerShooter],done:false};
const danger=E.assessThreat(dangerGame,isolated,0,0);
assert.equal(danger.threats.length,1);
assert.equal(danger.threats[0].damage,22);
assert.equal(danger.level,'Low');
console.log('Threat assessment and movement undo tests passed.');

console.log('Scenario architecture tests starting.');
for(const id of ['scrap-yard','duel','skirmish','clustered','fortified','mirror','ambush','siege']){
 const game=E.newGame(123,{},id);
 assert.equal(game.scenario,id);
 for(const u of game.units){
  assert.ok(E.inBounds(game,u.x,u.y));
  assert.ok(!E.wallsOf(game).has(E.key(u.x,u.y)));
  for(const p of E.reachable(game,u))assert.ok(E.inBounds(game,p.x,p.y));
 } // units
 assert.equal(E.inBounds(game,game.width,0),false);
 assert.equal(E.inBounds(game,0,game.height),false);
} // scenarios
const siege=E.newGame(123,{},'siege');
assert.equal(siege.width,12);
assert.equal(siege.height,10);
assert.equal(E.inBounds(siege,11,9),true);
const duel=E.newGame(123,{},'duel');
assert.equal(duel.units.length,2);
assert.equal(duel.width,8);
assert.equal(E.inBounds(duel,8,0),false);
assert.throws(()=>E.newGame(1,{},'nonexistent'),/Unknown scenario/);
console.log('Scenario architecture tests passed.');

assert.equal(P.catalog.length,72);
assert.equal(new Set(P.catalog.map(p=>p.id)).size,72);
for(const p of P.catalog){
 assert.ok(p.mounts.length>0);
 assert.ok(p.armor>=0&&p.weight>=0);
 if(p.weapon){assert.ok(p.apCost>0&&p.max>=p.min&&p.damage>0);if(p.ammoType)assert.ok(p.magazine>=p.ammoCost&&p.reloadAP>0);} // weapon
} // catalog
const rail=P.partById('railgun');
const railAttacker=E.createUnit({id:'rail-test',team:'friendly',x:0,y:0,hp:100,ap:6,equippedWeapons:[rail],magazines:{railgun:4}});
const railVictim=E.createUnit({id:'rail-victim',team:'enemy',x:3,y:0,hp:100,resistances:{kinetic:.4}});
const railGame={units:[railAttacker,railVictim]};
assert.equal(E.attackPreview(railAttacker,railVictim,rail,railGame).damage,34);
console.log('Expanded equipment tests passed.');

const reportGame=E.newGame(17),reportActor=reportGame.units[0],reportEvents=[];
reportGame.onAction=e=>reportEvents.push(e);
const reportMove=E.reachable(reportGame,reportActor)[0];
assert.equal(E.resolveAction(reportGame,reportActor,{type:'move',x:reportMove.x,y:reportMove.y}).ok,true);
assert.equal(E.undoMovement(reportGame).ok,true);
reportActor.x=0;reportActor.y=0;
const reportTarget=reportGame.units[2];reportTarget.x=3;reportTarget.y=0;
const reportWeapon=E.weaponsFor(reportActor).find(w=>w.definitionId==='missile');
assert.equal(E.resolveAction(reportGame,reportActor,{type:'attack',target:reportTarget,weapon:reportWeapon},()=>0).ok,true);
assert.deepEqual(reportEvents.map(e=>e.type),['move','undo','attack']);
assert.equal(reportEvents[2].result.roll,0);
assert.ok(reportEvents[2].result.chance>0);
assert.ok(reportEvents[2].before.some(u=>u.id===reportTarget.id));
assert.ok(JSON.stringify(reportEvents).length>0);
console.log('Battle diagnostics tests passed.');

const tacticsGame=E.newGame(31),ta=tacticsGame.units[0],tb=tacticsGame.units[2];
ta.x=0;ta.y=0;tb.x=4;tb.y=0;
const tw=E.weaponsFor(ta).find(w=>w.definitionId==='laser');
const initialChance=E.attackPreview(ta,tb,tw,tacticsGame).chance;
assert.equal(E.resolveAction(tacticsGame,ta,{type:'aim'}).ok,true);
assert.equal(ta.aim,1);
assert.ok(Math.abs(E.attackPreview(ta,tb,tw,tacticsGame).chance-initialChance-.1)<1e-9);
assert.equal(E.resolveAction(tacticsGame,ta,{type:'aim'}).ok,true);
assert.equal(E.resolveAction(tacticsGame,ta,{type:'aim'}).ok,true);
assert.equal(E.resolveAction(tacticsGame,ta,{type:'aim'}).ok,false);
const tp=E.reachable(tacticsGame,ta)[0];
assert.equal(E.resolveAction(tacticsGame,ta,{type:'move',x:tp.x,y:tp.y}).ok,true);
assert.equal(ta.aim,0);
assert.equal(E.undoMovement(tacticsGame).ok,true);
assert.equal(ta.aim,3);
assert.equal(E.resolveAction(tacticsGame,ta,{type:'attack',weapon:tw,target:tb},()=>.999).ok,true);
assert.equal(ta.aim,3);
E.resetUnit(ta);
const unbraced=E.attackPreview(ta,tb,tw,tacticsGame).damage;
assert.equal(E.resolveAction(tacticsGame,tb,{type:'brace'}).ok,true);
assert.equal(E.attackPreview(ta,tb,tw,tacticsGame).damage,Math.floor(unbraced*(1-tb.stability)));
assert.equal(E.resolveAction(tacticsGame,tb,{type:'brace'}).ok,false);
E.resetUnit(tb);
assert.equal(tb.braced,false);
console.log('Tactical actions tests passed.');

const owWeapon=P.partById('autocannon');
const watcher=E.createUnit({id:'watcher',name:'Watcher',team:'enemy',x:0,y:0,hp:100,max:100,maxAP:5,rp:1,maxRP:1,equippedWeapons:[owWeapon],magazines:{autocannon:12},reserves:{heavy:0}});
const mover=E.createUnit({id:'mover',name:'Mover',team:'friendly',x:4,y:0,hp:10,max:10,maxMP:4});
const owGame={units:[watcher,mover],terrain:new Map(),walls:new Set(),width:10,height:10,random:()=>0};
const owEvents=[];owGame.onAction=e=>owEvents.push(e);
assert.equal(E.resolveAction(owGame,watcher,{type:'overwatch',weapon:owWeapon}).ok,true);
assert.equal(watcher.ap,2);
assert.equal(E.movementThreat(owGame,mover,1,0).length,1);
assert.equal(E.movementThreat(owGame,mover,1,0)[0].destination,true);
const owMove=E.resolveAction(owGame,mover,{type:'move',x:1,y:0});
assert.equal(owMove.reactions.length,1);
assert.equal(mover.hp,0);
assert.equal(mover.x,3);
assert.equal(watcher.ap,2);
assert.equal(watcher.rp,0);
assert.equal(watcher.magazines.autocannon,9);
assert.equal(watcher.overwatch,null);
assert.ok(owMove.reactions[0].message.includes('2 action points remaining'));
assert.equal(E.undoMovement(owGame).ok,false);
const owEvent=owEvents.find(e=>e.reaction);
assert.equal(owEvent.before.find(u=>u.id==='watcher').ap,2);
assert.equal(owEvent.after.find(u=>u.id==='watcher').ap,2);
assert.equal(owEvent.before.find(u=>u.id==='watcher').rp,1);
assert.equal(owEvent.after.find(u=>u.id==='watcher').rp,0);
E.resetUnit(watcher);
assert.equal(watcher.rp,1);
const guidedWeapon={...P.partById('guided-missile'),definitionId:'guided-missile'};
const standardWeapon=P.partById('missile');
const guideShooter=E.createUnit({id:'guide',team:'friendly',x:1,y:4,hp:100,maxAP:8,equippedWeapons:[guidedWeapon,standardWeapon],magazines:{'guided-missile':2,missile:2}});
const guideTarget=E.createUnit({id:'guide-target',team:'enemy',x:3,y:2,hp:100});
const guideGame={units:[guideShooter,guideTarget],width:10,height:10,terrain:new Map([['2,4','concrete barrier'],['2,3','concrete barrier']]),walls:new Set(['2,4','2,3'])};
const guidePreview=E.attackPreview(guideShooter,guideTarget,guidedWeapon,guideGame);
assert.equal(guidePreview.available,true);
assert.equal(guidePreview.guidedRoute.length,4);
assert.equal(E.attackPreview(guideShooter,guideTarget,standardWeapon,guideGame).available,false);
for(const k of ['3,1','3,3','2,2','4,2']){guideGame.terrain.set(k,'concrete barrier');guideGame.walls.add(k);} // enclosed target
assert.equal(E.attackPreview(guideShooter,guideTarget,guidedWeapon,guideGame).available,false);
console.log('Overwatch and guided routing tests passed.');

const utilLoad=E.defaultLoadout('atlas');
utilLoad.items=utilLoad.items.filter(i=>!i.slots.includes('leftHand')&&!i.slots.includes('rightShoulder'));
utilLoad.items.push(P.makeInstance('repair-module',['leftHand'],'repair'),P.makeInstance('shield-generator',['rightShoulder'],'shield'),P.makeInstance('emergency-capacitor',['leftShoulder'],'cap'));
utilLoad.reserves={heavy:6};
const utilGame=E.newGame(51,{atlas:utilLoad}),utilActor=utilGame.units[0],utilAlly=utilGame.units[1];
utilActor.hp-=25;
const repair=E.abilitiesFor(utilActor).find(v=>v.effect==='repair');
const repairResult=E.resolveAction(utilGame,utilActor,{type:'utility',ability:repair,target:utilActor});
assert.equal(repairResult.ok,true);
assert.equal(repairResult.sound,'repair');
assert.equal(utilActor.hp,utilActor.max-5);
assert.equal(utilActor.utilityUses.repair,1);
E.resetUnit(utilActor);
const shield=E.abilitiesFor(utilActor).find(v=>v.effect==='shield');
assert.equal(E.resolveAction(utilGame,utilActor,{type:'utility',ability:shield,target:utilActor}).ok,true);
assert.equal(utilActor.activeShield,shield.id);
assert.equal(E.currentResistance(utilActor,'energy'),.30);
assert.equal(utilActor.energy,52);
E.resetUnit(utilActor);
assert.equal(utilActor.activeShield,shield.id);
assert.equal(utilActor.energy,52);
assert.equal(E.resolveAction(utilGame,utilActor,{type:'utility',ability:shield,target:utilActor}).ok,true);
assert.equal(utilActor.activeShield,null);
utilActor.energy=10;
const cap=E.abilitiesFor(utilActor).find(v=>v.effect==='recharge');
assert.equal(E.resolveAction(utilGame,utilActor,{type:'utility',ability:cap,target:utilActor}).ok,true);
assert.equal(utilActor.energy,40);
utilActor.activeShield=shield.id;utilActor.energy=0;utilActor.energyRegen=0;
E.resetUnit(utilActor);
assert.equal(utilActor.activeShield,null);
assert.equal(E.aimBonus(1),.1);
assert.equal(E.aimBonus(2),.15);
assert.equal(E.aimBonus(3),.175);
console.log('Persistent shield and diminishing aim tests passed.');
const tank24=E.newGame(123).units.find(u=>u.id==='titan');
assert.equal(tank24.resistances.kinetic,.30);
assert.equal(tank24.resistances.energy,-.10);
const siege24=P.partById('siege-cannon');
assert.equal(siege24.damage,55);
assert.equal(siege24.penetration,.60);
assert.ok(Math.abs(E.effectiveResistance(siege24,tank24)-.12)<1e-9);
assert.equal(E.effectiveResistance({...siege24,type:'energy'},tank24),-.10);
assert.equal(E.effectiveResistance({type:'kinetic'}, {resistances:{kinetic:2}}),.75);
assert.equal(E.effectiveResistance({type:'energy'}, {resistances:{energy:-2}}),-.5);
console.log('Resistance specialization tests passed.');

for(const part of P.catalog)assert.ok(typeof part.description==='string'&&part.description.length>0);
const shieldLoad25=E.defaultLoadout('atlas');
shieldLoad25.items=shieldLoad25.items.filter(i=>!i.slots.includes('leftHand')&&!i.slots.includes('rightShoulder'));
shieldLoad25.items.push(P.makeInstance('armored-shield',['leftHand'],'physical25'),P.makeInstance('shield-generator',['rightShoulder'],'energy25'));
const shieldGame25=E.newGame(25,{atlas:shieldLoad25}),actor25=shieldGame25.units[0],ability25=E.abilitiesFor(actor25)[0];
assert.equal(E.currentResistance(actor25,'kinetic'),.15);
assert.equal(E.resolveAction(shieldGame25,actor25,{type:'utility',target:actor25,ability:ability25}).ok,true);
assert.ok(Math.abs(E.currentResistance(actor25,'kinetic')-.35)<1e-9);
assert.ok(Math.abs(E.effectiveResistance({type:'kinetic',penetration:.6},actor25)-.14)<1e-9);
assert.ok(Math.abs(E.currentResistance(actor25,'explosive')-.30)<1e-9);
actor25.ap=0;
assert.equal(E.resolveAction(shieldGame25,actor25,{type:'utility',target:actor25,ability:ability25}).ok,true);
assert.equal(actor25.activeShield,null);
assert.equal(E.currentResistance(actor25,'kinetic'),.15);
assert.ok(!('shield' in actor25));
console.log('Physical and energy shield stacking tests passed.');

const seeker251=E.createUnit({id:'seeker',team:'friendly',x:0,y:0,hp:50});
const blocked251=E.createUnit({id:'blocked',team:'enemy',x:2,y:0,hp:50});
const clear251=E.createUnit({id:'clear',team:'enemy',x:0,y:3,hp:50});
const far251=E.createUnit({id:'far',team:'enemy',x:0,y:5,hp:50});
const dead251=E.createUnit({id:'dead',team:'enemy',x:1,y:0,hp:0});
const targetGame251={width:8,height:8,units:[far251,clear251,dead251,blocked251,seeker251],terrain:new Map([['1,0','concrete barrier']]),walls:new Set(['1,0'])};
assert.equal(E.selectRankedTarget(targetGame251,seeker251,'far','nearest').id,'blocked');
assert.deepEqual(E.rankedTargets(targetGame251,seeker251,true).map(v=>v.id),['clear']);
assert.equal(E.selectRankedTarget(targetGame251,seeker251,'blocked','all').id,'clear');
assert.equal(E.selectRankedTarget(targetGame251,seeker251,'blocked','all',true).id,'far');
targetGame251.units=targetGame251.units.filter(u=>u!==clear251);
assert.equal(E.selectRankedTarget(targetGame251,seeker251,'blocked','clear').id,'far');
targetGame251.terrain.set('0,2','scrap barricade');targetGame251.walls.add('0,2');
assert.equal(E.selectRankedTarget(targetGame251,seeker251,'far','clear').id,'far');
console.log('Ranked target selection tests passed.');

assert.equal(E.sight(seeker251,far251,targetGame251),true);
assert.equal(E.partialCover(seeker251,far251,targetGame251),true);
const ally252=E.createUnit({id:'ally252',team:'friendly',x:0,y:1,hp:50});
const allyFar252=E.createUnit({id:'allyFar252',team:'friendly',x:2,y:0,hp:50});
targetGame251.units=[seeker251,ally252,allyFar252];
assert.deepEqual(E.rankedTargets(targetGame251,seeker251,false,'friendly').map(v=>v.id),['ally252','allyFar252']);
assert.deepEqual(E.rankedTargets(targetGame251,seeker251,true,'friendly').map(v=>v.id),['ally252']);
assert.equal(E.selectRankedTarget(targetGame251,seeker251,'ally252','all',false,'friendly').id,'allyFar252');
assert.equal(E.selectRankedTarget(targetGame251,seeker251,'allyFar252','all',false,'friendly').id,'ally252');
console.log('Friendly selection and low cover visibility tests passed.');

const evasionWeapon={...E.weapons[0],accuracy:.75,falloff:.05,max:9}; // test weapon
const evasionShooter=E.createUnit({id:'shooter',team:'enemy',name:'Shooter',x:0,y:0,hp:100,maxAP:3,maxMP:0,equippedWeapons:[evasionWeapon]}); // attacker
const evasionTarget=E.createUnit({id:'light',team:'friendly',name:'Light mech',x:1,y:0,hp:100,maxAP:6,evasion:.10,agility:.35,stability:.10}); // hover profile
const evasionGame={units:[evasionShooter,evasionTarget],terrain:new Map(),width:10,height:10}; // controlled map
assert.equal(E.defensiveStanceChoice(evasionGame,evasionTarget).type,'evade');
assert.equal(E.attackPreview(evasionShooter,evasionTarget,evasionWeapon,evasionGame).chance,.65);
assert.equal(E.resolveAction(evasionGame,evasionTarget,{type:'evade'}).ok,true);
assert.equal(evasionTarget.ap,4);
let evadeShot=E.attackPreview(evasionShooter,evasionTarget,evasionWeapon,evasionGame);
assert.equal(Math.round(evadeShot.chance*100),40);
assert.equal(Math.round(evadeShot.activeEvasion*100),25);
assert.match(E.evasionText(evadeShot),/10 passive and 25 from Evade/);
evasionTarget.x=5;
assert.equal(Math.round(E.attackPreview(evasionShooter,evasionTarget,evasionWeapon,evasionGame).chance*100),20);
evasionGame.terrain.set('2,0','scrap barricade');
evadeShot=E.attackPreview(evasionShooter,evasionTarget,evasionWeapon,evasionGame);
assert.equal(evadeShot.chance,.05);
assert.ok(evadeShot.coverMiss>0);
assert.ok(E.blastPreview(evasionShooter,evasionTarget,{...evasionWeapon,blastRadius:1},evasionGame).some(v=>v.unit===evasionTarget&&v.damage===22)); // splash avoids hit check
assert.equal(E.resolveAction(evasionGame,evasionTarget,{type:'brace'}).ok,true);
assert.equal(evasionTarget.evading,false);
assert.equal(E.resolveAction(evasionGame,evasionTarget,{type:'evade'}).ok,true);
assert.equal(evasionTarget.braced,false);
assert.equal(E.resolveAction(evasionGame,evasionTarget,{type:'move',x:5,y:1}).ok,true);
assert.equal(evasionTarget.evading,false);
assert.equal(E.undoMovement(evasionGame).ok,true);
assert.equal(evasionTarget.evading,true);
E.resetUnit(evasionTarget);
assert.equal(evasionTarget.evading,false);
Object.assign(evasionTarget,{stability:.40,agility:.05,evasion:0}); // tank profile
assert.equal(E.defensiveStanceChoice(evasionGame,evasionTarget).type,'brace');
E.resetUnit(watcher);
mover.hp=10;mover.x=4;mover.y=0;mover.mp=4;
assert.equal(E.resolveAction(owGame,watcher,{type:'overwatch',weapon:owWeapon}).ok,true);
assert.equal(E.resolveAction(owGame,watcher,{type:'evade'}).ok,true);
assert.equal(watcher.overwatch,null);
assert.equal(E.resolveAction(owGame,mover,{type:"move",x:1,y:0}).reactions.length,0);
assert.equal(watcher.evading,true);
console.log('Stability, Evade, and stance lifecycle tests passed.');

const arcArtillery=P.partById('artillery'),arcGrenade=P.partById('grenade-launcher'),arcLaser=P.partById('laser');
const arcShooter=E.createUnit({id:'arc-attacker',name:'Gunner',team:'friendly',x:0,y:0,hp:100,maxAP:6,energy:30,equippedWeapons:[arcArtillery,arcGrenade,arcLaser],magazines:{artillery:1,'grenade-launcher':3},reserves:{artillery:0}}); // test gunner
const arcTarget=E.createUnit({id:'arc-target',name:'Target',team:'enemy',x:4,y:0,hp:100}); // protected from direct fire
const arcGame={units:[arcShooter,arcTarget],terrain:new Map([['1,0','scrap barricade'],['2,0','concrete barrier']]),width:10,height:5}; // test battlefield
assert.equal(E.sight(arcShooter,arcTarget,arcGame),false);
assert.equal(E.attackPreview(arcShooter,arcTarget,arcLaser,arcGame).available,false);
for(const w of [arcArtillery,arcGrenade]){
 const p=E.attackPreview(arcShooter,arcTarget,w,arcGame);
 assert.equal(p.available,true);
 assert.equal(p.coverMiss,0);
 assert.equal(p.low.length,0);
 assert.equal(E.attackPreview(arcShooter,{x:1,y:0,square:true},w,arcGame).available,false);
 assert.ok(E.scatterOptions(arcShooter,arcTarget,w,arcGame).some(p=>!E.sight(arcShooter,p,arcGame)));
} // both indirect weapons
const wallProtected=E.createUnit({id:'blast-cover',name:'Blast cover',team:'enemy',x:2,y:1,hp:100}); // covered from blast below
arcGame.units.push(wallProtected);
arcGame.terrain.set('3,1','concrete barrier');
assert.ok(!E.blastPreview(arcShooter,{x:4,y:1},arcArtillery,arcGame).some(e=>e.unit===wallProtected));
assert.equal(E.resolveAction(arcGame,arcShooter,{type:'attack',weapon:arcArtillery,target:arcTarget},()=>0).indirect,true);
assert.equal(arcTarget.hp,45);
console.log('Indirect fire trajectory, scatter and blast cover tests passed.');

const critTarget={...arcTarget,hp:100,x:4,y:0,braced:true,stability:.20,resistances:{explosive:.25}}; // hardened primary target
const critNeighbor={...arcTarget,id:'neighbor',hp:100,x:5,y:0}; // adjacent splash target
const critGame={...arcGame,units:[arcShooter,critTarget,critNeighbor],terrain:new Map()}; // clear blast
E.resetUnit(arcShooter);
arcShooter.magazines.artillery=1;
const criticalPreview=E.attackPreview(arcShooter,critTarget,arcArtillery,critGame);
assert.equal(criticalPreview.criticalChance,.05);
assert.equal(criticalPreview.damage,33);
assert.equal(criticalPreview.criticalDamage,49);
const landedCritical=E.resolveAction(critGame,arcShooter,{type:'attack',weapon:arcArtillery,target:critTarget},()=>criticalPreview.chance*.98); // critical direct hit
assert.equal(landedCritical.critical,true);
assert.equal(critTarget.hp,51);
assert.equal(critNeighbor.hp,73);
E.resetUnit(arcShooter);
arcShooter.magazines.artillery=1;
const groundTarget={x:4,y:1,square:true}; // ground impact beside target
const groundPreview=E.attackPreview(arcShooter,groundTarget,arcArtillery,critGame);
assert.equal(groundPreview.criticalChance,0);
assert.equal(E.resolveAction(critGame,arcShooter,{type:'attack',weapon:arcArtillery,target:groundTarget},()=>groundPreview.chance*.99).critical,false);
assert.equal(P.partById('sniper').criticalChance,.15);
assert.equal(P.partById('autocannon').criticalChance,.10);
console.log('Conditional critical hits, mitigation, and direct-only splash tests passed.');

const reloadTarget={...arcTarget,hp:100,x:4,y:0}; // target reachable by both weapons
const reloadGunner={...arcShooter,ap:6,maxAP:6,mp:0,energy:15,maxEnergy:15,energyRegen:15,equippedWeapons:[arcArtillery,arcLaser],magazines:{artillery:0},reserves:{artillery:1}}; // one Laser shot and one reserve shell
const reloadGame={...arcGame,units:[reloadGunner,reloadTarget],terrain:new Map()}; // open firing line
assert.equal(E.choosePlan(reloadGame,reloadGunner,{proactiveReload:false}).weapon.id,arcLaser.id);
assert.equal(E.choosePlan(reloadGame,reloadGunner).reload.id,arcArtillery.id);
assert.equal(reloadGunner.magazines.artillery,0);
assert.equal(E.resolveAction(reloadGame,reloadGunner,{type:'reload',weapon:arcArtillery}).ok,true);
assert.equal(E.choosePlan(reloadGame,reloadGunner).weapon.id,arcLaser.id);
reloadGunner.ap=6;reloadGunner.magazines.artillery=0;reloadGunner.reserves.artillery=1;reloadTarget.x=3;
assert.equal(E.choosePlan(reloadGame,reloadGunner).weapon.id,arcLaser.id);
reloadTarget.x=4;reloadGunner.energy=45;
assert.equal(E.choosePlan(reloadGame,reloadGunner).weapon.id,arcLaser.id);
console.log('AI proactive reload, backup shot, and range tests passed.');

// A shot at H2 can destroy an riskAlly at H1, as in the First Contact playtest.
const artilleryOrigin={...arcShooter,x:4,y:6,ap:arcArtillery.apCost,magazines:{[arcArtillery.id]:1}}; // E-column approach
const artilleryTarget={...arcTarget,x:1,y:7}; // H2
const riskAlly=E.createUnit({id:'riskAlly',name:'Viper',team:artilleryOrigin.team,x:0,y:7,hp:4}); // H1
const riskGame={...arcGame,height:12,width:16,terrain:new Map(),units:[artilleryOrigin,artilleryTarget,riskAlly]}; // unobstructed fixture
const risks=E.friendlyFireRisk(artilleryOrigin,artilleryTarget,arcArtillery,riskGame);
assert.ok(risks.some(risk=>risk.unit===riskAlly&&risk.onTarget&&risk.maxDamage>=riskAlly.hp));
assert.equal(riskAlly.hp,4); // warning preview has no combat side effects
riskAlly.x=1;riskAlly.y=10;
const scatter=E.friendlyFireRisk(artilleryOrigin,artilleryTarget,arcArtillery,riskGame);
assert.ok(scatter.some(risk=>risk.unit===riskAlly&&!risk.onTarget&&risk.onMiss));
riskAlly.y=11;
assert.deepEqual(E.friendlyFireRisk(artilleryOrigin,artilleryTarget,arcArtillery,riskGame),[]);
const coverWeapon={...arcLaser,blastRadius:1,blastFalloff:.5}; // direct-fire blast for cover impact
const coverShooter={...artilleryOrigin,x:0,y:0,equippedWeapons:[coverWeapon]}; // direct lane through low cover
const coverEnemy={...artilleryTarget,x:4,y:0}; // intended impact beyond the ally
const coverAlly={...riskAlly,x:1,y:1}; // adjacent to the intervening barricade
const coverRiskGame={...riskGame,terrain:new Map([['1,0','scrap barricade']]),units:[coverShooter,coverEnemy,coverAlly]}; // blocked shot can explode early
assert.ok(E.friendlyFireRisk(coverShooter,coverEnemy,coverWeapon,coverRiskGame).some(risk=>risk.unit===coverAlly&&risk.onMiss&&!risk.onTarget));

{
 const expected=[
  ['combat-blade','kinetic',18,2,0,1],
  ['hydraulic-fist','kinetic',26,3,0,1],
  ['plasma-sword','energy',32,3,20,1],
  ['warhammer','kinetic',48,5,0,2],
  ['plasma-greatsword','energy',55,5,30,2],
  ['body-slam','kinetic',12,3,0,0]
 ]; // released starting values
 for(const [id,type,damage,cost,energy,hands] of expected){
  const parts=P.presets.atlas.slice(0,5);
  if(hands)parts.push([id,...['leftHand','rightHand'].slice(0,hands)]);
  const loadout={items:P.presetBuild('test',parts),reserves:{}}; // no ammunition
  const arena=E.newGame(2,{atlas:loadout},'duel');
  const [actor,foe]=arena.units;
  Object.assign(foe,{x:3,y:6,resistances:{},braced:false}); // two squares
  const w=E.attacksFor(actor).find(item=>item.definitionId===id);
  assert.equal(w.melee,true);
  assert.equal(w.type,type);
  assert.equal(E.weaponsFor(actor).length,Number(hands>0));
  assert.equal(E.attackPreview(actor,foe,w,arena).available,false);
  assert.match(E.firingPlan(arena,actor,foe,2,6),new RegExp(w.name.split(' (')[0]+'.*ready'));
  assert.ok(E.move(arena,actor,2,6));
  assert.equal(E.overwatchPreview(arena,actor,w).available,false);
  assert.equal(E.attackPreview(actor,E.squareTarget(arena,1,6),w,arena).available,false);
  assert.equal(E.attackPreview(actor,{...foe,team:'friendly'},w,arena).available,false);
  assert.equal(E.attackPreview(actor,{...foe,y:5},w,arena).available,false);
  if(energy)assert.equal(E.attackPreview({...actor,energy:energy-1},foe,w,arena).available,false);
  const armored={...foe,resistances:{[type]:.5}}; // matching defense
  assert.equal(E.attackPreview(actor,armored,w,arena).damage,Math.floor(damage*(id==='warhammer'?.75:.5)));
  assert.ok(E.attackPreview(actor,{...foe,braced:true},w,arena).damage<damage);
  const ap=actor.ap,power=actor.energy;
  const hit=E.resolveAction(arena,actor,{type:'attack',target:foe,weapon:w},()=>0);
  assert.ok(hit.ok);
  assert.deepEqual([hit.damage,ap-actor.ap,power-actor.energy],[damage,cost,energy]);
  assert.equal(E.undoMovement(arena).ok,false);
  assert.equal(foe.x,3);
 } // attack variants
 const duel=E.newGame(4,{},'close-quarters');
 const [friendly,enemy]=duel.units;
 const plan=E.choosePlan(duel,enemy);
 assert.equal(plan.weapon.definitionId,'plasma-sword');
 assert.equal(E.distance(plan.p,friendly),1);
 assert.match(E.assessThreat(duel,friendly,friendly.x,friendly.y).message,/strike with/);
 enemy.energy=0;
 assert.equal(E.choosePlan(duel,enemy).weapon.definitionId,'hydraulic-fist');
 enemy.equippedWeapons=[];
 assert.equal(E.choosePlan(duel,enemy).weapon.definitionId,'body-slam');
 assert.equal(E.choosePlan(duel,{...enemy,ap:2}),null);
} // melee mechanics and AI

{
 const arena=E.newGame(5,{},'scrap-yard');
 const [pilot,,enemy,other]=arena.units;
 Object.assign(pilot,{x:0,y:0,ap:40,energy:100}); // ample test resources
 Object.assign(enemy,{x:2,y:0,hp:500}); // stationary target
 Object.assign(other,{x:0,y:2}); // alternate contact
 const gun=E.weaponsFor(pilot)[0],laser=E.weaponsFor(pilot)[1];
 const act=(type,weapon=gun,target=enemy)=>E.resolveAction(arena,pilot,{type,weapon,target},()=>.999); // misses
 act('aim');act('aim');
 const first=act('attack');
 assert.equal(first.aimLevel,2);
 assert.equal(first.hit,false);
 assert.ok(Math.abs(first.criticalChance-gun.criticalChance-.1)<1e-8);
 assert.equal(act('attack').aimLevel,2);
 assert.ok(act('reload').ok);
 assert.equal(E.attackPreview(pilot,enemy,gun,arena).aimLevel,2);
 assert.equal(E.attackPreview(pilot,other,gun,arena).aimLevel,0);
 assert.equal(E.attackPreview(pilot,enemy,laser,arena).aimLevel,0);
 assert.equal(act('attack',gun,{x:9,y:9,square:true}).ok,false);
 assert.equal(pilot.aim,2);
 assert.ok(E.move(arena,pilot,0,1));
 assert.equal(pilot.aim,0);
 assert.ok(E.undoMovement(arena).ok);
 assert.equal(pilot.aimWeapon,gun.id);
 assert.match(act('attack',laser).message,/Aim lost/);
 assert.equal(pilot.aim,0);
 act('aim');act('attack',laser);
 assert.equal(act('attack',laser,other).aimLevel,0);
 assert.equal(pilot.aim,0);
 act('aim');act('attack',laser);
 assert.ok(E.move(arena,enemy,2,1));
 assert.equal(pilot.aim,0);
 act('brace');assert.ok(act('overwatch',laser).ok);
 assert.ok(pilot.overwatch&&!pilot.braced&&!pilot.evading);
 assert.equal(E.defensiveStanceChoice(arena,pilot),null);
 assert.ok(act('evade').ok);
 assert.ok(pilot.evading&&!pilot.overwatch);
} // persistent Aim and mutually exclusive stances

{
 const mover=E.createUnit({id:'runner',team:'enemy',profile:'sniper',x:0,y:1,hp:100,max:100,mp:4,tacticalIntelligence:5}); // elite mover
 const watch=E.createUnit({id:'watch',team:'friendly',x:1,y:0,hp:100,rp:1,overwatch:'test',equippedWeapons:[{...E.weapons[0],id:'test',max:1}]}); // short watch zone
 const game={seed:1,round:1,units:[mover,watch],terrain:new Map(),width:5,height:4}; // open board
 const route=(x=2,y=1)=>E.tacticalRoutes(game,mover).find(p=>p.x===x&&p.y===y);
 assert.equal(route().cost,4);
 assert.equal(route().risk,0);
 const danger=()=>route(1,1).risk;
 const initial=danger();
 assert.ok(initial>0);
 mover.profile='assault';
 assert.ok(danger()<initial);
 mover.profile='defender';
 const solo=danger();
 game.units.push(E.createUnit({id:'ally',team:'enemy',x:2,y:0,hp:20})); // vulnerable ally acts later
 assert.ok(danger()<solo);
 game.units.pop();
 mover.profile='sniper';mover.evasion=.3;
 assert.ok(danger()<initial);
 mover.evasion=0;mover.hp=10;
 assert.ok(danger()>initial);
 mover.hp=100;
 game.units.push({...watch,id:'second',x:1,y:2}); // overlapping overwatch
 assert.ok(danger()>initial);
 game.units.pop();
 game.fog={electronicWarfare:true,contacts:{enemy:new Map()}}; // undetected
 assert.equal(route().cost,2);
 game.fog.contacts.enemy.set('watch',{level:1}); // radar blip
 assert.equal(route().cost,2);
 game.fog.contacts.enemy.set('watch',{level:2}); // identified
 assert.equal(route().cost,4);
 delete game.fog;
 mover.tacticalIntelligence=1;
 while(E.noticesOverwatch(game,mover))game.seed++;
 assert.equal(route().cost,2);
 assert.equal(route().cost,2);
 mover.tacticalIntelligence=5;
 assert.equal(E.resolveAction(game,mover,{type:'move',x:2,y:1,path:[{x:2,y:1}]}).ok,false);
 const result=E.resolveAction(game,mover,{type:'move',...route()});
 assert.equal(result.cost,4);
 assert.equal(result.reactions.length,0);
 assert.equal(watch.overwatch,'test');
 for(let level=1;level<=5;level++){
  mover.tacticalIntelligence=level;
  let noticed=0;
  for(let seed=1;seed<=5000;seed++)if(E.noticesOverwatch({seed,round:1},mover))noticed++;
  assert.ok(Math.abs(noticed/5000-level/5)<.025);
 } // awareness distribution
} // tactical route regression
