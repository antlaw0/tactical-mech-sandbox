// One streaming player, changing tracks only when the screen's music changes.
// Extend the registry with garage, briefing or additional combat track paths.
export const tracks=Object.freeze({
 title:'music/anthem-of-tomorrow.mp3',
 menu:'music/menu.mp3',
 combat:'music/steel-front-1.mp3'
} /* screen music registry */);
export function createMusic({media,registry=tracks,random=Math.random} /* dependencies */){
 let screen='',selection='',current='',enabled=true,level=.18,ducking=true,hidden=false,activated=false;
 let context,gain,pending=null,generation=0;
 const duckReasons=new Set();
 media.loop=true;media.preload='none';
 function volume(){
  const value=level*(ducking&&duckReasons.size?.3:1);
  if(gain){
   gain.gain.cancelScheduledValues(context.currentTime);
   gain.gain.setTargetAtTime(value,context.currentTime,.06);
  }else media.volume=value; // fallback if Web Audio is unavailable
 } // volume
 function pause(){
  generation++;pending=null;media.pause();
 } // pause
 function sync(){
  if(!activated||hidden||!enabled||!level){pause();return;} // muted or inactive
  const path=selection||(selection=choose(registry.menu));
  if(current!==path){
   pause();current=path;media.src=new URL(path,import.meta.url).href;
  } // change music, never overlap or reset the same track
  volume();
  if(!media.paused||pending)return;
  const token=generation;
  try{
   pending=Promise.resolve(media.play()).catch(()=>{} /* autoplay or unavailable asset */).finally(()=>{
    if(token===generation)pending=null;
   } /* release for next trusted activation */);
  }catch{ /* retry on next activation */ } // playback unavailable
 } // sync
 function activate(ctx){
  activated=true;
  if(ctx&&!gain){
   try{
    const node=ctx.createMediaElementSource(media);
    gain=ctx.createGain();context=ctx;node.connect(gain);gain.connect(ctx.destination);
    media.volume=1;
   }catch{ /* browser without media-element routing */ } // fallback
  } // connect once, with separate gain (including iOS)
  sync();
 } // activate
 function choose(entry){
  return Array.isArray(entry)?entry[Math.floor(random()*entry.length)]:entry;
 } // choose
 function setScreen(next){
  // Pick one track per scene entry; global menu fallback never restarts on menu-to-garage navigation.
  const previous=registry[screen]??registry.menu,entry=registry[next]??registry.menu;
  if(!selection||previous!==entry)selection=choose(entry);
  screen=next;sync();
 } // setScreen
 function settings(on,vol,duck){
  enabled=on;level=Math.min(1,Math.max(0,vol));ducking=duck;volume();sync();
 } // settings
 function setHidden(next){hidden=next;sync();} // setHidden
 function duck(reason,active){
  if(active)duckReasons.add(reason);else duckReasons.delete(reason);
  volume();
 } // duck
 return {activate,setScreen,settings,setHidden,duck} /* music interface */;
} // createMusic
