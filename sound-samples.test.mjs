import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { soundSamples } from './sound-samples.js';
import { attackSounds } from './presentation.js';
assert.ok(soundSamples['mobility-treads'].includes('tankTreadMovement'));
assert.ok(soundSamples.shotgun.includes('shotgun_fire'));
assert.deepEqual(attackSounds('laser',{hit:true}),['laser','impact-energy']);
assert.deepEqual(attackSounds('gun',{hit:true}),['gun','hit']);
for (const clip of Object.values(soundSamples).flat()) {
  assert.ok(existsSync(new URL('./sounds/'+clip+'.mp3',import.meta.url)),clip);
}
