import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractVoiceOrder,createVoiceController} from './voice-commands.js';
function fixture(){
 const sessions=[],orders=[],states=[],timers=new Map();
 let allowed=true,paused=false,id=0;
 class Recognition{
  constructor(){sessions.push(this);} // fake recognizer
  start(){this.started=true;this.onstart?.();} // synchronous mock start
  abort(){this.aborted=true;} // late events remain injectable
  stop(){this.stopped=true;} // flush result can arrive later
  emit(text,final=true){const result=[{transcript:text} /* recognized text */];result.isFinal=final;this.onresult?.({resultIndex:0,results:[result]} /* browser shape */);} // inject fake result
 } // Recognition
 const controller=createVoiceController({Recognition,onOrder:order=>orders.push(order),onState:state=>states.push(state),permitted:()=>allowed,blocked:()=>paused,schedule:fn=>{timers.set(++id,fn);return id;} /* fake clock */,cancel:key=>timers.delete(key)} /* test dependencies */);
 const tick=()=>{for(const [key,fn] of [...timers]){timers.delete(key);fn();} /* run one scheduled generation */}; // tick
 const settle=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();}; // async dispatch
 return {controller,sessions,orders,states,timers,tick,settle,pause:value=>{paused=value;controller.refresh();} /* speech gate */,allow:value=>{allowed=value;controller.refresh();} /* lifecycle gate */} /* fixture */;
} // fixture
test('passive matches an explicit anchored wake phrase and never guesses',()=>{
 assert.equal(extractVoiceOrder('Tactical command, Atlas move to Golf three.','passive'),'Atlas move to Golf three.');
 for(const text of ['Atlas move to G3','I said tactical command Atlas aim','Tactical command','Tactical commander aim','Tactical commands aim'])assert.equal(extractVoiceOrder(text,'passive'),null,text);
 assert.equal(extractVoiceOrder('Atlas aim','toggle'),'Atlas aim');
}); // wake phrase
test('recognition never starts until requested; interim and ambient passive speech are ignored',async()=>{
 const f=fixture();assert.equal(f.sessions.length,0);
 f.controller.start('passive');const first=f.sessions[0];
 first.emit('Atlas aim');first.emit('Tactical command Atlas aim',false);
 assert.deepEqual(f.orders,[]);
 first.emit('Tactical command Atlas aim');first.emit('Tactical command end turn');await f.settle();
 assert.deepEqual(f.orders,['Atlas aim']);
 assert.equal(first.aborted,true);
 f.tick();assert.equal(f.sessions.length,2);
 f.controller.stop();f.sessions[1].emit('Tactical command end turn');await f.settle();f.tick();
 assert.deepEqual(f.orders,['Atlas aim']);assert.equal(f.sessions.length,2);
}); // passive lifecycle
test('hold release flushes one final utterance and does not restart',async()=>{
 const f=fixture();f.controller.start('hold');const first=f.sessions[0];
 f.controller.release();assert.equal(first.stopped,true);
 first.emit('Viper overwatch with sniper rifle');first.emit('end turn');await f.settle();f.tick();
 assert.deepEqual(f.orders,['Viper overwatch with sniper rifle']);assert.equal(f.sessions.length,1);assert.equal(f.controller.isArmed(),false);
}); // hold
test('toggle pauses during known dialogue or modal, ignores stale results, and resumes only if armed',async()=>{
 const f=fixture();f.controller.start('toggle');const first=f.sessions[0];
 f.pause(true);assert.equal(first.aborted,true);first.emit('end turn');await f.settle();assert.deepEqual(f.orders,[]);
 f.pause(false);f.tick();assert.equal(f.sessions.length,2);
 f.sessions[1].emit('squad');await f.settle();f.tick();assert.deepEqual(f.orders,['squad']);
 f.allow(false);f.sessions.at(-1).emit('end turn');await f.settle();f.tick();
 assert.equal(f.controller.isArmed(),false);assert.deepEqual(f.orders,['squad']);
}); // pause and mission exit
test('permission errors and unsupported browsers fail closed; stop cancels queued execution',async()=>{
 const f=fixture();f.controller.start('toggle');f.sessions[0].onerror({error:'not-allowed'} /* denial */);f.tick();
 assert.equal(f.controller.isArmed(),false);assert.match(f.states.at(-1).status,/permission denied/);
 f.controller.start('toggle');f.sessions.at(-1).emit('end turn');f.controller.stop();await f.settle();assert.deepEqual(f.orders,[]);
 const state=[];const unsupported=createVoiceController({onOrder:()=>assert.fail('unsupported'),onState:value=>state.push(value)} /* no API */);
 assert.equal(unsupported.start('passive'),false);assert.match(state.at(-1).status,/unavailable/);
}); // errors
test('ending a browser session reconnects only while armed; hold release timeout disarms',()=>{
 const f=fixture();f.controller.start('passive');f.sessions[0].onend();f.tick();assert.equal(f.sessions.length,2);
 f.controller.stop();f.sessions[1].onend();f.tick();assert.equal(f.sessions.length,2);
 f.controller.start('hold');f.controller.release();f.tick();assert.equal(f.controller.isArmed(),false);
}); // no stuck microphone
