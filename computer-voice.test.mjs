import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createComputerVoice,createClipLoader} from './computer-voice.js';
import {bindAudioPreferences} from './audio-preferences.js';
import * as C from './campaign.js';
import * as R from './research.js';
import * as M from './manufacturing.js';
import * as E from './engine.js';
import {campaignAnnouncements,campaignErrorAnnouncement} from './computer-events.js';
import {manufacturingReady,campaignStorage} from './tools/campaign-fixtures.mjs';
const fresh=()=>C.newCampaign('Computer test',42);
const voices=(s,n)=>campaignAnnouncements(s,n);
const idle=()=>new Promise(resolve=>setImmediate(resolve));

test('all 128 approved recordings have unique complete indexed MP3 streams',async()=>{
 const index=JSON.parse(readFileSync(new URL('computer/index3814.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(index).length,128);
 const groups=new Map();
 for(let i=1;i<=128;i++){
  const [path,offset,size,name]=index[i];
  assert.match(name,new RegExp('_'+String(i).padStart(4,'0')+'$'));
  assert.ok(size>1000);assert.equal(offset,groups.get(path)??0);
  const data=readFileSync(new URL(path,import.meta.url));
  const clip=data.subarray(offset,offset+size);
  assert.equal(clip.length,size);assert.equal(clip.subarray(0,3).toString(),'ID3');
  groups.set(path,offset+size);
 } // exact contiguous ranges, no overlapping clips
 for(const [path,len] of groups)assert.equal(statSync(new URL(path,import.meta.url)).size,len);
 const load=createClipLoader(async url=>({
  ok:true,json:async()=>index,arrayBuffer:async()=>{const b=readFileSync(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);} /* exact bytes */
 })); // real packed bytes via a deterministic fetch double
 const expected=index[28];const bytes=await load({decodeAudioData:async b=>new Uint8Array(b)},28);
 assert.equal(bytes.byteLength,expected[2]);
}); // assets

test('strategic events follow new committed state, not refresh, resumption, or partial work',()=>{
 let s=fresh(),n=C.changeWorkforce(s,'scientists',5);
 assert.deepEqual(voices(s,n),[41]);s=n;
 n=C.changeWorkforce(s,'engineers',2);assert.deepEqual(voices(s,n),[41]);s=n;
 n=C.assignResearch(s,'field-maintenance');assert.deepEqual(voices(s,n),[27]);s=n;
 n=C.advanceMinutes(s,1);assert.deepEqual(voices(s,n),[]);s=n;
 n=C.pauseResearch(s);assert.deepEqual(voices(s,n),[]);s=n;
 n=C.assignResearch(s,'field-maintenance');assert.deepEqual(voices(s,n),[]);s=n;
 n=C.advanceMinutes(s,R.researchMinutes(s,R.projectById('field-maintenance')));
 assert.deepEqual(voices(s,n),[28,30]);
 assert.deepEqual(voices(n,C.readCampaign(campaignStorage(n)).state),[]);
 s=manufacturingReady('Factory',42);n=C.startManufacturing(s,'ceramic-plate',2);
 assert.ok(voices(s,n).includes(31));s=n;
 const order=M.openOrder(s),recipe=M.recipeByPart(order.partId);
 n=C.advanceMinutes(s,M.nextDeliveryMinutes(s));assert.equal(voices(s,n).includes(32),false);s=n;
 n=C.advanceMinutes(s,M.productionMinutes(s,recipe,2,M.openOrder(s)));assert.ok(voices(s,n).includes(32));
}); // funded starts and full completion

test('construction and staffing transitions each give one specific announcement',()=>{
 let s=fresh(),n=C.constructFacility(s,'commercial');assert.deepEqual(voices(s,n),[34]);s=n;
 n=C.advanceMinutes(s,360);assert.deepEqual(voices(s,n),[35]);s=n;
 n=C.changeFacilityWorkers(s,'commercial',1);assert.deepEqual(voices(s,n),[37]);s=n;
 n=C.changeFacilityWorkers(s,'commercial',3);assert.ok(voices(s,n).includes(38));assert.ok(!voices(s,n).includes(41));s=n;
 n=C.changeFacilityWorkers(s,'commercial',-1);assert.ok(voices(s,n).includes(39));assert.ok(!voices(s,n).includes(44));s=n;
 n=C.changeFacilityWorkers(s,'commercial',-3);assert.ok(voices(s,n).includes(40));
}); // no generic duplicate

test('campaign settlement emits mission outcome once and never repeats pilot-owned events',()=>{
 let s=fresh(),n=C.acceptContract(s,'main-first-contract',['atlas']);
 assert.deepEqual(voices(s,n),[1]);s=n;
 n=C.settleContract(s,C.battleResult(s,C.createBattle(s),true));
 assert.ok(voices(s,n).includes(7));assert.ok(!voices(s,n).includes(5));assert.ok(!voices(s,n).includes(69));assert.deepEqual(voices(n,n),[]);
 s=C.acceptContract(fresh(),'main-first-contract',['atlas']);const g=C.createBattle(s);
 E.forceBattleOutcome(g,'win');
 n=C.settleContract(s,C.battleResult(s,g));
 assert.ok(voices(s,n).includes(5));assert.ok(voices(s,n).includes(19));assert.ok(voices(s,n).includes(20));
 assert.ok(!voices(s,n).some(id=>[102,103,104,105,106,107,108,109,112,113].includes(id)));
}); // settlement

test('warnings are edge-triggered and rejected operations have specific clips',()=>{
 const s=fresh(),n=C.developerCampaignEdit(s,{type:'credits',amount:-9500},true);
 assert.ok(voices(s,n).includes(50));assert.deepEqual(voices(n,n),[]);
 assert.equal(campaignErrorAnnouncement('Insufficient credits for construction.'),47);
 assert.equal(campaignErrorAnnouncement('Requirements unmet: hire 2 more general engineers.'),45);
 assert.equal(campaignErrorAnnouncement('Requirements unmet: complete prerequisite research.'),46);
 assert.equal(campaignErrorAnnouncement('Save changed in another tab'),null);
}); // errors and financial threshold

function player(){
 const played=[],notes=[],gains=[];
 const controls={enabled:{checked:true},volume:{value:'65'}};let blocked=false;
 const context={state:'running',destination:{ /* mock */ },createGain(){const gain={gain:{value:0},connect(){}};gains.push(gain);return gain;},createBufferSource(){return {connect(){},start(){played.push(this);},stop(){this.stopped=true;}};}};
 const voice=createComputerVoice({context:()=>context,controls,blocked:()=>blocked,onSpeaking:v=>notes.push(v),load:async(_,id)=>({duration:1,id})});
 return {voice,controls,played,notes,gains,block(next){blocked=next;}};
} // injected audio, no browser claims
test('computer voice serializes clips, does not autoplay, yields to pilot speech, and deduplicates pending events',async()=>{
 const {voice,played,notes,block}=player();
 const ready=voice.enqueue([21,21,27]);await idle();assert.equal(played.length,0);
 await voice.enqueue([74],{scope:'phase'}); // no activated context, no phase wait
 voice.activate();await idle();
 assert.equal(played[0].buffer.id,21);
 block(true);voice.interrupt();await idle();assert.equal(played[0].stopped,true);assert.equal(played.length,1);
 block(false);voice.pump();await idle();assert.equal(played[1].buffer.id,27);
 played[1].onended();await ready;assert.deepEqual(notes,[true,false,true,false]);
 voice.clear();
}); // priority and playback arbitration
test('mute/clear cancels pending asynchronous decode and releases phase waits',async()=>{
 const {voice,controls,played,gains}=player();voice.activate();
 const ready=voice.enqueue([74],{scope:'phase'});await idle();
 controls.volume.value='20';voice.settings();assert.equal(gains[0].gain.value,.2);
 controls.enabled.checked=false;voice.settings();await ready;assert.equal(played[0].stopped,true);
 controls.enabled.checked=true;voice.settings();
 const pending=voice.enqueue([73],{scope:'combat'});voice.clear('combat');await pending;await idle();assert.equal(played.length,1);
}); // mute and stale events
test('new computer enable and volume preferences restore and save independently',()=>{
 const controls=new Map(),disk=new Map([['tm.computer','off'],['tm.computer.volume','37']]);let applied=0;
 const get=id=>{
  if(!controls.has(id))controls.set(id,{checked:true,value:'65',options:[],addEventListener(type,fn){this[type]=fn;}});
  return controls.get(id);
 }; // fake native control
 bindAudioPreferences(get,()=>applied++,()=>({getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)}));
 assert.equal(get('computerEnabled').checked,false);assert.equal(get('computerVolume').value,'37');assert.equal(get('pilotEnabled').checked,true);
 get('computerEnabled').checked=true;get('computerEnabled').change();get('computerVolume').value='48';get('computerVolume').input();
 assert.equal(disk.get('tm.computer'),'on');assert.equal(disk.get('tm.computer.volume'),'48');assert.equal(applied,3);
}); // device-local controls
