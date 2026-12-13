import assert from 'node:assert/strict';
import {attackSounds,compactEvents} from './presentation.js';

assert.deepEqual(attackSounds('machinegun',{hit:false}),['machinegun']);
assert.deepEqual(attackSounds('machinegun',{hit:true}),['machinegun','hit']);
assert.deepEqual(attackSounds('laser',{hit:true,critical:true,destroyed:true}),['laser','impact-energy','critical','explosion']);
assert.deepEqual(attackSounds('',{hit:true,destroyed:true}),['hit','explosion']);
const actions=compactEvents([
 {actor:'Titan',type:'aim',message:'Titan aims, plus 10 percentage points.'},
 {actor:'Titan',type:'attack',sound:'machinegun',attack:{hit:true},text:'Fires. Atlas loses 30 Armor.'},
 {actor:'Titan',type:'reload',message:'Titan reloads the missile launcher.'}
]); // one visible activation
assert.deepEqual(actions.filter(event=>event.text).map(event=>event.text),['Titan.','Aims.','Fires. Atlas loses 30 Armor.','Reloads.']);
assert.deepEqual(actions.filter(event=>event.sound).map(event=>event.sound),['machinegun','hit']);

const {speak,cancelVoice}=await import('./audio.js');
let cancels=0,utterances=[];
globalThis.window={
 SpeechSynthesisUtterance:class {
  constructor(text){this.text=text;} // mock utterance constructor
 }, // mock browser utterance
 speechSynthesis:{speak:utterance=>utterances.push(utterance),cancel:()=>cancels++} // count interruptions
}; // mock browser speech API
try{
 const first=speak('Viper loses 30 Armor.');
 utterances[0].onend();
 await first;
 const second=speak('Viper destroyed.');
 assert.equal(cancels,0);
 cancelVoice();
 await second;
 assert.equal(cancels,1);
}finally{
 cancelVoice();
 delete globalThis.window;
} // restore browser globals

{
 const audio=await import('./audio.js');
 const rates=[];
 globalThis.window={
  SpeechSynthesisUtterance:class {},
  speechSynthesis:{speak(line){rates.push(line.rate);queueMicrotask(line.onend);}} // mock speech completion
 }; // test browser
 await audio.speak('Enemy phase');
 audio.voiceSettings(true,.7,2.5);
 await audio.speak('Moves to D5');
 assert.deepEqual(rates,[1.8,2.5]);
 delete globalThis.window;
} // default and adjusted narration rates
