// Immutable catalog definitions; each mounted item has its own instance ID.
export const slots=['head','core','arms','mobility','reactor','leftHand','rightHand','leftShoulder','rightShoulder'];
export const requiredSlots=slots.slice(0,5);
export const slotNames={head:'Head',core:'Core',arms:'Arms',mobility:'Mobility',reactor:'Reactor',leftHand:'Left hand',rightHand:'Right hand',leftShoulder:'Left shoulder',rightShoulder:'Right shoulder'};
const hand=[['leftHand'],['rightHand']],shoulder=[['leftShoulder'],['rightShoulder']],bothShoulders=[['leftShoulder','rightShoulder']],bothHands=[['leftHand','rightHand']];
const structural=(id,name,slot,armor,weight,extra={})=>({id,name,armor,weight,mounts:[[slot]],...extra}); // structural definition
const weapon=(id,name,mounts,armor,weight,type,kind,min,max,damage,apCost,extra={})=>({id,name,mounts,armor,weight,type,kind,min,max,damage,apCost,accuracy:.9,weapon:true,targetTypes:['enemy','ground','terrain'],blastRadius:0,blastFalloff:.5,scatterRadius:0,...extra}); // weapon definition
const utility=(id,name,mounts,armor,weight,extra={})=>({id,name,mounts,armor,weight,...extra}); // utility definition
export const catalog=[
 structural('head-light','Scout head','head',5,3,{evasion:.03}),
 structural('head-standard','Standard head','head',10,6),
 structural('head-tactical','Tactical head','head',6,9,{apMod:1,accuracy:.03}),
 structural('core-light','Lightweight core','core',22,16,{apMod:1,storage:15}),
 structural('core-standard','Standard core','core',40,30,{storage:30}),
 structural('core-heavy','Fortified core','core',65,48,{apMod:-1,storage:50,resistances:{kinetic:.1}}),
 structural('arms-light','Light arms','arms',8,6),
 structural('arms-standard','Standard arms','arms',15,12),
 structural('arms-precision','Precision arms','arms',10,16,{accuracy:.05}),
 structural('mobility-light','Scout legs','mobility',12,14,{movement:6,capacity:85}),
 structural('mobility-standard','Standard legs','mobility',20,24,{movement:4,capacity:140}),
 structural('mobility-heavy','Heavy legs','mobility',30,38,{movement:3,capacity:210}),
 structural('mobility-treads','Tank treads','mobility',40,48,{movement:2,capacity:260}),
 structural('reactor-light','Light reactor','reactor',5,8,{energy:40,regen:15}),
 structural('reactor-standard','Standard reactor','reactor',10,15,{energy:70,regen:25}),
 structural('reactor-output','High-output reactor','reactor',12,25,{energy:80,regen:50}),
 structural('reactor-capacitor','Capacitor reactor','reactor',15,30,{energy:160,regen:20}),
 weapon('pistol','Pistol',hand,2,4,'kinetic','gun',1,3,7,1,{falloff:0.12,ammoType:'light',ammoCost:1,magazine:12,reloadAP:1}),
 weapon('machinegun','Machine gun',hand,3,8,'kinetic','gun',1,4,12,2,{falloff:0.09,ammoType:'light',ammoCost:5,magazine:30,reloadAP:2}),
 weapon('shotgun','Shotgun',hand,4,10,'kinetic','gun',1,2,20,2,{falloff:0.25,ammoType:'heavy',ammoCost:5,magazine:20,reloadAP:2}),
 weapon('autocannon','Autocannon',hand,5,15,'kinetic','gun',1,4,22,3,{falloff:0.07,ammoType:'heavy',ammoCost:3,magazine:12,reloadAP:3}),
 weapon('laser','Laser',hand,3,8,'energy','laser',1,6,16,2,{falloff:0.05,energyCost:15}),
 weapon('sniper','Sniper rifle',bothHands,5,18,'kinetic','gun',3,9,32,4,{falloff:0.025,ammoType:'heavy',ammoCost:1,magazine:4,reloadAP:3}),
 weapon('missile','Missile launcher',shoulder,5,18,'explosive','missile',3,8,30,3,{falloff:0.04,blastRadius:1,scatterRadius:1,ammoType:'missile',ammoCost:1,magazine:2,reloadAP:4}),
 weapon('rocket','Light rocket launcher',shoulder,3,10,'explosive','missile',2,6,17,2,{falloff:0.07,ammoType:'missile',ammoCost:1,magazine:3,reloadAP:3}),
 weapon('artillery','Heavy artillery',bothShoulders,10,40,'explosive','missile',4,10,55,6,{falloff:0.035,blastRadius:2,scatterRadius:1,ammoType:'artillery',ammoCost:1,magazine:1,reloadAP:4}),
 utility('armor-plate','Armor plating',shoulder,25,20),
 utility('ammo-rack','Ammunition rack',shoulder,5,8,{storage:25}),
 utility('ammo-rack-heavy','Expanded ammunition rack',bothShoulders,10,16,{storage:100}),
 utility('processor','Combat processor',shoulder,3,9,{apMod:1})
].map(p=>Object.freeze({...p,mounts:Object.freeze(p.mounts.map(m=>Object.freeze(m))),resistances:Object.freeze(p.resistances??{})})); // catalog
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
 let armor=0,weight=0,baseMP=0,capacity=0,maxAP=6,accuracy=0,evasion=0,energy=0,regen=0,storage=0;
 const weapons=[];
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
  if(mount.includes('mobility')){baseMP=p.movement;capacity=p.capacity;} // mobility
  energy+=p.energy??0;regen+=p.regen??0;storage+=p.storage??0;
  for(const [type,value] of Object.entries(p.resistances))resistances[type]=(resistances[type]??0)+value;
  if(p.weapon)weapons.push({...p,definitionId:p.id,id:item.instanceId,name:p.name+' ('+mount.map(s=>slotNames[s]).join(' and ')+')'}); // equipped weapon
 } // items
 for(const slot of requiredSlots)if(!used.has(slot))errors.push('Missing '+slotNames[slot]);
 const mobility=movementFor(baseMP,weight,capacity);
 if(mobility.ratio>2)errors.push('Weight exceeds 200 percent of capacity');
 return {valid:errors.length===0,errors,armor,weight,capacity,baseMP,maxMP:mobility.movement,weightRatio:mobility.ratio,weightPenalty:mobility.penalty,maxAP:Math.max(1,maxAP),maxRP:1,accuracy,evasion,resistances,energy,regen,storage,weapons}; // derived stats
} // deriveBuild
export function presetBuild(id,parts){
 return parts.map(([definitionId,...mountedSlots],i)=>makeInstance(definitionId,mountedSlots,id+'-part-'+i)); // fresh instances
} // presetBuild
export const presets={
 atlas:[['head-standard','head'],['core-standard','core'],['arms-standard','arms'],['mobility-standard','mobility'],['reactor-standard','reactor'],['autocannon','rightHand'],['laser','leftHand'],['missile','rightShoulder']],
 viper:[['head-tactical','head'],['core-light','core'],['arms-light','arms'],['mobility-light','mobility'],['reactor-output','reactor'],['laser','rightHand'],['pistol','leftHand']],
 reaper:[['head-light','head'],['core-light','core'],['arms-light','arms'],['mobility-light','mobility'],['reactor-light','reactor'],['machinegun','rightHand'],['pistol','leftHand']],
 titan:[['head-standard','head'],['core-heavy','core'],['arms-standard','arms'],['mobility-heavy','mobility'],['reactor-standard','reactor'],['autocannon','rightHand'],['missile','rightShoulder'],['armor-plate','leftShoulder']],
 wraith:[['head-standard','head'],['core-light','core'],['arms-precision','arms'],['mobility-standard','mobility'],['reactor-light','reactor'],['sniper','leftHand','rightHand'],['rocket','rightShoulder']]
}; // starting presets
