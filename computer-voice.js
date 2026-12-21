// Separate prerecorded computer voice. Never changes game state, pilot choices or live regions.
const manifestPath='computer/index3814.json';
export function createClipLoader(fetcher=fetch){
 const packs=new Map();
 let index;
 async function read(path){
  const res=await fetcher(new URL(path,import.meta.url),{signal:AbortSignal.timeout(5000)} /* bounded request */);
  if(!res.ok)throw Error('Computer audio unavailable');
  return res;
 } // read
 return async (ctx,id)=>{
  index??=await (await read(manifestPath)).json();
  const entry=index[id];
  if(!entry)throw Error('Unknown computer announcement');
  const [path,offset,size]=entry;
  let pack=packs.get(path);
  if(!pack){
   pack=await (await read(path)).arrayBuffer();
   if(packs.size>=5)packs.delete(packs.keys().next().value);
   packs.set(path,pack);
  } // cache encoded packs, not decoded entire library
  if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(size)||offset<0||size<=0||offset+size>pack.byteLength)throw Error('Invalid computer audio index');
  return ctx.decodeAudioData(pack.slice(offset,offset+size));
 }; // load individual clip
} // createClipLoader

export function createComputerVoice({context,controls,blocked=()=>false,onSpeaking=()=>{},load=createClipLoader(),now=()=>Date.now()} /* injected adapters */){
 const queue=[];
 let current=null,timer=null,activated=false;
 const enabled=()=>controls.enabled.checked&&Number(controls.volume.value)>0;
 const maxQueue=16;
 function complete(job){
  if(current===job){
   current=null;clearTimeout(job.watchdog);
   if(job.node){
    job.node.onended=null;
    try{job.node.stop();}catch{/* already ended */} // release
    onSpeaking(false);
   } // active source
  } // active job
  job.resolve();
 } // complete
 function clear(scope){
  for(let i=queue.length-1;i>=0;i--)if(!scope||queue[i].scope===scope)complete(queue.splice(i,1)[0]);
  if(current&&(!scope||current.scope===scope))complete(current);
  clearTimeout(timer);timer=null;
  pump();
 } // clear old or muted scope
 function interrupt(){
  if(current?.node)complete(current);
  pump();
 } // pilot/assistant takes precedence over actual computer playback
 function retry(){
  if(timer===null)timer=setTimeout(()=>{timer=null;pump();},100);
 } // bounded busy polling; no gameplay dependency
 function pump(){
  if(!activated||current||!queue.length)return;
  if(!enabled()){clear();return;} // mute immediately
  for(let i=queue.length-1;i>=0;i--)if(now()>queue[i].expires)complete(queue.splice(i,1)[0]);
  if(!queue.length)return;
  const ctx=context();
  let index=-1;
  for(let i=0;i<queue.length;i++)if(!blocked(queue[i].scope)&&(index<0||queue[i].priority>queue[index].priority))index=i; // highest eligible priority, FIFO within ties
  if(ctx?.state!=='running'||index<0){retry();return;} // wait for radio/assistant/activation
  const job=queue.splice(index,1)[0];
  current=job;
  void (async()=>{
   try{
    const buffer=await load(ctx,job.id);
    if(current!==job)return; // stale async load
    if(!enabled()||now()>job.expires){complete(job);return;} // muted or expired
    if(blocked(job.scope)||ctx.state!=='running'){
     current=null;queue.unshift(job);retry();return;
    } // recheck after asynchronous fetch/decode
    const node=ctx.createBufferSource(),gain=ctx.createGain();
    job.node=node;job.gain=gain;node.buffer=buffer;gain.gain.value=Number(controls.volume.value)/100;
    node.connect(gain);gain.connect(ctx.destination);
    node.onended=()=>{if(current===job){complete(job);pump();}}; // serialized playback
    job.watchdog=setTimeout(()=>{if(current===job){complete(job);pump();}},buffer.duration*1000+2000);
    onSpeaking(true);node.start();
   }catch{
    if(current===job)complete(job);
   }finally{if(!current&&!timer)pump();} // no gameplay failure on missing clip
  })();
 } // pump
 function enqueue(ids,{scope='campaign',priority=1} /* playback context */={}){
  if(!enabled()||(scope==='phase'&&(!activated||context()?.state!=='running')))return Promise.resolve();
  const jobs=[]; // a phase must never wait for unactivated audio
  for(const id of new Set(ids)){
   if(!Number.isInteger(id)||id<1||id>128)continue;
   if(current?.id===id&&current.scope===scope||queue.some(j=>j.id===id&&j.scope===scope))continue;
   const rank=id===50?3:[5,6,7,28,32,35,49,72,74].includes(id)?Math.max(2,priority):priority;
   if(queue.length>=maxQueue){
    const discard=queue.findIndex(j=>j.priority<rank);
    if(discard<0)continue;
    complete(queue.splice(discard,1)[0]);
   } // bounded backlog
   jobs.push(new Promise(resolve=>{
    queue.push({id,scope,priority:rank,expires:activated?now()+(scope==='campaign'?30000:scope==='phase'?4000:10000):Infinity,resolve}); // no autoplay timers before trusted gesture
   })); // job
  } // deduplicate within batch and pending queue
  pump();
  return Promise.all(jobs);
 } // enqueue
 function activate(){
  if(!activated){
   activated=true;
   for(const job of queue)job.expires=now()+30000; // startup greeting expiry begins at activation
  } // first trusted audio activation
  pump();
 } // activate
 function settings(){
  if(!enabled())clear();
  else if(current?.gain)current.gain.gain.value=Number(controls.volume.value)/100;
 } // live device controls
 return {enqueue,activate,settings,clear,interrupt,pump,enabled}; // presentation only
} // createComputerVoice
