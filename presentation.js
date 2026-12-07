// Presentation is separate from combat resolution and never changes game state.
export function phaseSummary(before,after,outcome,round,{fog=false}={}){
 const lines=[];
 for(const old of before.filter(u=>u.team==='friendly'&&u.hp>0)){
  const now=after.find(u=>u.id===old.id);
  if(!now)continue;
  if(now.hp<=0)lines.push(old.name+' destroyed.');
  else if(now.hp!==old.hp)lines.push(old.name+(now.hp<old.hp?' lost '+(old.hp-now.hp)+' Armor.':' restored '+(now.hp-old.hp)+' Armor.')+' '+now.hp+' of '+now.max+' remaining.'+(now.hp<=now.max*.25?' Armor critical.':''));
 } // friendly changes
 const kills=before.filter(u=>u.team==='enemy'&&u.hp>0&&after.find(v=>v.id===u.id)?.hp<=0);
 if(kills.length)lines.push(kills.map(u=>u.name).join(', ')+' eliminated.');
 if(!lines.length)lines.push(fog?'No friendly Armor changed.':'No friendly Armor lost or enemy units destroyed.');
 return 'Enemy phase complete. '+lines.join(' ')+' '+(outcome||'Round '+round+'. Awaiting command.');
} // phaseSummary
export function activationSummary(actions,units){
 const groups=new Map();
 for(const event of actions){
  if(!event.result?.ok||event.type!=='attack')continue;
  const actor=units.find(u=>u.id===event.actor),name=actor?.name??event.actor;
  const key=event.actor+(event.reaction?':reaction':'');
  const group=groups.get(key)??{name,reaction:event.reaction,shots:0,hits:0,criticals:0,damage:0};
  group.shots++;group.hits+=Number(!!event.result.hit);group.criticals+=Number(!!event.result.critical);group.damage+=event.result.damage??0;groups.set(key,group);
 } // attacks
 return [...groups.values()].map(g=>g.name+(g.reaction?' overwatch: ':' attacks: ')+g.hits+' of '+g.shots+' hits. '+(g.criticals?g.criticals+' critical hits. ':'')+g.damage+' Armor damage.');
} // activationSummary
export function cinematicEvents(actions,units){
 const result=[];
 for(const event of actions){
  if(!event.result?.ok)continue;
  if(event.type==='move')result.push({sound:'move',duration:160});
  if(event.type==='reload'||event.type==='aim'||event.type==='brace'||event.type==='evade'||event.type==='overwatch')continue;
  if(event.type==='attack'){
   const actor=units.find(u=>u.id===event.actor),weapon=actor?.equippedWeapons?.find(w=>w.id===event.weapon);
   result.push({sound:weapon?.kind??'gun',duration:250});
   result.push({sound:event.result.critical?'critical':event.result.hit||event.result.damage>0?'hit':'miss',duration:200});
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

export function sequentialEvents(actions,units){
 const events=[],pending=[];
 const find=id=>units.find(u=>u.id===id);
 const name=id=>find(id)?.name??id;
 const coord=p=>String.fromCharCode(65+p.y)+(p.x+1);
 const say=(text,key)=>events.push({text,key});
 const sound=(sound,duration)=>events.push({sound,duration});
 const mobility=u=>u?.items?.find(i=>i.slots.includes('mobility'))?.definitionId??'mobility-standard';
 function attack(e){
  const actor=find(e.actor),w=actor?.equippedWeapons?.find(w=>w.id===e.weapon),r=e.result;
  if(e.reaction){sound('reaction',450);say(name(e.actor)+'. Overwatch engaged.');} // reaction alert
  else say(name(e.actor)+' fires '+(w?.name?.split(' (')[0]??'weapon')+'.');
  if(r.indirect)say('Indirect fire.');
  sound(w?.definitionId??w?.kind??'gun',750);
  if(r.critical){sound('critical',450);say('Critical hit.');} // critical cue
  if(!r.hit){sound('miss',500);say('Miss.');} // missed intended target
  if(w?.blastRadius&&r.impact){sound('explosion',650);} // explosive impact
  const victims=e.after.filter(v=>{const b=e.before.find(x=>x.id===v.id);return b&&(b.hp>v.hp||(b.shield??0)>(v.shield??0));}); // actual damage only
  for(const v of victims){
   const b=e.before.find(x=>x.id===v.id),u=find(v.id),damage=b.hp-v.hp,absorbed=Math.max(0,(b.shield??0)-(v.shield??0));
   const ratio=damage/(u?.max??Math.max(1,b.hp));
   const severity=v.hp===0?'destroyed':ratio>=.5?'severe':ratio>=.25?'heavy':ratio>=.1?'moderate':damage?'minor':'shield';
   sound('impact-'+severity,650);
   say(name(v.id)+'. '+(damage?(severity==='destroyed'?'Destroyed. ':severity+' damage. ')+damage+' Armor lost. ':'')+(absorbed?absorbed+' absorbed by shield. ':'')+(v.hp>0&&v.hp<=(u?.max??b.hp)*.25?'Armor critical.':''));
  } // victims
  if(r.hit&&!victims.length)say('Hit. No Armor damage.');
 } // attack
 for(const e of actions){
  if(!e.result?.ok)continue;
  if(e.reaction){pending.push(e);continue;} // nested reaction precedes enclosing movement record
  if(e.type==='move'){
   const path=e.result.path??[],reactions=pending.filter(v=>v.target?.id===e.actor),played=new Set();
   for(const v of pending.filter(v=>v.target?.id!==e.actor))attack(v);
   pending.length=0;
   say(name(e.actor)+' moving.');
   for(const step of path){
    sound(mobility(find(e.actor)),440);
    for(const v of reactions.filter(v=>v.target.x===step.x&&v.target.y===step.y)){attack(v);played.add(v);} // interruption at actual trigger square
   } // movement path
   for(const v of reactions.filter(v=>!played.has(v)))attack(v);
   const end=e.after.find(v=>v.id===e.actor);
   if(end)say(name(e.actor)+(end.hp>0?' moves to ':' destroyed at ')+coord(end)+'.');
   continue;
  } // movement
  for(const v of pending.splice(0))attack(v);
  if(e.type==='attack')attack(e);
  else if(['aim','brace','evade','reload','overwatch','utility'].includes(e.type)){
   sound(e.type,450);
   const w=find(e.actor)?.equippedWeapons?.find(w=>w.id===e.weapon);
   if(e.type==='brace'||e.type==='evade'){say(e.result.message);continue;} // announce stance and its strength
   say(name(e.actor)+(e.type==='aim'?' aims.':e.type==='reload'?' reloads '+(w?.name?.split(' (')[0]??'weapon')+'.':e.type==='overwatch'?' sets overwatch.': ' uses '+(e.result.effect??'utility')+'. '+(e.result.amount??0)+'.'));
  } // tactical actions
 } // events
 for(const v of pending)attack(v);
 return events;
} // sequentialEvents

// Standalone modifier presses are not gameplay commands or presentation skips.
export function isModifierKey(key){return ['Control','Shift','Alt','Meta','AltGraph','CapsLock','NumLock','ScrollLock','Insert'].includes(key);} // isModifierKey
