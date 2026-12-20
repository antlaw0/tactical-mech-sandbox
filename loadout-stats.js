// Shared pure garage inspection. Includes loaded ammunition and engine validation.
import * as E from './engine.js?v=381';
import * as P from './equipment.js?v=330';

export function partText(p){
 const details=[p.name,'Armor '+p.armor,'weight '+p.weight];
 if(p.apMod)details.push('AP modifier '+(p.apMod>0?'+':'')+p.apMod);
 if(p.movement!==undefined)details.push('base MP '+p.movement,'capacity '+p.capacity);
 if(p.energy!==undefined)details.push('Energy capacity +'+p.energy);
 if(p.regen!==undefined)details.push('Energy regeneration +'+p.regen);
 if(p.storage)details.push('reserve storage +'+p.storage);
 if(p.accuracy&&!p.weapon)details.push('Accuracy modifier '+(p.accuracy>0?'+':'')+Math.round(p.accuracy*100)+' percentage points');
 if(p.stability!==undefined)details.push('Stability: Brace reduces damage '+Math.round(p.stability*100)+' percent');
 if(p.agility!==undefined)details.push('Agility: Evade rated at '+Math.round(p.agility*100)+' percentage points');
 if(p.evasion)details.push('evasion +'+Math.round(p.evasion*100)+' percentage points');
 for(const [type,value] of Object.entries(p.resistances??{}))details.push(type+(value<0?' vulnerability ':' resistance ')+Math.round(Math.abs(value)*100)+' percent');
 if(p.weapon){
  details.splice(1,0,p.damage+' '+p.type+' damage','Base accuracy '+Math.round(p.accuracy*100)+' percent',p.melee?'Melee, adjacent enemy only':'Range '+p.min+' to '+p.max+' squares',(p.energyCost??0)+' Energy per attack',p.apCost+' AP per attack');
  if(p.criticalChance)details.push(Math.round(p.criticalChance*100)+' percent critical chance on hit, '+p.criticalMultiplier+' times damage');
  if(p.falloff)details.push('Loses '+Number((p.falloff*100).toFixed(2))+' accuracy points per square beyond minimum range');
  if(p.ammoType)details.push(p.ammoCost+' '+p.ammoType+' ammo per shot','Magazine '+p.magazine,'Reload '+p.reloadAP+' AP');
  if(p.indirect)details.push('Indirect fire, arcs over obstacles');
  if(p.blastRadius)details.push('Blast radius '+p.blastRadius+' squares');
  if(p.scatterRadius)details.push('Miss scatter radius '+p.scatterRadius+' squares');
  if(p.id==='guided-missile')details.push('guided flight around obstacles, up to two turns within range');
  if(p.penetration)details.push('ignores '+Math.round(p.penetration*100)+' percent of damage resistance');
 } // weapon
 if(p.ability?.effect==='shield'){details.push('Toggle AP '+p.ability.ap,'Energy to activate '+p.ability.energy,'Energy upkeep per round '+p.ability.upkeep,...Object.entries(p.ability.resistances).map(([type,n])=>type+' active resistance +'+Math.round(n*100)+' percent'));} // shield stats
 else if(p.ability?.effect==='jam')details.push('Range '+p.ability.range,'AP cost '+p.ability.ap,'Energy cost '+p.ability.energy);
 else if(p.ability)details.push('Effect '+p.ability.effect,'Amount '+p.ability.amount,'AP cost '+p.ability.ap,'Energy cost '+p.ability.energy,'Range '+p.ability.range,'Uses per mission '+p.ability.uses);
 return details;
} // partText
export function inspectLoadout(id,loadout){
 const d=P.deriveBuild(loadout.items),errors=[...d.errors];
 let ammoWeight=0,storage=0;
 for(const [type,info] of Object.entries(E.ammoTypes)){
  const n=loadout.reserves[type]??0;
  if(!Number.isInteger(n)||n<0){errors.push('Invalid '+type+' reserve');continue;} // invalid
  ammoWeight+=n*info.weight;storage+=n*info.storage;
 } // reserves
 for(const w of d.weapons.filter(w=>w.ammoType)){
  const n=loadout.magazines[w.id]??w.magazine;
  if(!Number.isInteger(n)||n<0||n>w.magazine){errors.push('Invalid magazine for '+w.name);continue;} // invalid
  ammoWeight+=n*E.ammoTypes[w.ammoType].weight;
 } // magazines
 const weight=Math.round((d.weight+ammoWeight)*100)/100,m=P.movementFor(d.baseMP,weight,d.capacity);
 if(storage>d.storage)errors.push('Reserve storage exceeded by '+(storage-d.storage));
 if(m.ratio>2&&!errors.includes('Weight exceeds 200 percent of capacity'))errors.push('Loaded weight exceeds 200 percent of capacity');
 if(!errors.length){try{E.buildUnit({id,team:'friendly'},loadout.items,loadout);}catch(error){errors.push(error.message);}} // final engine validation
 return {...d,weight,ammoWeight:Math.round(ammoWeight*100)/100,usedStorage:storage,maxMP:m.movement,weightRatio:m.ratio,weightPenalty:m.penalty,errors,valid:!errors.length}; // preview
} // inspectLoadout
export function loadoutStatRows(d,armor=d.armor){
 const pct=n=>Math.round(n*100)+' percentage points';
 return [
  ['Armor',String(armor)],['AP',String(d.maxAP)],['MP',String(d.maxMP)],['RP',String(d.maxRP)],
  ['Energy',String(d.energy)],['Energy regeneration',String(d.regen)],
  ['Loaded weight',d.weight+' of '+d.capacity],['Weight capacity',String(d.capacity)],
  ['Capacity used',Number.isFinite(d.weightRatio)?Math.round(d.weightRatio*100)+' percent':'no capacity'],
  ['Ammo weight',String(d.ammoWeight)],['Movement penalty',String(d.weightPenalty)],
  ['Reserve storage',d.usedStorage+' of '+d.storage],
  ['Accuracy modifier',pct(d.accuracy)],['Passive evasion',pct(d.evasion)],
  ['Stability (Brace reduction)',Math.round(d.stability*100)+' percent'],
  ['Agility (Evade bonus)',pct(E.stanceBonus(d,'evade'))],
  ...Object.entries(d.resistances).map(([type,n])=>[type[0].toUpperCase()+type.slice(1)+' resistance',n<0?Math.round(Math.abs(n)*100)+' percent vulnerability':Math.round(n*100)+' percent']),
  ...d.abilities.map(a=>['Utility: '+a.name,a.effect==='shield'?'Energy upkeep '+a.upkeep+' per round':a.effect==='jam'?'Targeted radar disruption':a.uses+' uses per mission']),
  ['Loadout',d.valid?'Ready to deploy.':'Cannot deploy: '+d.errors.join('; ')]
 ]; // stable statistic names, appropriate units, and explicit combined weight/capacity
} // loadoutStatRows
export function summary(d){
 return loadoutStatRows(d).map(([label,value])=>label+' '+value);
} // summary
