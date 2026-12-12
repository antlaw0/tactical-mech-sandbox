// Immutable catalog definitions; each mounted item has its own instance ID.
export const slots=['head','core','arms','mobility','reactor','leftHand','rightHand','leftShoulder','rightShoulder'];
export const requiredSlots=slots.slice(0,5);
export const slotNames={head:'Head',core:'Core',arms:'Arms',mobility:'Mobility',reactor:'Reactor',leftHand:'Left hand',rightHand:'Right hand',leftShoulder:'Left shoulder',rightShoulder:'Right shoulder'};
const hand=[['leftHand'],['rightHand']],shoulder=[['leftShoulder'],['rightShoulder']],bothShoulders=[['leftShoulder','rightShoulder']],bothHands=[['leftHand','rightHand']];
const structural=(id,name,slot,armor,weight,extra={})=>({id,name,armor,weight,mounts:[[slot]],...extra}); // structural definition
const heavyCriticals=new Set(['autocannon','rotary-cannon','siege-cannon']); // heavy guns
const precisionCriticals=new Set(['sniper','railgun']); // precision guns
const weapon=(id,name,mounts,armor,weight,type,kind,min,max,damage,apCost,extra={})=>({id,name,mounts,armor,weight,type,kind,min,max,damage,apCost,accuracy:.9,criticalChance:precisionCriticals.has(id)?.15:heavyCriticals.has(id)?.10:.05,criticalMultiplier:precisionCriticals.has(id)?1.75:1.5,weapon:true,targetTypes:['enemy','ground','terrain'],blastRadius:0,blastFalloff:.5,scatterRadius:0,...extra}); // weapon definition
const melee=(id,name,mounts,armor,weight,type,damage,apCost,extra={})=>weapon(id,name,mounts,armor,weight,type,id,1,1,damage,apCost,{melee:true,targetTypes:['enemy'],...extra}); // adjacent attacks
export const bodySlam=Object.freeze({...melee('body-slam','Body Slam',[],0,0,'kinetic',12,3),definitionId:'body-slam',fallback:true}); // intrinsic action
const utility=(id,name,mounts,armor,weight,extra={})=>({id,name,mounts,armor,weight,...extra}); // utility definition
const descriptions=Object.freeze({
 "combat-blade":"Light kinetic blade for repeated adjacent attacks.",
 "hydraulic-fist":"One-handed kinetic strike. No displacement.",
 "plasma-sword":"One-handed energy strike. Leaves the other hand available.",
 "warhammer":"Two-handed kinetic strike that bypasses half of positive kinetic resistance.",
 "plasma-greatsword":"Heavy two-handed energy strike with high reactor demand.",
 "head-light": "Minimal weight and improved evasion, at the expense of Armor.",
 "head-standard": "Balanced protection and weight without specialized bonuses.",
 "head-tactical": "Extra AP and improved accuracy; sacrifices protection for action flexibility.",
 "head-targeting": "Strong accuracy bonus for precision fire, with modest protection.",
 "head-armored": "Heavy protection and kinetic resistance; adds weight without improving targeting.",
 "core-light": "Light frame with extra AP; low Armor and limited reserve storage.",
 "core-standard": "Balanced Armor, weight and ammunition storage for general-purpose builds.",
 "core-heavy": "High Armor and kinetic protection; vulnerable to energy, heavy and reduces AP.",
 "core-balanced": "Storage-focused core with good weight efficiency, but less Armor than the standard core.",
 "core-insulated": "Strong energy resistance; vulnerable to kinetic damage and carries fewer reserves.",
 "core-blast": "Strong explosive resistance and Armor; slight energy vulnerability and high weight.",
 "arms-light": "Low weight for mobile builds, with limited Armor.",
 "arms-standard": "General-purpose arms balancing protection and weight.",
 "arms-precision": "Improves weapon accuracy; heavier and less protective than standard arms.",
 "arms-heavy": "High Armor and kinetic resistance; substantial weight burden.",
 "arms-stabilized": "Strong accuracy bonus for precision builds; heavier than precision arms.",
 "mobility-light": "Fast, lightweight legs with limited carrying capacity and protection.",
 "mobility-standard": "Balanced movement, carrying capacity and Armor.",
 "mobility-heavy": "Supports heavy equipment with strong Armor; slower than standard legs.",
 "mobility-treads": "Maximum carrying capacity and protection, but very slow movement.",
 "mobility-hover": "Fastest chassis with improved evasion; limited load capacity and normal obstacle restrictions.",
 "mobility-quad": "Combines good speed and carrying capacity, at substantial chassis weight.",
 "reactor-light": "Lightweight power source with limited Energy capacity and regeneration.",
 "reactor-standard": "Balanced Energy reserves, regeneration and weight.",
 "reactor-output": "High regeneration for sustained energy attacks; heavier than standard reactors.",
 "reactor-capacitor": "Huge Energy reserve for burst attacks; relatively slow regeneration and high weight.",
 "reactor-efficient": "Strong regeneration for low weight, but modest Energy capacity.",
 "reactor-industrial": "Large Energy reserve and exceptional regeneration; very heavy.",
 "pistol": "Light, low-AP sidearm with economical ammunition use; low damage and short range.",
 "machinegun": "Rapid close-range fire; consumes large quantities of light ammunition.",
 "shotgun": "High close-range damage for modest AP; very short range and heavy ammunition consumption.",
 "autocannon": "Hard-hitting general-purpose cannon; short range and costly reloads.",
 "laser": "Versatile medium-range energy weapon; needs reactor power instead of ammunition.",
 "sniper": "Powerful long-range precision weapon; occupies both hands and cannot engage nearby targets.",
 "missile": "Long-range explosive splash damage; small magazine and expensive reloads.",
 "rocket": "Light shoulder weapon with modest AP cost; direct hits only, no splash damage.",
 "artillery": "Indirect explosive fire arcs over obstacles. Heavy, slow to reload and occupies both shoulders.",
 "assault-rifle": "Flexible short-to-medium-range fire; consumes three light rounds per attack.",
 "heavy-rifle": "Strong medium-range ballistic damage; cannot engage adjacent enemies.",
 "rotary-cannon": "Powerful sustained ballistic fire; heavy, occupies both hands and burns through ammunition.",
 "railgun": "Long-range armor-piercing fire; high AP cost, heavy mount and poor close-range flexibility.",
 "pulse-laser": "Efficient low-AP close-range energy attacks; low damage per shot.",
 "heavy-laser": "Powerful long-range energy damage; occupies both hands and consumes substantial Energy.",
 "plasma-cannon": "Energy-powered splash damage; heavy, power-hungry and occupies both hands.",
 "grenade-launcher": "Hand-mounted indirect explosive fire arcs over obstacles. Short range and bulky artillery ammunition.",
 "guided-missile": "Accurate missiles navigate around obstacles; heavier and less damaging than standard missiles.",
 "siege-cannon": "Heavy anti-armor cannon with high damage and penetration; costly ammunition and both shoulder mounts.",
 "armor-plate": "Substantial permanent Armor bonus; heavy and consumes a shoulder slot.",
 "ammo-rack": "Extra reserve ammunition storage; adds weight and occupies a shoulder.",
 "ammo-rack-heavy": "Massive reserve storage; occupies both shoulders and adds weight.",
 "processor": "Extra AP every turn; uses a shoulder that could carry a weapon or protection.",
 "light-armor-plate": "Modest Armor boost with low weight; less protection than standard plating.",
 "ceramic-plate": "Additional Armor and energy resistance; heavier than light plating.",
 "blast-plate": "Additional Armor and explosive resistance; substantial weight.",
 "targeting-module": "Improves weapon accuracy without replacing structural parts; occupies a shoulder.",
 "capacitor-module": "Expands maximum Energy without increasing regeneration; adds weight.",
 "power-module": "Improves Energy regeneration without increasing maximum Energy; adds weight.",
 "evasion-module": "Reduces enemy hit probability; occupies a shoulder and provides little Armor.",
 "repair-module": "Repairs yourself or an adjacent ally; limited charges, AP and Energy cost.",
 "shield-generator": "Heavy shoulder energy shield; strong resistance bonuses with continuous Energy upkeep.",
 "hand-shield-generator": "Compact hand-mounted energy shield; modest resistance bonuses and lower upkeep.",
 "armored-shield": "Hand-held armor shield; passive kinetic and explosive protection at added weight.",
 "shoulder-shield": "Shoulder-mounted physical shield; passive protection without Energy cost.",
 "signal-mask": "Conceals the mech from passive radar. Direct observation still detects it.",
 "advanced-radar": "Extends radar range by two squares and reveals resistance profiles within radar range.",
 "targeted-jammer": "Disables a detected enemy mech’s radar through its next activation. Direct observation and shared contacts still work.",
 "emergency-capacitor": "Restores Energy on demand; limited charges and costs AP."
}); // tactical part descriptions
export const catalog=[
 structural('head-light','Scout head','head',5,3,{evasion:.03}),
 structural('head-standard','Standard head','head',10,6),
 structural('head-tactical','Tactical head','head',6,9,{apMod:1,accuracy:.03}),
 structural('core-light','Lightweight core','core',22,16,{apMod:1,storage:15}),
 structural('core-standard','Standard core','core',40,30,{storage:30}),
 structural('core-heavy','Fortified core','core',65,48,{apMod:-1,storage:50,resistances:{kinetic:.30,energy:-.10,explosive:.10}}),
 structural('arms-light','Light arms','arms',8,6),
 structural('arms-standard','Standard arms','arms',15,12),
 structural('arms-precision','Precision arms','arms',10,16,{accuracy:.05}),
 structural('mobility-light','Scout legs','mobility',12,14,{movement:6,capacity:85,evasion:.08,stability:.10,agility:.30}),
 structural('mobility-standard','Standard legs','mobility',20,24,{movement:4,capacity:140,evasion:.03,stability:.20,agility:.20}),
 structural('mobility-heavy','Heavy legs','mobility',30,38,{movement:3,capacity:210,stability:.30,agility:.10}),
 structural('mobility-treads','Tank treads','mobility',40,48,{movement:2,capacity:260,stability:.40,agility:.05}),
 structural('reactor-light','Light reactor','reactor',5,8,{energy:40,regen:15}),
 structural('reactor-standard','Standard reactor','reactor',10,15,{energy:70,regen:25}),
 structural('reactor-output','High-output reactor','reactor',12,25,{energy:80,regen:50}),
 structural('reactor-capacitor','Capacitor reactor','reactor',15,30,{energy:160,regen:20}),
 melee('combat-blade','Combat Blade',hand,2,5,'kinetic',18,2),
 melee('hydraulic-fist','Hydraulic Fist',hand,5,13,'kinetic',26,3),
 melee('plasma-sword','Plasma Sword',hand,3,11,'energy',32,3,{energyCost:20}), // plasma
 melee('warhammer','Heavy Warhammer',bothHands,7,24,'kinetic',48,5,{penetration:.5}), // hammer
 melee('plasma-greatsword','Plasma Greatsword',bothHands,6,22,'energy',55,5,{energyCost:30}), // greatsword
 weapon('pistol','Pistol',hand,2,4,'kinetic','gun',1,3,7,1,{accuracy:0.78,falloff:0.12,ammoType:'light',ammoCost:1,magazine:12,reloadAP:1}),
 weapon('machinegun','Machine gun',hand,3,8,'kinetic','gun',1,4,12,2,{accuracy:0.75,falloff:0.09,ammoType:'light',ammoCost:5,magazine:30,reloadAP:2}),
 weapon('shotgun','Shotgun',hand,4,10,'kinetic','gun',1,2,20,2,{accuracy:0.85,falloff:0.25,ammoType:'heavy',ammoCost:5,magazine:20,reloadAP:2}),
 weapon('autocannon','Autocannon',hand,5,15,'kinetic','gun',1,4,22,3,{accuracy:0.8,falloff:0.07,ammoType:'heavy',ammoCost:3,magazine:12,reloadAP:3}),
 weapon('laser','Laser',hand,3,8,'energy','laser',1,6,16,2,{accuracy:0.8,falloff:0.05,energyCost:15}),
 weapon('sniper','Sniper rifle',bothHands,5,18,'kinetic','gun',3,9,32,4,{accuracy:0.85,falloff:0.025,ammoType:'heavy',ammoCost:1,magazine:4,reloadAP:3}),
 weapon('missile','Missile launcher',shoulder,5,18,'explosive','missile',3,8,30,3,{accuracy:0.8,falloff:0.04,blastRadius:1,scatterRadius:1,ammoType:'missile',ammoCost:1,magazine:2,reloadAP:4}),
 weapon('rocket','Light rocket launcher',shoulder,3,10,'explosive','missile',2,6,17,2,{accuracy:0.78,falloff:0.07,ammoType:'missile',ammoCost:1,magazine:3,reloadAP:3}),
 weapon('artillery','Heavy artillery',bothShoulders,10,40,'explosive','missile',4,10,55,6,{indirect:true,accuracy:0.72,falloff:0.035,blastRadius:2,scatterRadius:1,ammoType:'artillery',ammoCost:1,magazine:1,reloadAP:4}),
 utility('armor-plate','Armor plating',shoulder,25,20),
 utility('ammo-rack','Ammunition rack',shoulder,5,8,{storage:25}),
 utility('ammo-rack-heavy','Expanded ammunition rack',bothShoulders,10,16,{storage:100}),
 utility('processor','Combat processor',shoulder,3,9,{apMod:1}),
 // Expanded catalog: 0.18. Original IDs and values are unchanged.
 structural('head-targeting','Targeting head','head',7,8,{accuracy:.08}),
 structural('head-armored','Armored head','head',18,13,{resistances:{kinetic:.10}}),
 structural('core-balanced','Expedition core','core',34,26,{storage:40}),
 structural('core-insulated','Insulated core','core',46,38,{storage:25,resistances:{energy:.30,kinetic:-.10}}),
 structural('core-blast','Blast-resistant core','core',48,39,{storage:30,resistances:{explosive:.30,energy:-.05}}),
 structural('arms-heavy','Reinforced arms','arms',24,20,{resistances:{kinetic:.05}}),
 structural('arms-stabilized','Stabilized arms','arms',12,18,{accuracy:.08}),
 structural('mobility-hover','Hover chassis','mobility',16,23,{movement:7,capacity:100,evasion:.10,stability:.10,agility:.35}),
 structural('mobility-quad','Quadruped chassis','mobility',28,34,{movement:5,capacity:165,evasion:.02,stability:.25,agility:.15}),
 structural('reactor-efficient','Efficient reactor','reactor',8,13,{energy:55,regen:35}),
 structural('reactor-industrial','Industrial reactor','reactor',20,42,{energy:120,regen:55}),
 weapon('assault-rifle','Assault rifle',hand,4,10,'kinetic','gun',1,5,15,2,{accuracy:0.82,falloff:.065,ammoType:'light',ammoCost:3,magazine:24,reloadAP:2}),
 weapon('heavy-rifle','Heavy rifle',hand,5,14,'kinetic','gun',2,6,24,3,{accuracy:0.8,falloff:.05,ammoType:'heavy',ammoCost:2,magazine:12,reloadAP:3}),
 weapon('rotary-cannon','Rotary cannon',bothHands,7,25,'kinetic','gun',1,5,34,4,{accuracy:0.75,falloff:.06,ammoType:'light',ammoCost:10,magazine:60,reloadAP:4}),
 weapon('railgun','Railgun',bothHands,6,26,'kinetic','gun',3,10,38,5,{accuracy:0.85,falloff:.025,ammoType:'heavy',ammoCost:1,magazine:4,reloadAP:4,penetration:.75}),
 weapon('pulse-laser','Pulse laser',hand,2,6,'energy','laser',1,3,7,1,{accuracy:0.8,falloff:.10,energyCost:7}),
 weapon('heavy-laser','Heavy laser',bothHands,6,22,'energy','laser',2,8,34,4,{accuracy:0.8,falloff:.035,energyCost:34}),
 weapon('plasma-cannon','Plasma cannon',bothHands,6,24,'energy','laser',2,6,26,4,{accuracy:0.75,falloff:.07,energyCost:32,blastRadius:1,scatterRadius:1}),
 weapon('grenade-launcher','Grenade launcher',hand,3,12,'explosive','missile',2,4,22,3,{indirect:true,accuracy:0.75,falloff:.08,ammoType:'artillery',ammoCost:1,magazine:3,reloadAP:3,blastRadius:1,scatterRadius:1}),
 weapon('guided-missile','Guided missile launcher',shoulder,4,21,'explosive','missile',3,9,26,3,{accuracy:0.9,falloff:.015,ammoType:'missile',ammoCost:1,magazine:2,reloadAP:4,blastRadius:1,scatterRadius:1}),
 weapon('siege-cannon','Siege cannon',bothShoulders,8,34,'kinetic','gun',3,8,55,5,{accuracy:0.7,falloff:.04,ammoType:'heavy',ammoCost:3,magazine:6,reloadAP:4,penetration:.60}),
 utility('light-armor-plate','Light armor plating',shoulder,14,10),
 utility('ceramic-plate','Ceramic armor plating',shoulder,15,16,{resistances:{energy:.20}}),
 utility('blast-plate','Blast shield plating',shoulder,15,17,{resistances:{explosive:.20}}),
 utility('targeting-module','Targeting module',shoulder,3,10,{accuracy:.05}),
 utility('capacitor-module','Auxiliary capacitor',shoulder,4,12,{energy:40}),
 utility('power-module','Auxiliary power module',shoulder,4,14,{regen:12}),
 utility('evasion-module','Evasion controller',shoulder,3,10,{evasion:.05}),
 utility('repair-module','Repair module',hand,5,12,{ability:{effect:'repair',target:'ally',range:1,ap:3,energy:15,amount:20,uses:2}}),
 utility('shield-generator','Heavy energy shield',shoulder,5,15,{ability:{effect:'shield',target:'self',range:0,ap:1,energy:18,upkeep:18,resistances:{kinetic:.20,energy:.30,explosive:.20}}}),
 utility('hand-shield-generator','Compact energy shield',hand,3,9,{ability:{effect:'shield',target:'self',range:0,ap:1,energy:10,upkeep:10,resistances:{kinetic:.10,energy:.15,explosive:.10}}}),
 utility('armored-shield','Armored hand shield',hand,10,14,{resistances:{kinetic:.15,explosive:.10}}),
 utility('shoulder-shield','Armored shoulder shield',shoulder,12,18,{resistances:{kinetic:.15,explosive:.15}}),
 utility('signal-mask','Signature masking module',shoulder,2,7),
 utility('advanced-radar','Advanced radar',shoulder,2,8),
 utility('targeted-jammer','Targeted jammer',shoulder,2,7,{ability:{effect:'jam',target:'enemy',range:6,ap:2,energy:12}}),
 utility('emergency-capacitor','Emergency capacitor',shoulder,3,9,{ability:{effect:'recharge',target:'self',range:0,ap:2,energy:0,amount:30,uses:2}})
].map(p=>Object.freeze({...p,description:descriptions[p.id],mounts:Object.freeze(p.mounts.map(m=>Object.freeze(m))),resistances:Object.freeze(p.resistances??{}),ability:p.ability?Object.freeze({...p.ability,resistances:Object.freeze(p.ability.resistances??{})}):undefined})); // catalog
export const partById=id=>catalog.find(p=>p.id===id);
export function makeInstance(definitionId,mountedSlots,instanceId){
 return {instanceId,definitionId,slots:[...mountedSlots]}; // instance
} // makeInstance
export function movementFor(base,weight,capacity){
 const ratio=capacity>0?weight/capacity:Infinity;
 const penalty=ratio<=1?0:ratio<=1.1?1:ratio<=1.25?2:ratio<=1.5?3:4;
 return {ratio,penalty,movement:Math.max(1,base-penalty)}; // mobility
} // movementFor
export function deriveBuild(items){
 const errors=[],used=new Set(),ids=new Set(),resistances={};
 let armor=0,weight=0,baseMP=0,capacity=0,maxAP=6,accuracy=0,evasion=0,stability=.20,agility=.20,energy=0,regen=0,storage=0;
 const weapons=[],abilities=[];
 for(const item of items){
  const p=partById(item.definitionId);
  if(!p){errors.push('Unknown part '+item.definitionId);continue;} // unknown
  if(!item.instanceId||ids.has(item.instanceId)){errors.push('Duplicate or missing instance ID');continue;} // duplicate
  ids.add(item.instanceId);
  const mount=item.slots;
  if(!Array.isArray(mount)||!p.mounts.some(m=>m.length===mount.length&&m.every(s=>mount.includes(s)))){errors.push(p.name+' has incompatible mounting');continue;} // mount
  if(mount.some(s=>used.has(s))){errors.push(p.name+' overlaps occupied slots');continue;} // occupied
  mount.forEach(s=>used.add(s));
  armor+=p.armor;weight+=p.weight;maxAP+=p.apMod??0;accuracy+=p.accuracy&&!p.weapon?p.accuracy:0;evasion+=p.evasion??0;
  if(mount.includes('mobility')){baseMP=p.movement;capacity=p.capacity;stability=p.stability;agility=p.agility;} // mobility
  energy+=p.energy??0;regen+=p.regen??0;storage+=p.storage??0;
  for(const [type,value] of Object.entries(p.resistances))resistances[type]=(resistances[type]??0)+value;
  if(p.ability)abilities.push({...p.ability,id:item.instanceId,definitionId:p.id,name:p.name+' ('+mount.map(s=>slotNames[s]).join(' and ')+')'}); // active utility
  if(p.weapon)weapons.push({...p,definitionId:p.id,id:item.instanceId,name:p.name+' ('+mount.map(s=>slotNames[s]).join(' and ')+')'}); // equipped weapon
 } // items
 for(const slot of requiredSlots)if(!used.has(slot))errors.push('Missing '+slotNames[slot]);
 const mobility=movementFor(baseMP,weight,capacity);
 if(mobility.ratio>2)errors.push('Weight exceeds 200 percent of capacity');
 for(const type of ['kinetic','energy','explosive'])resistances[type]=Math.max(-.5,Math.min(.75,resistances[type]??0)); // cap stacked resistance and vulnerability
 return {valid:errors.length===0,errors,armor,weight,capacity,baseMP,maxMP:mobility.movement,weightRatio:mobility.ratio,weightPenalty:mobility.penalty,maxAP:Math.max(1,maxAP),maxRP:1,accuracy,evasion:Math.min(.10,evasion),stability,agility,resistances,energy,regen,storage,weapons,abilities}; // derived stats
} // deriveBuild
export function presetBuild(id,parts){
 return parts.map(([definitionId,...mountedSlots],i)=>makeInstance(definitionId,mountedSlots,id+'-part-'+i)); // fresh instances
} // presetBuild
export const presets={
 brawler:[['head-tactical','head'],['core-standard','core'],['arms-standard','arms'],['mobility-light','mobility'],['reactor-output','reactor'],['hydraulic-fist','leftHand'],['plasma-sword','rightHand']],
 atlas:[['head-standard','head'],['core-standard','core'],['arms-standard','arms'],['mobility-standard','mobility'],['reactor-standard','reactor'],['autocannon','rightHand'],['laser','leftHand'],['missile','rightShoulder']],
 viper:[['head-tactical','head'],['core-light','core'],['arms-light','arms'],['mobility-light','mobility'],['reactor-output','reactor'],['laser','rightHand'],['pistol','leftHand']],
 reaper:[['head-light','head'],['core-light','core'],['arms-light','arms'],['mobility-light','mobility'],['reactor-light','reactor'],['machinegun','rightHand'],['pistol','leftHand']],
 titan:[['head-standard','head'],['core-heavy','core'],['arms-standard','arms'],['mobility-heavy','mobility'],['reactor-standard','reactor'],['autocannon','rightHand'],['missile','rightShoulder'],['armor-plate','leftShoulder']],
 wraith:[['head-standard','head'],['core-light','core'],['arms-precision','arms'],['mobility-standard','mobility'],['reactor-light','reactor'],['sniper','leftHand','rightHand'],['rocket','rightShoulder']]
}; // starting presets
