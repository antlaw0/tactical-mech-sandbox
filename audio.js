import {soundSamples} from './sound-samples.js?v=375';

// Prerecorded cues share the same volume control as synthesized effects.
const decodedSamples=new Map(),sampleLoads=new Map();
const serviceCues=new Map([['cash-register',3],['repair',1.48],['install',2]]); // full supplied effects
function preloadSamples(){
 for(const name of new Set(Object.values(soundSamples).flat())){
  const url=new URL('sounds/'+name+'.mp3',import.meta.url);
  const load=fetch(url).then(response=>{
   if(!response.ok)throw new Error('Sound sample unavailable');
   return response.arrayBuffer();
  }).then(bytes=>ctx.decodeAudioData(bytes))
   .then(buffer=>decodedSamples.set(name,buffer))
   .catch(()=>{}); // Each missing or unsupported clip retains its synthesized cue.
  sampleLoads.set(name,load);
 } // samples
} // preloadSamples
// The full whistle and the two-second impact excerpt must finish even at accelerated phase speeds.
const protectedCues=new Map([['artillery-incoming',.85],['artillery-impact',.48],['blast-impact',.48]]);
export function cueSeconds(kind){
 if(serviceCues.has(kind))return decodedSamples.get(soundSamples[kind][0])?.duration??serviceCues.get(kind);
 if(kind==='explosion')return 1.15; // allow the wreck sound to finish before radio
 const fallback=protectedCues.get(kind);
 if(!fallback)return 0;
 const duration=decodedSamples.get(soundSamples[kind][0])?.duration??fallback;
 return kind==='artillery-incoming'?duration:Math.min(duration,2);
} // cueSeconds
function playSample(kind,delay,scale){
 const available=(Object.hasOwn(soundSamples,kind)?soundSamples[kind]:[]).filter(name=>decodedSamples.has(name));
 if(!available.length)return false;
 const source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=decodedSamples.get(available[Math.floor(Math.random()*available.length)]);
 const start=ctx.currentTime+delay;
 const duration=cueSeconds(kind)||Math.min(source.buffer.duration,kind==='explosion'?2:kind.startsWith('mobility-')?.8:1.5);
 const volume=(kind==='explosion'?.58:.48)*scale;
 gain.gain.setValueAtTime(volume,start);
 gain.gain.setValueAtTime(volume,start+Math.max(0,duration-.10));
 gain.gain.linearRampToValueAtTime(0,start+duration);
 source.connect(gain);gain.connect(master);
 source.start(start,0,duration);
 return true;
}
let ctx,master,enabled=true,level=.55,pending=null;
export function status(){return !enabled?'Sound effects disabled':ctx?'Audio '+ctx.state:'Audio not initialized';} // status
export function init(){
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   master=ctx.createGain();master.gain.value=enabled?level:0;master.connect(ctx.destination);
   preloadSamples();
   ctx.addEventListener('statechange',()=>window.dispatchEvent(new Event('gameaudiochange')));
  } // create audio graph
  if(ctx.state==='running')return Promise.resolve(true);
  if(!pending){
   // Resume and schedule a silent buffer synchronously within user activation.
   const resume=ctx.resume();
   const source=ctx.createBufferSource();source.buffer=ctx.createBuffer(1,1,ctx.sampleRate);source.connect(master);source.start();
   pending=resume.then(()=>ctx.state==='running',()=>false).finally(()=>{pending=null;}); // resume promise
  } // pending
  return pending;
 }catch(e){console.warn('Audio unavailable',e);return Promise.resolve(false);} // fallback
} // init
let ducked=false;
export function duckEffects(active){
 ducked=active;
 if(!master)return;
 master.gain.cancelScheduledValues(ctx.currentTime);
 master.gain.setTargetAtTime(enabled?level*(active?.35:1):0,ctx.currentTime,active?.012:.08);
} // duckEffects
export function settings(on,vol){
 enabled=on;level=vol;if(master)duckEffects(ducked);
} // settings
function tone(f,end,duration,vol,type='sine',delay=0){
 const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
 g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+duration);
 o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+.01);
} // tone
function noise(duration,vol,freq,delay=0){
 const t=ctx.currentTime+delay,b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),a=b.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=freq;
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);s.connect(f);f.connect(g);g.connect(master);s.start(t);
} // noise
export function play(kind,delay=0,scale=1){
 if(!enabled)return;
 if(!ctx||ctx.state!=='running'){init().then(ok=>{if(ok&&enabled)play(kind,delay,scale);});return;} // queue until audio resumes
 if(serviceCues.has(kind)&&!decodedSamples.has(soundSamples[kind][0])){
  Promise.resolve(sampleLoads.get(soundSamples[kind][0])).then(()=>playNow(kind,delay,scale));
  return;
 } // wait for the requested clip on the first transaction/repair, rather than truncate it
 playNow(kind,delay,scale);
} // play
let serviceNextTime=0;
export async function playSequence(cues){
 if(!enabled||!cues.length||!await init())return;
 await Promise.all(cues.map(cue=>sampleLoads.get(soundSamples[cue]?.[0])));
 if(!enabled||ctx.state!=='running')return;
 let offset=Math.max(0,serviceNextTime-ctx.currentTime);
 for(const cue of cues){
  playNow(cue,offset);offset+=cueSeconds(cue)||.35;
 } // sequence cash, then repair/install without overlapping the same transaction
 serviceNextTime=ctx.currentTime+offset;
} // playSequence
function playNow(kind,delay=0,scale=1){
 if(!enabled||!ctx||ctx.state!=='running')return;
 if(kind==='explosion'){
  noise(.62,.45*scale,1050,delay);
  tone(130,28,.86,.36*scale,'triangle',delay);
  tone(960,95,.45,.12*scale,'sawtooth',delay+.16);
  noise(.34,.22*scale,3300,delay+.59);
  return;
 } // mech breakup, independent of weapon blast and sample loading
 if(playSample(kind,delay,scale))return;
 if(kind.startsWith('mobility-'))kind='move';
 switch(kind){
 case 'test':tone(440,440,.32,.4,'triangle',delay);tone(660,660,.4,.4,'triangle',delay+.4);break;
 case 'move':tone(90,40,.18,.23,'triangle',delay);noise(.16,.15,350,delay);break;
 case 'combat-blade':noise(.12,.21,4800,delay);tone(1700,410,.14,.12,'triangle',delay);break;
 case 'hydraulic-fist':noise(.17,.24,2200,delay);tone(180,38,.18,.32,'square',delay+.12);break;
 case 'body-slam':tone(120,32,.26,.36,'triangle',delay);noise(.22,.28,480,delay);break;
 case 'warhammer':noise(.20,.25,800,delay);tone(290,48,.32,.32,'triangle',delay+.14);tone(700,470,.25,.08,'sine',delay+.14);break;
 case 'plasma-sword':tone(370,1500,.13,.13,'sawtooth',delay);tone(1500,230,.14,.14,'sawtooth',delay+.13);break;
 case 'plasma-greatsword':tone(140,860,.23,.19,'sawtooth',delay);tone(860,70,.25,.2,'sawtooth',delay+.23);break;
 case 'gun':for(let i=0;i<3;i++)noise(.12,.35,1500,delay+i*.09);break;
 case 'mobility-light':noise(.10,.18,2400,delay);tone(320,170,.13,.16,'triangle',delay);break;
 case 'mobility-standard':noise(.18,.25,1100,delay);tone(150,65,.20,.22,'triangle',delay);break;
 case 'mobility-heavy':noise(.27,.35,650,delay);tone(75,32,.30,.35,'triangle',delay);break;
 case 'mobility-treads':noise(.34,.30,420,delay);tone(55,48,.34,.22,'sawtooth',delay);break;
 case 'mobility-hover':tone(260,420,.32,.16,'sine',delay);tone(80,110,.32,.15,'triangle',delay);break;
 case 'mobility-quad':for(let i=0;i<2;i++){noise(.12,.22,1100,delay+i*.16);tone(130,55,.13,.21,'triangle',delay+i*.16);}break;
 case 'pistol':noise(.09,.37,4200,delay);tone(180,80,.10,.18,'triangle',delay);break;
 case 'machinegun':for(let i=0;i<5;i++)noise(.065,.28,2600,delay+i*.075);break;
 case 'shotgun':noise(.24,.44,1700,delay);tone(100,45,.23,.30,'triangle',delay);break;
 case 'assault-rifle':for(let i=0;i<3;i++)noise(.09,.34,3200,delay+i*.12);break;
 case 'heavy-rifle':noise(.19,.42,2100,delay);tone(120,55,.18,.25,'triangle',delay);break;
 case 'autocannon':for(let i=0;i<2;i++){noise(.16,.40,1100,delay+i*.22);tone(100,45,.15,.24,'triangle',delay+i*.22);}break;
 case 'rotary-cannon':tone(150,600,.16,.12,'sawtooth',delay);for(let i=0;i<8;i++)noise(.045,.30,1800,delay+.15+i*.055);break;
 case 'sniper':noise(.12,.45,4800,delay);tone(210,75,.22,.26,'triangle',delay);noise(.10,.12,900,delay+.35);break;
 case 'railgun':tone(250,2200,.28,.14,'sawtooth',delay);noise(.14,.46,5000,delay+.30);tone(160,45,.23,.25,'triangle',delay+.30);break;
 case 'siege-cannon':noise(.40,.48,720,delay);tone(75,28,.45,.38,'triangle',delay);break;
 case 'pulse-laser':tone(2200,500,.12,.22,'sine',delay);break;
 case 'heavy-laser':tone(1600,360,.48,.22,'sawtooth',delay);tone(450,120,.48,.15,'triangle',delay);break;
 case 'plasma-cannon':tone(280,100,.40,.25,'sawtooth',delay);noise(.32,.24,800,delay+.08);break;
 case 'laser':tone(1400,180,.34,.2,'sawtooth',delay);break;
 case 'missile':case 'guided-missile':case 'rocket':noise(.48,.30,kind==='guided-missile'?1400:850,delay);tone(kind==='rocket'?210:110,45,.55,.22,'triangle',delay+.12);break;
 case 'artillery':noise(.42,.42,630,delay);tone(95,32,.45,.32,'triangle',delay);break;
 case 'grenade-launcher':tone(160,75,.16,.25,'triangle',delay);noise(.12,.26,1400,delay);break;
 case 'artillery-incoming':tone(1850,240,.85,.15,'sine',delay);break;
 case 'blast-impact':
 case 'artillery-impact':

 case 'impact-minor':noise(.11,.23,3300,delay);tone(780,420,.12,.12,'triangle',delay);break;
 case 'impact-moderate':noise(.21,.32,1900,delay);tone(200,80,.23,.24,'triangle',delay);break;
 case 'impact-heavy':noise(.34,.42,900,delay);tone(110,40,.35,.32,'triangle',delay);break;
 case 'impact-severe':noise(.43,.46,650,delay);tone(85,30,.45,.32,'triangle',delay);tone(560,170,.27,.16,'sawtooth',delay+.12);break;
 case 'impact-destroyed':noise(.48,.48,780,delay);tone(120,25,.52,.35,'triangle',delay);tone(900,100,.32,.14,'sawtooth',delay+.15);break;
 case 'impact-energy':case 'impact-shield':tone(1200,400,.28,.22,'sine',delay);tone(600,240,.28,.15,'triangle',delay);break;
 case 'reaction':tone(880,880,.10,.19,'square',delay);tone(1320,1320,.16,.17,'square',delay+.14);break;
 case 'aim':tone(450,850,.22,.13,'sine',delay);break;
 case 'evade':tone(420,680,.18,.18,'sine',delay);break;
 case 'brace':noise(.21,.25,500,delay);tone(140,70,.25,.22,'triangle',delay);break;
 case 'empty-magazine':noise(.06,.20,2400,delay);break;
 case 'reload':noise(.075,.24,2100,delay);noise(.10,.24,1100,delay+.20);break;
 case 'overwatch':tone(650,900,.12,.16,'triangle',delay);tone(900,900,.16,.15,'triangle',delay+.15);break;
 case 'cash-register':tone(900,1200,.18,.15,'triangle',delay);tone(1500,1500,.25,.15,'sine',delay+.2);break;
 case 'repair':noise(.45,.18,2500,delay);tone(500,900,.35,.15,'triangle',delay+.2);break;
 case 'install':noise(.24,.24,800,delay);tone(200,85,.3,.19,'triangle',delay+.2);break;
 case 'utility':tone(360,720,.30,.19,'sine',delay);break;
 case 'hit':noise(.25,.5,2800,delay);tone(170,55,.28,.4,'triangle',delay);tone(850,330,.13,.16,'triangle',delay+.025);break;
 case 'critical':tone(340,920,.18,.22,'triangle',delay);tone(920,620,.21,.2,'sine',delay+.17);break;
 case 'miss':tone(1100,500,.19,.23,'sine',delay);tone(450,180,.23,.22,'sine',delay+.2);break;
 case 'victory': [440,554,659,880].forEach((f,i)=>tone(f,f,.3,.16,'triangle',delay+i*.15));break;
 case 'defeat':tone(220,50,.7,.16,'triangle',delay);break;
 case 'turn':tone(520,780,.16,.15,'sine',delay);break;
 case 'select':tone(700,950,.08,.09,'sine',delay);break;
 } // switch
} // play

// Optional prerecorded voice assets; browser synthesis is the fallback.
const voiceAssets={}; // Add supplied recordings here, for example target_eliminated: './voices/target_eliminated.wav'.
let voiceEnabled=true,voiceLevel=.7,voiceRate=1.8,voiceResolve=null,voiceTimer=null,voiceAudio=null,voiceUtterance=null;
export function voiceAvailable(){return typeof window.speechSynthesis!=='undefined'&&typeof window.SpeechSynthesisUtterance!=='undefined';} // availability
export function voiceSettings(on,volume,rate){voiceEnabled=on;voiceLevel=volume;voiceRate=rate;if(!on||!volume)cancelVoice();} // settings
export function cancelVoice(){
 if(voiceTimer){clearTimeout(voiceTimer);voiceTimer=null;} // timeout
 if(voiceAudio){voiceAudio.pause();voiceAudio=null;} // clip
 const done=voiceResolve;
 voiceResolve=null;
 if(voiceUtterance){voiceUtterance=null;window.speechSynthesis.cancel();} // cancel only active synthesis
 done?.(); // release pending playback
} // cancelVoice
export function speak(text,key){
 if(voiceResolve)cancelVoice();
 if(!voiceEnabled||!voiceLevel)return Promise.resolve();
 return new Promise(resolve=>{
  voiceResolve=resolve;
  const complete=()=>{if(voiceResolve===resolve){clearTimeout(voiceTimer);voiceTimer=null;voiceResolve=null;voiceAudio=null;voiceUtterance=null;resolve();}}; // finish
  const synth=()=>{
   if(voiceResolve!==resolve)return;
   if(!voiceAvailable()){complete();return;} // unsupported
   const utterance=new window.SpeechSynthesisUtterance(text);utterance.rate=voiceRate;utterance.volume=voiceLevel;utterance.onend=complete;utterance.onerror=complete;
   voiceUtterance=utterance;
   try{window.speechSynthesis.speak(utterance);}catch(error){complete();} // fallback
  }; // speech
  voiceTimer=setTimeout(()=>{if(voiceResolve===resolve)cancelVoice();},Math.max(6000,text.length*150/voiceRate)); // bounded wait
  if(key&&voiceAssets[key]){
   const clip=new Audio(voiceAssets[key]);voiceAudio=clip;clip.volume=voiceLevel;clip.onended=complete;clip.onerror=synth;clip.play().catch(synth);
  }else synth(); // optional asset
 }); // promise
} // speak

export const radioContext=()=>voiceResolve?null:ctx;
export const musicContext=()=>ctx; // Independent music gain, even while narration is active.
