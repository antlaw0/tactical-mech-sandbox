// Browser recognition is an optional input adapter. It never resolves or executes combat itself.
export const wakePhrase='Tactical command';
export function extractVoiceOrder(transcript,mode){
 const text=String(transcript??'').trim();
 if(mode==='passive'){
  const match=text.match(/^tactical[\s-]+command[\s,:.!?-]+(.+)$/i);
  return match?.[1].trim()||null;
 } // only an explicit prefix authorizes passive orders
 return text||null;
} // extractVoiceOrder

export function createVoiceController({Recognition,onOrder,onState,permitted=()=>true,blocked=()=>false,schedule=setTimeout,cancel=clearTimeout} /* injectable browser and clock */){
 let desired=null,session=null,timer=null,processing=false,generation=0;
 const supported=typeof Recognition==='function';
 function state(status,listening=false){
  onState({supported,armed:!!desired||!!session?.flushing,listening,status} /* visible and accessible state */);
 } // state
 function cancelTimer(){if(timer!==null){cancel(timer);timer=null;} /* clear pending restart or flush */} // cancelTimer
 function retire(){
  const old=session;session=null;
  if(old){try{old.recognition.abort();}catch{/* already ended */}} // invalidate callbacks before abort
 } // retire
 function stop(message='Voice listening off.'){
  generation++;desired=null;cancelTimer();retire();state(message);
 } // stop immediately, discarding unfinished speech
 function later(){
  cancelTimer();
  if(desired&&!processing&&!blocked()&&permitted())timer=schedule(()=>{timer=null;begin();},400); // avoid tight restart loops
 } // later
 function refresh(){
  if(!permitted()){if(desired||session||timer!==null)stop();return;} // lifecycle gate
  if(processing)return;
  if(!desired)return;
  if(blocked()){
   cancelTimer();retire();state('Voice armed; paused during game speech or confirmation.');
  }else if(!session&&timer===null)later();
 } // suspend without listening through game speech
 function begin(){
  if(!desired||processing||session)return;
  if(!permitted()){stop();return;}
  if(blocked()){state('Voice armed; paused during game speech or confirmation.');return;}
  let recognition;
  try{recognition=new Recognition();}catch{stop('Voice recognition could not start. Use the typed console.');return;}
  const current={recognition,mode:desired,flushing:false,handled:false} /* one recognizer generation */;
  session=current;
  recognition.lang='en-US';recognition.continuous=true;recognition.interimResults=false;recognition.maxAlternatives=1;
  recognition.onstart=()=>{
   if(session!==current)return;
   if(current.flushing){try{recognition.stop();}catch{stop();} /* finish early release */return;}
   state(current.mode==='passive'?'Listening for the wake phrase.':'Listening for an order.',true);
  }; // actual browser start
  recognition.onresult=event=>{
   if(session!==current||current.handled||!permitted()||blocked()||processing)return;
   for(let i=event.resultIndex??0;i<event.results.length;i++){
    const result=event.results[i];
    if(!result.isFinal)continue;
    const order=extractVoiceOrder(result[0]?.transcript,current.mode);
    if(!order)continue; // ambient speech and interim hypotheses do not execute
    current.handled=true;
    if(current.mode==='hold')desired=null; // one order per held key
    const token=generation;cancelTimer();retire();processing=true;state('Processing spoken order.');
    Promise.resolve().then(()=>token===generation&&permitted()&&!blocked()?onOrder(order):undefined).catch(()=>state('Voice order failed. Use the typed console.')).finally(()=>{
     processing=false;
     if(desired&&permitted()){state('Voice armed; waiting to listen.');refresh();}
     else state('Voice listening off.');
    }); // await the shared dispatcher and any confirmation, not raw speech
    break;
   } // final results only
  }; // onresult
  recognition.onerror=event=>{
   if(session!==current)return;
   if(event.error==='no-speech'){cancelTimer();retire();if(desired)later();else state('Voice listening off.');return;}
   const reason=event.error==='not-allowed'||event.error==='service-not-allowed'?'Microphone or recognition permission denied.':event.error==='audio-capture'?'No microphone available.':event.error==='network'?'Speech recognition service unavailable.':'Speech recognition stopped ('+(event.error||'unknown error')+').';
   stop(reason+' Use typed orders or try Voice again.');
  }; // fatal errors require a new explicit activation
  recognition.onend=()=>{
   if(session!==current)return;
   session=null;cancelTimer();
   if(desired&&permitted()){state('Voice armed; reconnecting.');refresh();}
   else state('Voice listening off.');
  }; // browsers may end continuous sessions
  try{state('Starting voice recognition.');recognition.start();}catch{stop('Voice recognition could not start. Check microphone permissions.');}
 } // begin
 function start(mode){
  if(!supported){state('Voice recognition unavailable in this browser. Use typed orders or system dictation.');return false;}
  if(!permitted()||!['hold','toggle','passive'].includes(mode))return false;
  if(desired||session)stop();
  desired=mode;
  if(processing||blocked())state('Voice armed; paused during game speech or confirmation.');
  else begin(); // user gesture initiates microphone permission
  return true;
 } // start
 function release(){
  if(desired!=='hold')return;
  desired=null;cancelTimer();
  if(!session){state('Voice listening off.');return;}
  const current=session;current.flushing=true;state('Finishing voice order.');
  try{current.recognition.stop();}catch{stop();return;} // return final captured speech, not new audio
  if(session===current)timer=schedule(()=>stop(),4000); // no stuck microphone if a browser omits end
 } // release held key
 state(supported?'Voice listening off.':'Voice recognition unavailable in this browser. Use typed orders or system dictation.');
 return {supported,start,stop,release,refresh,isArmed:()=>!!desired||!!session?.flushing} /* input lifecycle */;
} // createVoiceController
