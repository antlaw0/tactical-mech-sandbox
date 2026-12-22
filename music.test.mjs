import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createMusic,tracks} from './music.js';
import {bindAudioPreferences,audioPreferences} from './audio-preferences.js';
function fakeMedia(){
 return {paused:true,plays:0,pauses:0,volume:1,play(){this.paused=false;this.plays++;return Promise.resolve();} /* play */,pause(){this.paused=true;this.pauses++;} /* pause */} /* test element */;
} // fakeMedia
test('menu music persists across noncombat screens, combat loops until exit',()=>{
 const media=fakeMedia(),music=createMusic({media} /* fake player */);
 music.setScreen('garage');assert.equal(media.plays,0);
 music.activate();assert.equal(media.loop,true);assert.ok(media.src.endsWith(tracks.menu));
 const first=media.plays;
 music.setScreen('menu');music.setScreen('garage');assert.equal(media.plays,first);
 music.setScreen('combat');assert.ok(media.src.endsWith(tracks.combat));assert.equal(media.plays,first+1);
 music.setScreen('combat');assert.equal(media.plays,first+1);
 music.setScreen('menu');assert.ok(media.src.endsWith(tracks.menu));assert.equal(media.plays,first+2);
}); // track lifecycle
test('title anthem loops only on the title screen and restarts on return',()=>{
 const media=fakeMedia(),music=createMusic({media} /* fake player */);
 music.setScreen('title');assert.equal(media.plays,0);
 music.activate();assert.ok(media.src.endsWith(tracks.title));assert.equal(media.loop,true);
 const first=media.plays;
 music.setScreen('title');assert.equal(media.plays,first);
 music.setScreen('menu');assert.ok(media.src.endsWith(tracks.menu));assert.equal(media.plays,first+1);
 music.setScreen('garage');assert.equal(media.plays,first+1);
 music.setScreen('combat');assert.ok(media.src.endsWith(tracks.combat));
 music.setScreen('title');assert.ok(media.src.endsWith(tracks.title));assert.equal(media.plays,first+3);
 music.settings(false,.18,true);assert.equal(media.paused,true);
}); // dedicated anthem lifecycle
test('music mute, volume, visibility and overlapping duck reasons',()=>{
 const media=fakeMedia(),music=createMusic({media} /* fake player */);
 music.activate();music.settings(true,.4,true);
 assert.equal(media.volume,.4);
 music.duck('radio',true);music.duck('assistant',true);assert.equal(media.volume,.12);
 music.duck('radio',false);assert.equal(media.volume,.12);
 music.settings(true,.6,false);assert.equal(media.volume,.6);
 music.settings(false,.6,true);assert.equal(media.paused,true);
 music.setScreen('combat');assert.equal(media.paused,true);
 music.settings(true,.6,true);assert.ok(media.src.endsWith(tracks.combat));
 music.setHidden(true);assert.equal(media.paused,true);
 music.setHidden(false);assert.equal(media.paused,false);
 music.settings(true,0,true);assert.equal(media.paused,true);
 music.duck('assistant',false);
}); // independent music settings
test('rejected play can retry on next activation',async()=>{
 const media=fakeMedia();
 media.play=()=>Promise.reject(Error('autoplay'));
 const music=createMusic({media} /* fake player */);
 music.activate();await new Promise(resolve=>setImmediate(resolve));
 media.play=()=>{media.paused=false;return Promise.resolve();}; // accepted
 music.activate();assert.equal(media.paused,false);
}); // retry
test('persist all audio settings and preserve existing radio and speech rate keys',()=>{
 const storage=new Map([['tm.radio','off'],['tm.radio.volume','23'],['tactical-mech-sandbox.voiceRate','2'],['tm.music.volume','150']]);
 const controls=new Map(audioPreferences.map(([id,key,type])=>[id,{
  checked:true,value:type==='select'?'1.8':'55',options:[{value:'1.8'} /* default */,{value:'2'} /* alternative */],
  addEventListener(type,handler){this.change=handler;} /* test handler */
 } /* fake control */]));
 let applied=0;
 bindAudioPreferences(id=>controls.get(id),()=>applied++,()=>({getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)} /* fake storage */));
 assert.equal(controls.get('pilotEnabled').checked,false);
 assert.equal(controls.get('pilotVolume').value,'23');
 assert.equal(controls.get('voiceRate').value,'2');
 assert.equal(controls.get('musicVolume').value,'100');
 for(const [id,key,type] of audioPreferences){
  const control=controls.get(id);
  if(type==='check')control.checked=false;else control.value='2';
  control.change();assert.equal(storage.get(key),type==='check'?'off':'2');
 } // every setting
 assert.equal(applied,1+audioPreferences.length);
 bindAudioPreferences(id=>controls.get(id),()=>applied++,()=>{throw Error('Storage blocked');} /* denied */);
 controls.get('sound').change();
}); // storage
test('music registry assets exist',()=>{
 for(const path of Object.values(tracks))assert.ok(existsSync(new URL(path,import.meta.url)),path);
}); // asset manifest

test('future track pools select on scene entry, not repeated render',()=>{
 const media=fakeMedia(),registry={menu:['menu-a.mp3','menu-b.mp3'],combat:['battle-a.mp3','battle-b.mp3']} /* future pool */;
 let picks=0;
 const music=createMusic({media,registry,random:()=>++picks===1?0:.99} /* deterministic choice */);
 music.setScreen('menu');music.activate();assert.ok(media.src.endsWith('menu-a.mp3'));
 music.setScreen('garage');assert.equal(picks,1);
 music.setScreen('combat');assert.ok(media.src.endsWith('battle-b.mp3'));
 music.setScreen('combat');assert.equal(picks,2);
 music.setScreen('menu');assert.ok(media.src.endsWith('menu-b.mp3'));
}); // extensible pool
