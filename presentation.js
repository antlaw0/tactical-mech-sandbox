// Presentation is separate from combat resolution and never changes game state.
export function phaseSummary(before,after,outcome,round){
 const lines=[];
 for(const old of before.filter(u=>u.team==='friendly'&&u.hp>0)){
  const now=after.find(u=>u.id===old.id);
  if(!now)continue;
  if(now.hp<=0)lines.push(old.name+' destroyed.');
  else if(now.hp!==old.hp)lines.push(old.name+(now.hp<old.hp?' lost '+(old.hp-now.hp)+' Armor.':' restored '+(now.hp-old.hp)+' Armor.')+' '+now.hp+' of '+now.max+' remaining.'+(now.hp<=now.max*.25?' Armor critical.':''));
 } // friendly changes
 const kills=before.filter(u=>u.team==='enemy'&&u.hp>0&&after.find(v=>v.id===u.id)?.hp<=0);
 if(kills.length)lines.push(kills.map(u=>u.name).join(', ')+' eliminated.');
 if(!lines.length)lines.push('No friendly Armor lost or enemy units destroyed.');
 return 'Enemy phase complete. '+lines.join(' ')+' '+(outcome||'Round '+round+'. Awaiting command.');
} // phaseSummary
export function activationSummary(actions,units){
 const groups=new Map();
 for(const event of actions){
  if(!event.result?.ok||event.type!=='attack')continue;
  const actor=units.find(u=>u.id===event.actor),name=actor?.name??event.actor;
  const key=event.actor+(event.reaction?':reaction':'');
  const group=groups.get(key)??{name,reaction:event.reaction,shots:0,hits:0,damage:0};
  group.shots++;group.hits+=Number(!!event.result.hit);group.damage+=event.result.damage??0;groups.set(key,group);
 } // attacks
 return [...groups.values()].map(g=>g.name+(g.reaction?' overwatch: ':' attacks: ')+g.hits+' of '+g.shots+' hits. '+g.damage+' Armor damage.');
} // activationSummary
export function cinematicEvents(actions,units){
 const result=[];
 for(const event of actions){
  if(!event.result?.ok)continue;
  if(event.type==='move')result.push({sound:'move',duration:160});
  if(event.type==='reload'||event.type==='aim'||event.type==='brace'||event.type==='overwatch')continue;
  if(event.type==='attack'){
   const actor=units.find(u=>u.id===event.actor),weapon=actor?.equippedWeapons?.find(w=>w.id===event.weapon);
   result.push({sound:weapon?.kind??'gun',duration:250});
   result.push({sound:event.result.hit||event.result.damage>0?'hit':'miss',duration:200});
  } // attack
 } // actions
 // Cap the montage so large squads do not create an extended listening obligation.
 return result.length<=18?result:[...result.slice(0,9),...result.slice(-9)];
} // cinematicEvents
export function createPresenter({play,speak,cancelSpeech,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}){
 let generation=0;
 function stop(){generation++;cancelSpeech();} // cancellation
 async function run(events,{speed=1}={}){
  stop();const token=generation;
  for(const event of events){
   if(token!==generation)return false;
   if(event.sound)play(event.sound);
   if(event.text)await speak(event.text,event.key);
   else await wait((event.duration??200)/speed);
  } // events
  return token===generation;
 } // run
 return {run,stop}; // presenter
} // createPresenter
