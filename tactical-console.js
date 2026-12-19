// Deterministic command grammar. Receives public descriptors only; never reads game state.
const normalize=value=>String(value??'').toLowerCase().trim().replace(/[^a-z0-9]+/g,' ').trim();
const compact=value=>normalize(value).replaceAll(' ','');
const fail=(message,feedback='unrecognized',unitId)=>({ok:false,message,feedback,unitId} /* public parser rejection */);
const success=(id,context={})=>({ok:true,id,...context} /* resolved order */);
function names(item){
 const full=normalize(item.name),base=normalize(item.name.replace(/\s*\([^)]*\)\s*$/,''));
 return [full,base,...(item.aliases??[]).map(normalize)].filter(Boolean);
} // public exact aliases
function identityNames(item){
 const aliases=names(item),first=normalize(item.name).split(' ')[0];
 if(!['radar','unidentified','enemy','friendly'].includes(first))aliases.push(first); // Reaper Scout can be addressed as Reaper; duplicate callsigns remain ambiguous
 return aliases;
} // identityNames
function resolve(items,query,kind){
 const matches=items.filter(item=>identityNames(item).some(name=>compact(name)===compact(query)));
 if(matches.length===1)return matches[0];
 if(matches.length>1)return fail('Ambiguous '+kind+' "'+query+'". Choose '+matches.map(item=>item.name).join('; ')+'.',kind==='friendly mech'?'unit-choice':'target-choice');
 return fail('Unknown '+kind+' "'+query+'". '+(items.length?'Available: '+items.map(item=>item.name).join('; ')+'.':'None available.'),kind==='friendly mech'?'unit-choice':'target-unavailable');
} // no guessing or hidden contacts
const phonetics='alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu'.split(' ');
const digits='zero one two three four five six seven eight nine'.split(' ');
function coordinate(text,width,height){
 const match=text.match(/^([a-z]+)\s*(\d+|[a-z]+(?: [a-z]+)*)$/);
 if(!match)return fail('Enter a square such as G3 or Golf three.');
 const y=match[1].length===1?match[1].charCodeAt(0)-97:phonetics.indexOf(match[1]);
 const parts=match[2].split(' '),number=/^\d+$/.test(match[2])?Number(match[2]):parts.every(part=>digits.includes(part))?Number(parts.map(part=>digits.indexOf(part)).join('')):NaN;
 const x=number-1;
 if(!Number.isInteger(x)||x<0||x>=width||y<0||y>=height)return fail('Square outside the battlefield or invalid. Rows A through '+String.fromCharCode(64+height)+', columns 1 through '+width+'.');
 return {x,y} /* zero-based coordinate */;
} // coordinate resolution
// Match whole words or complete compact names, never approximate spelling.
function weaponMatches(items,query){
 const q=normalize(query),key=compact(q);
 if(!q)return [];
 const exactMount=items.filter(item=>compact(item.name)===key&&item.name.includes('('));
 if(exactMount.length)return exactMount;
 const exactBase=items.filter(item=>names(item).some(name=>compact(name)===key));
 const words=q.split(' ');
 // A single designation such as "laser" may include Laser and Pulse Laser.
 // A complete multiword/compact model name is preferred over broader categories.
 if(exactBase.length&&(words.length>1||exactBase.some(item=>names(item).some(name=>name.includes(' ')&&compact(name)===key))))return exactBase;
 return items.filter(item=>names(item).some(name=>compact(name)===key||(' '+name+' ').includes(' '+q+' ')));
} // weaponMatches
function chooseWeapon(items,query,unit,order){
 const matches=weaponMatches(items,query);
 if(matches.length===1)return success(order.id,{...order,weaponId:matches[0].id} /* resolved mount */);
 if(!matches.length)return fail('Unknown weapon "'+query+'". '+(items.length?'Available: '+items.map(item=>item.name).join('; ')+'.':'None available.'),'weapon-unavailable',unit.id);
 const pending={...order,weaponIds:matches.map(item=>item.id),query} /* only public IDs */;
 return clarification(unit,matches,pending);
} // chooseWeapon
function clarification(unit,matches,pending){
 const choices=matches.map((item,i)=>'weapon '+(i+1)+', '+item.name);
 const message='Ambiguous weapon. '+unit.name+' has '+ (matches.length===2?'two':matches.length)+' weapons with that designation. Did you mean '+choices.join('; or ')+'? Reply with the weapon name or number, enter a new order, or cancel.';
 const sameModel=new Set(matches.map(item=>normalize(item.name.replace(/\s*\([^)]*\)\s*$/,'')))).size===1;
 return {...fail(message,sameModel?'mount-choice':'weapon-choice',unit.id),clarification:pending} /* no action until resolved */;
} // clarification
export function resolveClarification(input,pending,context){
 const unit=context.units.find(item=>item.id===pending.unitId);
 const target=pending.targetId?context.targets.find(item=>item.id===pending.targetId):true;
 if(!unit||!target)return fail('Clarification expired. Check current units and contacts and issue a new order.',unit?'target-unavailable':'unit-choice',unit?.id);
 const pool=pending.id==='fireWeapon'?unit.attacks:unit.weapons;
 const matches=pending.weaponIds.map(id=>pool?.find(item=>item.id===id));
 if(matches.some(item=>!item))return fail('Clarification expired. Issue the complete order again.','weapon-unavailable',unit.id);
 if(typeof input!=='string'||input.length>240)return null;
 const text=normalize(input).replace(/^(?:use |the )+/,'');
 const number=text.match(/^(?:weapon )?(\d+|one|two|three|four|five|six|seven|eight|nine)$/);
 const index=number?(Number(number[1])||digits.indexOf(number[1]))-1:-1;
 const selected=number?(matches[index]?[matches[index]]:[]):weaponMatches(matches,text);
 if(selected.length===1){
  const {weaponIds,query,...order} /* discard pending-only fields */=pending;
  return success(order.id,{...order,weaponId:selected[0].id} /* chosen mount */);
 } // explicit choice
 if(selected.length>1||number)return clarification(unit,matches,pending);
 return null; // not a clarification reply; treat as a fresh order
} // resolveClarification
// Exact reusable phrases for the same read-only report; longest alias wins.
const contactAliases=Object.fromEntries(Object.entries({
 contacts:['targets','contacts','available targets','current contacts','enemy targets','enemy contacts','hostile contacts','enemies','hostiles'],
 visualContacts:['visual targets','visual contacts','visible targets','visible contacts','visual enemy contacts','visual enemies'],
 radarContacts:['radar targets','radar contacts','radar only contacts','radar only targets','sensor contacts','radar enemy contacts'],
 sharedContacts:['shared targets','shared contacts','shared visual contacts','squad contacts'],
 friendlyContacts:['friendlies','friendly targets','friendly contacts','friendly units','friendly mechs','allies','allied contacts']
} /* contact filters */).flatMap(([verb,aliases])=>aliases.flatMap(alias=>['','show ','show me ','report ','list ','display '].map(prefix=>[prefix+alias,verb])))); // deterministic phrase expansion
const contactFilters=Object.freeze({contacts:'all',visualContacts:'visual',radarContacts:'radar',sharedContacts:'shared',friendlyContacts:'friendly'}); // report modes
const verbs=Object.freeze({
 ...contactAliases,
 'move to':'move','moveto':'move','move':'move','advance to':'move','advance':'move','reposition to':'move','reposition':'move','proceed to':'move','proceed':'move','send':'move',
 'set overwatch':'overwatch','establish overwatch':'overwatch','overwatch':'overwatch',
 'attack':'attack','engage':'attack','fire':'fire','shoot':'fire','reload':'reload',
 'report status':'status','situation report':'status','status report':'status','status':'status','report':'status',
 'report ap':'ap','action points':'ap','ap':'ap','report action points':'ap',
 'aim':'aim','take aim':'aim','brace':'brace','evade':'evade','select':'select','focus':'select','switch to':'select','weapons':'weapons'
} /* deterministic command vocabulary */);
const helpTopics=Object.freeze({
 move:'Move: Atlas move to G3, Atlas moveto G3, move Atlas to G3, or Atlas advance to Golf three.',
 attack:'Attack: Atlas heavy artillery Reaper, Atlas attack Reaper with heavy artillery, or Atlas engage Reaper with heavy artillery. Use a current public contact.',
 fire:'Fire: Viper fire sniper rifle at Enemy 1, or Viper sniper rifle Enemy 1. Compact weapon names also work.',
 overwatch:'Overwatch: Viper overwatch sniper rifle or Viper set overwatch with sniper rifle.',
 reload:'Reload: Viper reload sniper rifle.',
 status:'Status: Atlas status or Atlas report status. AP: Atlas ap or Atlas action points reports current and maximum AP.',
 ap:'AP: Atlas ap, Atlas action points, or ap for the active mech.',
 position:'Position: Atlas report position or Atlas position. Reports the grid square without pilot or assistant dialogue. Current public enemy contacts are also supported.',
 aim:'Aim: Atlas aim.',brace:'Brace: Atlas brace.',evade:'Evade: Atlas evade.',
 select:'Select: select Viper.',read:'Inspect: read square G3 or go to Golf three.',
 scan:'Scan: scan battlefield.',undo:'Undo: undo last movement, when available.',
 repeat:'Repeat: repeat last action.',skip:'Skip: skip enemy presentation.',
 end:'End: end turn or finish turn.',squad:'Squad: squad lists current friendly callsigns.',
 weapons:'Weapons: Viper weapons lists equipped weapons and intrinsic attacks; weapons alone uses the active mech.',
 targets:'Targets or contacts: Atlas targets, Atlas contacts, or targets for the active mech. List all current public enemy contacts from the named mech, with coordinates, relative direction, range and firing line of sight.',
 contacts:'Contacts: Atlas contacts or Atlas show visual targets; Atlas report radar contacts; Atlas shared contacts; Atlas friendlies. Visual means direct observation; radar means radar-only. Unidentified blips retain public contact labels.',
 friendlies:'Friendlies: Atlas friendlies, Atlas show friendly contacts, or friendlies for the active mech. Lists other living friendly units.',
 visual:'Visual: Atlas show visual targets or Atlas visual contacts. Lists only enemy contacts directly observed by Atlas.',
 radar:'Radar: Atlas report radar contacts or Atlas radar targets. Lists current radar-only enemy contacts, not hidden or last-known contacts.',
 shared:'Shared: Atlas shared contacts lists enemy contacts observed by squadmates but not directly by Atlas.',
 cancel:'Cancel: cancel a pending weapon clarification. Escape also cancels from the input.',
 help:'Help: help lists orders; help move explains a command.'
} /* supported command help */);
export function orderHelp(topic=''){
 if(topic)return Object.hasOwn(helpTopics,topic)?helpTopics[topic]:null;
 return 'Orders: '+Object.keys(helpTopics).join(', ')+'. Syntax: unit, action, target. For example Atlas moveto F5, Atlas heavy artillery Reaper, Atlas ap, Atlas targets. Omit the mech name for the active mech. Use current contacts and equipped weapon names. Ambiguous weapons prompt for a choice.';
} // contextual help

// Per-mission, bounded shell-style history. A draft is restored when moving past the newest entry.
export function createOrderHistory(limit=50){
 let entries=[],index=0,draft='';
 function resetNavigation(){index=entries.length;draft='';} // abandon recalled position
 function record(value){
  const text=value.trim();
  if(text&&entries.at(-1)!==text){entries.push(text);if(entries.length>limit)entries.shift();} // avoid consecutive duplicates
  resetNavigation();
 } // remember a submission
 function navigate(direction,current){
  if(!entries.length||(direction>0&&index===entries.length))return current;
  if(index===entries.length&&direction<0)draft=current;
  index=Math.max(0,Math.min(entries.length,index+direction));
  return index===entries.length?draft:entries[index];
 } // bounded traversal
 function clear(){entries=[];resetNavigation();} // reset at mission start
 return {record,navigate,resetNavigation,clear} /* history interface */;
} // createOrderHistory

function prefixUnit(text,units){
 const words=text.split(' ');
 for(let i=words.length;i>0;i--){
  const query=words.slice(0,i).join(' ');
  if(units.some(unit=>identityNames(unit).some(name=>compact(name)===compact(query))))return {query,rest:words.slice(i).join(' ')} /* longest public callsign */;
 } // exact callsign prefix
 return null;
} // prefixUnit
function verbAt(text){
 const alias=Object.keys(verbs).sort((a,b)=>b.length-a.length).find(name=>text===name||text.startsWith(name+' '));
 return alias?{verb:verbs[alias],args:text.slice(alias.length).trim()} /* parsed verb */:null;
} // verbAt
function shortAttack(args,unit,targets,context){
 const words=args.split(' '),items=unit.attacks??[],splits=[];
 if(args.endsWith(' at')&&weaponMatches(items,args.slice(0,-3)).length)return fail('Specify the current enemy contact.','target-choice',unit.id);
 for(let i=1;i<words.length;i++){
  const weaponText=words.slice(0,i).join(' '),targetText=words.slice(i).join(' ').replace(/^at /,'');
  if(weaponMatches(items,weaponText).length)splits.push({weaponText,targetText,target:resolve(targets,targetText,'current enemy contact')} /* possible split */);
 } // match actual public mount names, then public target names
 const valid=splits.filter(split=>split.target.ok!==false);
 if(valid.length>1)return fail('Order has more than one interpretation. Use fire WEAPON at TARGET.','clarify',unit.id);
 if(!valid.length&&weaponMatches(items,args).length)return fail('Specify the current enemy contact.','target-choice',unit.id);
 const split=valid[0]??splits.at(-1);
 if(!split){
  const feedback=!args?'incomplete':weaponMatches(items,args.replace(/ at$/,'')).length?'target-choice':resolve(targets,args,'current enemy contact').ok!==false?'weapon-needed':'unrecognized';
  return fail('Specify an equipped weapon and current enemy contact. Example: Atlas heavy artillery Reaper.',feedback,unit.id);
 } // no complete weapon and target pair
 if(split.target.ok===false)return {...split.target,unitId:unit.id} /* public target rejection */;
 return chooseWeapon(items,split.weaponText,unit,{id:'fireWeapon',...context,targetId:split.target.id} /* shorthand attack */);
} // shortAttack
export function parseOrder(input,{units=[],targets=[],activeId,width,height,developerMode=false,source='typed'} /* public context and trusted input route */){
 if(typeof input!=='string'||input.length>240)return fail('Enter one order, up to 240 characters.');
 const text=normalize(input);
 if(!text)return fail('Enter an order. For example: Atlas move to G3. Type help for commands.');
 if(text==='help'||text.startsWith('help ')){
  const topic=text.slice(4).trim().split(' ')[0];
  const aliases={'inspect':'read','go':'read','report':'status','end':'end'}; // common verb variants
  const key=Object.hasOwn(aliases,topic)?aliases[topic]:topic;
  if(key&&!Object.hasOwn(helpTopics,key))return fail('Unknown help topic. '+orderHelp());
  return success('consoleHelp',{topic:key} /* help only */);
 } // help
 const developerCommand=({autoresolve:'simulate',autowin:'win',autolose:'lose'})[compact(text)];
 if(['simulate','win','lose'].includes(developerCommand))return developerMode&&source==='typed'?success('developerBattle',{mode:developerCommand} /* hidden test command */):fail('Unknown order. Type help for commands.');
 const position=text.match(/^(?:(.+?) )?(?:report position|position)$/);
 if(position){
  const name=text==='report position'?null:position[1],identities=[...units,...targets];
  const matches=name?identities.filter(item=>identityNames(item).some(alias=>compact(alias)===compact(name))):units.filter(item=>item.id===activeId);
  if(matches.length!==1)return fail(matches.length?'Ambiguous unit. Specify the full public callsign.':'Unknown unit or no current contact.');
  const item=matches[0];
  return units.includes(item)?success('consolePosition',{unitId:item.id} /* friendly position */):success('consolePosition',{targetId:item.id} /* current public contact position */);
 } // read-only position, including public contacts only
 if(text==='squad')return success('consoleSquad');
 if(text==='weapons')return success('consoleWeapons');
 if(/^(scan( battlefield)?|(end|finish) (turn|round)|skip (enemy )?presentation|repeat( last action)?|undo( last movement)?)$/.test(text)){
  const id=text.startsWith('scan')?'scan':/^(end|finish)/.test(text)?'endRound':text.startsWith('skip')?'skip':text.startsWith('repeat')?'repeat':'undo';
  return success(id);
 } // squad-level commands
 const inspect=text.match(/^(?:read|inspect|examine|go to) (?:square )?(.+)$/);
 if(inspect){
  const square=coordinate(inspect[1],width,height);
  return square.ok===false?square:success('inspectSquare',square);
 } // non-mutating inspection
 // Unit-first is canonical. Existing active-unit and verb-first phrasing still works.
 const prefix=prefixUnit(text,units);
 let unitText=prefix?.query,parsed=verbAt(prefix?prefix.rest:text),args=parsed?.args??(prefix?prefix.rest:text),verb=parsed?.verb??'shorthand';
 if(!unitText&&parsed&&verb!=='select'){
  const reverse=prefixUnit(Object.hasOwn(contactFilters,verb)?args.replace(/^for /,''):args,units);
  if(reverse){unitText=reverse.query;args=reverse.rest;} // move Atlas to F5, fire Atlas autocannon at Reaper
 } // explicit verb-first callsign
 if(verb==='select'&&!unitText){unitText=args;args='';} // select Atlas
 if(verb==='shorthand'&&!prefix&&!units.some(unit=>unit.id===activeId))return fail('No active friendly mech.');
 const unit=unitText?resolve(units,unitText,'friendly mech'):units.find(item=>item.id===activeId);
 if(!unit||unit.ok===false)return unit??fail('No active friendly mech.');
 const context={unitId:unit.id} /* public identity */;
 if(Object.hasOwn(contactFilters,verb)){
  if(args)return fail('Unexpected text after contact report. Enter one order at a time.','unrecognized',unit.id);
  return success('consoleContacts',{...context,filter:contactFilters[verb]} /* named public contact report */);
 } // read-only report
 if(verb==='move'){
  const square=coordinate(args.replace(/^to /,''),width,height);
  return square.ok===false?{...square,feedback:'destination',unitId:unit.id} /* invalid destination */:success('moveTo',{...context,...square} /* destination */);
 } // move
 if(['aim','brace','evade','status','ap','select','weapons'].includes(verb)){
  if(args)return fail('Unexpected text after '+verb+'. Enter one order at a time.','unrecognized',unit.id);
  return success(verb==='select'?'commandMech':verb==='ap'?'consoleAP':verb==='weapons'?'consoleWeapons':verb,context);
 } // no-argument actions
 if(verb==='shorthand')return shortAttack(args,unit,targets,context);
 if(verb==='attack'||verb==='fire'){
  const withWeapon=args.match(/^(.+) with (.+)$/),atTarget=args.match(/^(.+) at (.+)$/);
  if(!withWeapon&&!atTarget)return shortAttack(args,unit,targets,context);
  const targetText=withWeapon?withWeapon[1]:atTarget[2],weaponText=withWeapon?withWeapon[2]:atTarget[1];
  const target=resolve(targets,targetText,'current enemy contact');
  if(target.ok===false)return {...target,unitId:unit.id} /* public target rejection */;
  return chooseWeapon(unit.attacks??[],weaponText,unit,{id:'fireWeapon',...context,targetId:target.id} /* explicit attack */);
 } // natural attack
 const weaponText=args.replace(/^with /,'');
 if(!weaponText)return fail('Specify the weapon for '+verb+'.','weapon-needed',unit.id);
 return chooseWeapon(unit.weapons??[],weaponText,unit,{id:verb==='overwatch'?'reserveWeapon':'reloadWeapon',...context} /* weapon action */);
} // parseOrder
