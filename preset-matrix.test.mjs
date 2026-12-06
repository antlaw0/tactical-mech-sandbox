import assert from 'node:assert/strict';
import {loadoutPresets} from './loadout-presets.js';
import {inspectLoadout} from './garage.js';
import {newGame,defaultLoadout} from './engine.js';
import {matrixCases} from './preset-matrix.mjs';

for(const entry of loadoutPresets){
 const {valid,errors}=inspectLoadout(entry.chassis,entry.makeLoadout());
 assert.ok(valid,entry.id+': '+errors.join(', '));
} // every catalog build can deploy

const config={maps:['duel','scrap-yard'],friendly:{mixed:['atlas-bulwark','saved:1']},enemy:{factory:['atlas-factory','current:viper'],defaults:null},count:3,seed:105};
const garage={version:1,current:{atlas:defaultLoadout('atlas'),viper:defaultLoadout('viper')},saved:[{name:'Legacy support',loadout:loadoutPresets.find(entry=>entry.id==='viper-support').makeLoadout()}]};
const cases=matrixCases(config,garage);
assert.equal(cases.length,4);
assert.ok(cases.every(entry=>entry.count===3&&entry.seed===105));
const match=cases[0],battle=newGame(match.seed,match.loadouts,match.scenario);
const [bulwark,support,factory,viper]=battle.units;
assert.ok(bulwark.items.some(item=>item.definitionId==='shield-generator'));
assert.ok(support.items.some(item=>item.definitionId==='repair-module'));
assert.ok(!factory.items.some(item=>item.definitionId==='shield-generator'));
assert.equal(viper.maxEnergy,80);
assert.throws(()=>matrixCases({...config,maps:['wrong-map']},garage),/Unknown scenario/);
assert.throws(()=>matrixCases(config),/Unknown preset: saved:1/);
