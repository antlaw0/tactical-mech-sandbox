// Strategic developer command grammar, read-only lookups and validated save transactions.
import * as C from './campaign.js?v=3813';
import {catalog} from './equipment.js?v=330';
import {skills,pilotName} from './personnel.js?v=3812';

export const debugUndoKey='tactical-mech.campaign.debug.undo.v1';
export const debugHistoryKey='tactical-mech.campaign.debug.history.v1';
const norm=value=>String(value??'').toLowerCase().replace(/[^a-z0-9]+/g,'').trim();
const check=(condition,message)=>{if(!condition)throw Error(message);}; // reject without saving
const num=n=>n.toLocaleString('en-US');
const quote=value=>String(value).trim().replace(/^"([^"]*)"$/,'$1');
const missionNames=c=>[c.id,C.contractTitle(c),C.contractTitle(c).replace(/^\d+\s*[—-]\s*/,''),C.contractTitle(c).replace(/^Operation\s+/i,'')];
const personNames=p=>[p.id,p.callsign,pilotName(p),p.first+' '+p.last];
const entry=(id,name,aliases=[],extra='')=>({id,name,aliases:[id,name,...aliases],extra}); // consistent lookup descriptor
function entries(s,kind){
 if(kind==='missions')return C.missionCatalog(s).map(c=>entry(c.id,C.contractTitle(c),missionNames(c),C.missionStatus(s,c)));
 if(kind==='parts'){
  const counts=new Map();
  for(const id of s.spares)counts.set(id,(counts.get(id)??0)+1);
  return catalog.map(p=>entry(p.id,p.name,[],(counts.get(p.id)??0)+' spares'));
 } // spare catalog definition IDs
 if(kind==='pilots'||kind==='recruits')return (kind==='pilots'?Object.values(s.pilots):s.recruitment.candidates).map(p=>entry(p.id,pilotName(p),personNames(p),kind==='pilots'?(p.mechId?C.mechName(s,p.mechId):'Reserve')+', '+num(p.salary)+' CR/day':num(p.fee)+' CR hire; '+num(p.salary)+' CR/day'));
 if(kind==='mechs')return Object.entries(s.mechs).map(([id,m])=>entry(id,C.mechName(s,id),[],m.hp+' armor; '+(C.assignedPilot(s,id)?.callsign??'unassigned')));
 if(kind==='packages')return C.mechOffers().map(o=>entry(o.id,o.name,[],num(o.price)+' CR normal price'));
 if(kind==='skills')return skills.map(([id,label])=>entry(id,label));
 if(kind==='installed')return Object.entries(s.mechs).flatMap(([id,m])=>m.loadout.items.map(i=>entry(i.instanceId,catalog.find(p=>p.id===i.definitionId)?.name??i.definitionId,[i.definitionId,id,C.mechName(s,id)],C.mechName(s,id)+'; '+i.slots.join(', '))));
 throw Error('Unknown lookup category. Use missions, parts, installed, pilots, recruits, mechs, packages or skills.');
} // entries
const categories={mission:'missions',missions:'missions',part:'parts',parts:'parts',installed:'installed',pilot:'pilots',pilots:'pilots',recruit:'recruits',recruits:'recruits',mech:'mechs',mechs:'mechs',package:'packages',packages:'packages',skill:'skills',skills:'skills'}; // singular/plural aliases
const format=e=>e.name+' — '+e.id+(e.extra?' — '+e.extra:'');
function matches(list,query){
 const k=norm(quote(query));
 return k?list.filter(e=>e.aliases.some(v=>norm(v).includes(k))):list;
} // list/filter by substring, not arbitrary code
function resolve(s,kind,query){
 const list=entries(s,kind),key=norm(quote(query));
 check(key,'Specify a name or ID. Use lookup '+kind+'.');
 const byId=list.find(e=>e.id.toLowerCase()===quote(query).toLowerCase());
 if(byId)return byId; // explicit stable IDs take precedence over custom display labels
 const exact=list.filter(e=>e.aliases.some(v=>norm(v)===key));
 const found=exact.length?exact:matches(list,query);
 check(found.length>0,'No matching '+kind+' for "'+query+'". Use lookup '+kind+'.');
 check(found.length===1,'Ambiguous '+kind+': '+found.slice(0,12).map(format).join('; ')+'. Use an exact unique ID.');
 return found[0];
} // deterministic resolution; never guess among multiple candidates

const helpSections={
 missions:[
  'lookup missions [name or ID] — show authored and current job IDs, including hidden entries.',
  'add mission <name or ID> — restore, reopen or temporarily unlock an existing authored mission or current generated job.',
  'reopen mission <name or ID> — alias for add mission.',
  'remove mission <name or ID> — hide from the board; no deletion of historical rewards or records.',
  'complete mission <name or ID> — mark an authored mission complete without rewards; prerequisites required.',
  'refresh jobs — replace the three generated job slots with new contracts.'
 ], // mission commands
 inventory:[
  'lookup parts [name or ID] — show part catalog IDs and owned spare counts.',
  'lookup installed [name, instance ID or hull] — show installed part instance IDs (read-only).',
  'add part <name or definition ID> [quantity] — grant spare parts; default 1, maximum 1000.',
  'remove part <name or definition ID> [quantity] — subtract spares, never remove installed equipment.',
  'add mech <package name or ID> — grant a complete legal factory hull without a pilot.',
  'lookup packages [name or ID] — show complete mech package IDs.',
  'lookup mechs [name or ID] — show owned hull IDs and conditions.',
  'repair all | repair <mech name or ID> — fully repair/recover hulls free; reserve pilots remain unassigned.'
 ], // inventory commands
 credits:[
  'add credits <amount> — add positive whole CR to ledger.',
  'remove credits <amount> — subtract positive whole CR (may create debt).',
  'advance time <hours> or advance time <minutes> minutes — advance up to 720 simulated hours, processing normal scheduled events.'
 ], // money and time
 personnel:[
  'lookup pilots [name or ID] — list employed pilots and assignments.',
  'lookup recruits [name or ID] — list current candidates and contract fees.',
  'lookup skills — list rating IDs and names.',
  'refresh recruits — regenerate six candidates without advancing time; future refresh remains scheduled.',
  'hire recruit <name or ID> — hire for free, normal future salary applies.',
  'dismiss pilot <name or ID> — dismiss an employed pilot without removing their mech.',
  'assign pilot <pilot name or ID> to <mech name or ID | reserve> — assign/reassign or move to reserve.',
  'set pilot <name or ID> <skill name or ID> <rating> — set integer 1–100; adjusts nonstarter pay tier prospectively.'
 ], // crew commands
 console:[
  'help [missions | inventory | credits | personnel | console | all] — command documentation.',
  'lookup <category> [query] — read-only lookup; list is an alias.',
  'status — summarize company, balance, clock, fleet, crew and current deployment.',
  'undo — restore the last developer change only if the campaign has not changed since it was applied.',
  'clear — clear console output (not command history or campaign).',
  'Up and Down arrows recall the last 20 submitted commands. Escape or backtick closes the console.'
 ] // utility commands
}; // help text used by in-app documentation
export function developerHelp(topic=''){
 const key=topic.trim().toLowerCase();
 if(!key)return 'Strategic developer console. Type help missions, help inventory, help credits, help personnel, help console or help all. Use lookup missions, lookup parts, lookup pilots, lookup mechs, or status to discover IDs. Example: reopen mission blackout.';
 if(key==='all')return Object.entries(helpSections).map(([name,lines])=>name.toUpperCase()+':\n'+lines.join('\n')).join('\n\n');
 check(Object.hasOwn(helpSections,key),'Unknown help topic. Type help.');
 return helpSections[key].join('\n');
} // developerHelp
function positive(value,max=Number.MAX_SAFE_INTEGER){
 const input=value.trim(),n=Number(input.replaceAll(',',''));
 check(/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(input)&&Number.isSafeInteger(n)&&n>=1&&n<=max,'Enter a positive whole number'+(max<Number.MAX_SAFE_INTEGER?' up to '+max:'')+'.');
 return n;
} // positive numeric arguments
function quantity(value){
 const suffix=value.match(/\s+(?:x\s*)?(\d+)$/i);
 if(!suffix)return {name:quote(value),amount:1}; // one by default
 return {name:quote(value.slice(0,suffix.index)),amount:positive(suffix[1],1000)};
} // quantity
function skillTarget(s,argument){
 const rating=argument.match(/\s+(\d+)$/);
 check(rating,'Use set pilot <name or ID> <skill name or ID> <rating 1–100>.');
 const body=argument.slice(0,rating.index).trim(),words=body.split(/\s+/),found=[];
 for(let i=1;i<words.length;i++){
  const candidate=words.slice(i).join(' ');
  const skill=entries(s,'skills').find(e=>e.aliases.some(a=>norm(a)===norm(candidate)));
  if(skill){found.push({skill:skill.id,pilot:words.slice(0,i).join(' ')});break;} // longest exact skill suffix
 } // multiword skill names
 check(found.length===1,'Specify an exact skill name or ID. Use lookup skills.');
 return {id:resolve(s,'pilots',found[0].pilot).id,skill:found[0].skill,rating:positive(rating[1],100)}; // validated edit parameters
} // skillTarget
export function parseDeveloperCommand(state,input,developerMode=false){
 check(developerMode,'Developer mode is disabled.');
 const text=String(input??'').trim().replace(/\s+/g,' ');
 check(text.length>0&&text.length<=400,'Enter a command (maximum 400 characters).');
 const lower=text.toLowerCase();
 if(lower==='clear')return {kind:'clear'}; // display-only action
 if(lower==='help'||lower.startsWith('help '))return {kind:'read',message:developerHelp(text.slice(4))}; // help does not require campaign
 check(state,'Create or load a valid campaign first.');
 if(lower==='undo')return {kind:'undo',confirm:'Undo the last developer change? This cannot undo ordinary gameplay.'};
 if(lower==='status')return {kind:'read',message:state.name+'. '+num(state.credits)+' CR. '+C.clockText(state.minute)+'. '+Object.keys(state.mechs).length+' hulls; '+C.deployable(state).length+' deployable. '+Object.keys(state.pilots).length+' employed pilots; '+state.recruitment.candidates.length+' recruits. '+(state.active?'Accepted deployment: '+state.active.id+'. Mutations locked.':'No active deployment.')};
 const lookup=text.match(/^(?:lookup|list)\s+(\S+)(?:\s+(.*))?$/i);
 if(lookup){
  const kind=categories[lookup[1].toLowerCase()];check(typeof kind==='string','Unknown lookup category. Type help console.');
  const found=matches(entries(state,kind),lookup[2]??'');
  const summary=found.length+' matching '+kind+'.';
  return {kind:'read',message:summary+(found.length?'\n'+found.map(format).join('\n'):''),announce:found.length>12?summary+' Read the console output for the complete list.':undefined}; // full readable transcript, concise speech for long lists
 } // read-only lookup
 let m;
 if((m=text.match(/^(add|give|remove) credits (.+)$/i))){
  const amount=positive(m[2])*(m[1].toLowerCase()==='remove'?-1:1);
  return {kind:'edit',edit:{type:'credits',amount},message:(amount>0?'Added ':'Removed ')+num(Math.abs(amount))+' CR.',confirm:amount<0?'Remove '+num(-amount)+' CR from the company?':undefined};
 } // credit edit
 if((m=text.match(/^(add|give|remove) parts? (.+)$/i))){
  const q=quantity(m[2]),e=resolve(state,'parts',q.name),amount=q.amount*(m[1].toLowerCase()==='remove'?-1:1);
  return {kind:'edit',edit:{type:'part',id:e.id,amount},message:(amount>0?'Added ':'Removed ')+Math.abs(amount)+' spare '+e.name+' ('+e.id+').',confirm:amount<0?'Remove '+Math.abs(amount)+' spare '+e.name+'?':undefined};
 } // spare edit
 if((m=text.match(/^(add|reopen|remove|complete) mission (.+)$/i))){
  const e=resolve(state,'missions',m[2]),action=m[1].toLowerCase()==='reopen'?'add':m[1].toLowerCase();
  return {kind:'edit',edit:{type:'mission',id:e.id,action},message:e.name+' ('+e.id+') '+(action==='add'?'made available.':action==='remove'?'hidden from board.':'marked complete without payment.'),confirm:action==='remove'||action==='complete'?action+' '+e.name+'? Historical rewards and service records remain unchanged.':undefined};
 } // mission edit
 if(lower==='refresh jobs')return {kind:'edit',edit:{type:'refresh-jobs'},message:'Three routine job slots regenerated.',confirm:'Replace the existing generated jobs?'};
 if(lower==='refresh recruits')return {kind:'edit',edit:{type:'refresh-recruits'},message:'Six new recruits generated. Time and payroll unchanged.',confirm:'Replace all unhired candidates?'};
 if((m=text.match(/^repair (.+)$/i))){
  const e=norm(m[1])==='all'?{id:'all',name:'all owned mechs'}:resolve(state,'mechs',m[1]);
  return {kind:'edit',edit:{type:'repair',id:e.id},message:'Fully repaired '+e.name+' at no cost.'};
 } // repair
 if((m=text.match(/^add mech (.+)$/i))){
  const e=resolve(state,'packages',m[1]);
  return {kind:'edit',edit:{type:'grant-mech',id:e.id},message:'Granted '+e.name+'. Assign a pilot before deployment.'};
 } // hull grant
 if((m=text.match(/^hire recruit (.+)$/i))){
  const e=resolve(state,'recruits',m[1]);return {kind:'edit',edit:{type:'hire',id:e.id},message:'Hired '+e.name+' into reserve without a hire fee. Normal future wages apply.'};
 } // recruit
 if((m=text.match(/^dismiss pilot (.+)$/i))){
  const e=resolve(state,'pilots',m[1]);return {kind:'edit',edit:{type:'dismiss',id:e.id},message:'Dismissed '+e.name+'. Owned hull retained.',confirm:'Dismiss '+e.name+'?'};
 } // dismissal
 if((m=text.match(/^assign pilot (.+?) to (.+)$/i))){
  const p=resolve(state,'pilots',m[1]),e=norm(m[2])==='reserve'?null:resolve(state,'mechs',m[2]),other=e&&C.assignedPilot(state,e.id),replace=!!other&&other.id!==p.id;
  return {kind:'edit',edit:{type:'assign',id:p.id,mechId:e?.id??null,replace},message:'Assigned '+p.name+' to '+(e?.name??'reserve')+'.',confirm:replace?'Move '+other.callsign+' to reserve and assign '+p.name+'?':undefined};
 } // assign
 if((m=text.match(/^set pilot (.+)$/i))){
  const params=skillTarget(state,m[1]);return {kind:'edit',edit:{type:'pilot-skill',...params},message:state.pilots[params.id].callsign+' '+skills.find(([id])=>id===params.skill)[1]+' set to '+params.rating+'.'};
 } // skill edit
 if((m=text.match(/^advance time (.+)$/i))){
  const exact=m[1].match(/^(\d+)\s+(?:minutes?|min)$/i);
  if(exact){
   const minutes=positive(exact[1],43200),duration=C.durationText(minutes);
   return {kind:'edit',edit:{type:'time',minutes},message:'Advanced '+duration+'. Normal scheduled events processed.',confirm:'Advance '+duration+', including any scheduled payroll?'};
  } // explicit minute suffix; historical bare values are still hours
  const hours=positive(m[1],720);return {kind:'edit',edit:{type:'time',hours},message:'Advanced '+hours+' strategic hours. Normal scheduled expenses and recruitment processed.',confirm:'Advance '+hours+' simulated hours, including normal payroll?'};
 } // time edit
 throw Error('Unknown developer command. Type help for command categories.');
} // parseDeveloperCommand

export function commitDeveloperEdit(storage,state,expectedRaw,edit,developerMode=false){
 check(developerMode,'Developer mode is disabled.');
 check(storage.getItem(C.campaignKey)===expectedRaw,'Campaign changed in another tab. Reload before continuing.');
 const next=C.developerCampaignEdit(state,edit,true),after=JSON.stringify(next);
 check(after!==expectedRaw,'No campaign change was needed.');
 const prior=storage.getItem(debugUndoKey),backup=JSON.stringify({before:expectedRaw,after});
 storage.setItem(debugUndoKey,backup); // backup first; fail closed on quota error
 try{
  return {state:next,raw:C.writeCampaign(storage,next,expectedRaw)}; // single authoritative saved transition
 }catch(error){
  try{if(storage.getItem(debugUndoKey)===backup)storage.setItem(debugUndoKey,prior??'');}catch{/* unchanged campaign is still safe */} // retain prior undo if possible
  throw error;
 } // failed commit
} // commitDeveloperEdit
export function undoDeveloperEdit(storage,state,expectedRaw,developerMode=false){
 check(developerMode,'Developer mode is disabled.');
 check(state&&!state.active,'Complete or abandon the current deployment first.');
 check(storage.getItem(C.campaignKey)===expectedRaw,'Campaign changed in another tab. Reload before continuing.');
 const raw=storage.getItem(debugUndoKey);check(raw,'No developer change to undo.');
 const backup=JSON.parse(raw);
 // A clock or base migration changes serialized bytes, not gameplay. Preserve undo only if the
 // migrated historic after-image still exactly matches the current saved campaign.
 let matches=backup.after===expectedRaw,legacyMigration=false;
 if(!matches){
  try{
   const after=JSON.parse(backup.after);
   legacyMigration=after.timeVersion===undefined||after.base===undefined;
   matches=legacyMigration&&JSON.stringify(C.migrateCampaign(after))===expectedRaw;
  }catch{/* malformed or stale backup is not eligible */} // do not modify either save
 } // compare the exact validated after-image
 check(matches,'Campaign has changed since the last developer edit; undo is unavailable.');
 const before=legacyMigration?C.migrateCampaign(JSON.parse(backup.before)):C.validateCampaign(JSON.parse(backup.before));check(!before.active,'Cannot restore an active deployment.');
 const saved=C.writeCampaign(storage,before,expectedRaw);
 try{storage.setItem(debugUndoKey,'');}catch{/* stale backup cannot be applied twice */} // best effort cleanup
 return {state:before,raw:saved};
} // undoDeveloperEdit

export function createDeveloperHistory(storage){
 let entries=[];
 try{
  const stored=JSON.parse(storage.getItem(debugHistoryKey)??'[]');
  if(Array.isArray(stored))entries=stored.filter(x=>typeof x==='string'&&x.trim()&&x.length<=400).slice(-20);
 }catch{/* malformed or unavailable history is nonessential */} // load only for developer UI
 let index=entries.length,draft='';
 function reset(){index=entries.length;draft='';} // fresh navigation
 function record(value){
  const text=value.trim();
  if(text&&text.length<=400){
   entries.push(text);entries=entries.slice(-20);
   try{storage.setItem(debugHistoryKey,JSON.stringify(entries));}catch{/* in-memory history remains */} // persist across refresh
  } // remember every submission
  reset();
 } // record
 function navigate(direction,current){
  if(!entries.length||direction>0&&index===entries.length)return current;
  if(index===entries.length&&direction<0)draft=current;
  index=Math.max(0,Math.min(entries.length,index+direction));
  return index===entries.length?draft:entries[index];
 } // navigate
 return {record,navigate,reset}; // 20-entry history, separate from campaign saves
} // createDeveloperHistory
