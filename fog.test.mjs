import assert from 'node:assert/strict';
import * as E from './engine.js';
import {composeEncounter,scenarioById} from './scenarios.js';

const scenario=scenarioById('first-contact');
const game=E.newGame(1,{},composeEncounter('first-contact',['atlas','viper'],['reaper','titan','wraith']));
const [atlas,viper,reaper,titan,wraith]=game.units;
assert.deepEqual(E.rankedTargets(game,atlas),[]);
assert.deepEqual(E.rankedTargets(game,atlas,false,'friendly'),[viper]);
assert.equal(E.knownGame(game,'friendly').units.length,2);
assert.equal(E.resolveAction(game,atlas,{type:'attack',target:reaper,weapon:E.weaponsFor(atlas)[0]}).ok,false);
assert.equal(E.choosePlan(game,titan),null);
assert.equal(E.choosePlan(game,wraith),null);
assert.ok(E.choosePlan(game,reaper).p.cost);
const visible=[],diagnostics=[];
game.onIntel=message=>visible.push(message);
game.onAction=action=>diagnostics.push(action);
E.enemyRound(game,()=>{});
assert.ok(visible.some(message=>message.includes('Contact gained: Reaper')));
assert.ok(!visible.some(message=>message.includes('Titan')||message.includes('Wraith')));
assert.ok(diagnostics.some(action=>action.actor===titan.id&&action.type==='move'));

const drill=E.newGame(1,{},{
 ...scenario,terrain:[],fog:{...scenario.fog,sightRange:4,sensorRange:2},
 units:[{...scenario.units[0],x:1,y:4},{...scenario.units[2],x:9,y:4}]
}); // isolated reveal, attack, retreat drill
const [observer,scout]=drill.units;
const transcript=[];
drill.onIntel=message=>transcript.push(message);
assert.ok(E.resolveAction(drill,scout,{type:'move',x:4,y:4}).ok);
assert.equal(E.rankedTargets(drill,observer,true)[0],scout);
const gun=E.weaponsFor(scout)[0];
assert.ok(E.resolveAction(drill,scout,{type:'attack',target:observer,weapon:gun},()=>0).ok);
E.resetUnit(scout);
assert.ok(E.resolveAction(drill,scout,{type:'move',x:10,y:4}).ok);
const gained=transcript.findIndex(message=>message.startsWith('Contact gained'));
const fired=transcript.findIndex(message=>message.includes('fires Machine gun'));
const lost=transcript.findIndex(message=>message.startsWith('Contact lost'));
assert.ok(gained>=0&&fired>gained&&lost>fired);
assert.equal(transcript.length,lost+1);
assert.deepEqual(E.rankedTargets(drill,observer),[]);
assert.equal(E.lastKnown(drill,'friendly')[0].x,5);
assert.ok(E.squareTarget(E.knownGame(drill,'friendly'),5,4).square);
assert.ok(E.squareTarget(E.knownGame(drill,'friendly'),10,4).square);

const radar=E.newGame(2,{},{
 ...scenario,enemyModules:{},terrain:[[3,4,'concrete barrier']],fog:{...scenario.fog,sightRange:8,sensorRange:4},
 units:[{...scenario.units[0],x:1,y:4},{...scenario.units[2],x:5,y:4}]
}); // sensor contact through concrete
assert.equal(E.rankedTargets(radar,radar.units[0]).length,1);
assert.equal(E.rankedTargets(radar,radar.units[0],true).length,0);
assert.equal(E.attackPreview(radar.units[0],radar.units[1],E.weaponsFor(radar.units[0])[0],E.knownGame(radar,'friendly')).available,false);

for(let round=0;round<2;round++)E.enemyRound(game,()=>{}); // let hidden supporting fire reach the squad
assert.ok(visible.some(message=>message.startsWith('Fire from an unidentified attacker.')&&message.includes('Atlas')));
assert.ok(diagnostics.some(action=>action.actor===titan.id&&action.type==='attack'&&action.result.message.includes('Titan')));

// Electronic warfare exercises shared radar, masking, scan tiers and jammer expiry.
const electronicScenario={
 ...scenario,enemyModules:{},terrain:[[3,4,'concrete barrier'],[3,5,'concrete barrier']],
 units:[{...scenario.units[0],x:1,y:4},{...scenario.units[1],x:2,y:5},{...scenario.units[2],x:4,y:4}]
}; // controlled scanner layout
const jammer=E.defaultLoadout('reaper');
jammer.items.push({instanceId:'jammer',definitionId:'targeted-jammer',slots:['leftShoulder']}); // hostile jammer
const battle=E.newGame(7,{reaper:jammer},electronicScenario);
const [atlasEW,viperEW,reaperEW]=battle.units;
assert.equal(E.intelligenceLevel(battle,'friendly',reaperEW),1);
assert.match(E.contactName(battle,'friendly',reaperEW),/^Radar contact /);
const jam=E.missionAbilities(battle,reaperEW).find(ability=>ability.effect==='jam');
for(const target of [atlasEW,viperEW]){
 assert.ok(E.resolveAction(battle,reaperEW,{type:'utility',ability:jam,target}).ok);
 if(target===atlasEW)assert.ok(E.detected(battle,'friendly',reaperEW)); // squadmate still sees it
} // jam both radar sources
assert.ok(!E.detected(battle,'friendly',reaperEW));
E.endRadarJam(battle,'friendly');
assert.ok(!E.radarJammed(atlasEW)&&E.detected(battle,'friendly',reaperEW));
const scan=E.missionAbilities(battle,atlasEW).find(ability=>ability.effect==='scan');
assert.ok(E.resolveAction(battle,atlasEW,{type:'utility',target:reaperEW,ability:scan}).ok);
assert.equal(atlasEW.ap,atlasEW.maxAP-2);
assert.equal(atlasEW.energy,atlasEW.maxEnergy-12);
assert.equal(E.intelligenceLevel(battle,'friendly',reaperEW),3);
assert.equal(E.contactName(battle,'friendly',reaperEW),reaperEW.name);

const stealth=E.defaultLoadout('reaper');
stealth.items.push({instanceId:'mask',definitionId:'signal-mask',slots:['leftShoulder']}); // passive concealment
const radarLoadout=E.defaultLoadout('atlas');
radarLoadout.items.push({instanceId:'radar',definitionId:'advanced-radar',slots:['leftShoulder']}); // passive analysis
const masked=E.newGame(8,{atlas:radarLoadout,reaper:stealth},electronicScenario);
assert.ok(!E.detected(masked,'friendly',masked.units[2]));
assert.ok(E.resolveAction(masked,masked.units[1],{type:'move',x:3,y:3}).ok);
assert.equal(E.intelligenceLevel(masked,'friendly',masked.units[2]),2);
const advanced=E.newGame(8,{atlas:radarLoadout},electronicScenario);
assert.equal(E.intelligenceLevel(advanced,'friendly',advanced.units[2]),3);

// Round five, First Contact. Viper already occupies I5.
{
const replay=structuredClone(scenario);
replay.units.splice(2,1);
const positions=[[6,8],[4,8],[8,9],[8,8]];
replay.units.forEach((u,i)=>Object.assign(u,{x:positions[i][0],y:positions[i][1]})); // deployment
const builds=Object.create(null);
builds.atlas={items:[
 {"instanceId": "atlas-mount-head", "definitionId": "head-tactical", "slots": ["head"]}, // equipment
 {"instanceId": "atlas-mount-arms", "definitionId": "arms-stabilized", "slots": ["arms"]}, // equipment
 {"instanceId": "atlas-mount-mobility", "definitionId": "mobility-quad", "slots": ["mobility"]}, // equipment
 {"instanceId": "atlas-mount-core", "definitionId": "core-standard", "slots": ["core"]}, // equipment
 {"instanceId": "atlas-mount-leftShoulder", "definitionId": "artillery", "slots": ["leftShoulder", "rightShoulder"]}, // equipment
 {"instanceId": "atlas-mount-rightHand", "definitionId": "laser", "slots": ["rightHand"]}, // equipment
 {"instanceId": "atlas-mount-reactor", "definitionId": "reactor-standard", "slots": ["reactor"]}, // equipment
],reserves:{"light": 0, "heavy": 0, "missile": 0, "artillery": 2}, // ammunition
 magazines:{"atlas-mount-leftShoulder": 1} // loaded rounds
}; // atlas
builds.viper={items:[
 {"instanceId": "viper-part-1", "definitionId": "core-light", "slots": ["core"]}, // equipment
 {"instanceId": "viper-part-3", "definitionId": "mobility-light", "slots": ["mobility"]}, // equipment
 {"instanceId": "viper-mount-reactor", "definitionId": "reactor-light", "slots": ["reactor"]}, // equipment
 {"instanceId": "viper-mount-leftHand", "definitionId": "sniper", "slots": ["leftHand", "rightHand"]}, // equipment
 {"instanceId": "viper-mount-head", "definitionId": "head-targeting", "slots": ["head"]}, // equipment
 {"instanceId": "viper-mount-arms", "definitionId": "arms-precision", "slots": ["arms"]}, // equipment
],reserves:{"light": 0, "heavy": 4, "missile": 0, "artillery": 0}, // ammunition
 magazines:{"viper-mount-leftHand": 4} // loaded rounds
}; // viper
const battle=E.newGame(1797048666156,builds,replay);
const [pilot,partner,heavy,sniper]=battle.units;
Object.assign(pilot,{mp:5,ap:7,hp:30}); // start of turn
const originalFog=structuredClone(battle.fog);
const plan=E.firingPlan(battle,pilot,sniper,5,8);
console.log(plan);
assert.match(plan,/Too close: range 3, minimum 4/);
assert.match(plan,/Alternate aim point J9, Titan/);
assert.match(plan,/2 hostile, 0 friendly/);
assert.match(E.firingPlan(battle,pilot,sniper,4,8),/unreachable/);
assert.deepEqual(battle.fog,originalFog);
for(const x of [5,7,5])assert.ok(E.move(battle,pilot,x,8));
assert.equal(pilot.mp,0);
assert.equal(E.firingPlan(battle,pilot,sniper,5,8),plan.replace('1 MP','0 MP'));
const cannon=E.weaponsFor(pilot).find(w=>w.definitionId==='artillery');
assert.ok(E.attackPreview(pilot,heavy,cannon,battle).available);
const ground=E.squareTarget(battle,8,7);
assert.ok(ground.square);
assert.ok(E.attackPreview(pilot,ground,cannon,battle).available);
for(const [x,mp] of [[7,2],[5,4],[6,5]]){
 assert.ok(E.undoMovement(battle).ok);
 assert.deepEqual([pilot.x,pilot.mp],[x,mp]);
} // undo each command
assert.deepEqual(battle.fog,originalFog);
assert.match(E.undoMovement(battle).message,/No previous/);
assert.ok(E.move(battle,pilot,5,8));
assert.ok(E.resolveAction(battle,pilot,{type:'attack',weapon:cannon,target:ground},()=>0).ok);
assert.match(E.undoMovement(battle).message,/Another action/);
} // Round five regression

{
 const scoutGame=E.newGame(3,{},{
  ...scenario,terrain:[],fog:{...scenario.fog,sightRange:4,sensorRange:2},
  units:[{...scenario.units[0],x:1,y:4},{...scenario.units[2],x:7,y:4}]
 }); // contact boundary at column 3
 const [mover,hidden]=scoutGame.units;
 mover.mp=10;
 assert.match(E.firingPlan(scoutGame,mover,hidden,3,4),/No detected target/);
 assert.ok(E.move(scoutGame,mover,2,4));
 assert.ok(E.move(scoutGame,mover,3,4));
 assert.match(E.undoMovement(scoutGame).message,/New enemy/);
 assert.ok(E.move(scoutGame,mover,4,4));
 assert.ok(E.undoMovement(scoutGame).ok);
 assert.match(E.undoMovement(scoutGame).message,/New enemy/);
 assert.ok(E.move(scoutGame,mover,2,4));
 assert.ok(E.move(scoutGame,mover,3,4));
 assert.match(E.undoMovement(scoutGame).message,/regained/);
} // discovery, safe movement after a lock, and reacquisition

{
 const watch=E.newGame(4,{},{
  ...scenario,terrain:[],enemyModules:{},
  units:[{...scenario.units[0],x:1,y:4},{...scenario.units[3],x:5,y:4}]
 }); // known watcher
 const [runner,guard]=watch.units;
 const weapon=E.weaponsFor(guard).find(w=>w.definitionId==='autocannon');
 assert.ok(E.resolveAction(watch,guard,{type:'overwatch',weapon}).ok);
 const result=E.resolveAction(watch,runner,{type:'move',x:2,y:4},()=>0.999);
 assert.equal(result.reactions[0].hit,false);
 assert.match(E.undoMovement(watch).message,/Overwatch triggered/);
} // even missed overwatch commits movement

{
 const training=composeEncounter('close-quarters',['brawler'],['brawler']);
 training.fog={...scenario.fog,sightRange:1,sensorRange:1}; // contact on approach
 const g=E.newGame(3,{},training);
 const [actor,enemy]=g.units;
 const words=[];
 g.onIntel=msg=>words.push(msg);
 const sword=E.weaponsFor(actor).find(w=>w.definitionId==='plasma-sword');
 assert.match(E.firingPlan(g,actor,enemy,4,3),/No detected/);
 assert.ok(E.move(g,actor,4,3));
 assert.match(E.undoMovement(g).message,/New enemy/);
 assert.ok(E.resolveAction(g,actor,{type:'attack',target:enemy,weapon:sword},()=>0).ok);
 assert.match(words.at(-1),/uses Plasma Sword.*against Brawler.*32 damage/);
} // fog melee announcements

{
 const drill=E.newGame(9,{},{
  ...scenario,terrain:[],enemyModules:{},
  units:[{...scenario.units[0],x:1,y:4},{...scenario.units[2],x:4,y:4}]
 }); // identified, unscanned target
 const [pilot,foe]=drill.units;
 const plan=()=>E.firingPlan(drill,pilot,foe,1,4);
 const initial=plan();
 assert.match(initial,/Estimated hit chance/);
 foe.evasion=.35;foe.evading=true;foe.resistances={energy:.75}; // private modifiers
 assert.equal(plan(),initial);
 const scan=E.missionAbilities(drill,pilot).find(a=>a.effect==='scan');
 assert.ok(E.resolveAction(drill,pilot,{type:'utility',target:foe,ability:scan}).ok);
 assert.doesNotMatch(plan(),/Estimated hit chance/);
 assert.match(plan(),/Hit chance [0-9]+ percent.*critical chance on hit/);
} // previews respect fog intelligence
