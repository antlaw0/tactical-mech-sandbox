// Deterministic command grammar. Receives public descriptors only; never reads game state.
const normalize=value=>String(value??'').toLowerCase().trim().replace(/[^a-z0-9]+/g,' ').trim();
const fail=message=>({ok:false,message} /* parser rejection */);
const success=(id,context={})=>({ok:true,id,...context} /* resolved order */);
function names(item){
 const full=normalize(item.name),base=normalize(item.name.replace(/\s*\([^)]*\)\s*$/,''));
 return [full,base,...(item.aliases??[]).map(normalize)].filter(Boolean);
} // public exact aliases
function resolve(items,query,kind){
 const matches=items.filter(item=>names(item).includes(normalize(query)));
 if(matches.length===1)return matches[0];
 if(matches.length>1)return fail('Ambiguous '+kind+' "'+query+'". Choose '+matches.map(item=>item.name).join('; ')+'.');
 return fail('Unknown '+kind+' "'+query+'". '+(items.length?'Available: '+items.map(item=>item.name).join('; ')+'.':'None available.'));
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
const helpTopics=Object.freeze({
 move:'Move: Atlas move to G3, move Atlas to G3, or move to Golf three.',
 attack:'Attack: Atlas attack Enemy 1 with autocannon. Use a current public enemy contact and an exact weapon name.',
 fire:'Fire: Viper fire sniper rifle at Enemy 1. Target and weapon are required.',
 overwatch:'Overwatch: Viper overwatch with sniper rifle.',
 reload:'Reload: Viper reload sniper rifle.',
 status:'Status: Atlas report status, or report status for the active mech.',
 aim:'Aim: Atlas aim.',brace:'Brace: Atlas brace.',evade:'Evade: Atlas evade.',
 select:'Select: select Viper.',read:'Inspect: read square G3 or go to Golf three.',
 scan:'Scan: scan battlefield.',undo:'Undo: undo last movement, when available.',
 repeat:'Repeat: repeat last action.',skip:'Skip: skip enemy presentation.',
 end:'End: end turn or end round.',squad:'Squad: squad lists current friendly callsigns.',
 weapons:'Weapons: weapons lists equipped weapons and intrinsic attacks for the active mech.',
 help:'Help: help lists orders; help move explains a command.'
} /* supported command help */);
export function orderHelp(topic=''){
 if(topic)return Object.hasOwn(helpTopics,topic)?helpTopics[topic]:null;
 return 'Orders: '+Object.keys(helpTopics).join(', ')+'. Type help followed by a command, for example help move. Omit the friendly callsign to use the active mech. Use exact current contact and mounted weapon names.';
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

export function parseOrder(input,{units=[],targets=[],activeId,width,height} /* public context */){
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
 if(text==='squad')return success('consoleSquad');
 if(text==='weapons')return success('consoleWeapons');
 if(/^(scan( battlefield)?|end (turn|round)|skip (enemy )?presentation|repeat( last action)?|undo( last movement)?)$/.test(text)){
  const id=text.startsWith('scan')?'scan':text.startsWith('end')?'endRound':text.startsWith('skip')?'skip':text.startsWith('repeat')?'repeat':'undo';
  return success(id);
 } // squad-level commands
 const inspect=text.match(/^(?:read|inspect|go to) (?:square )?(.+)$/);
 if(inspect){
  const square=coordinate(inspect[1],width,height);
  return square.ok===false?square:success('inspectSquare',square);
 } // non-mutating inspection
 // Optional explicit callsign before the verb; bare verbs use the active unit.
 const direct=text.match(/^(move|overwatch|attack|fire|reload|report status|status|aim|brace|evade|select)(?: (.+))?$/);
 const order=direct?[direct[0],undefined,direct[1],direct[2]]:text.match(/^(.+?) (move|overwatch|attack|fire|reload|report status|status|aim|brace|evade|select)(?: (.+))?$/);
 if(!order)return fail('Order not recognized. Type help or see command examples. Enter one order at a time.');
 let [,unitText,verb,args='']=order;
 if(verb==='move'&&!unitText){
  const reverse=args.match(/^(.+?) to (.+)$/);
  if(reverse){unitText=reverse[1];args=reverse[2];} // move Atlas to G3
 } // optional verb-first named move
 if(verb==='select'&&!unitText){unitText=args;args='';} // select Atlas
 const unit=unitText?resolve(units,unitText,'friendly mech'):units.find(item=>item.id===activeId);
 if(!unit||unit.ok===false)return unit??fail('No active friendly mech.');
 const context={unitId:unit.id} /* public identity */;
 if(verb==='move'){
  const square=coordinate(args.replace(/^to /,''),width,height);
  return square.ok===false?square:success('moveTo',{...context,...square} /* destination */);
 } // move
 if(['aim','brace','evade','report status','status','select'].includes(verb)){
  if(args)return fail('Unexpected text after '+verb+'. Enter one order at a time.');
  return success(verb==='report status'?'status':verb==='select'?'commandMech':verb,context);
 } // no-argument actions
 if(verb==='attack'||verb==='fire'){
  const match=verb==='attack'?args.match(/^(.+) with (.+)$/):args.match(/^(.+) at (.+)$/);
  if(!match)return fail('Specify both target and weapon. Example: Atlas attack Enemy 1 with autocannon.');
  const target=resolve(targets,match[verb==='attack'?1:2],'current enemy contact');
  if(target.ok===false)return target;
  const weapon=resolve(unit.attacks??[],match[verb==='attack'?2:1],'weapon');
  if(weapon.ok===false)return weapon;
  return success('fireWeapon',{...context,targetId:target.id,weaponId:weapon.id} /* attack */);
 } // explicit attack
 const weaponText=args.replace(/^with /,'');
 if(!weaponText)return fail('Specify the weapon for '+verb+'.');
 const weapon=resolve(unit.weapons??[],weaponText,'weapon');
 if(weapon.ok===false)return weapon;
 return success(verb==='overwatch'?'reserveWeapon':'reloadWeapon',{...context,weaponId:weapon.id} /* weapon action */);
} // parseOrder
