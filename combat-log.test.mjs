import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyLog} from './combat-log.js';
const names=[{name:'Atlas',team:'friendly'} /* ally */,{name:'Raider',team:'enemy'} /* known hostile */];
test('public attacks preserve side and outcome qualifiers',()=>{
 const friendly=classifyLog('Atlas fires Autocannon at Raider. Critical hit. Target destroyed.',{names} /* public names */);
 assert.deepEqual(friendly,{category:'friendly',label:'ALLY ATTACK / CRITICAL / DESTROYED',warning:true} /* expected */);
 const hostile=classifyLog('Overwatch: Raider fires Laser at Atlas. Miss. Zero damage.',{names} /* public names */);
 assert.equal(hostile.label,'HOSTILE ATTACK / OVERWATCH');
 const mixed=classifyLog('Atlas fires Missile. Friendly fire: Atlas takes 5 damage.',{names} /* public names */);
 assert.equal(mixed.label,'ALLY ATTACK / FRIENDLY FIRE');
}); // attack classification
test('unknown or ambiguous shooters are not assigned a side',()=>{
 assert.equal(classifyLog('Fire from an unidentified attacker. Atlas takes 10 damage.',{names,type:'attack'} /* public observation */).label,'ATTACK');
 assert.equal(classifyLog('Radar contact 1 fires. No confirmed damage.',{type:'attack',names,actor:'Radar contact 1'} /* lost contact */).label,'ATTACK');
 assert.equal(classifyLog('Atlas fires. Hit.',{names:[...names,{name:'Atlas',team:'enemy'} /* ambiguous */]} /* public roster */).label,'ATTACK');
}); // preserve fog privacy
test('movement, intel, tactics, warnings and mission reports have explicit labels',()=>{
 for(const [message,category] of [
  ['Atlas moves to C5.','movement'],['Movement stopped before C5.','warning'],
  ['Contact gained: Radar contact 1 at D5.','intel'],['Atlas radar jammed.','intel'],
  ['Atlas reloads Laser.','tactics'],['Atlas reserves Laser for overwatch.','tactics'],
  ['Victory! All enemies destroyed.','mission'],['Round 2. Friendly turn.','system']
 ])assert.equal(classifyLog(message,{names} /* public names */).category,category,message);
}); // categories

test('command feedback has a neutral explicit category even when it contains combat keywords',()=>{
 assert.equal(classifyLog('Help: Atlas fires at Raider. Critical hit.',{type:'console',names}).label,'COMMAND');
}); // console output does not impersonate a combat event
