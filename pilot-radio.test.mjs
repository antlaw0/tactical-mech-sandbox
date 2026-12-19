import assert from 'node:assert/strict';
import * as radio from './pilot-radio.js';
import * as E from './engine.js';
import fs from 'node:fs';
const game=E.newGame(421);
const catalog=JSON.parse(fs.readFileSync(new URL('pilots/index372.json',import.meta.url)));
const pools=Object.values(catalog);
assert.equal(pools.length,6);
for(const pool of pools){
 assert.equal(Object.values(pool).flat().length,176);
 for(const key of Object.keys(pools[0]))assert.ok(pool[key]);
} // identical coverage
const roster=radio.assignPilots(game.units);
assert.equal(roster.get('atlas'),'atlas');
assert.equal(roster.get('viper'),'viper');
assert.equal(new Set(roster.values()).size,roster.size);
for(const steps of [0,1,2,5,9,10,15])assert.equal(radio.movementChance(steps),Math.min(steps/10,1));
let event;
game.onAction=e=>event=e;
const actor=game.units[0];
E.resolveAction(game,actor,{type:'move',x:-1,y:-1} /* rejected */);
assert.equal(radio.callout(game,event),undefined);
E.resolveAction(game,actor,{type:'move',x:1,y:5} /* two squares */);
assert.equal(radio.callout(game,event).chance,.2);
const victim=game.units.find(u=>u.team==='enemy');
const attack={
 actor:actor.id,type:'attack',result:{ok:true,hit:true,damage:100} /* resolved hit */,
 target:{id:victim.id} /* target */,before:[actor,victim],after:[actor,{...victim,hp:0} /* destroyed */]
}; // attack
assert.ok(radio.callout(game,attack).lines.includes('Target_destroyed'));
assert.equal(radio.callout({...game,fog:true} /* restricted intel */,attack),undefined);
const reaction={
 ...attack,actor:victim.id,reaction:true,target:{id:actor.id} /* mover */,
 after:[{...actor,hp:1} /* critical */,victim]
}; // overwatch
assert.equal(radio.callout(game,reaction).priority,5);
const fatal={...reaction,after:[{...actor,hp:0} /* lethal */,victim]}; // fatal attack
const originalRandom=Math.random;
try{
 Math.random=()=>.9;
 const last=radio.callout(game,fatal);
 assert.equal(last.lastTransmission,true);
 assert.equal(last.speaker,actor.id);
 Math.random=()=>0;
 // The destroyed unit remains on the map in actual battles.
 const fallen={...actor,hp:0}; // wreck
 const survivors={...game,units:[fallen,...game.units.filter(u=>u!==actor)]}; // squad
 const witness=radio.callout(survivors,fatal);
 assert.equal(witness.speaker,'viper');
 assert.equal(witness.priority,7);
} // deterministic reactions
finally{Math.random=originalRandom;} // restore
const success={ok:true}; // valid event
const cue=(type,result=success)=>radio.callout(game,{type,actor:actor.id,result} /* action */);
assert.equal(cue('select').lines.length,6);
const feedback=(reason,id=actor.id)=>radio.callout(game,{type:'command-feedback',actor:id,feedback:reason} /* no fictitious combat action */);
const clarify=feedback('weapon-choice');
assert.equal(clarify.chance,1);
assert.equal(clarify.priority,4);
assert.equal(clarify.trigger,'clarification');
assert.ok(clarify.lines.includes('More_than_one_weapon_matches_that_designation'));
assert.ok(feedback('mount-choice').lines.includes('Which_mount'));
assert.equal(feedback('weapon-choice',victim.id),undefined);
assert.equal(feedback('unit-choice'),undefined);
const required=new Set();
for(const reason of ['confirmed','weapon-choice','mount-choice','weapon-needed','target-choice','destination','clarify','incomplete','unrecognized','target-unavailable','weapon-unavailable','range','sight','ap','mp','route','unloaded','overwatch','stance','energy','rejected','canceled']){
 const candidate=feedback(reason);
 assert.equal(candidate.speaker,actor.id);
 assert.equal(candidate.chance,1);
 for(const key of candidate.lines){
  assert.ok(pools.every(pool=>pool[key]),reason+': '+key);
  required.add(key);
 } // six pilot profiles
} // all feedback classes
const previous=JSON.parse(fs.readFileSync(new URL('pilots/index351.json',import.meta.url)));
let added=0;
for(const [pilot,pool] of Object.entries(catalog)){
 for(const [key,entries] of Object.entries(pool)){
  if(previous[pilot][key])assert.deepEqual(entries.slice(0,previous[pilot][key].length),previous[pilot][key]);
  for(const [path,offset,size] of entries.filter(entry=>entry[0].includes('-command372-'))){
   added++;
   assert.ok(required.has(key),key+' must have an actual feedback path');
   const bytes=fs.readFileSync(new URL(path,import.meta.url)).subarray(offset,offset+size);
   assert.equal(bytes.length,size);
   assert.equal(bytes.subarray(0,4).toString(),'OggS');
  } // new packed complete OGG stream
 } // existing clips remain mapped
} // per pilot
assert.equal(added,240);
for(const [message,reason] of [
 ['Requires 2 action points; 0 remaining','ap'],['Requires 4 movement points; 0 remaining','mp'],
 ['Out of range: range 10, maximum 8','range'],['Line of sight blocked by wall','sight'],
 ['Requires 1 loaded heavy ammo; 0 remaining','unloaded'],['Melee cannot use overwatch','overwatch'],
 ['Already braced','stance'],['Destination unreachable','route'],['Weapon not equipped','weapon-unavailable'],
 ['Magazine full','rejected'],['Insufficient Energy','energy']
])assert.equal(radio.rejectionReason([message]),reason);
assert.equal(feedback('canceled').trigger,'command-canceled');
assert.equal(feedback('rejected').trigger,'command-rejected');
assert.equal(feedback('unrecognized').trigger,'command-unrecognized');
const commanded={...event,commanded:true};
assert.equal(radio.callout(game,commanded).trigger,'command-confirmation');
assert.equal(radio.callout(game,{...commanded,result:{ok:false} /* invalid */}),undefined);
assert.equal(radio.callout(game,{...attack,commanded:true}).priority,6);
assert.equal(radio.callout({...game,fog:true},{...attack,commanded:true}).trigger,'command-confirmation');
assert.equal(cue('move',{ok:true,path:[1,2]} /* route */).lines.length,7);
const radar=radio.callout(game,{actor:actor.id,type:'intel',count:1,radar:true,result:success} /* blip */);
assert.ok(!radar.lines.includes('Hostile_spotted'));
const dodge={...reaction,after:reaction.before,result:{ok:true,hit:false,activeEvasion:.2,chance:.5,roll:.6} /* evade */ }; // miss
assert.ok(radio.callout(game,dodge).lines.includes('Dodged_it'));
const fogGame={...game,fog:true}; // confirmation survives contact refresh
const observed={...attack,result:{...attack.result,confirmedHits:[victim.id]} /* public damage */ }; // visible kill
assert.equal(radio.callout(fogGame,observed).chance,1);
assert.equal(radio.callout(game,attack).chance,1);
const hidden={...attack,result:{...attack.result,confirmedHits:[]} /* blind shot */ }; // hidden damage
assert.equal(radio.callout(fogGame,hidden),undefined);
const miss={...attack,after:attack.before,result:{ok:true,hit:false,confirmedMiss:true} /* detected target */ }; // miss
assert.equal(radio.callout(fogGame,miss).chance,.6);
miss.result.confirmedMiss=false;
assert.equal(radio.callout(fogGame,miss),undefined);
const lastRound={
 ...observed,weapon:'gun',
 before:[{...actor,magazines:{gun:1} /* loaded */ } /* shooter */,victim],
 after:[{...actor,magazines:{gun:0} /* empty */ } /* shooter */,{...victim,hp:victim.hp-5} /* survivor */]
}; // confirmed hit and empty magazine
assert.equal(radio.callout(fogGame,lastRound).chance,.5);
lastRound.result.critical=true;
assert.equal(radio.callout(fogGame,lastRound).chance,1);
assert.ok(radio.callout(fogGame,lastRound).lines.includes('Critical_hit'));
const logs=[];
const controls={enabled:{checked:false} /* radio switch */,volume:{value:55} /* volume */ }; // preferences
const channel=radio.createRadio(()=>null,controls);
channel.reset(game.units,logs);
channel.submit(fogGame,[{actor:'viper',type:'command-feedback',feedback:'weapon-choice'}]);
assert.equal(logs.at(-1).trigger,'clarification');
assert.equal(logs.at(-1).pilot,'viper');
assert.equal(logs.at(-1).reason,'Muted');
channel.submit(fogGame,[hidden]);
assert.equal(logs.at(-1).reason,'No confirmed damage');
channel.submit(fogGame,[observed]);
assert.equal(logs.at(-1).reason,'Muted');
assert.equal(logs.at(-1).trigger,'confirmed kill');
assert.equal(logs.at(-1).probability,1);
assert.equal(logs.at(-1).pilot,'atlas');
await channel.submit(fogGame,[observed],5000);
assert.equal(logs.at(-1).reason,'Muted','muted delayed result never reserves radio');
await channel.submit(fogGame,[{actor:'viper',type:'command-feedback',feedback:'canceled'}]);
assert.equal(logs.at(-1).trigger,'command-canceled');
assert.equal(logs.at(-1).reason,'Muted');


// First Contact round two. Contacts are removed immediately after lethal damage.
import {composeEncounter} /* roster */ from './scenarios.js';
import {makeInstance} /* custom equipment */ from './equipment.js';
function replayFirstContact(){
 const build=(name,parts,reserves)=>({
  items:parts.map(([part,...slots])=>makeInstance(part,slots,name+'-mount-'+slots[0])),reserves
 }); // loadout
 const atlas=build('atlas',[
  ['head-tactical','head'],['arms-stabilized','arms'],['mobility-quad','mobility'],['core-standard','core'],
  ['artillery','leftShoulder','rightShoulder'],['laser','rightHand'],['reactor-standard','reactor']
 ],{artillery:2} /* reserves */);
 const viper=build('viper',[
  ['core-light','core'],['mobility-light','mobility'],['reactor-light','reactor'],
  ['sniper','leftHand','rightHand'],['head-targeting','head'],['arms-precision','arms']
 ],{heavy:4} /* reserves */);
 const config=composeEncounter('first-contact',['atlas','viper'],['reaper','titan','wraith']);
 const g=E.newGame(1797524012160,{atlas,viper} /* player loadouts */,config);
 const [a,v,target]=g.units;
 let shot;
 g.onAction=e=>shot=e;
 for(const [u,x,y] of [[a,3,5],[a,5,5],[v,4,8],[v,5,9]])E.resolveAction(g,u,{type:'move',x,y} /* route */);
 const sniper=E.weaponsFor(v).find(w=>w.definitionId==='sniper');
 E.resolveAction(g,v,{type:'overwatch',weapon:sniper} /* reserve */);
 E.enemyRound(g,()=>{ /* silent */ } /* log sink */);
 E.resolveAction(g,a,{type:'attack',target,weapon:E.weaponsFor(a).find(w=>w.definitionId==='artillery')} /* soften target */);
 assert.equal(target.hp,4);
 E.resolveAction(g,v,{type:'attack',target,weapon:sniper} /* finishing shot */);
 assert.ok(target.hp<=0);
 assert.equal(E.detected(g,'friendly',target),false);
 assert.deepEqual(shot.result.confirmedHits,[target.id]);
 const choice=radio.callout(g,shot);
 assert.equal(choice.speaker,v.id);
 assert.equal(choice.chance,1);
 assert.ok(choice.lines.includes('Target_destroyed'));
} // replayFirstContact
replayFirstContact();
import {compactEvents,createPresenter} /* playback */ from './presentation.js';
const timeline=[];
const presenter=createPresenter({
 play:sound=>timeline.push(sound),
 speak:async text=>timeline.push(text),
 cancelSpeech:()=>undefined,
 wait:async()=>undefined,
 transmit:async action=>{
  timeline.push(action);
  await Promise.resolve();
  timeline.push('ended');
 } // pilot playback
}); // mock output
const phase=compactEvents([fatal,reaction].map((radioAction,index)=>({
 type:'attack',sound:'gun',attack:{hit:true} /* impact */,radioAction,text:'result '+index
} /* observation */)));
await presenter.run(phase);
assert.deepEqual(timeline,['gun','hit',fatal,'ended','result 0','gun','hit',reaction,'ended','result 1']);
import {attackSounds} /* weapon cues */ from './presentation.js';
const lethalBlast={hit:true,impact:true,blastDistance:0,damage:45,destroyed:true}; // observed kill
for(const weapon of ['artillery','rocket','sniper']){
 const outcome=weapon==='sniper'?{hit:true,destroyed:true} /* direct kill */:lethalBlast;
 assert.equal(attackSounds(weapon,outcome).at(-1),'explosion');
 assert.ok(!attackSounds(weapon,{...outcome,destroyed:false} /* nonlethal */).includes('explosion'));
} // single destruction cue
controls.results={checked:true}; // always announce
miss.result.confirmedMiss=true;
lastRound.result.critical=false;
for(const shot of [miss,lastRound]){
 channel.submit(fogGame,[shot]);
 assert.equal(logs.at(-1).probability,1);
 assert.equal(logs.at(-1).priority,5);
 assert.equal(logs.at(-1).reason,'Muted');
} // deterministic mode still respects mute
controls.results.checked=false;
channel.submit(fogGame,[miss]);
assert.equal(logs.at(-1).probability,.6);
console.log('Radio checks passed');

