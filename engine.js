import {accuracyBonus,reactionBonus,effectiveEvasion,supportAmount,ewRange} from './personnel.js?v=382';
import {scenarioById,validateScenario} from './scenarios.js?v=382';
import {bodySlam,deriveBuild,presetBuild,presets,movementFor,makeInstance} from './equipment.js?v=330';
export const weapons = [
 {id:'autocannon',type:'kinetic',apCost:1,accuracy:.9,name:'Autocannon', min:1,max:4,damage:22,kind:'gun'}, // weapon
 {id:'laser',type:'energy',apCost:1,accuracy:.9,name:'Laser', min:1,max:6,damage:16,kind:'laser'}, // weapon
 {id:'missile',type:'explosive',apCost:1,accuracy:.9,name:'Missile', min:3,max:8,damage:30,kind:'missile'} // weapon
]; 
export const terrain = new Map([['3,3','concrete barrier'],['3,4','concrete barrier'],['3,5','concrete barrier'],['6,5','rock'],['6,6','rock'],['7,2','scrap barricade'],['7,3','scrap barricade']]);
export const walls = new Set(terrain.keys());
export const coverType=(x,y,g)=>{const t=terrainOf(g).get(key(x,y));return !t?'open':t==='scrap barricade'?'low':'full';}; // terrain classification
export const key=(x,y)=>x+','+y;
export const coord=(x,y)=>String.fromCharCode(65+y)+(x+1);
export const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const alive=u=>u.hp>0;
export function seededRandom(seed){
 let state=seed>>>0;
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}; // generator
} // seededRandom
export function createUnit(spec){
 const maxMP=spec.maxMP??4,maxAP=spec.maxAP??2;
 return {aim:0,braced:false,evading:false,overwatch:null,activeShield:null,accuracy:0,evasion:0,resistances:{},weaponIds:weapons.map(w=>w.id),profile:'assault',controller:spec.team==='friendly'?'player':'ai',maxMP,maxAP,mp:maxMP,ap:maxAP,...spec}; // unit
} // createUnit
export function weaponsFor(u){
 return u?(u.equippedWeapons??weapons.filter(w=>!u.weaponIds||u.weaponIds.includes(w.id))):[];
} // weaponsFor
export function attacksFor(u){
 return u?[...weaponsFor(u),bodySlam]:[];
} // attacksFor keeps intrinsic actions separate from mounted equipment
export const ammoTypes={light:{weight:.1,storage:1},heavy:{weight:.4,storage:2},missile:{weight:2,storage:5},artillery:{weight:4,storage:10}}; // ammo definitions
const reservePresets={atlas:{heavy:6,missile:3},viper:{light:12},reaper:{light:15},titan:{heavy:10,missile:5},wraith:{heavy:4,missile:1}}; // provisional mission reserves
export function ammoWeight(u){
 let total=0;
 for(const [type,info] of Object.entries(ammoTypes))total+=(u.reserves?.[type]??0)*info.weight;
 for(const w of weaponsFor(u))if(w.ammoType)total+=(u.magazines?.[w.id]??0)*ammoTypes[w.ammoType].weight;
 return Math.round(total*100)/100;
} // ammoWeight
export function reserveStorage(u){
 return Object.entries(ammoTypes).reduce((sum,[type,info])=>sum+(u.reserves?.[type]??0)*info.storage,0);
} // reserveStorage
export function refreshWeight(u){
 if(!u.build)return;
 const weight=Math.round((u.dryWeight+ammoWeight(u))*100)/100,m=movementFor(u.build.baseMP,weight,u.build.capacity);
 u.build={...u.build,weight,weightRatio:m.ratio,weightPenalty:m.penalty,maxMP:m.movement};
 u.maxMP=m.movement;
} // refreshWeight
export function buildUnit(spec,items,loadout={}){
 const d=deriveBuild(items);
 if(!d.valid)throw new Error(d.errors.join('. '));
 const u=createUnit({...spec,items,build:d,hp:d.armor,max:d.armor,maxMP:d.maxMP,maxAP:d.maxAP,mp:d.maxMP,ap:d.maxAP,maxRP:d.maxRP,rp:d.maxRP,accuracy:d.accuracy,evasion:d.evasion,stability:d.stability,agility:d.agility,resistances:d.resistances,equippedWeapons:d.weapons,abilities:d.abilities,utilityUses:Object.fromEntries(d.abilities.filter(v=>v.uses!==undefined).map(v=>[v.id,v.uses])),dryWeight:d.weight,maxEnergy:d.energy,energy:d.energy,energyRegen:d.regen,reserves:{light:0,heavy:0,missile:0,artillery:0,...(loadout.reserves??reservePresets[spec.id]??{})},magazines:Object.fromEntries(d.weapons.filter(w=>w.ammoType).map(w=>[w.id,loadout.magazines?.[w.id]??w.magazine]))}); // constructed unit
 for(const [type,n] of Object.entries(u.reserves))if(!ammoTypes[type]||!Number.isInteger(n)||n<0)throw new Error('Invalid reserve ammunition: '+type);
 for(const w of d.weapons.filter(w=>w.ammoType))if(!Number.isInteger(u.magazines[w.id])||u.magazines[w.id]<0||u.magazines[w.id]>w.magazine)throw new Error('Invalid magazine: '+w.name);
 if(reserveStorage(u)>d.storage)throw new Error('Ammunition storage exceeded');
 refreshWeight(u);
 if(u.build.weightRatio>2)throw new Error('Loaded weight exceeds 200 percent');
 u.mp=u.maxMP;
 return u;
} // buildUnit
export function defaultLoadout(id){
 return {items:presetBuild(id,presets[id]),reserves:{...reservePresets[id]},magazines:{}}; // fresh preset
} // defaultLoadout
export function newGame(seed=Date.now(),loadouts={},scenario='scrap-yard'){
 const config=validateScenario(typeof scenario==='string'?scenarioById(scenario):scenario);
 const mapTerrain=new Map(config.terrain.map(([x,y,type])=>[key(x,y),type]));
 const units=config.units.map(spec=>{
  const loadout=loadouts[spec.id]??(spec.build==='atlas'||spec.build==='viper'?loadouts[spec.build]:undefined)??defaultLoadout(spec.build);
  const {build,...unitSpec}=spec;
  unitSpec.tacticalIntelligence??=training[build]??3;
  const items=loadout.items.map(item=>({...item,slots:[...item.slots]}));
  const module=spec.team==='enemy'&&config.enemyModules?.[build];
  if(module&&!loadouts[spec.id]&&!items.some(item=>item.definitionId===module[0])&&!items.some(item=>item.slots.includes(module[1])))items.push(makeInstance(module[0],[module[1]],spec.id+'-scenario-module'));
  return buildUnit(unitSpec,items,loadout);
 }); // units
 const game={round:1,done:false,seed,random:seededRandom(seed),scenario:config.id,scenarioName:config.name,width:config.width,height:config.height,terrain:mapTerrain,walls:new Set(mapTerrain.keys()),units}; // game
 if(config.objective){
  game.objective={...config.objective};game.completedRounds=0;
  game.objects=(config.objects??[]).map(o=>({...o,max:o.hp,object:true,team:'enemy',resistances:{}})); // stationary, never activated
 } // mission rules remain independent of strategic data
 if(config.fog){
  game.fog={...config.fog,contacts:{friendly:new Map(),enemy:new Map()},history:{friendly:new Map(),enemy:new Map()}}; // team knowledge
  updateContacts(game);
 } // initialize detection
 return game;
} // newGame
export const widthOf=g=>g?.width??10;
export const heightOf=g=>g?.height??10;
export const terrainOf=g=>g?.terrain??terrain;
export const wallsOf=g=>g?.walls??walls;
export const inBounds=(g,x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<widthOf(g)&&y>=0&&y<heightOf(g);
export const objectAt=(g,x,y)=>(g?.objects??[]).find(o=>alive(o)&&o.x===x&&o.y===y);
export function blocked(g,x,y){
 return !inBounds(g,x,y)||wallsOf(g).has(key(x,y))||!!objectAt(g,x,y)||g.units.some(u=>alive(u)&&u.x===x&&u.y===y);
} // blocked
export function cover(u,attacker,g){
 return !!attacker&&sightDetails(attacker,u,g).low.length>0;
} // cover
export function reachable(g,u){
 const q=[{x:u.x,y:u.y,cost:0}],seen=new Set([key(u.x,u.y)]);
 for(let i=0;i<q.length;i++){
  const p=q[i];
  if(p.cost>=u.mp)continue;
  for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
   const x=p.x+dx,y=p.y+dy,k=key(x,y);
   if(seen.has(k)||blocked(g,x,y))continue;
   seen.add(k);q.push({x,y,cost:p.cost+1,path:[...(p.path??[]),{x,y}]}); // destination
  } // directions
 } // queue
 return q.slice(1);
} // reachable
export function sightDetails(a,b,g,{blast=false}={}){
 const blockers=[],low=[],seen=new Set();
 function inspect(x,y){
  if((x===a.x&&y===a.y)||(x===b.x&&y===b.y))return;
  const k=key(x,y);if(seen.has(k))return;seen.add(k);
  const type=terrainOf(g).get(k),classification=coverType(x,y,g);
  const u=!blast&&g?.units.find(u=>alive(u)&&u.x===x&&u.y===y);
  if(classification==='full')blockers.push({x,y,type}); // full cover
  else if(classification==='low')low.push({x,y,type}); // low cover
  else if(objectAt(g,x,y))blockers.push({x,y,type:objectAt(g,x,y).name}); // objects block direct sight and blast propagation until destroyed
  else if(u)blockers.push({x,y,type:u.team+' mech '+(g.displayName?.(u)??u.name)}); // mech
 } // inspect
 let x=a.x,y=a.y;const dx=b.x-x,dy=b.y-y,nx=Math.abs(dx),ny=Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy);
 let ix=0,iy=0;
 while(ix<nx||iy<ny){
  const d=(1+2*ix)*ny-(1+2*iy)*nx;
  if(d===0){
   if(coverType(x+sx,y,g)==='full'&&coverType(x,y+sy,g)==='full'){
    for(const p of [{x:x+sx,y},{x,y:y+sy}])blockers.push({...p,type:terrainOf(g).get(key(p.x,p.y))}); // sealed corner
   } // sealed corner
   x+=sx;y+=sy;ix++;iy++;
  }else if(d<0){x+=sx;ix++;}else{y+=sy;iy++;} // grid step
  inspect(x,y);
 } // traversal
 return {blockers,low,corners:[]}; // firing line
} // sightDetails
export function sightBlockers(a,b,g){return sightDetails(a,b,g).blockers;} // sightBlockers
export function partialCover(a,b,g){return sightDetails(a,b,g).low.length>0;} // partialCover
export function sight(a,b,g){return sightBlockers(a,b,g).length===0;} // sight
export function squareTarget(g,x,y){
 return g?.units.find(u=>alive(u)&&u.x===x&&u.y===y)??objectAt(g,x,y)??{x,y,square:true,name:coord(x,y)};
} // squareTarget
export function directContact(g,observer,target){
 return !g.fog?sight(observer,target,g):distance(observer,target)<=g.fog.sightRange&&sight(observer,target,{...g,units:[]}); // terrain visibility
} // directContact
export function detected(g,team,unit){
 return !!unit&&(!g.fog||unit.team===team||g.fog.contacts[team].has(unit.id)); // current squad knowledge
} // detected
export function knownGame(g,team){
 return g?.fog?{...g,fog:null,units:g.units.filter(unit=>detected(g,team,unit))}:g; // preview and planning view
} // knownGame
export function lastKnown(g,team){
 return [...(g.fog?.history[team].values()??[])].filter(contact=>!g.fog.contacts[team].has(contact.id)); // lost contacts
} // lastKnown
const activeScan={id:'active-scan',name:'Active scan',effect:'scan',target:'enemy',range:8,ap:2,energy:12}; // standard analysis
export const radarJammed=unit=>!!unit?.radarJammed;
export function intelligenceLevel(g,team,unit){
 if(!g.fog?.electronicWarfare||unit.team===team)return 3;
 return g.fog.contacts[team].get(unit.id)?.level??0;
} // intelligenceLevel
export function contactName(g,team,unit){
 return !g.fog?.electronicWarfare||unit.team===team?unit.name:g.fog.history[team].get(unit.id)?.name??'Unidentified contact'; // avoid exposing actual names
} // contactName
function hasPart(unit,id){
 return unit.items?.some(item=>item.definitionId===id);
} // hasPart
function sensorLevel(g,observer,target){
 const advanced=hasPart(observer,'advanced-radar');
 if(!radarJammed(observer)&&!hasPart(target,'signal-mask')&&distance(observer,target)<=g.fog.sensorRange+(advanced?2:0))return advanced?3:1;
 return 0;
} // sensorLevel
export function endRadarJam(g,team){
 if(!g.fog?.electronicWarfare)return;
 for(const unit of g.units.filter(unit=>unit.team===team&&radarJammed(unit))){
  unit.radarJammed=false;
  if(team==='friendly'&&alive(unit))g.onIntel?.(unit.name+' radar restored.','select');
 } // expire after the affected squad acts
 updateContacts(g);
} // endRadarJam
function updateContacts(g){
 if(!g.fog)return;
 for(const team of ['friendly','enemy']){
  const previous=g.fog.contacts[team],current=new Map(),history=g.fog.history[team];
  const observers=g.units.filter(unit=>unit.team===team&&alive(unit));
  for(const unit of g.units.filter(unit=>unit.team!==team&&alive(unit))){
   const detection=Math.max(0,...observers.map(observer=>Math.max(sensorLevel(g,observer,unit),directContact(g,observer,unit)?2:0)));
   if(!detection)continue;
   const prior=history.get(unit.id);
   const level=g.fog.electronicWarfare?Math.max(detection,prior?.level??0):3;
   g.fog.contactNumbers??={friendly:new Map(),enemy:new Map()}; // independent labels per squad
   const numbers=g.fog.contactNumbers[team];
   if(!numbers.has(unit.id))numbers.set(unit.id,numbers.size+1);
   const name=level>=2?unit.name:'Radar contact '+numbers.get(unit.id);
   const contact={id:unit.id,name,x:unit.x,y:unit.y,round:g.round,level}; // observed position
   current.set(unit.id,contact);history.set(unit.id,contact);
   if(team==='friendly'&&!previous.has(unit.id))g.onIntel?.('Contact '+(g.fog.seen?.has(unit.id)?'regained: ':'gained: ')+contact.name+' at '+coord(unit.x,unit.y)+'.','select');
  } // detect opponents
  for(const [id,contact] of previous){
   if(current.has(id))continue;
   if(!alive(g.units.find(unit=>unit.id===id))){history.delete(id);continue;} // observed destruction
   if(team==='friendly')g.onIntel?.('Contact lost: '+contact.name+'. Last seen at '+coord(contact.x,contact.y)+', round '+contact.round+'.','select');
  } // contacts no longer tracked
  if(team==='friendly'){
   g.fog.seen??=new Set();
   for(const id of current.keys())g.fog.seen.add(id);
  } // persistent first-contact history
  g.fog.contacts[team]=current;
 } // teams
} // updateContacts
function scoutPlan(g,u){
 const last=lastKnown(g,u.team).filter(contact=>contact.x!==u.x||contact.y!==u.y).sort((a,b)=>distance(u,a)-distance(u,b))[0];
 const goal=last??(u.profile==='scout'||u.profile==='assault'?g.fog.waypoint:null);
 if(!goal)return null;
 const p=reachable(knownGame(g,u.team),u).sort((a,b)=>distance(a,goal)-distance(b,goal)||a.cost-b.cost)[0];
 return p&&distance(p,goal)<distance(u,goal)?{p}:null; // advance toward a known location
} // scoutPlan
function presentFogAction(g,actor,action,result){
 if(!g.fog||!result.ok||action.type==='move')return;
 const visible=detected(g,'friendly',actor);
 if(action.type!=='attack'){
  if(visible&&actor.team==='enemy'){
   const name=contactName(g,'friendly',actor);
   const message=intelligenceLevel(g,'friendly',actor)>=2&&action.type!=='utility'?result.message:name+' '+({aim:'aims',brace:'braces',evade:'evades',reload:'reloads',overwatch:'sets overwatch',utility:result.effect==='jam'?'jams radar':'uses a utility'}[action.type]??'acts')+'.';
   g.onIntel?.(message,result.sound,{actor:name,type:action.type,effect:result.effect});
  } // observable enemy action
  return;
 } // non-attack actions
 const primary=action.target;
 const hits=result.affected.length?result.affected:!primary.square&&result.damage?[{unit:primary,damage:result.damage}]:[]; // damage attribution
 const visibleHits=hits.filter(entry=>detected(g,'friendly',entry.unit));
 // Capture exactly the damage disclosed to the squad before contacts refresh.
 result.confirmedHits=visibleHits.map(entry=>entry.unit.id);
 if(!visible&&!visibleHits.length)return;
 result.reportedAttack=true;
 result.confirmedMiss=actor.team==='friendly'&&!primary.square&&detected(g,'friendly',primary)&&!result.hit&&!visibleHits.length;
 const shooter=visible?contactName(g,'friendly',actor):null;
 const identified=visible&&intelligenceLevel(g,'friendly',actor)>=2;
 const strike=action.weapon.melee;
 const subject=visible?shooter+(strike?' uses':' fires')+(identified?' '+action.weapon.name:'')+(detected(g,'friendly',primary)&&!primary.square?(strike?' against ':' at ')+contactName(g,'friendly',primary):'')+'.':'Fire from an unidentified attacker.';
 const details=visibleHits.map(({unit,damage})=>contactName(g,'friendly',unit)+' takes '+damage+' damage.'+(alive(unit)?'':' Destroyed.')).join(' ');
 const attack={blastDistance:result.blastDistance,impact:!!result.impact,damage:visibleHits.reduce((sum,h)=>sum+h.damage,0),hit:visible?result.hit:visibleHits.length>0,critical:visible&&result.critical,destroyed:visibleHits.some(({unit})=>!alive(unit))}; // observable attack outcome
 g.onIntel?.((action.reaction?'Overwatch. ':'')+subject+(identified?result.aimText:'')+' '+(result.critical&&visible?'Critical hit. ':'')+(details||'No confirmed damage.')+(actor.team==='friendly'&&!action.reaction?' '+actor.ap+' AP remaining.':''),visible?(identified?action.weapon.definitionId??result.sound:'gun'):'',{
  actor:shooter,type:'attack',reaction:action.reaction,attack,
  text:(action.reaction?'Overwatch. ':'')+(identified?(strike?'Uses ':'Fires ')+action.weapon.name.split(' (')[0]+'.'+result.aimText+' ':visible?'Attacks. ':'Unidentified fire. ')+(attack.critical?'Critical. ':'')+(details|| (attack.hit?'Hit.':'Miss.'))
 }); // player-facing observation
} // presentFogAction
export function currentResistance(u,type){
 const shield=abilitiesFor(u).find(v=>v.id===u?.activeShield);
 return Math.max(-.5,Math.min(.75,(u?.resistances?.[type]??0)+(shield?.resistances?.[type]??0)));
} // currentResistance
export function effectiveResistance(w,u){
 const raw=currentResistance(u,w.type);
 return raw>0?raw*(1-Math.max(0,Math.min(1,w.penetration??0))):raw;
} // effectiveResistance
export function resistanceText(u){
 return ['kinetic','energy','explosive'].map(type=>{const n=Math.round(currentResistance(u,type)*100);return type+' '+(n<0?'vulnerability '+(-n):'resistance '+n)+' percent';}).join('. ');
} // resistanceText
export const pilotEvasion=u=>effectiveEvasion(u?.evasion??0,u?.pilotRatings); // effective passive evasion
export function stanceBonus(u,type){
 return type==='brace'?(u?.stability??.20):Math.max(0,Math.min(u?.agility??.20,.35-effectiveEvasion(u?.evasion??0,u?.pilotRatings)));
} // stanceBonus
function damageAgainst(w,u,multiplier=1){
 const resistance=effectiveResistance(w,u);
 return Math.max(0,Math.floor(w.damage*multiplier*(1-resistance)*(u.braced?1-stanceBonus(u,'brace'):1)));
} // damageAgainst
export function blastPreview(a,impact,w,g,criticalTarget=null){
 const results=[],radius=w.blastRadius??0,originType=coverType(impact.x,impact.y,g);
 for(const u of [...(g?.units??[]),...(g?.objects??[])]){
  if(!alive(u))continue;
  const d=distance(impact,u);
  if(d>radius)continue;
  // A wall impact cannot transmit to its far side.
  if(originType==='full'&&(u.x-impact.x)*(a.x-impact.x)+(u.y-impact.y)*(a.y-impact.y)<=0)continue;
  const line=sightDetails(impact,u,g,{blast:true});
  if(line.blockers.length)continue;
  const multiplier=Math.pow(w.blastFalloff??.5,d)*Math.pow(.5,line.low.length)*(originType==='low'&&d>0?.5:1);
  const damage=damageAgainst(w,u,multiplier*(u===criticalTarget?(w.criticalMultiplier??1.5):1));
  if(damage>0)results.push({unit:u,damage,distance:d});
 } // affected units
 return results;
} // blastPreview
export function scatterOptions(a,b,w,g){
 const options=[],radius=w.scatterRadius??0;
 for(let y=Math.max(0,b.y-radius);y<=Math.min(heightOf(g)-1,b.y+radius);y++){
  for(let x=Math.max(0,b.x-radius);x<=Math.min(widthOf(g)-1,b.x+radius);x++){
   const p={x,y};
   if(distance(p,b)>0&&distance(p,b)<=radius&&(w.indirect||sight(a,p,g)||(w.definitionId==='guided-missile'&&guidedPath(a,p,w,g))))options.push(p);
  } // columns
 } // rows
 return options;
} // scatterOptions
// A guided projectile may take a cardinal route with at most two turns.
export function guidedPath(a,b,w,g){
 const queue=[{x:a.x,y:a.y,dir:-1,turns:0,path:[]}],seen=new Set();
 for(let i=0;i<queue.length;i++){
  const p=queue[i];
  if(p.x===b.x&&p.y===b.y&&p.path.length>=w.min)return p.path;
  if(p.path.length>=w.max)continue;
  for(const [dir,[dx,dy]] of [[0,[0,-1]],[1,[1,0]],[2,[0,1]],[3,[-1,0]]]){
   const x=p.x+dx,y=p.y+dy,turns=p.turns+(p.dir!==-1&&p.dir!==dir?1:0);
   if(turns>2||!inBounds(g,x,y)||x===a.x&&y===a.y||p.path.some(v=>v.x===x&&v.y===y))continue;
   const end=x===b.x&&y===b.y;
   if(!end&&(coverType(x,y,g)!=='open'||objectAt(g,x,y)||g?.units.some(u=>alive(u)&&u.x===x&&u.y===y)))continue;
   const k=[x,y,dir,turns,p.path.length+1].join(',');
   if(seen.has(k))continue;seen.add(k);
   queue.push({x,y,dir,turns,path:[...p.path,{x,y}]}); // route
  } // directions
 } // search
 return null;
} // guidedPath
export const aimBonus=n=>[0,.10,.15,.175][Math.max(0,Math.min(3,n??0))]; // diminishing returns
export function clearAim(u){
 u.aim=0;u.aimWeapon=null;u.aimTarget=null;
} // clearAim
const aimKey=b=>b.square?'square:'+key(b.x,b.y):b.id;
export function chanceText(p,level){
 const estimate=level<3;
 const chance=estimate?p.estimatedChance:p.chance;
 if(!p.available)return '';
 return (p.aimLevel?'Level '+p.aimLevel+' Aim. ':p.aimLost?'Will lose Aim. ':'')+(estimate?'Estimated hit chance ':'Hit chance ')+Math.round(chance*100)+' percent. '+(p.criticalChance?Math.round(p.criticalChance*100)+' percent critical chance on hit. ':'');
} // chanceText
export function attackPreview(a,b,w,g){
 const reasons=[],equipped=attacksFor(a).find(v=>v.id===w.id);w=equipped??w;const cost=w.apCost??1;
 if(!a||!b||!alive(a)||(!b.square&&!alive(b))||g?.done||!inBounds(g,b.x,b.y))return {available:false,reasons:['Combatant unavailable'],cost,chance:0,damage:0}; // invalid
 const targetType=b.object?(a.team===b.team?'ally':'enemy'):b.square?(coverType(b.x,b.y,g)==='open'?'ground':'terrain'):a.team===b.team?'ally':'enemy';
 if(!(w.targetTypes??['enemy']).includes(targetType))reasons.push('Weapon cannot target '+targetType);
 if(!equipped)reasons.push('Weapon not equipped');
 if(a.ap<cost)reasons.push('Requires '+cost+' action points; '+a.ap+' remaining');
 const energyCost=w.energyCost??0,ammoCost=w.ammoCost??0,loaded=a.magazines?.[w.id]??0;
 if(energyCost>(a.energy??0))reasons.push('Requires '+energyCost+' Energy; '+(a.energy??0)+' remaining');
 if(ammoCost>loaded)reasons.push('Requires '+ammoCost+' loaded '+w.ammoType+' ammo; '+loaded+' remaining');
 const directRange=distance(a,b);let range=directRange,line=w.indirect?{blockers:[],low:[]}:sightDetails(a,b,g),guidedRoute=null;
 if(w.definitionId==='guided-missile'&&directRange>=w.min&&(line.blockers.length||line.low.length)){
  guidedRoute=guidedPath(a,b,w,g);
  if(guidedRoute){range=guidedRoute.length;line={blockers:[],low:[]};} // navigable route
 } // guided flight
 const blockers=line.blockers;
 if(range<w.min)reasons.push('Too close: range '+range+', minimum '+w.min);
 if(w.melee&&range>1)reasons.push('Requires an adjacent enemy, range 1. Current range '+range);
 else if(range>w.max)reasons.push('Out of range: range '+range+', maximum '+w.max);
 if(blockers.length)reasons.push('Line of sight blocked by '+blockers.map(p=>p.type+' at '+coord(p.x,p.y)).join('; '));
 const covered=line.low.length>0;
 const rangePenalty=Math.max(0,range-w.min)*(w.falloff??0);
 const aimLevel=(!a.aimWeapon||a.aimWeapon===w.id&&a.aimTarget===aimKey(b))?a.aim??0:0;
 const accuracy=Math.max(.05,(w.accuracy??.9)+(a.accuracy??0)+accuracyBonus(a.pilotRatings,w)+aimBonus(aimLevel)-rangePenalty);
 const coverMultiplier=Math.pow(.5,line.low.length);
 const unobstructedByEvasion=accuracy*coverMultiplier;
 const passiveEvasion=b.square?0:pilotEvasion(b);
 const activeEvasion=!b.square&&b.evading?stanceBonus(b,'evade'):0;
 const chance=Math.min(.95,Math.max(Math.min(.05,unobstructedByEvasion),unobstructedByEvasion-passiveEvasion-activeEvasion));
 // Keep the original cover miss probability. Additional misses from evasion scatter.
 const coverMiss=Math.min(1-chance,Math.min(accuracy,.95)*(1-coverMultiplier));
 const baseChance=chance+coverMiss;
 const damage=damageAgainst(w,b);
 const blast=w.blastRadius?blastPreview(a,b,w,g):[];
 const criticalChance=b.square?0:Math.min(1,(w.criticalChance??0)+aimLevel*.05);
 const estimatedChance=Math.min(.95,unobstructedByEvasion);
 const criticalDamage=criticalChance?damageAgainst(w,b,w.criticalMultiplier??1.5):damage;
 return {available:reasons.length===0,reasons,cost,chance,baseDamage:w.damage,estimatedChance,aimLevel,aimLost:!!a.aim&&!aimLevel,baseChance,coverMiss,criticalChance,criticalDamage,passiveEvasion,activeEvasion,damage,resistance:effectiveResistance(w,b),covered,low:line.low,range,rangePenalty,energyCost,ammoCost,loaded,blast,guidedRoute,indirect:!!w.indirect}; // preview
} // attackPreview
export function friendlyFireRisk(a,b,w,g,preview=attackPreview(a,b,w,g)){
 if(!w.blastRadius||!preview.available)return [];
 const risks=new Map();
 function add(affected,onTarget){
  for(const {unit,damage} of affected){
   if(unit.team!==a.team)continue;
   const risk=risks.get(unit.id)??{unit,onTarget:false,onMiss:false,maxDamage:0}; // exposure across possible impacts
   if(onTarget)risk.onTarget=true;else risk.onMiss=true;
   risk.maxDamage=Math.max(risk.maxDamage,damage);
   risks.set(unit.id,risk);
  } // friendly victims
 } // add impact
 add(preview.blast,true);
 if(preview.coverMiss>0)for(const impact of preview.low)add(blastPreview(a,impact,w,g),false);
 if(preview.baseChance<1)for(const impact of scatterOptions(a,b,w,g))add(blastPreview(a,impact,w,g),false);
 return [...risks.values()].sort((left,right)=>Number(right.maxDamage>=right.unit.hp)-Number(left.maxDamage>=left.unit.hp)); // lethal risks first
} // friendlyFireRisk
export function evasionText(preview){
 const parts=[];
 if(preview.passiveEvasion)parts.push(Math.round(preview.passiveEvasion*100)+' passive');
 if(preview.activeEvasion)parts.push(Math.round(preview.activeEvasion*100)+' from Evade');
 return parts.length?' Target evasion: '+parts.join(' and ')+' percentage points.':'';
} // evasionText
export function canFire(a,b,w,g){
 return attackPreview(a,b,w,g).available;
} // canFire
export function reloadPreview(a,w,g){
 const equipped=weaponsFor(a).find(v=>v.id===w?.id),reasons=[];
 if(!a||!alive(a)||g?.done||!equipped?.ammoType)return {available:false,reasons:['Weapon cannot be reloaded'],cost:0,amount:0}; // invalid
 w=equipped;
 const cost=w.reloadAP,loaded=a.magazines?.[w.id]??0,reserve=a.reserves?.[w.ammoType]??0,amount=Math.min(w.magazine-loaded,reserve);
 if(a.ap<cost)reasons.push('Requires '+cost+' action points; '+a.ap+' remaining');
 if(loaded>=w.magazine)reasons.push('Magazine full');
 if(!reserve)reasons.push('No '+w.ammoType+' reserve ammunition');
 return {available:reasons.length===0,reasons,cost,amount,loaded,reserve}; // preview
} // reloadPreview
export function tacticalPreview(g,u,type){
 const cost=type==='aim'?1:(type==='brace'||type==='evade')?2:0,reasons=[];
 if(!cost)reasons.push('Unknown tactical action');
 if(!u||!alive(u)||g?.done)reasons.push('Combatant unavailable');
 else{
  if(u.ap<cost)reasons.push('Requires '+cost+' AP; '+u.ap+' remaining');
  if(type==='aim'&&(u.aim??0)>=3)reasons.push('Already fully aimed');
  if(type==='brace'&&u.braced)reasons.push('Already braced');
  if(type==='evade'&&u.evading)reasons.push('Already evading');
 } // availability
 return {available:!reasons.length,cost,reasons}; // preview
} // tacticalPreview
export function overwatchPreview(g,u,w){
 const weapon=weaponsFor(u).find(v=>v.id===w?.id),reasons=[];
 if(!u||!alive(u)||g?.done||!weapon)return {available:false,cost:0,reasons:['Combatant or weapon unavailable']}; // invalid
 if(weapon.melee)reasons.push('Melee cannot use overwatch');
 if(u.overwatch)reasons.push('Already on overwatch');
 if((u.rp??0)<1)reasons.push('Requires one reaction point');
 if(u.ap<weapon.apCost)reasons.push('Requires '+weapon.apCost+' AP');
 if((weapon.energyCost??0)>(u.energy??0))reasons.push('Insufficient Energy');
 if((weapon.ammoCost??0)>(u.magazines?.[weapon.id]??0))reasons.push('Insufficient loaded ammunition');
 return {available:!reasons.length,cost:weapon.apCost,reasons}; // preview
} // overwatchPreview
function reactionPreview(g,u,target){
 const w=weaponsFor(u).find(w=>w.id===u.overwatch);
 if(!w||w.melee||!alive(u)||u.rp<1)return null;
 const shooter={...u,ap:w.apCost,aim:0,accuracy:(u.accuracy??0)-.15+reactionBonus(u.pilotRatings)}; // reserved AP, reaction penalty
 const p=attackPreview(shooter,target,w,g);
 return p.available?{weapon:w,preview:p}:null;
} // reactionPreview
export function movementThreat(g,u,x,y,path=reachable(g,u).find(v=>v.x===x&&v.y===y)?.path){
 if(!path)return [];
 const threats=[];
 for(const enemy of g.units.filter(v=>alive(v)&&v.team!==u.team&&v.overwatch)){
  let first;
  for(const step of path){
   const target={...u,...step,braced:false,evading:false,aim:0},sim={...g,units:g.units.map(v=>v===u?target:v)};
   const reaction=reactionPreview(sim,enemy,target);
   if(!reaction)continue;
   first??={enemy:g.displayName?.(enemy)??enemy.name,weapon:g.displayWeapon?.(enemy, reaction.weapon)??reaction.weapon.name,position:coord(step.x,step.y),chance:reaction.preview.chance,damage:reaction.preview.damage,destination:false}; // first trigger
   if(step.x===x&&step.y===y)first.destination=true;
  } // path
  if(first)threats.push(first);
 } // enemies
 return threats;
} // movementThreat
export const abilitiesFor=u=>u?.abilities??[];
export function missionAbilities(g,unit){
 const available=abilitiesFor(unit);
 return g?.fog?.electronicWarfare?[...available,activeScan]:available.filter(ability=>ability.effect!=='jam');
} // missionAbilities
export function utilityPreview(g,u,target,ability){
 const a=missionAbilities(g,u).find(v=>v.id===ability?.id),reasons=[];
 if(!u||!alive(u)||g?.done||!a||!target||!alive(target)||!g?.units.includes(target)||!g.units.includes(u))return {available:false,reasons:['Utility or target unavailable'],amount:0}; // invalid
 if(a.target==='self'&&target!==u||a.target==='ally'&&target.team!==u.team)reasons.push('Invalid utility target');
 if(distance(u,target)>(['scan','jam'].includes(a.effect)?ewRange(a.range,u.pilotRatings):a.range))reasons.push('Target out of range');
 if(a.target==='enemy'){
  if(target.team===u.team||!detected(g,u.team,target))reasons.push('Requires a detected hostile contact');
  if(a.effect==='scan'&&intelligenceLevel(g,u.team,target)>=3)reasons.push('Resistance profile already known');
  if(a.effect==='jam'&&radarJammed(target))reasons.push('Target radar already jammed');
  if(u.ap<a.ap)reasons.push('Requires '+a.ap+' AP');
  if(u.energy<a.energy)reasons.push('Requires '+a.energy+' Energy');
  return {available:!reasons.length,reasons,amount:0,cost:a.ap,energy:a.energy}; // electronic warfare
 } // hostile utility
 if(a.effect==='shield'){
  const off=u.activeShield===a.id,cost=off?0:a.ap,energy=off?0:a.energy;
  if(u.ap<cost)reasons.push('Requires '+cost+' AP');
  if(u.energy<energy)reasons.push('Requires '+energy+' Energy');
  return {available:!reasons.length,reasons,amount:0,cost,energy,off}; // shield toggle
 } // shield
 if(u.ap<a.ap)reasons.push('Requires '+a.ap+' AP');
 if(u.energy<a.energy)reasons.push('Requires '+a.energy+' Energy');
 if((u.utilityUses[a.id]??0)<1)reasons.push('No uses remaining');
 const amount=a.effect==='repair'?Math.min(supportAmount(a.amount,u.pilotRatings),target.max-target.hp):a.effect==='recharge'?Math.min(supportAmount(a.amount,u.pilotRatings),target.maxEnergy-target.energy):0;
 if(!amount)reasons.push('No benefit at current resources');
 return {available:!reasons.length,reasons,amount,cost:a.ap,energy:a.energy}; // utility preview
} // utilityPreview
function applyDamage(u,n){
 const damage=Math.min(u.hp,n);u.hp-=damage;
 return {damage}; // damage result
} // applyDamage
export function utilityChoice(g,u){
 if(!alive(u)||outcome(g))return null;
 let best=null;
 for(const a of missionAbilities(g,u).filter(ability=>ability.effect!=='scan'))for(const target of g.units){
  const p=utilityPreview(g,u,target,a);
  if(!p.available||a.effect==='shield')continue;
  const score=a.effect==='jam'?10:a.effect==='repair'?p.amount:p.amount*.35;
  if(score>=10&&(!best||score>best.score))best={type:'utility',ability:a,target,score}; // candidate
 } // choices
 return best;
} // utilityChoice
function resolveActionCore(g,a,action,random=g?.random??Math.random){
 if(action.type==='utility'){
  const ability=missionAbilities(g,a).find(v=>v.id===action.ability?.id),target=action.target,p=utilityPreview(g,a,target,ability);
  if(!p.available)return {ok:false,reasons:p.reasons}; // rejected
  lockMovement(g);a.ap-=p.cost;a.energy-=p.energy;
  if(ability.effect==='shield'){
   a.activeShield=p.off?null:ability.id;
   return {ok:true,type:'utility',effect:'shield',sound:'select',message:a.name+' '+(p.off?'deactivates ':'activates ')+ability.name+'. '+a.energy+' Energy remaining.'}; // toggle result
  } // shield
  if(ability.target==='enemy'){
   const name=contactName(g,a.team,target);
   if(ability.effect==='jam'){
    target.radarJammed=true;
    if(target.team==='friendly')g.onIntel?.(target.name+' radar jammed. Direct sight and shared contacts remain available.','select');
   }else{
    g.fog.history[a.team].get(target.id).level=3;
   } // targeted analysis
   updateContacts(g);
   const message=ability.effect==='jam'?a.name+' jams '+name+'.':'Scan complete. '+target.name+'. '+resistanceText(target)+'.';
   return {ok:true,type:'utility',effect:ability.effect,sound:'select',message}; // electronic warfare result
  } // hostile utility resolution
  a.utilityUses[ability.id]--;
  if(ability.effect==='repair')target.hp+=p.amount;
  else if(ability.effect==='recharge')target.energy+=p.amount;
  return {ok:true,type:'utility',sound:ability.effect==='repair'?'repair':'select',amount:p.amount,effect:ability.effect,message:a.name+' uses '+ability.name+' on '+target.name+'. '+ability.effect+' '+p.amount+'. '+a.ap+' AP remaining. '+a.utilityUses[ability.id]+' uses remaining.'}; // utility result
 } // utility
 if(action.type==='overwatch'){
  const p=overwatchPreview(g,a,action.weapon);
  if(!p.available)return {ok:false,reasons:p.reasons}; // rejected
  lockMovement(g);a.ap-=p.cost;a.overwatch=action.weapon.id;a.braced=false;a.evading=false;clearAim(a);
  return {ok:true,type:'overwatch',sound:'select',message:a.name+' reserves '+action.weapon.name+' for overwatch. '+a.ap+' AP remaining.'}; // reservation
 } // overwatch
 if(['aim','brace','evade'].includes(action.type)){
  const p=tacticalPreview(g,a,action.type);
  if(!p.available)return {ok:false,reasons:p.reasons}; // rejected
  if(g)lockMovement(g);
  a.ap-=p.cost;
  if(action.type==='aim')a.aim=(a.aim??0)+1;
  else{
   a.overwatch=null;a.braced=action.type==='brace';a.evading=action.type==='evade';
  } // replace the current stance
  const bonus=Math.round(stanceBonus(a,action.type)*100);
  const detail=action.type==='aim'?' aims. Level '+a.aim+'. Accuracy plus '+Math.round(aimBonus(a.aim)*1000)/10+' percentage points. Critical chance plus '+a.aim*5+' points.':a.braced?' braces. Incoming damage reduced by '+bonus+' percent.':' evades. Incoming hit chance reduced by up to '+bonus+' additional percentage points.';
  return {ok:true,type:action.type,sound:action.type==='evade'?'evade':'select',message:a.name+detail+' '+a.ap+' AP remaining.'}; // tactical result
 } // tactical action
 if(action.type==='reload'){
  const w=weaponsFor(a).find(v=>v.id===action.weapon?.id),p=reloadPreview(a,w,g);
  if(!p.available)return {ok:false,reasons:p.reasons}; // rejected
  lockMovement(g);
  a.ap-=p.cost;a.magazines[w.id]+=p.amount;a.reserves[w.ammoType]-=p.amount;
  return {ok:true,type:'reload',sound:'select',message:a.name+' reloads '+w.name+'. '+a.magazines[w.id]+' of '+w.magazine+' loaded. '+a.reserves[w.ammoType]+' '+w.ammoType+' reserve. '+a.ap+' action points remaining.'}; // result
 } // reload
 if(action.type==='move'){
  const p=g&&!g.done&&alive(a)&&movementRoute(g,a,action);
  if(!p)return {ok:false,reasons:['Destination unreachable']}; // rejected move
  if(a.team==='friendly'){(g.movementHistory??=[]).push({fog:g.fog?structuredClone(g.fog):null,id:a.id,x:a.x,y:a.y,mp:a.mp,aim:a.aim,aimWeapon:a.aimWeapon,aimTarget:a.aimTarget,braced:a.braced,evading:a.evading,overwatch:a.overwatch,toX:p.x,toY:p.y});} // reversible movement
  clearAim(a);a.braced=false;a.evading=false;a.overwatch=null;
  const sound=a.items?.find(item=>item.slots?.includes('mobility'))?.definitionId??'move';
  const reactions=[];let cost=0;
  for(const step of p.path){
   if(blocked(g,step.x,step.y)){
    if(a.team==='friendly')lockMovement(g,'Movement was interrupted.');
    if(g.fog&&a.team==='friendly')g.onIntel?.('Movement stopped before '+coord(step.x,step.y)+'.','select');
    break;
   } // actual occupancy still governs movement
   for(const observer of g.units)if(observer.aimTarget===a.id)clearAim(observer);
   a.x=step.x;a.y=step.y;a.mp--;cost++;
   if(g.fog){
    const wasVisible=detected(g,'friendly',a);
    const previous=g.fog.contacts.friendly;
    updateContacts(g);
    if(a.team==='friendly'&&g.movementHistory.length){
     for(const [id,contact] of g.fog.contacts.friendly){
      if(!previous.has(id))lockMovement(g,g.movementHistory.at(-1).fog.seen.has(id)?'Enemy contact regained.':'New enemy contact discovered.');
      else if(contact.level>previous.get(id).level)lockMovement(g,'New contact information revealed.');
      if(!g.movementHistory.length)break;
     } // check every step, even if contact is lost before arrival
    } // friendly movement
    if(wasVisible&&detected(g,'friendly',a))g.onIntel?.(contactName(g,'friendly',a)+' moves to '+coord(a.x,a.y)+'.',sound,{actor:contactName(g,'friendly',a),type:'move',text:'Moves to '+coord(a.x,a.y)+'.'});
   } // observe each movement step before reactions
   for(const enemy of g.units.filter(v=>alive(v)&&v.team!==a.team&&v.overwatch)){
    if(!alive(a)||outcome(g))break;
    if(!alive(enemy))continue;
    const reaction=reactionPreview(g,enemy,a);
    if(!reaction)continue;
    const w=reaction.weapon;
    const result=resolveAction(g,enemy,{type:'attack',target:a,weapon:w,reaction:true},random);
    if(result.ok)reactions.push({...result,actor:enemy.id,weapon:w.definitionId??w.id}); // reaction
    lockMovement(g,'Overwatch triggered.');
   } // watchers
   if(!alive(a)||outcome(g))break;
  } // path steps
  return {ok:true,type:'move',sound,cost,reactions,path:p.path.slice(0,cost),message:a.name+(alive(a)?' moves to ':' destroyed at ')+coord(a.x,a.y)+'. Movement remaining '+a.mp+'.'}; // result
 } // move
 if(action.type!=='attack')return {ok:false,reasons:['Unknown action']}; // unsupported
 const supplied=action.target;
 const b=supplied?.object?objectAt(g,supplied.x,supplied.y):supplied?.square?objectAt(g,supplied.x,supplied.y)??supplied:supplied;
 if(!b||supplied?.object&&b.id!==supplied.id)return {ok:false,reasons:['Mission object unavailable']}; // stale target
 const w=attacksFor(a).find(v=>v.id===action.weapon.id)??action.weapon;
 const reaction=action.reaction===true;
 if(reaction&&(a.overwatch!==w.id||!(a.rp>0)))return {ok:false,reasons:['No reserved reaction attack']}; // invalid reaction
 if(g?.fog&&!b.square&&!detected(g,a.team,b))return {ok:false,reasons:['Target contact lost']}; // no live lock
 const view=knownGame(g,a.team);
 const p=reaction?reactionPreview(view,a,b)?.preview:attackPreview(a,b,w,view);
 if(!p)return {ok:false,reasons:['Reaction unavailable']}; // invalid reaction
 if(!p.available)return {ok:false,reasons:p.reasons}; // rejected attack
 if(g)lockMovement(g);
 if(reaction)a.rp--;else a.ap-=p.cost;
 const aimText=p.aimLevel?' Level '+p.aimLevel+' Aim.':p.aimLost?' Aim lost.':'';
 if(p.aimLevel){a.aimWeapon=w.id;a.aimTarget=aimKey(b);} // bind on first committed attack
 else clearAim(a);
 if(!reaction){a.braced=false;a.evading=false;}a.overwatch=null;
 if(p.energyCost)a.energy-=p.energyCost;
 if(p.ammoCost){a.magazines[w.id]-=p.ammoCost;refreshWeight(a);} // consume on hit or miss
 const roll=random(),hit=roll<p.chance;
 // Reserve the upper share of successful rolls for critical hits, using one draw per shot.
 const criticalRoll=hit&&p.criticalChance?roll/p.chance:undefined;
 const critical=criticalRoll!==undefined&&criticalRoll>=1-p.criticalChance;
 let damage=0,details='',impact=b,affected=[];
 if(w.blastRadius){
  if(!hit){
   if(roll<p.baseChance&&p.low.length){
    // Conditional on a cover-related miss, choose the first failed cover crossing.
    const coverRoll=random()*(1-Math.pow(.5,p.low.length));
    let cumulative=0;
    impact=p.low.find((_,index)=>{cumulative+=Math.pow(.5,index+1);return coverRoll<cumulative;})??p.low[0];
   }else{
    const options=scatterOptions(a,b,w,g);
    impact=options.length?options[Math.min(options.length-1,Math.floor(random()*options.length))]:null;
   } // scatter
  } // miss
  affected=impact?blastPreview(a,impact,w,g,critical?b:null):[];
  for(const entry of affected){
   const applied=applyDamage(entry.unit,entry.damage);entry.damage=applied.damage;damage+=applied.damage;
  } // damage
  details=(critical?'Critical hit. ':hit?'Hit. ':'Miss. ')+(impact?'Explosion at '+coord(impact.x,impact.y)+'. ':'No impact on battlefield. ')+(affected.length?affected.map(e=>(e.unit.team===a.team?'Friendly fire: ':'')+e.unit.name+' takes '+e.damage+' damage. '+(alive(e.unit)?e.unit.hp+' armor remaining.':'Destroyed.')).join(' '):'Zero damage.');
 }else{
  const applied=hit&&!b.square?applyDamage(b,critical?p.criticalDamage:p.damage):{damage:0}; // direct damage
  damage=applied.damage;
  details=(hit?(critical?'Critical hit. ':'Hit. ')+damage+' damage.':'Miss. Zero damage.')+' '+(b.square?'Terrain unchanged.':alive(b)?b.name+' has '+b.hp+' armor remaining.':'Target destroyed.');
 } // direct attack
 if(!b.square&&!alive(b))clearAim(a);
 if(reaction){a.braced=false;a.evading=false;} // clear stance after the reaction resolves
 const message=(reaction?'Overwatch: ':'')+a.name+(w.melee?' uses ':' fires ')+w.name+(w.melee?' against ':' at ')+(b.square?coord(b.x,b.y):b.name)+'.'+aimText+' '+(p.guidedRoute?'Guided route via '+p.guidedRoute.map(v=>coord(v.x,v.y)).join(', ')+'. ':'')+(p.indirect?'Indirect fire. ':'')+details+' '+a.name+' has '+a.ap+' action points remaining.'+(p.energyCost?' '+a.energy+' Energy remaining.':'')+(p.ammoCost?' '+a.magazines[w.id]+' of '+w.magazine+' loaded; '+a.reserves[w.ammoType]+' '+w.ammoType+' reserve.':'');
 // Direct-only rockets have no detonation square on a miss.
 const blastDistance=w.type==='explosive'?(impact&&(hit||w.blastRadius)?distance(b,impact):null):undefined;
 return {ok:true,type:'attack',blastDistance,aimText,aimLevel:p.aimLevel,reaction,hit,critical,criticalRoll,criticalChance:p.criticalChance,damage,destroyed:!b.square&&!alive(b),sound:w.kind,message,impact,affected,destruction:affected.some(entry=>!alive(entry.unit))||(!b.square&&!alive(b)),chance:p.chance,baseChance:p.baseChance,passiveEvasion:p.passiveEvasion,activeEvasion:p.activeEvasion,roll,range:p.range,low:p.low,rangePenalty:p.rangePenalty,guidedRoute:p.guidedRoute,indirect:p.indirect}; // result
} // resolveAction
// Optional observer for manual battle diagnostics; no RNG changes.
export function resolveAction(g,a,action,random=g?.random??Math.random){
 const observing=typeof g?.onAction==='function';
 const before=observing?g.units.map(u=>({id:u.id,x:u.x,y:u.y,hp:u.hp,radarJammed:radarJammed(u),activeShield:u.activeShield,utilityUses:{...u.utilityUses},ap:u.ap,mp:u.mp,aim:u.aim,aimTarget:u.aimTarget,aimWeapon:u.aimWeapon,braced:u.braced,evading:u.evading,overwatch:u.overwatch,rp:u.rp,energy:u.energy,magazines:{...u.magazines},reserves:{...u.reserves}})):null; // snapshot
 const beforeObjects=observing?g.objects?.map(o=>({id:o.id,hp:o.hp})):undefined; // independent object diagnostics
 const result=resolveActionCore(g,a,action,random);
 if(g?.fog&&result.ok){
  presentFogAction(g,a,action,result);
  if(action.type==='attack')updateContacts(g);
 } // publish observed information after resolution
 if(observing){
 const after=g.units.map(u=>({id:u.id,x:u.x,y:u.y,hp:u.hp,radarJammed:radarJammed(u),activeShield:u.activeShield,utilityUses:{...u.utilityUses},ap:u.ap,mp:u.mp,aim:u.aim,aimTarget:u.aimTarget,aimWeapon:u.aimWeapon,braced:u.braced,evading:u.evading,overwatch:u.overwatch,rp:u.rp,energy:u.energy,magazines:{...u.magazines},reserves:{...u.reserves}})); // snapshot
 const relevant=new Set(before.filter((v,i)=>v.id===a?.id||v.id===action.target?.id||JSON.stringify(v)!==JSON.stringify(after[i])).map(v=>v.id)); // actor, target and changed units
 g.onAction({...(beforeObjects?{beforeObjects,afterObjects:g.objects.map(o=>({id:o.id,hp:o.hp}))}:{}),round:g.round,actor:a?.id,type:action.type,ability:action.ability?.id,reaction:action.reaction??false,weapon:action.weapon?.id,target:action.target?{id:action.target.id,x:action.target.x,y:action.target.y}:undefined,destination:action.type==='move'?{x:action.x,y:action.y}:undefined,before:before.filter(v=>relevant.has(v.id)),result:{confirmedMiss:result.confirmedMiss,reportedAttack:result.reportedAttack,confirmedHits:result.confirmedHits,ok:result.ok,reasons:result.reasons,message:result.message,amount:result.amount,effect:result.effect,path:result.path,hit:result.hit,critical:result.critical,aimText:result.aimText,aimLevel:result.aimLevel,criticalRoll:result.criticalRoll,criticalChance:result.criticalChance,damage:result.damage,chance:result.chance,baseChance:result.baseChance,passiveEvasion:result.passiveEvasion,activeEvasion:result.activeEvasion,roll:result.roll,range:result.range,rangePenalty:result.rangePenalty,guidedRoute:result.guidedRoute,blastDistance:result.blastDistance,indirect:result.indirect,low:result.low,impact:result.impact?{x:result.impact.x,y:result.impact.y}:undefined,affected:result.affected?.map(e=>({id:e.unit.id,damage:e.damage}))},after:after.filter(v=>relevant.has(v.id))}); // diagnostic event
 } // observing
 return result;
} // resolveAction
export function fire(a,b,w,g,random=g?.random??Math.random){
 const result=resolveAction(g,a,{type:'attack',target:b,weapon:w},random);
 return result.ok?result.message:null;
} // fire
export function move(g,u,x,y){
 return resolveAction(g,u,{type:'move',x,y}).ok;
} // move
export function objectiveStatus(g){
 const o=g.objective;
 if(o?.type==='demolition'){
  const objects=g.objects??[],destroyed=objects.filter(v=>!alive(v)).length;
  return 'Destroy arrays: '+destroyed+' of '+o.count+' destroyed.'+(destroyed>=o.count?' Objective complete.':' '+objects.filter(alive).map(v=>v.name+' at '+coord(v.x,v.y)+', '+v.hp+' of '+v.max+' armor').join('; ')+'.');
 } // public objective and position/armor information
 if(o?.type==='assassination'){
  const target=g.units.find(u=>u.id===o.targetId);
  return alive(target)?'Destroy '+target.name+' at '+coord(target.x,target.y)+', '+target.hp+' of '+target.max+' armor.':'Designated target destroyed.';
 } // live designation
 if(o?.type==='survival')return 'Survive: '+Math.min(g.completedRounds??0,o.rounds)+' of '+o.rounds+' hostile phases completed. '+(!g.units.some(u=>u.team==='enemy'&&alive(u))?'All hostiles eliminated; depot secured.':g.completedRounds>=o.rounds?'Survival objective complete.':'Eliminate all hostiles to finish early.');
 return 'Eliminate all hostile mechs.';
} // objectiveStatus
export function outcome(g){
 if(g.objective&&g.objective.type!=='elimination'){
  const friendly=g.units.some(u=>u.team==='friendly'&&alive(u)),enemy=g.units.some(u=>u.team==='enemy'&&alive(u));
  const o=g.objective;
  const achieved=o.type==='demolition'?(g.objects??[]).filter(v=>!alive(v)).length>=o.count:o.type==='assassination'?g.units.some(u=>u.id===o.targetId&&!alive(u)):!enemy||g.completedRounds>=o.rounds;
  if(!friendly)return achieved?'Draw. Objective completed but all friendly mechs destroyed.':'Defeat. All friendly mechs destroyed before objective completion.';
  if(achieved)return 'Victory! '+objectiveStatus(g);
  if(g.simulationDraw)return 'Draw. Developer simulation reached its round limit.';
  return '';
 } // objective-based missions never require the destruction of every hostile, unless elimination is selected
 if(!g.units.some(u=>u.team==='enemy'&&alive(u))&&!g.units.some(u=>u.team==='friendly'&&alive(u)))return 'Draw. All mechs destroyed.';
 if(!g.units.some(u=>u.team==='enemy'&&alive(u)))return 'Victory! All hostiles destroyed.';
 if(!g.units.some(u=>u.team==='friendly'&&alive(u)))return 'Defeat. All friendly mechs destroyed.';
 if(g.simulationDraw)return 'Draw. Developer simulation reached its round limit.';
 return '';
} // outcome
// Awareness uses a separate deterministic roll per unit and round. Replanning
// cannot reroll awareness or change the combat random stream.
export const training={brawler:1,reaper:2,atlas:3,viper:3,titan:4,wraith:5}; // scenario defaults
export function noticesOverwatch(g,u){
 let hash=2166136261;
 for(const ch of [g.seed??0,g.round??1,u.id].join(':'))hash=Math.imul(hash^ch.charCodeAt(0),16777619);
 hash=Math.imul(hash^(hash>>>16),0x7feb352d);
 hash=Math.imul(hash^(hash>>>15),0x846ca68b);
 return ((hash^(hash>>>16))>>>0)/4294967296<(u.tacticalIntelligence??3)/5;
} // noticesOverwatch
function planningView(g,u){
 const view=knownGame(g,u.team);
 if(!g.fog?.electronicWarfare)return view;
 const knownWatches=new Set(view.units.filter(v=>intelligenceLevel(g,u.team,v)>=2).map(v=>v.id));
 return {...view,knownWatches}; // unidentified contacts reveal no overwatch
} // planningView
function watchCost(u,shots,protect){
 const expected=shots.reduce((sum,q)=>sum+q.chance*expectedHitDamage(q),0);
 const health=Math.max(1,u.hp),fraction=Math.min(1,health/(u.max||health));
 const tolerance={assault:.55,scout:.85,defender:.75,sniper:1.8}[u.profile]??1;
 const lethal=shots.reduce((sum,q)=>sum+q.damage,0)>=health;
 return expected*tolerance*(protect ? .55 : 1)*(1+expected/health+1-fraction)+(lethal?35:0);
} // watchCost
export function tacticalRoutes(g,u){
 if(g.fog)return tacticalRoutes(planningView(g,u),u);
 const watchers=noticesOverwatch(g,u)?g.units.filter(v=>v.team!==u.team&&alive(v)&&v.overwatch&&v.rp>0&&(!g.knownWatches||g.knownWatches.has(v.id))):[];
 if(!watchers.length)return reachable(g,u);
 // A healthy defender can spend a known reaction before a weaker ally moves.
 const screen=new Set();
 if(u.profile==='defender'&&u.hp>u.max*.6){
  const later=g.units.slice(g.units.findIndex(v=>v.id===u.id)+1).filter(v=>v.team===u.team&&alive(v)&&v.hp<u.hp);
  for(const watcher of watchers)if(later.some(ally=>reactionPreview(g,watcher,ally)))screen.add(watcher.id);
 } // potential protection
 // Keep alternatives with distinct spent reactions. A watcher fires only once.
 const cache=new Map(),seen=new Map(),routes=new Map();
 let frontier=[{x:u.x,y:u.y,path:[],shots:new Map()}]; // origin
 for(let step=1;step<=u.mp&&frontier.length;step++){
  const next=new Map();
  for(const prev of frontier)for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
   const x=prev.x+dx,y=prev.y+dy,k=key(x,y);
   if(blocked(g,x,y)||prev.path.some(p=>p.x===x&&p.y===y))continue;
   if(!cache.has(k)){
    const target={...u,x,y,braced:false,evading:false,aim:0}; // movement clears stances
    const sim={...g,units:g.units.map(v=>v.id===u.id?target:v)}; // hypothetical square
    const triggers=[];
    for(const watcher of watchers){
     const q=reactionPreview(sim,watcher,target)?.preview;
     if(q)triggers.push([watcher.id,q]);
    } // known hostile reactions
    cache.set(k,triggers);
   } // square preview
   const shots=new Map(prev.shots);
   for(const [id,q] of cache.get(k))if(!shots.has(id))shots.set(id,q);
   const risk=watchCost(u,[...shots.values()],shots.size===1&&screen.has(shots.keys().next().value));
   const state=JSON.stringify([k,...[...shots.keys()].sort()]);
   if((seen.get(state)??Infinity)<=risk)continue;
   seen.set(state,risk);
   const path=[...prev.path,{x,y}]; // traversed squares
   next.set(state,{x,y,path,shots}); // next breadth layer
   const old=routes.get(k);
   if(!old||risk+.7*step<old.risk+.7*old.cost)routes.set(k,{x,y,path,cost:step,risk});
  } // legal adjacent moves
  frontier=[...next.values()];
 } // movement budget
 return [...routes.values()];
} // tacticalRoutes
function movementRoute(g,a,action){
 const view=knownGame(g,a.team);
 if(!action.path)return reachable(view,a).find(p=>p.x===action.x&&p.y===action.y);
 const path=action.path;
 if(!Array.isArray(path)||!path.length||path.length>a.mp)return null;
 let last=a;
 for(const p of path){
  if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||distance(last,p)!==1||blocked(view,p.x,p.y))return null;
  last=p;
 } // validate the planned route against current knowledge
 return last.x===action.x&&last.y===action.y?{x:last.x,y:last.y,path,cost:path.length}:null;
} // movementRoute
const profiles={assault:{risk:.15,cover:2,range:0},scout:{risk:.35,cover:3,range:0},defender:{risk:.6,cover:6,range:0},sniper:{risk:.45,cover:3,range:5}}; // AI weights
function expectedHitDamage(preview){
 return preview.damage+(preview.criticalChance??0)*((preview.criticalDamage??preview.damage)-preview.damage);
} // expectedHitDamage
function hitValue(target,damage){
 return Math.min(target.hp,damage)+(damage>=target.hp?20:0);
} // hitValue
export function expectedAttackValue(a,b,w,g,q,value){
 if(!w.blastRadius)return q.chance*value;
 const score=p=>blastPreview(a,p,w,g).reduce((sum,e)=>sum+(e.unit.team===a.team?-2:1)*(Math.min(e.unit.hp,e.damage)+(e.damage>=e.unit.hp?20:0)),0);
 let total=q.chance*value;
 if(q.low.length){
  const coverWeight=q.coverMiss/(1-Math.pow(.5,q.low.length));
  for(let i=0;i<q.low.length;i++)total+=coverWeight*Math.pow(.5,i+1)*score(q.low[i]);
 } // conditional cover impacts
 const options=scatterOptions(a,b,w,g);
 if(options.length)total+=(1-q.baseChance)*options.reduce((sum,p)=>sum+score(p),0)/options.length;
 return total;
} // expectedAttackValue
export function baselinePlan(g,u){return choosePlan(g,u,{scatterAware:false,proactiveReload:false});} // baselinePlan
// Estimate pressure at the current square with its present or projected resources.
function firingPotential(g,u,foes,weaponList,scatterAware){
 let best=0;
 for(const w of weaponList)for(const target of foes){
  const q=attackPreview(u,target,w,g);
  if(!q.available)continue;
  const shots=Math.min(Math.floor(u.ap/w.apCost),w.ammoCost?Math.floor(q.loaded/w.ammoCost):Infinity,w.energyCost?Math.floor(u.energy/w.energyCost):Infinity);
  const value=w.blastRadius?q.blast.reduce((sum,e)=>sum+(e.unit.team===u.team?-2:1)*hitValue(e.unit,e.damage),0):hitValue(target,q.damage);
  const primaryDamage=w.blastRadius?q.blast.find(e=>e.unit===target)?.damage??0:q.damage;
  const weighted=value+(primaryDamage?q.criticalChance*(hitValue(target,q.criticalDamage)-hitValue(target,primaryDamage)):0);
  const shot=scatterAware?expectedAttackValue(u,target,w,g,q,weighted):q.chance*weighted;
  best=Math.max(best,shots*shot);
 } // available firing options
 return best;
} // firingPotential
function reloadOpportunity(g,u,foes,choices,best,scatterAware){
 if(!choices.length)return null;
 const weapons=attacksFor(u);
 const potential=(unit,list=weapons)=>firingPotential(g,unit,foes,list,scatterAware); // current position
 const next={...u,aim:0,ap:u.maxAP,energy:Math.min(u.maxEnergy??Infinity,(u.energy??0)+(u.energyRegen??0))}; // next turn
 const now=Math.max(best.score,potential(u)),nextWithoutReload=potential(next);
 let choice=null,bestGain=0;
 for(const w of choices){
  const p=reloadPreview(u,w,g);
  const afterReload={...u,ap:u.ap-p.cost,magazines:{...u.magazines,[w.id]:p.loaded+p.amount}}; // simulated reload
  const recovery=Math.max(0,potential({...next,magazines:afterReload.magazines},[w])-nextWithoutReload);
  const remaining=potential(afterReload);
  // Preserve current firepower before valuing a shot in a future turn.
  if(remaining+1e-9<now)continue;
  if(recovery>bestGain){choice=w;bestGain=recovery;} // best reload opportunity
 } // empty magazines
 return choice;
} // reloadOpportunity
export function choosePlan(g,u,{scatterAware=true,proactiveReload=true}={}){
 if(g.fog){
  const view=planningView(g,u);
  return view.units.some(unit=>unit.team!==u.team&&alive(unit))?choosePlan(view,u,{scatterAware,proactiveReload}):scoutPlan(g,u);
 } // plan from current team contacts
 const foes=[...g.units,...(u.team==='friendly'?g.objects??[]:[])].filter(v=>alive(v)&&v.team!==u.team),profile=profiles[u.profile]??profiles.assault;
 let best=null,approach=null,fallback=null;
 const closeOnly=weaponsFor(u).every(w=>w.melee);
 // Route to a free neighbor of a known foe, even when a detour initially increases distance.
 if(closeOnly&&!attacksFor(u).some(w=>w.apCost<=u.ap&&(w.energyCost??0)<=(u.energy??0)))return null;
 if(closeOnly&&u.mp&&!foes.some(v=>distance(u,v)===1)){
  const path=reachable(g,{...u,mp:g.width*g.height}).find(p=>foes.some(v=>distance(p,v)===1));
  if(path&&path.cost>u.mp){
   const routes=tacticalRoutes(g,u);
   if(routes.some(p=>p.risk)){
    const remaining=new Map(path.path.map((point,i)=>[key(point.x,point.y),path.cost-i-1]));
    const score=p=>(remaining.get(key(p.x,p.y))??distance(p,path.path.at(-1)))+(p.risk??0);
    const safe=routes.sort((a,b)=>score(a)-score(b))[0];
    return safe&&score(safe)<path.cost?{p:safe}:null;
   } // avoid a dangerous melee approach
   const step=path.path[u.mp-1];
   return {p:{...step,cost:u.mp,path:path.path.slice(0,u.mp)}}; // approach beyond attack range
  } // multi-turn path
 } // melee approach
 const spots=[{x:u.x,y:u.y,cost:0},...tacticalRoutes(g,u)];
 for(const p of spots){
  const simulated={...u,x:p.x,y:p.y,aim:p.cost?0:u.aim,braced:!p.cost&&u.braced,evading:!p.cost&&u.evading};
  const simGame={...g,units:g.units.map(v=>v.id===u.id?simulated:v)};
  const exposure=foes.filter(v=>!v.object).reduce((sum,v)=>sum+Math.max(0,...attacksFor(v).map(w=>{const q=attackPreview({...v,ap:v.maxAP??2},simulated,w,simGame);return q.available?q.chance*expectedHitDamage(q):0;})),0);
  for(const v of foes){
   const d=distance(simulated,v);
   const advance=-(p.risk??0)-d-(sight(simulated,v,simGame)?0:4)-p.cost*.15-exposure*profile.risk*.1;
   if(!approach||advance>approach.score)approach={p,score:advance}; // approach
   for(const w of attacksFor(u)){
    const q=attackPreview(simulated,v,w,simGame);
    if(!q.available)continue;
    const value=w.blastRadius?q.blast.reduce((sum,e)=>sum+(e.unit.team===u.team?-2:1)*(Math.min(e.unit.hp,e.damage)+(e.damage>=e.unit.hp?20:0)),0):hitValue(v,q.damage);
    if(value<=0)continue;
    const baseDamage=w.blastRadius?q.blast.find(e=>e.unit===v)?.damage??0:q.damage;
    const adjusted=value+(baseDamage>0?q.criticalChance*(hitValue(v,q.criticalDamage)-hitValue(v,baseDamage)):0);
    const score=(scatterAware?expectedAttackValue(simulated,v,w,simGame,q,adjusted):q.chance*adjusted)-p.cost*.7-(p.risk??0)-exposure*profile.risk+(cover(simulated,v,simGame)?profile.cover:0)-(profile.range?Math.abs(d-profile.range)*1.5:0);
    if(w.fallback){
     if(!fallback||score>fallback.score)fallback={p,target:v,weapon:w,score}; // reserve for a lack of other attacks
    }else if(!best||score>best.score)best={p,target:v,weapon:w,score}; // best equipped attack
   } // weapons
  } // targets
  for(const w of weaponsFor(u).filter(w=>w.blastRadius)){
   const cells=new Map();
   for(const v of foes)for(let dy=-w.blastRadius;dy<=w.blastRadius;dy++)for(let dx=-w.blastRadius;dx<=w.blastRadius;dx++){
    const x=v.x+dx,y=v.y+dy;if(Math.abs(dx)+Math.abs(dy)>w.blastRadius||!inBounds(g,x,y))continue;
    cells.set(key(x,y),squareTarget(simGame,x,y));
   } // candidate impacts
   for(const v of cells.values()){
    if(!v.square)continue;
    const q=attackPreview(simulated,v,w,simGame);if(!q.available)continue;
    const value=q.blast.reduce((sum,e)=>sum+(e.unit.team===u.team?-2:1)*(Math.min(e.unit.hp,e.damage)+(e.damage>=e.unit.hp?20:0)),0);
    if(value<=0)continue;
    const score=(scatterAware?expectedAttackValue(simulated,v,w,simGame,q,value):q.chance*value)-p.cost*.7-(p.risk??0)-exposure*profile.risk;
    if(!best||score>best.score)best={p,target:v,weapon:w,score}; // square attack
   } // targets
  } // area weapons
 } // positions
 if(best?.p.risk&&best.score<=0)best=null;
 if(fallback?.p.risk&&fallback.score<=0)fallback=null;
 best??=fallback;
 const reloads=weaponsFor(u).filter(w=>w.ammoType&&(u.magazines?.[w.id]??0)<w.ammoCost&&reloadPreview(u,w,g).available).sort((a,b)=>b.damage-a.damage);
 const reload=best?(proactiveReload?reloadOpportunity(g,u,foes,reloads,best,scatterAware):null):reloads[0];
 if(reload)return {p:{x:u.x,y:u.y,cost:0},reload}; // load a better option
 return best??approach;
} // choosePlan
// Use remaining MP after attacks to reduce exposure without abandoning useful range.
export function retreatPlan(g,u){
 if(g.fog)return retreatPlan(planningView(g,u),u); // use known threats
 if(!alive(u)||!u.mp||outcome(g))return null;
 const foes=g.units.filter(v=>alive(v)&&v.team!==u.team);
 if(weaponsFor(u).every(w=>w.melee))return null; // retain contact
 function score(p){
  const me={...u,x:p.x,y:p.y,aim:p.cost?0:u.aim,braced:!p.cost&&u.braced,evading:!p.cost&&u.evading},sim={...g,units:g.units.map(v=>v===u?me:v)};
  let risk=0;
  for(const v of foes){
   const ready={...v,aim:0,braced:false,evading:false,ap:v.maxAP,mp:v.maxMP,energy:Math.min(v.maxEnergy??Infinity,(v.energy??0)+(v.energyRegen??0))};
   const shots=attacksFor(ready).map(w=>{
    const q=attackPreview(ready,me,w,sim);
    return q.available?q.chance*expectedHitDamage(q)*Math.min(Math.floor(ready.ap/w.apCost),w.ammoCost?Math.floor((ready.magazines?.[w.id]??0)/w.ammoCost):Infinity,w.energyCost?Math.floor(ready.energy/w.energyCost):Infinity):0;
   }); // possible weapons
   risk+=Math.max(0,...shots);
  } // opposing mechs
  const nearest=Math.min(...foes.map(v=>distance(me,v)));
  const ideal=u.profile==='sniper'?5:Math.max(2,Math.min(4,...weaponsFor(u).map(w=>w.max)));
  return risk+(p.risk??0)+Math.abs(nearest-ideal)*2+p.cost*.5;
 } // score
 const start={x:u.x,y:u.y,cost:0}; // current position
 let best=start,bestScore=score(start);
 for(const p of tacticalRoutes(g,u)){
  const value=score(p);
  if(value<bestScore-1){best=p;bestScore=value;} // improve position
 } // reachable positions
 return best.cost?best:null;
} // retreatPlan
export function resetUnit(u){
 if(u.maxEnergy!==undefined)u.energy=Math.min(u.maxEnergy,u.energy+u.energyRegen);
 const shield=abilitiesFor(u).find(v=>v.id===u.activeShield);
 if(shield){if(u.energy>=shield.upkeep)u.energy-=shield.upkeep;else u.activeShield=null;} // pay upkeep after regeneration
 clearAim(u);u.braced=false;u.evading=false;u.overwatch=null;u.mp=u.maxMP;u.ap=u.maxAP;if(u.maxRP!==undefined)u.rp=u.maxRP;
} // resetUnit
// Aim only with surplus AP that cannot buy another shot of the chosen weapon.
export function aimCount(g,u,plan){
 if(!plan?.weapon||!plan.target)return 0;
 const w=plan.weapon,q=attackPreview(u,plan.target,w,g);
 if(!q.available||q.aimLost)return 0;
 const affordable=Math.min(Math.floor(u.ap/w.apCost),w.ammoCost?Math.floor((u.magazines?.[w.id]??0)/w.ammoCost):Infinity,w.energyCost?Math.floor(u.energy/w.energyCost):Infinity);
 const limit=Math.min(3-(u.aim??0),u.ap-affordable*w.apCost);
 let count=0,previous=q.chance,critical=q.criticalChance;
 for(let n=1;n<=limit;n++){
  const improved=attackPreview({...u,aim:(u.aim??0)+n},plan.target,w,g);
  if(improved.chance-previous+(improved.criticalChance-critical)*.5<.02)break;
  // Preserve two AP for defense when the shot is already reasonably accurate.
  if(previous>=.80&&u.ap-w.apCost-n<2&&u.ap-w.apCost>=2)break;
  count=n;previous=improved.chance;critical=improved.criticalChance;
 } // marginal improvement
 return count;
} // aimCount
export function shieldChoice(g,u){
 if(g.fog)return shieldChoice(knownGame(g,u.team),u); // use known threats
 if(!alive(u)||outcome(g))return null;
 const nearby=g.units.some(v=>alive(v)&&v.team!==u.team&&weaponsFor(v).some(w=>distance(v,u)<=w.max+(v.maxMP??0)));
 const active=abilitiesFor(u).find(v=>v.id===u.activeShield);
 const energyWeapon=Math.min(Infinity,...weaponsFor(u).filter(w=>w.energyCost).map(w=>w.energyCost));
 if(active&&(!nearby||u.energy<energyWeapon&&energyWeapon!==Infinity&&u.energyRegen<=active.upkeep))return {type:'utility',ability:active,target:u}; // conserve power
 if(active||!nearby)return null;
 const shield=abilitiesFor(u).filter(v=>v.effect==='shield'&&utilityPreview(g,u,u,v).available&&(energyWeapon===Infinity||u.energy-v.energy>=energyWeapon)).sort((a,b)=>b.upkeep-a.upkeep)[0];
 return shield?{type:'utility',ability:shield,target:u}:null; // activate
} // shieldChoice
export function defensiveStanceChoice(g,u){
 if(g.fog)return defensiveStanceChoice(knownGame(g,u.team),u); // use known threats
 if(outcome(g)||u.overwatch||u.braced||u.evading||!tacticalPreview(g,u,'brace').available)return null;
 const expected=type=>{
  const target={...u,braced:type==='brace',evading:type==='evade'};
  const scenario={...g,units:g.units.map(v=>v===u?target:v)};
  return assessThreat(scenario,target,target.x,target.y).expected;
 }; // compare potential incoming damage
 const exposed=expected(null);
 if(!exposed)return null;
 const brace=expected('brace'),evade=expected('evade');
 return Math.min(brace,evade)<exposed?{type:evade<brace?'evade':'brace'}:null;
} // defensiveStanceChoice
export function reportMove(result,report){
 if(result.ok){report(result.message,result.sound,{steps:result.path.length});for(const reaction of result.reactions??[])report(reaction.message,reaction.weapon??reaction.sound,{attack:{blastDistance:reaction.blastDistance,impact:!!reaction.impact,damage:reaction.damage,hit:reaction.hit,critical:reaction.critical,destroyed:reaction.destruction}});} // move and reactions
} // reportMove
export function overwatchChoice(g,u){
 if(g.fog)return overwatchChoice(knownGame(g,u.team),u); // use known threats
 if(!alive(u)||outcome(g))return null;
 if(u.braced||u.evading||u.hp<=u.max*.4&&tacticalPreview(g,u,'brace').available&&defensiveStanceChoice(g,u))return null;
 return weaponsFor(u).filter(w=>overwatchPreview(g,u,w).available&&g.units.some(v=>alive(v)&&v.team!==u.team&&distance(v,u)<=w.max+v.maxMP)).sort((a,b)=>b.damage-a.damage)[0]??null;
} // overwatchChoice
function aiPhase(g,team,reset,report){
 for(const e of g.units.filter(u=>u.team===team&&alive(u))){
  if(!alive(e)||outcome(g))continue;
  if(reset)resetUnit(e);
  const shieldAction=shieldChoice(g,e);if(shieldAction){const result=resolveAction(g,e,shieldAction);if(result.ok)report(result.message,result.sound);} // shield policy
  for(let action=0;action<100&&alive(e)&&e.ap>0&&!outcome(g);action++){
   const plan=choosePlan(g,e);
   if(!plan)break;
   if(plan.p.cost){const result=resolveAction(g,e,{type:'move',x:plan.p.x,y:plan.p.y,path:plan.p.path});reportMove(result,report);} // move
   if(!alive(e)||outcome(g))break;
   if(plan.target&&!plan.target.square&&!alive(plan.target))continue; // reaction splash may kill planned target
   if(plan.reload){const result=resolveAction(g,e,{type:'reload',weapon:plan.reload});if(!result.ok)break;report(result.message,result.sound);continue;} // reload
   if(!plan.weapon){report(e.name+' holds fire.','');break;} // no shot
   if(g.fog&&!plan.target.square&&!detected(g,e.team,plan.target))break; // movement can break contact
   for(let i=aimCount(knownGame(g,e.team),e,plan);i>0;i--){const aim=resolveAction(g,e,{type:'aim'});if(aim.ok)report(aim.message,aim.sound);} // aim before firing
   const result=resolveAction(g,e,{type:'attack',target:plan.target,weapon:plan.weapon});
   if(!result.ok)break;
   report(result.message,result.sound);
  } // action loop
  if(!alive(e)||outcome(g))continue;
  const retreat=retreatPlan(g,e);
  if(retreat){
   const result=resolveAction(g,e,{type:'move',x:retreat.x,y:retreat.y,path:retreat.path}); // reposition
   reportMove(result,report);
  } // retreat
  const utility=utilityChoice(g,e);
  if(utility){const result=resolveAction(g,e,utility);if(result.ok)report(result.message,result.sound);} // active utility
  const watch=overwatchChoice(g,e);
  if(watch){const result=resolveAction(g,e,{type:'overwatch',weapon:watch});if(result.ok)report(result.message,result.sound);} // reserve shot
  const stance=defensiveStanceChoice(g,e);
  if(stance){const result=resolveAction(g,e,stance);if(result.ok)report(result.message,result.sound);} // stance after movement
  clearAim(e);
 } // AI unit loop
} // aiPhase
export function enemyRound(g,report){
 if(g.done||outcome(g))return;
 lockMovement(g);
 endRadarJam(g,'friendly');
 for(const u of g.units.filter(u=>u.team==='friendly'))clearAim(u);
 aiPhase(g,'enemy',true,report);
 endRadarJam(g,'enemy');
 if(!outcome(g)){
  if(g.objective)g.completedRounds++;
  if(outcome(g))return; // survival completes after the entire hostile phase, before refresh
  g.undoReason='';
  g.round++;
  for(const u of g.units.filter(u=>u.team==='friendly'&&alive(u)))resetUnit(u);
 } // reset
} // enemyRound

// Continue the current encounter using live AI rules, existing RNG and remaining resources.
export function resolveRemainingBattle(g,maxRounds=30){
 if(g.done||outcome(g))return outcome(g);
 if(!Number.isInteger(maxRounds)||maxRounds<1||maxRounds>100)throw Error('Invalid simulation round limit.');
 const ignore=()=>{}; // UI may record structured actions through its existing observer
 lockMovement(g);
 for(let n=0;n<maxRounds&&!outcome(g);n++){
  aiPhase(g,'friendly',false,ignore);
  if(!outcome(g))enemyRound(g,ignore); // includes normal friendly reset for the next round
 } // simulated remaining rounds
 if(!outcome(g))g.simulationDraw=true;
 return outcome(g);
} // resolveRemainingBattle
export function forceBattleOutcome(g,mode){
 if(g.done||outcome(g)||!['win','lose'].includes(mode))return false;
 lockMovement(g);
 const team=mode==='win'?'enemy':'friendly';
 for(const unit of g.units.filter(u=>u.team===team))unit.hp=0;
 if(mode==='win'&&g.objective?.type==='demolition')for(const object of g.objects)object.hp=0;
 if(g.fog)updateContacts(g);
 return true;
} // forceBattleOutcome, developer adapter only

function lockMovement(g,reason='Another action was committed.'){
 g.movementHistory=[];
 g.undoReason=reason;
} // lockMovement
export function undoMovement(g){
 const step=g?.movementHistory?.at(-1);
 if(g?.done||!step)return {ok:false,message:g?.done?'Battle ended.':g?.undoReason?'Cannot undo movement. '+g.undoReason:'No previous movement this turn.'}; // unavailable
 const u=g.units.find(v=>v.id===step.id&&alive(v));
 if(!u||u.x!==step.toX||u.y!==step.toY||blocked(g,step.x,step.y))return {ok:false,message:'Previous position is no longer available.'}; // stale
 g.movementHistory.pop();
 if(step.fog)g.fog=step.fog;
 u.x=step.x;u.y=step.y;u.mp=step.mp;u.aim=step.aim??0;u.aimWeapon=step.aimWeapon;u.aimTarget=step.aimTarget;u.braced=step.braced??false;u.evading=step.evading??false;u.overwatch=step.overwatch??null;
 if(typeof g.onAction==='function')g.onAction({round:g.round,actor:u.id,type:'undo',destination:{x:u.x,y:u.y},restoredMP:u.mp}); // diagnostic undo
 return {ok:true,unit:u,message:u.name+' movement undone. Returned to '+coord(u.x,u.y)+'. '+u.mp+' movement points remaining.'}; // result
} // undoMovement
export function assessThreat(g,u,x,y){
 if(!g||g.done||!u||!alive(u))return {available:false,message:'No active mech to assess.'}; // unavailable
 if(!Number.isInteger(x)||!Number.isInteger(y)||!inBounds(g,x,y))return {available:false,message:'Outside battlefield.'}; // bounds
 if((x!==u.x||y!==u.y)&&blocked(g,x,y))return {available:false,message:coord(x,y)+' is occupied or blocked. Cannot assess as a destination.'}; // obstacle
 const projected={...u,x,y,aim:x===u.x&&y===u.y?u.aim:0,braced:x===u.x&&y===u.y&&u.braced,evading:x===u.x&&y===u.y&&u.evading},base={...g,units:g.units.map(v=>v===u?projected:v)},threats=[];
 for(const enemy of base.units.filter(v=>alive(v)&&v.team!==u.team)){
  const ready={...enemy,aim:0,braced:false,evading:false,mp:enemy.maxMP,ap:enemy.maxAP,energy:Math.min(enemy.maxEnergy??Infinity,(enemy.energy??0)+(enemy.energyRegen??0)),magazines:{...enemy.magazines}};
  const readyGame={...base,units:base.units.map(v=>v===enemy?ready:v)};
  let best=null;
  for(const pos of [{x:ready.x,y:ready.y,cost:0},...reachable(readyGame,ready)]){
   const shooter={...ready,x:pos.x,y:pos.y},sim={...readyGame,units:readyGame.units.map(v=>v===ready?shooter:v)};
   for(const w of attacksFor(shooter)){
    const variants=[{unit:shooter,reload:false}];
    const reload=reloadPreview(shooter,w,sim);
    if(reload.available&&shooter.ap>=reload.cost+w.apCost)variants.push({unit:{...shooter,ap:shooter.ap-reload.cost,magazines:{...shooter.magazines,[w.id]:reload.loaded+reload.amount}},reload:true});
    const targets=[projected];
    if(w.blastRadius)for(let dy=-w.blastRadius;dy<=w.blastRadius;dy++)for(let dx=-w.blastRadius;dx<=w.blastRadius;dx++){
     const tx=x+dx,ty=y+dy;
     if(Math.abs(dx)+Math.abs(dy)>w.blastRadius||!inBounds(g,tx,ty)||(!dx&&!dy))continue;
     targets.push(squareTarget(sim,tx,ty));
    } // nearby blast targets
    for(const variant of variants)for(const target of targets){
     const q=attackPreview(variant.unit,target,w,sim);
     if(!q.available)continue;
     const damage=w.blastRadius?(q.blast.find(e=>e.unit.id===u.id)?.damage??0):q.damage;
     if(!damage)continue;
     const shots=Math.min(Math.floor(variant.unit.ap/w.apCost),w.ammoCost?Math.floor((variant.unit.magazines[w.id]??0)/w.ammoCost):Infinity,w.energyCost?Math.floor(variant.unit.energy/w.energyCost):Infinity);
     const criticalChance=target===projected?q.criticalChance:0;
     const expected=q.chance*(damage+criticalChance*(q.criticalDamage-damage))*shots;
     if(!best||expected>best.expected)best={enemy:enemy.name,weapon:w.name,melee:!!w.melee,position:pos,impact:{x:target.x,y:target.y},damage,criticalChance,criticalDamage:q.criticalDamage,chance:q.chance,passiveEvasion:q.passiveEvasion,activeEvasion:q.activeEvasion,shots,expected,reload:variant.reload}; // best threat
    } // attacks
   } // weapons
  } // positions
  if(best)threats.push(best);
 } // enemies
 threats.sort((a,b)=>b.expected-a.expected);
 const expected=threats.reduce((sum,t)=>sum+t.expected,0);
 const level=expected===0?'No identified direct or intended splash threat':expected>=u.hp?'Extreme':expected>=u.hp*.5?'High':expected>=u.hp*.2?'Moderate':'Low';
 return {available:true,threats,expected,level,message:coord(x,y)+'. '+u.name+'. '+level+'. Estimated incoming damage '+Math.round(expected)+' of '+u.hp+' current armor. '+(threats.length?threats.map(t=>t.enemy+' can '+(t.position.cost?'move to '+coord(t.position.x,t.position.y)+' and ':'')+(t.reload?'reload and ':'')+(t.melee?'strike with ':'fire ')+t.weapon+' at '+coord(t.impact.x,t.impact.y)+'. Up to '+t.shots+' attacks, '+t.damage+' damage each, '+Math.round(t.chance*100)+' percent accuracy.'+(t.criticalChance?' Critical hit damage '+t.criticalDamage+', '+Math.round(t.criticalChance*100)+' percent on hit.':'')+evasionText(t)).join(' '):'No legal damaging attack found.')+' Estimate assumes independent enemy moves and repeated use of one weapon; scatter and combined weapon sequences are not included.'}; // assessment
} // assessThreat

export function rankedTargets(g,u,clearOnly=false,team=null){
 if(!u||!alive(u))return [];
 return g.units.filter(v=>alive(v)&&v.id!==u.id&&(team?v.team===team:v.team!==u.team)&&detected(g,u.team,v)&&(!clearOnly||(v.team===u.team?sight(u,v,knownGame(g,u.team)):directContact(g,u,v)))).sort((a,b)=>distance(u,a)-distance(u,b)||a.y-b.y||a.x-b.x||a.id.localeCompare(b.id));
} // rankedTargets
export function selectRankedTarget(g,u,currentId,mode='nearest',backward=false,team=null){
 const targets=rankedTargets(g,u,mode==='clear',team);
 if(!targets.length)return null;
 if(mode==='nearest')return targets[0];
 const i=targets.findIndex(v=>v.id===currentId);
 return targets[i<0?(backward?targets.length-1:0):(i+(backward?-1:1)+targets.length)%targets.length];
} // selectRankedTarget

// Project only current squad knowledge. Never run movement, detection or random rolls.
export function firingPlan(g,a,b,x,y){
 if(!a||g.done||!alive(a))return 'No active mech.';
 const known=knownGame(g,a.team);
 if(!b||!known.units.includes(b)||!alive(b))return 'No detected target. Select an enemy with E.';
 const here=x===a.x&&y===a.y;
 const step=here?null:reachable(known,a).find(p=>p.x===x&&p.y===y);
 if(!here&&!step)return coord(x,y)+' is unreachable. Choose a reachable square or press Home.';
 const shooter=here?a:{...a,x,y,aim:0,evading:false,braced:false,overwatch:null}; // projected state
 const name=u=>contactName(g,a.team,u);
 const view={...known,displayName:name,units:known.units.map(u=>u===a?shooter:u)}; // replace origin
 const lines=[coord(x,y)+', '+(step?.cost??0)+' MP. Target '+name(b)+' at '+coord(b.x,b.y)+'.'];
 for(const w of attacksFor(a)){
  if(w.fallback&&distance(shooter,b)!==1)continue; // keep distant forecasts concise
  const p=attackPreview(shooter,b,w,view);
  const cost=w.melee?' Melee, '+p.cost+' AP'+(w.energyCost?', '+w.energyCost+' Energy':'')+'. ':' ';
  lines.push(w.name+'.'+cost+(p.available?'Range '+p.range+', ready. '+chanceText(p,intelligenceLevel(g,a.team,b)).trim().replace(/\.$/,''):p.reasons.join('. '))+'.');
  if(!w.blastRadius)continue;
  function impact(t,q){
   if(!q.available||!q.blast.some(hit=>hit.unit===b))return null;
   const enemies=q.blast.filter(hit=>hit.unit.team!==a.team);
   const friends=q.blast.filter(hit=>hit.unit.team===a.team);
   const risks=friendlyFireRisk(shooter,t,w,view,q);
   const score=enemies.length-100*risks.length-100*friends.length;
   const summary='On impact, '+enemies.length+' hostile, '+friends.length+' friendly. '+q.blast.map(hit=>name(hit.unit)).join(', ')+'.';
   const warning=risks.length?' Friendly fire risk including scatter: '+risks.map(r=>name(r.unit)).join(', ')+'.':'';
   return {score,text:summary+warning}; // no hidden armor or damage estimates
  } // impact
  const direct=impact(b,p);
  if(direct)lines.push(direct.text);
  let best=direct;
  for(let dy=-w.blastRadius;dy<=w.blastRadius;dy++){
   for(let dx=-w.blastRadius;dx<=w.blastRadius;dx++){
    const tx=b.x+dx,ty=b.y+dy;
    if(!inBounds(view,tx,ty)||Math.abs(dx)+Math.abs(dy)>w.blastRadius)continue;
    const t=squareTarget(view,tx,ty);
    if(t===b||t.team===a.team)continue;
    const option=impact(t,attackPreview(shooter,t,w,view));
    if(option&&(!best||option.score>best.score||option.score===best.score&&best.ground&&!t.square)){
     best={...option,ground:t.square,label:coord(tx,ty)+(t.square?'':', '+name(t))}; // prefer a contact on ties
    } // alternate impact
   } // columns
  } // rows
  if(best&&best!==direct)lines.push('Alternate aim point '+best.label+'. '+best.text);
 } // mounted weapons
 return lines.join(' ');
} // firingPlan
