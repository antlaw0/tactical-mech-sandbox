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
