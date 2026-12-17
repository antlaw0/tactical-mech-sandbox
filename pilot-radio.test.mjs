import assert from 'node:assert/strict';
import * as radio from './pilot-radio.js';
import * as E from './engine.js';
import fs from 'node:fs';
const game=E.newGame(421);
const catalog=JSON.parse(fs.readFileSync(new URL('pilots/index351.json',import.meta.url)));
const pools=Object.values(catalog);
assert.equal(pools.length,6);
for(const pool of pools){
 assert.equal(Object.values(pool).flat().length,136);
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
console.log('Radio checks passed');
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
assert.equal(cue('move',{ok:true,path:[1,2]} /* route */).lines.length,7);
const radar=radio.callout(game,{actor:actor.id,type:'intel',count:1,radar:true,result:success} /* blip */);
assert.ok(!radar.lines.includes('Hostile_spotted'));
const dodge={...reaction,after:reaction.before,result:{ok:true,hit:false,activeEvasion:.2,chance:.5,roll:.6} /* evade */ }; // miss
assert.ok(radio.callout(game,dodge).lines.includes('Dodged_it'));
