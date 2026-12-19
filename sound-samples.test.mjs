import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { soundSamples } from './sound-samples.js';
import { attackSounds } from './presentation.js';
assert.ok(soundSamples['mobility-treads'].includes('tankTreadMovement'));
assert.ok(soundSamples.shotgun.includes('shotgun_fire'));
assert.deepEqual(soundSamples['cash-register'],['scifiCashRegister']);
assert.deepEqual(soundSamples.repair,['repair']);
assert.deepEqual(soundSamples.install,['install']);
assert.deepEqual(attackSounds('laser',{hit:true}),['laser','impact-energy']);
assert.deepEqual(attackSounds('gun',{hit:true}),['gun','hit']);
for (const clip of Object.values(soundSamples).flat()) {
  assert.ok(existsSync(new URL('./sounds/'+clip+'.mp3',import.meta.url)),clip);
}

import * as E from './engine.js';
import {compactEvents,sequentialEvents,createPresenter} from './presentation.js';
const chassis=[
 ['light','footstepSmall'],['standard','footstepMedium'],['heavy','footstepHeavy'],
 ['treads','tankTreadMovement'],['hover','hoverMovement'],['quad','quadMovement']
];
for(const [part,clip] of chassis){
 const sound='mobility-'+part;
 assert.deepEqual(soundSamples[sound],[clip]);
 for(const scenario of ['first-contact','scrap-yard']){
  const game=E.newGame(1,{},scenario),actor=game.units[0],intel=[],actions=[];
  actor.items.find(item=>item.slots.includes('mobility')).definitionId=sound;
  game.onIntel=(message,sound,detail)=>intel.push({message,sound,...detail}); // visible events
  game.onAction=event=>actions.push(event);
  const {x,y}=E.reachable(game,actor).find(p=>p.cost===2);
  const result=E.resolveAction(game,actor,{type:'move',x,y}); // two squares
  assert.equal(result.ok,true);
  const events=game.fog?compactEvents(intel):sequentialEvents(actions,game.units);
  assert.deepEqual(events.filter(e=>e.sound).map(e=>e.sound),[sound,sound]);
  E.reportMove(result,(_,cue,options)=>{
   assert.equal(cue,sound);
   assert.equal(options.steps,2);
  }); // local movement
 } // scenarios
} // chassis
const flight=['artillery','artillery-incoming','artillery-impact'];
assert.deepEqual(attackSounds('artillery',{hit:true,damage:0}),flight);
assert.deepEqual(attackSounds('artillery',{hit:false,damage:4}),[...flight,'hit']);
assert.deepEqual(attackSounds('artillery',{hit:true,destroyed:true} /* lethal artillery */),[...flight,'hit','explosion']);
const timeline=[];
const presenter=createPresenter({
 play:cue=>timeline.push(cue),cancelSpeech:()=>{},speak:()=>{},
 cueSeconds:cue=>cue==='artillery-incoming'?1.7:cue==='artillery-impact'?2:0,
 wait:ms=>timeline.push(ms)
}); // simulated playback
await presenter.run(compactEvents([{sound:'artillery',attack:{hit:true},text:'Hit.'}]),{speed:2});
assert.deepEqual(timeline,['artillery',275,'artillery-incoming',1700,'artillery-impact',2000,'hit',110]);

import {catalog} from './equipment.js';
import {cueGain} from './presentation.js';
const explosives=catalog.filter(w=>w.type==='explosive');
assert.equal(explosives.length,5);
for(const weapon of explosives){
 for(const roll of [0,.999]){
  const actor=E.createUnit({id:'a',team:'friendly',x:0,y:0,hp:100,maxAP:8,energy:30,equippedWeapons:[weapon],magazines:{[weapon.id]:3},reserves:{[weapon.ammoType]:0}}); // loaded test unit
  const target=E.createUnit({id:'b',team:'enemy',x:4,y:0,hp:100}); // intended square
  const actions=[];
  const game={units:[actor,target],width:10,height:5,terrain:new Map(),onAction:e=>actions.push(e)}; // open map
  const result=E.resolveAction(game,actor,{type:'attack',weapon,target},()=>roll);
  assert.ok(result.ok,weapon.id+': '+result.reasons);
  const expected=roll===0?0:weapon.blastRadius?1:null;
  assert.equal(result.blastDistance,expected,weapon.id);
  const events=sequentialEvents(actions,game.units);
  if(weapon.id==='artillery')assert.ok(events.some(e=>e.sound==='artillery-incoming'));
  const blasts=events.filter(e=>['blast-impact','artillery-impact'].includes(e.sound));
  assert.equal(blasts.length,expected===null?0:1);
  if(blasts.length)assert.equal(blasts[0].gain,expected===0?1:.6);
  if(result.damage>0)assert.ok(events.findIndex(e=>e.sound==='hit')>events.indexOf(blasts[0]));
 } // direct and missed attacks
} // explosive catalog
assert.equal(cueGain('blast-impact',{blastDistance:2}),.36);
assert.equal(cueGain('hit',{blastDistance:2}),1);
