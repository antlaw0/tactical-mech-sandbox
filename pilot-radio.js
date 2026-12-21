// Radio decisions use presentation randomness only. Never consume combat rolls.
export const movementChance=steps=>Math.min(1,Math.max(0,steps)/10);
export function assignPilots(units){
 const pool=['atlas','viper','bravo','charlie','echo','delta'];
 const roster=new Map(),friends=units.filter(u=>u.team==='friendly');
 for(const u of friends){
  if(['atlas','viper','bravo','charlie','echo','delta'].includes(u.voiceProfile)){
   roster.set(u.id,u.voiceProfile);
   const index=pool.indexOf(u.voiceProfile);if(index>=0)pool.splice(index,1);
   continue;
  } // explicit persistent campaign voice (reuse allowed)
  const i=pool.findIndex(p=>u.name.toLowerCase().split(' ')[0]===p);
  if(i>=0)roster.set(u.id,pool.splice(i,1)[0]);
 } // matching callsigns
 for(const u of friends)if(!roster.has(u.id)){
  roster.set(u.id,pool.length?pool.splice(Math.floor(Math.random()*pool.length),1)[0]:'atlas');
 } // remaining pilots stay assigned until restart
 return roster;
} // assignPilots

function combatCallout(g,event){
 const r=event.result,id=event.actor,unit=k=>g.units.find(u=>u.id===k);
 const friendly=k=>unit(k)?.team==='friendly';
 const before=k=>event.before.find(u=>u.id===k);
 const after=k=>event.after.find(u=>u.id===k);
 const say=(speaker,priority,chance,lines)=>({speaker,priority,chance,lines:lines.split('|')} /* candidate */);
 if(!r?.ok)return;
 if(event.type==='select'&&friendly(id))return say(id,0,.24,'Standing_by|Ready|Awaiting_orders|Go_ahead_Commander|Reading_you|What_s_the_plan');
 if(event.type==='intel'&&friendly(id)){
  if(event.count>1)return say(id,3,.7,'Multiple_contacts');
  if(event.count)return say(id,3,.56,event.radar?'New_contact_on_radar|Contact|I_ve_got_movement':'Contact|Hostile_spotted');
  return say(id,2,.24,'Lost_visual');
 } // only from public contact messages
 if(event.type==='attack'){
  const hurt=event.after.filter(u=>before(u.id)?.hp>u.hp);
  const allies=hurt.filter(u=>friendly(u.id));
  const lost=allies.find(u=>u.hp<=0&&before(u.id).hp>0);
  if(lost){
   const survivors=g.units.filter(u=>friendly(u.id)&&u.hp>0);
   if(survivors.length&&Math.random()<.42){
    const witness=survivors[Math.floor(Math.random()*survivors.length)];
    return say(witness.id,7,1,'Friendly_down|Friendly_mech_down|Damn_it_We_lost_a_mech|One_of_ours_is_offline|They_re_gone|We_lost_a_rig|We_lost_one|We_re_down_one_mech|We_ve_lost_contact');
   } // one surviving squadmate
   const final=say(lost.id,7,1,'Catastrophic_failure|Damn_it_I_m_out|I_m_going_down|I_m_hit_I_m|I_ve_lost_control|Lost_my_mech_I_m_out|Mayday_Mayday|Systems_failing|Sorry_I_m_out|That_s_my_rig_gone');
   if(survivors.length)final.lines.push('Carry_on_without_me','Give_em_hell_for_me','Lost_the_link_You_re_up','They_scrapped_my_ride_Finish_it');
   final.lastTransmission=true;
   return final;
  } // fatal hit outranks other damage
  const injured=allies.filter(u=>u.hp>0).sort((a,b)=>a.hp/unit(a.id).max-b.hp/unit(b.id).max)[0];
  if(friendly(id)&&allies.some(u=>u.id!==id))return say(id,5,1,'We_clipped_a_friendly|Friendly_hit_Check_fire');
  if(injured){
   const k=injured.id,max=unit(k).max,old=before(k).hp;
   if(injured.hp<=max*.25&&old>max*.25)return say(k,5,1,'Armor_critical|Barely_holding_together_here');
   if(r.critical&&r.hit&&event.target?.id===k)return say(k,5,1,'Critical_hit_on_my_rig|They_hit_me_hard');
   if(old-injured.hp>=max*.25)return say(k,4,.75,'Heavy_damage_Still_online|Taking_heavy_fire|They_hit_me_hard');
   if(event.reaction)return say(k,4,.74,'Caught_in_their_overwatch|They_had_that_lane_covered');
   if(old-injured.hp<=max*.1)return say(k,1,.12,'Just_a_scratch|Light_damage_Still_good|Took_a_glancing_hit');
   return say(k,2,.18,'Taking_heavy_fire|They_re_firing_on_me');
  } // friendly hit
  if(!friendly(id)){
   const target=event.target?.id;
   if(!allies.length&&friendly(target)&&!r.hit){
    if(r.activeEvasion>0&&r.roll>=r.chance&&r.roll<Math.min(.95,r.chance+r.activeEvasion))return say(target,2,.4,'Dodged_it|They_missed|Too_slow|That_was_too_close');
    return say(target,1,.09,'That_was_close');
   } // surviving near miss
   return;
  } // no hostile voices
  const confirmed=hurt.filter(u=>!friendly(u.id)&&(!g.fog||r.confirmedHits?.includes(u.id)));
  if(confirmed.some(u=>u.hp<=0)){
   if(!g.units.some(u=>u.team==='enemy'&&u.hp>0))return say(id,6,1,'Last_hostile_down|That_s_the_last_of_em');
   return say(id,6,1,'Target_destroyed|Scratch_one|One_down|That_one_s_scrap');
  } // avoid disclosing hidden results
  if(r.critical&&r.hit&&confirmed.some(u=>u.id===event.target?.id))return say(id,5,1,'Critical_hit|Hit_em_hard');
  if(confirmed.some(u=>u.id!==event.target?.id))return say(id,4,.5,'Splash_damage_confirmed|Caught_em_in_the_blast');
  if(r.hit&&confirmed.length)return say(id,4,.5,'Hit_confirmed|Solid_hit|On_target');
  const damagedObjects=(event.afterObjects??[]).filter(o=>o.hp<(event.beforeObjects??[]).find(b=>b.id===o.id)?.hp);
  if(damagedObjects.some(o=>o.hp<=0))return say(id,6,1,'Target_destroyed'); // confirmed public stationary object
  if(damagedObjects.length)return say(id,4,.5,'Hit_confirmed|Solid_hit|On_target'); // confirmed object damage
  if(!r.hit&&(g.fog?r.confirmedMiss:!hurt.length))return say(id,4,.6,'Missed|Off_target|No_joy');
  const old=before(id),now=after(id),w=event.weapon;
  if(old?.magazines?.[w]>0&&now?.magazines?.[w]===0)return say(id,3,.68,'Mag_empty|That_one_s_dry');
  if(old?.energy>unit(id).maxEnergy*.2&&now.energy<=unit(id).maxEnergy*.2)return say(id,3,.65,'Power_running_low|Low_on_energy');
  return;
 } // attack
 if(!friendly(id))return;
 switch(event.type){
  case 'move':return say(id,1,movementChance(r.path?.length??0),'Moving|Copy_that|Heading_there|Moving_out|On_my_way|Repositioning|Understood');
  case 'reload':return say(id,2,.42,'Reloading|Changing_mags|Swapping_mags');
  case 'overwatch':return say(id,2,.52,'On_overwatch|Covering_this_sector|I_ve_got_this_lane');
  case 'brace':return say(id,1,.24,'Bracing|Digging_in');
  case 'evade':return say(id,1,.28,'Going_evasive|Evasive_maneuvers');
  case 'aim':if(after(id).aim===1)return say(id,1,.22,'Taking_aim|Steady|Lining_up_the_shot');break;
  case 'utility':
   if(r.effect==='recharge')return say(event.target?.id??id,2,.36,'Power_restored|Power_s_back');
   break;
 } // action
} // combatCallout

const confirmations='Roger_that|Affirmative|Acknowledged|Order_confirmed|Will_do_Commander|On_it';
const generalClarify='Need_clarification_Commander|Request_clarification|Can_you_be_more_specific|Please_clarify_that_order';
const responses=Object.freeze({
 confirmed:confirmations,
 'weapon-choice':'Which_weapon|Specify_weapon_Commander|More_than_one_weapon_matches_that_designation|'+generalClarify,
 'mount-choice':'Which_mount|More_than_one_weapon_matches_that_designation|'+generalClarify,
 'weapon-needed':'Which_weapon|Specify_weapon_Commander|'+generalClarify,
 'target-choice':'Which_target|Specify_target|'+generalClarify,
 destination:'Where_do_you_want_me|Specify_destination|'+generalClarify,
 clarify:generalClarify,
 incomplete:'I_need_the_rest_of_that_order|Say_again_Commander|'+generalClarify,
 unrecognized:'I_didn_t_understand_that_order|Say_again_Commander|Repeat_your_last_order|Didn_t_catch_that',
 'target-unavailable':'Target_unavailable',
 'weapon-unavailable':'Weapon_unavailable',
 range:'Target_out_of_range',
 sight:'No_clear_shot',
 ap:'Insufficient_action_points',
 mp:'Not_enough_movement_points',
 route:'No_viable_route|Unable_to_move_to_that_position',
 unloaded:'Weapon_not_loaded',
 overwatch:'Cannot_use_that_weapon_for_overwatch',
 stance:'Already_in_that_stance',
 energy:'Insufficient_power',
 rejected:'Negative|Unable_to_comply|Can_t_execute_that_order|That_action_is_unavailable',
 canceled:'Order_canceled|Disregarding_previous_order'
} /* stock responses, not engine rules */);
export function rejectionReason(reasons=[]){
 const message=reasons.join('. ');
 // Match only rejection reasons already exposed in public telemetry, never hidden combat state.
 if(/Requires \d+ (?:action points|AP)\b/i.test(message))return 'ap';
 if(/Requires \d+ movement points/i.test(message))return 'mp';
 if(/Out of range|Too close|Requires an adjacent enemy/i.test(message))return 'range';
 if(/Line of sight blocked/i.test(message))return 'sight';
 if(/loaded .*ammo|Insufficient loaded ammunition/i.test(message))return 'unloaded';
 if(/Melee cannot use overwatch/i.test(message))return 'overwatch';
 if(/Already (?:braced|evading|on overwatch|fully aimed)/i.test(message))return 'stance';
 if(/(?:Requires \d+|Insufficient) Energy/i.test(message))return 'energy';
 if(/Weapon not equipped|Weapon cannot be reloaded|weapon unavailable/i.test(message))return 'weapon-unavailable';
 if(/Destination unreachable|No legal path/i.test(message))return 'route';
 if(/Combatant unavailable|Invalid utility target|Requires a detected hostile contact/i.test(message))return 'target-unavailable';
 return 'rejected';
} // rejectionReason
export function callout(g,event){
 const direct=(lines,trigger)=>({speaker:event.actor,priority:4,chance:1,lines:lines.split('|'),trigger} /* explicit command reply */);
 const friendly=g.units.some(u=>u.id===event.actor&&u.team==='friendly'&&u.hp>0);
 if(event.type==='command-feedback'){
  if(!friendly)return;
  const reason=event.feedback,lines=responses[reason];
  if(!lines)return; // no guessed speaker or reason
  const trigger=reason==='confirmed'?'command-confirmation':reason==='canceled'?'command-canceled':reason==='unrecognized'?'command-unrecognized':['weapon-choice','mount-choice','weapon-needed','target-choice','destination','clarify','incomplete'].includes(reason)?'clarification':'command-rejected';
  return direct(lines,trigger);
 } // feedback is not a combat action
 const combat=combatCallout(g,event);
 if(!event.commanded||!event.result?.ok||!friendly||event.reaction)return combat;
 // The attack's actual report outranks an acknowledgment; never infer a hidden hit.
 if(event.type==='attack'&&combat)return combat;
 const contextual=combat?.lines??[];
 return direct([...confirmations.split('|'),...contextual].join('|'),'command-confirmation');
} // callout

export function createRadio(context,controls,duck=()=>{ /* silent tests */ } /* default */){
 let roster,index,source,gain,last=-Infinity,phrase='',pilot='',spokenAt=-Infinity;
 const packs=new Map();
 const get=async path=>{
  const res=await fetch(new URL(path,import.meta.url),{signal:AbortSignal.timeout(5000)} /* bound loading */);
  if(!res.ok)throw Error('Pilot audio unavailable');
  return res;
 }; // get
 let log=[],pending,current,selectionTimer,selection;
 const queued=[];
 const finished=new WeakMap();
 function complete(row){
  finished.get(row)?.();
  finished.delete(row);
  if(!pending&&!current&&queued.length){
   const [choice,next]=queued.shift();
   pending=next;
   void play(choice,next);
  } // next protected message
 } // complete
 const skip=(row,reason)=>{
  row.status='skipped';row.reason=reason;
  if(pending===row)pending=null;
  complete(row);
 }; // skip
 function cancelSelection(){
  clearTimeout(selectionTimer);
  if(selection)skip(selection,'Selection changed');
  selection=null;
 } // cancelSelection
 function stop(reason='Radio stopped'){
  cancelSelection();
  for(const [,row] of queued.splice(0))skip(row,reason);
  if(pending)skip(pending,reason);
  duck(false);
  if(current){
   current.status='interrupted';current.reason=reason;complete(current);current=null;
  } // playback interrupted
  if(source)source.stop();
  source=null;
 } // stop
 function reset(units,records=[]){
  stop();log=records;roster=assignPilots(units);last=spokenAt=-Infinity;phrase=pilot='';
 } // reset
 function volume(){
  if(!controls.enabled.checked||!Number(controls.volume.value))stop('Muted');
  if(gain)gain.gain.value=Number(controls.volume.value)/100;
 } // volume
 function record(g,e,c){
  const speaker=c?.speaker??e.actor;
  const trigger=c?.trigger??(c?.lines.includes('Armor_critical')?'critical armor':c?.lines.includes('Critical_hit')||c?.lines.includes('Critical_hit_on_my_rig')?'critical hit':c?.lines.includes('Missed')?'miss':c?.lines.includes('Hit_confirmed')?'hit':c?.priority===6?'confirmed kill':c?.priority===7?'friendly destroyed':e.type);
  const row={round:e.round??g.round,actionNumber:e.actionNumber??null,trigger,feedback:e.feedback??null,speaker,pilot:roster.get(speaker)??null,priority:c?.priority??null,probability:c?.chance??null,roll:null,line:null,status:'pending',reason:null}; // diagnostic snapshot
  log.push(row);
  return row;
 } // record
 function unavailable(){
  if(!controls.enabled.checked||!Number(controls.volume.value))return 'Muted';
  if(document.hidden)return 'Tab hidden';
  if(window.speechSynthesis?.speaking)return 'Speech active';
  if(context()?.state!=='running')return 'Audio unavailable or narration active';
  return '';
 } // unavailable
 async function play(c,row){
  if(pending!==row)return;
  const who=row.pilot,start=performance.now(),urgent=c.priority>=5,direct=!!c.trigger;
  if(!who)return skip(row,'No pilot');
  if(unavailable())return skip(row,unavailable());
  if(source&&!(urgent&&current.priority<c.priority)&&!(direct&&current.priority<5))return skip(row,'Transmission active');
  if(!direct&&!urgent&&start-last<(c.priority>=4?900:4000))return skip(row,'Radio cooldown');
  if(who===pilot&&start-spokenAt<5500&&c.priority<4)return skip(row,'Pilot cooldown');
  row.roll=Math.random();
  if(row.roll>=c.chance)return skip(row,'Probability failed');
  const ctx=context();
  try{
   index??=await (await get('pilots/index372.json')).json();
   if(pending!==row)return;
   let available=c.lines.filter(key=>index[who][key]&&(key!==phrase||start-spokenAt>12000));
   if((urgent||direct)&&!available.length)available=c.lines.filter(key=>index[who][key]);
   if(!available.length)return skip(row,'Repeat or unavailable clip');
   const pick=list=>list[Math.floor(Math.random()*list.length)];
   const key=pick(available),[file,offset,size]=pick(index[who][key]);
   row.line=key.replaceAll('_',' ');row.clip=[file,offset,size];
   let bytes=packs.get(file);
   if(!bytes){
    bytes=await (await get(file)).arrayBuffer();
    if(packs.size>=8)packs.delete(packs.keys().next().value);
    packs.set(file,bytes);
   } // bounded cache
   const buffer=await ctx.decodeAudioData(bytes.slice(offset,offset+size));
   if(pending!==row)return;
   if(unavailable())return skip(row,unavailable());
   if(performance.now()-start>(urgent||direct?4000:1300))return skip(row,'Late audio');
   if(source){
    current.status='interrupted';current.reason='Higher priority transmission';complete(current);
    source.stop();source=null;current=null;
   } // preempt routine speech only after new audio is ready
   const node=ctx.createBufferSource();
   gain=ctx.createGain();volume();gain.connect(ctx.destination);
   node.buffer=buffer;node.connect(gain);
   const watchdog=setTimeout(()=>{
    if(source===node)stop("Playback timed out");
   },buffer.duration*1000+2000); // release stalled audio
   node.onended=()=>{
    clearTimeout(watchdog);
    if(source!==node)return;
    row.status='completed';current=null;source=null;duck(false);complete(row);
   }; // release
   node.start();duck(true);row.status='playing';pending=null;current=row;
   source=node;phrase=key;pilot=who;spokenAt=performance.now();last=spokenAt+buffer.duration*1000;
  } // audio
  catch(error){
   if(pending===row)skip(row,'Playback error: '+error.message);
  } // diagnostics
 } // play
 function select(g,id){
  cancelSelection();
  const e={actor:id,type:'select',result:{ok:true} /* explicit change */ }; // selection
  const c=callout(g,e);
  if(!c)return;
  selection=record(g,e,c);
  selectionTimer=setTimeout(()=>{
   const row=selection;selection=null;
   if(g.done||!g.units.some(u=>u.id===id&&u.hp>0))return skip(row,'Unit unavailable');
   if(pending)return skip(row,'Action pending');
   pending=row;void play(c,row);
  },550); // settle
 } // select
 function submit(g,actions,waitMs=0,suppressed=''){
  if(!suppressed)cancelSelection();
  const choices=[];
  for(const e of actions){
   const c=callout(g,e);
   if(!c&&!roster.has(e.actor))continue;
   if(controls.results?.checked&&c?.priority===4&&c.lines.some(line=>['Missed','Hit_confirmed','Splash_damage_confirmed'].includes(line))){
    c.chance=1;c.priority=5;
   } // protect observed outgoing results without changing movement or incoming chatter
   const row=record(g,e,c);
   if(suppressed)skip(row,suppressed);
   else if(e.type!=='command-feedback'&&!e.result?.ok)skip(row,'Action rejected');
   else if(!c)skip(row,g.fog&&e.type==='attack'&&!e.result.confirmedHits?.length?'No confirmed damage':'No matching callout');
   else if(!c.lastTransmission&&!g.units.some(u=>u.id===c.speaker&&u.hp>0))skip(row,'Pilot unavailable');
   else if(!controls.enabled.checked||!Number(controls.volume.value))skip(row,'Muted'); // muted clips must not reserve delayed radio priority
   else choices.push([c,row]);
  } // candidates
  if(suppressed)return;
  choices.sort((a,b)=>b[0].priority-a[0].priority);
  const jobs=[];
  for(const [choice,row] of choices){
   if(jobs.length&&choice.priority<5){
    skip(row,'Higher priority event');
    continue;
   } // one routine line per group
   if(pending?.priority>=5||current?.priority>=5){
    if(choice.priority<5){
     skip(row,'Priority transmission pending');
     continue;
    } // protect important messages
    jobs.push(new Promise(resolve=>finished.set(row,resolve)));
    queued.push([choice,row]);
    continue;
   } // serialize protected messages
   if(pending)skip(pending,'Superseded by next action');
   jobs.push(new Promise(resolve=>finished.set(row,resolve)));
   pending=row;
   if(waitMs>0)setTimeout(()=>play(choice,row),waitMs);
   else void play(choice,row);
  } // schedule
  return Promise.all(jobs);
 } // submit
 function settle(){
  if(!pending&&!current)return;
  if((pending?.priority??0)<5&&(current?.priority??0)<5){
   stop('Enemy phase started');
   return;
  } // drop routine chatter
  return new Promise(resolve=>{
   const check=()=>{
    if(!pending&&!current)resolve();
    else setTimeout(check,40);
   }; // check
   check();
  }); // wait for protected speech
 } // settle
 const busy=()=>!!(selection||pending||current||queued.length); // allow computer voice to yield to pilot radio
 return {stop,reset,volume,submit,select,settle,busy}; // radio interface
} // createRadio

