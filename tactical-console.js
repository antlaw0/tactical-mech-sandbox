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
export function parseOrder(input,{units=[],targets=[],activeId,width,height} /* public context */){
 if(typeof input!=='string'||input.length>240)return fail('Enter one order, up to 240 characters.');
 const text=normalize(input);
 if(!text)return fail('Enter an order. For example: Atlas move to G3.');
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
 if(!order)return fail('Order not recognized. See command examples. Enter one order at a time.');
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
