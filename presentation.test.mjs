import assert from 'node:assert/strict';
import {attackSounds,compactEvents} from './presentation.js';

assert.deepEqual(attackSounds('machinegun',{hit:false}),['machinegun']);
assert.deepEqual(attackSounds('machinegun',{hit:true}),['machinegun','hit']);
assert.deepEqual(attackSounds('laser',{hit:true,critical:true,destroyed:true}),['laser','hit','critical','explosion']);
assert.deepEqual(attackSounds('',{hit:true,destroyed:true}),['hit','explosion']);
const actions=compactEvents([
 {actor:'Titan',type:'aim',message:'Titan aims, plus 10 percentage points.'},
 {actor:'Titan',type:'attack',sound:'machinegun',attack:{hit:true},text:'Fires. Atlas loses 30 Armor.'},
 {actor:'Titan',type:'reload',message:'Titan reloads the missile launcher.'}
]); // one visible activation
assert.deepEqual(actions.filter(event=>event.text).map(event=>event.text),['Titan.','Aims.','Fires. Atlas loses 30 Armor.','Reloads.']);
assert.deepEqual(actions.filter(event=>event.sound).map(event=>event.sound),['machinegun','hit']);
