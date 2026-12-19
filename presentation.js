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
const energyWeapons=new Set(['laser','pulse-laser','heavy-laser','plasma-cannon','plasma-sword','plasma-greatsword']);
export function cueGain(cue,attack){
 if(cue!=='blast-impact'&&cue!=='artillery-impact')return 1;
 return .6**(attack?.blastDistance??0);
} // cueGain
export function attackSounds(weapon,{hit,critical,destroyed,damage,impact=true,blastDistance}){
 if(blastDistance!==undefined||weapon==='artillery'){
  const cues=weapon?[weapon]:[];
  if(weapon==='artillery')cues.push('artillery-incoming');
  if(!impact||blastDistance===null)return cues;
  cues.push(weapon==='artillery'?'artillery-impact':'blast-impact');
  if(impact&&(damage===undefined?hit:damage>0))cues.push('hit');
  if(hit&&critical)cues.push('critical');
  if(destroyed)cues.push('explosion');
  return cues;
 } // explosive attack
 return [weapon,hit?(energyWeapons.has(weapon)?'impact-energy':'hit'):null,hit&&critical?'critical':null,destroyed?'explosion':null].filter(Boolean); // ordered cues
} // attackSounds

export function compactEvents(observations){
 const events=[];
 let acting=null;
 const verbs={aim:'Aims.',brace:'Braces.',evade:'Evades.',reload:'Reloads.',overwatch:'Sets overwatch.'}; // short action speech
 for(const [index,event] of observations.entries()){
  const {message,sound,actor,type,attack,effect,text}=event;
  if(actor&&actor!==acting)events.push({text:actor+'.'}); // identify the acting mech once
  if(actor||type==='attack')acting=actor;
  const sounds=attack?attackSounds(sound,attack):sound?[sound]:[];
  for(const cue of sounds)events.push({sound:cue,gain:cueGain(cue,attack),duration:cue==='explosion'?450:attack&&cue===sound?550:220}); // paced effects
  if(event.radioAction&&sounds.length)events.at(-1).radioAction=event.radioAction;
  const next=observations[index+1];
  if(type==='move'&&next?.type==='move'&&next.actor===actor)continue; // speak only the final square of a continuous move
  events.push({text:text??verbs[type]??(type==='utility'?'Uses '+(effect??'utility')+'.':message)});
  if(event.radioAction&&!sounds.length)events.at(-1).radioAction=event.radioAction;
 } // observations
 return events;
} // compactEvents

export function cinematicEvents(actions,units){
 return sequentialEvents(actions,units).filter(event=>event.sound);
} // cinematicEvents

export function createPresenter({play,speak,cancelSpeech,transmit,cueSeconds=()=>0,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}){
 let generation=0;
 function stop(){generation++;cancelSpeech();} // cancellation
 async function run(events,{speed=1}={}){
  stop();const token=generation;
  for(const event of events){
   if(token!==generation)return false;
   if(event.sound)play(event.sound,0,event.gain);
   if(event.text)await speak(event.text,event.key);
   else if(event.sound||!event.radioAction)await wait(1000*cueSeconds(event.sound)||(event.duration??200)/speed);
   if(token===generation&&event.radioAction&&transmit)await transmit(event.radioAction);
  } // events
  return token===generation;
 } // run
 return {run,stop}; // presenter
} // createPresenter

export function sequentialEvents(actions,units){
 const observations=[],pending=[];
 const find=id=>units.find(unit=>unit.id===id);
 function add(event,step){
  const actor=find(event.actor),name=actor?.name??event.actor,result=event.result;
  if(event.type==='attack'){
   const weapon=event.weapon==='body-slam'?{definitionId:'body-slam',melee:true}:actor?.equippedWeapons?.find(item=>item.id===event.weapon);
   const damaged=event.after.filter(unit=>event.before.some(before=>before.id===unit.id&&before.hp>unit.hp));
   const damage=damaged.map(unit=>(find(unit.id)?.name??unit.id)+(unit.hp<=0?' destroyed.':' loses '+(event.before.find(before=>before.id===unit.id).hp-unit.hp)+' Armor.')).join(' ');
   const attack={blastDistance:result.blastDistance,impact:!!result.impact,damage:result.damage,hit:result.hit,critical:result.critical,destroyed:damaged.some(unit=>unit.hp<=0)}; // outcome cues
   observations.push({radioAction:event.actionNumber?event:null,actor:name,type:'attack',sound:weapon?.definitionId??(result.blastDistance!==undefined?weapon?.id:undefined)??weapon?.kind??'gun',attack,text:(event.reaction?'Overwatch. ':(weapon?.melee?'Uses ':'Fires ')+(weapon?.name??'weapon').split(' (')[0]+'.'+(result.aimText??'')+' ')+(attack.critical?'Critical. ':'')+(damage||(attack.hit?'Hit.':'Miss.'))});
  }else if(event.type==='move'){
   observations.push({actor:name,type:'move',sound:actor?.items?.find(item=>item.slots?.includes('mobility'))?.definitionId??'move',text:'Moves to '+String.fromCharCode(65+step.y)+(step.x+1)+'.'});
  }else{
   observations.push({actor:name,type:event.type,effect:result.effect,sound:result.effect==='repair'?'repair':event.type,message:result.message});
  } // action observation
 } // add
 for(const event of actions){
  if(!event.result?.ok)continue;
  if(event.reaction){pending.push(event);continue;} // engine observes reactions before the enclosing move
  if(event.type==='move'){
   for(const step of event.result.path??[]){
    add(event,step);
    for(let index=0;index<pending.length;){
     const reaction=pending[index];
     if(reaction.target?.id===event.actor&&reaction.target.x===step.x&&reaction.target.y===step.y)add(pending.splice(index,1)[0]);
     else index++;
    } // reactions on this step
   } // movement steps
  } // move
  for(const reaction of pending.splice(0))add(reaction);
  if(event.type!=='move')add(event);
 } // successful actions
 for(const reaction of pending)add(reaction);
 return compactEvents(observations);
} // sequentialEvents

// Standalone modifier presses are not gameplay commands or presentation skips.
export function isModifierKey(key){return ['Control','Shift','Alt','Meta','AltGraph','CapsLock','NumLock','ScrollLock','Insert'].includes(key);} // isModifierKey
