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
 ...scenario,terrain:[[3,4,'concrete barrier']],fog:{...scenario.fog,sightRange:8,sensorRange:4},
 units:[{...scenario.units[0],x:1,y:4},{...scenario.units[2],x:5,y:4}]
}); // sensor contact through concrete
assert.equal(E.rankedTargets(radar,radar.units[0]).length,1);
assert.equal(E.rankedTargets(radar,radar.units[0],true).length,0);
assert.equal(E.attackPreview(radar.units[0],radar.units[1],E.weaponsFor(radar.units[0])[0],E.knownGame(radar,'friendly')).available,false);

for(let round=0;round<2;round++)E.enemyRound(game,()=>{}); // let hidden supporting fire reach the squad
assert.ok(visible.some(message=>message.startsWith('Fire from an unidentified attacker.')&&message.includes('Atlas')));
assert.ok(diagnostics.some(action=>action.actor===titan.id&&action.type==='attack'&&action.result.message.includes('Titan')));
