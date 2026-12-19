// Shared scenario catalog for manual deployment and headless simulations.
const scrap=[[3,3,'concrete barrier'],[3,4,'concrete barrier'],[3,5,'concrete barrier'],[6,5,'rock'],[6,6,'rock'],[7,2,'scrap barricade'],[7,3,'scrap barricade']];
const unit=(id,name,team,build,x,y,profile='assault')=>({id,name,team,build,x,y,profile}); // unit specification
const atlas=(x,y)=>unit('atlas','Atlas','friendly','atlas',x,y);
const viper=(x,y)=>unit('viper','Viper','friendly','viper',x,y);
const reaper=(x,y)=>unit('reaper','Reaper Scout','enemy','reaper',x,y,'scout');
const titan=(x,y)=>unit('titan','Titan','enemy','titan',x,y,'defender');
const wraith=(x,y)=>unit('wraith','Wraith','enemy','wraith',x,y,'sniper');
const map=(id,name,width,height,terrain,units,description)=>({id,name,width,height,terrain,units,description}); // scenario
const brawler=(id,team,x,y)=>unit(id,'Brawler',team,'brawler',x,y);
export const scenarios=[
 map('scrap-yard','Scrap Yard',10,10,scrap,[atlas(1,7),viper(2,8),reaper(5,4),titan(7,1),wraith(8,4)],'Two versus three. Original obstacle field.'),
 map('duel','Duel',8,8,[[3,3,'concrete barrier'],[4,4,'scrap barricade']],[atlas(1,6),titan(6,1)],'Atlas versus Titan. Compact arena.'),
 map('skirmish','Skirmish',10,10,scrap,[atlas(1,7),viper(2,8),titan(7,1),wraith(8,4)],'Two versus two. Original Scrap Yard layout.'),
 map('clustered','Clustered formations',10,10,scrap,[atlas(0,7),viper(1,7),reaper(5,1),titan(5,2),wraith(6,2)],'Two versus three. Closely grouped units for blast testing.'),
 map('fortified','Fortified positions',10,10,scrap,[atlas(7,0),viper(6,0),reaper(7,4),titan(8,4),wraith(9,4)],'Two versus three. Low cover divides the starting teams.'),
 map('mirror','Mirror duel',10,10,scrap,[atlas(1,7),unit('mirror','Mirror Atlas','enemy','atlas',8,2)],'Identical Atlas equipment on both sides.'),
 map('ambush','Ambush',8,8,[[3,2,'scrap barricade'],[4,3,'rock'],[2,4,'scrap barricade']],[atlas(2,3),viper(2,5),reaper(1,2),titan(5,3),wraith(5,6)],'Two versus three. Enemies start near the squad.'),
 map('siege','Siege',12,10,[[5,2,'concrete barrier'],[5,3,'concrete barrier'],[5,4,'scrap barricade'],[5,5,'scrap barricade'],[5,6,'concrete barrier'],[8,3,'rock'],[8,6,'rock']],[atlas(1,4),viper(1,6),titan(7,4),wraith(10,5)],'Two versus two. A fortified defensive line on a wider map.')
,
 // Expanded test environments. Default deployments remain available.
 map('open-range','Open Range',14,12,[],[atlas(2,9),viper(4,9),reaper(4,2),titan(7,2),wraith(10,2)],'Open battlefield for range, accuracy, movement speed and weapon damage comparisons.'),
 map('urban-maze','Urban Maze',12,12,[[3,2,'concrete barrier'],[3,3,'concrete barrier'],[3,4,'concrete barrier'],[3,6,'concrete barrier'],[3,7,'concrete barrier'],[3,8,'concrete barrier'],[7,3,'concrete barrier'],[8,3,'concrete barrier'],[9,3,'concrete barrier'],[7,7,'rock'],[8,7,'rock'],[9,7,'rock'],[5,5,'scrap barricade']],[atlas(1,10),viper(4,10),reaper(5,1),titan(8,1),wraith(10,5)],'Interlocking walls and corridors test guided missiles, flanking and broken sight lines.'),
 map('crossfire','Crossfire Alley',12,10,[[4,2,'concrete barrier'],[4,3,'concrete barrier'],[4,4,'concrete barrier'],[4,6,'concrete barrier'],[4,7,'concrete barrier'],[8,2,'rock'],[8,3,'rock'],[8,6,'rock'],[8,7,'rock']],[atlas(1,5),viper(1,7),reaper(10,4),titan(10,6),wraith(10,1)],'Narrow passages and exposed crossings test overwatch, movement interruption and chokepoints.'),
 map('cover-lab','Cover Laboratory',12,10,[[4,2,'scrap barricade'],[6,2,'scrap barricade'],[4,4,'scrap barricade'],[6,4,'scrap barricade'],[8,4,'scrap barricade'],[4,6,'concrete barrier'],[6,6,'concrete barrier'],[8,6,'rock']],[atlas(1,2),viper(1,6),reaper(10,2),titan(10,4),wraith(10,6)],'Parallel firing lanes with single and multiple low-cover obstacles and full barriers.'),
 map('blast-yard','Blast Yard',10,10,[[4,4,'scrap barricade'],[5,5,'concrete barrier'],[6,5,'rock']],[atlas(2,7),viper(3,7),reaper(6,2),titan(7,2),wraith(6,3)],'Tightly grouped starting positions test splash damage, scatter, friendly fire and blast shielding.'),
 map('knife-fight','Knife Fight',7,7,[[3,3,'rock'],[1,3,'scrap barricade'],[5,3,'scrap barricade']],[atlas(2,4),viper(4,4),reaper(2,2),titan(4,2),wraith(3,1)],'Compact close-quarters arena for minimum range, sidearms and emergency defenses.'),
 map('long-march','Long March',18,12,[[8,2,'rock'],[8,3,'rock'],[8,8,'rock'],[8,9,'rock'],[11,5,'concrete barrier'],[11,6,'concrete barrier']],[atlas(1,5),viper(1,7),reaper(16,4),titan(16,6),wraith(16,8)],'Large battlefield tests endurance, mobility, ammunition supply and long-range engagements.'),
 map('support-bay','Support Bay',10,10,[[4,3,'concrete barrier'],[4,4,'concrete barrier'],[5,6,'rock'],[6,6,'rock']],[atlas(2,7),viper(3,7),reaper(6,2),titan(7,2),wraith(8,2)],'Adjacent friendly deployment and sheltered routes for repair, shielding and support tactics.'),
 map('island-bridge','Island Bridge',13,11,Array.from({length:11},(_,y)=>y===5?null:[6,y,'concrete barrier']).filter(Boolean),[atlas(2,5),viper(2,7),reaper(10,4),titan(10,6),wraith(11,2)],'Single central crossing separates teams; tests defensive positions, guided path limits and congestion.')
 ,map('close-quarters','Close Quarters',8,7,[[3,2,'concrete barrier'],[4,4,'concrete barrier']],[brawler('friendly-brawler','friendly',1,3),brawler('enemy-brawler','enemy',5,3)],'Practice drill with a first-move advantage. Choose Restore selected map default combatants for two Brawlers. Preview from D5 with P before attacking D6.')
 ,{
  ...map('first-contact','First Contact',16,12,[[7,3,'concrete barrier'],[7,4,'concrete barrier'],[7,5,'concrete barrier'],[7,6,'concrete barrier'],[7,7,'concrete barrier'],[9,8,'rock'],[9,9,'rock']],[atlas(1,5),viper(1,7),reaper(11,5),titan(13,7),wraith(14,4)],'Fog of war and electronic warfare. Find the masked scout and the defending force.'),
  fog:{sensorRange:4,sightRange:8,waypoint:{x:4,y:8},electronicWarfare:true},
  enemyModules:{reaper:['signal-mask','leftShoulder'],wraith:['targeted-jammer','leftShoulder']} // demo modules
 } // first contact
]; // scenarios
export function scenarioById(id){
 const s=scenarios.find(v=>v.id===id);
 if(!s)throw new Error('Unknown scenario '+id);
 return s;
} // scenarioById
export function validateScenario(s){
 if(!Number.isInteger(s.width)||!Number.isInteger(s.height)||s.width<1||s.height<1||s.height>26)throw new Error('Invalid map size');
 const occupied=new Set(),ids=new Set();
 const check=(x,y)=>{if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=s.width||y<0||y>=s.height)throw new Error('Out of bounds: '+x+','+y);const k=x+','+y;if(occupied.has(k))throw new Error('Overlapping scenario cells: '+k);occupied.add(k);}; // cell validation
 for(const [x,y] of s.terrain)check(x,y);
 for(const u of s.units){check(u.x,u.y);if(ids.has(u.id))throw new Error('Duplicate unit '+u.id);ids.add(u.id);} // units
 for(const object of s.objects??[]){
  check(object.x,object.y);
  if(typeof object.id!=='string'||ids.has(object.id)||typeof object.name!=='string'||!Number.isSafeInteger(object.hp)||object.hp<=0)throw Error('Invalid mission object');
  ids.add(object.id);
 } // validate public stationary objectives independently of combatant count
 const o=s.objective;
 if(o){
  if(!['elimination','assassination','survival','demolition'].includes(o.type))throw Error('Invalid objective type');
  if(o.type==='assassination'&&!s.units.some(u=>u.team==='enemy'&&u.id===o.targetId))throw Error('Invalid designated target');
  if(o.type==='survival'&&(!Number.isSafeInteger(o.rounds)||o.rounds<1))throw Error('Invalid survival duration');
  if(o.type==='demolition'&&(!Number.isSafeInteger(o.count)||o.count<1||o.count>(s.objects??[]).length))throw Error('Invalid demolition count');
 } // objective validation
 if(s.fog&&(s.objects?.length||o?.type==='assassination'))throw Error('Public objects and designated targets require a non-fog scenario');
 if(!s.units.some(u=>u.team==='friendly')||!s.units.some(u=>u.team==='enemy'))throw new Error('Both teams required');
 return s;
} // validateScenario

export const combatants=Object.freeze([
 {id:'atlas',name:'Atlas',build:'atlas',profile:'assault',description:'Your current Atlas garage loadout.'},
 {id:'viper',name:'Viper',build:'viper',profile:'assault',description:'Your current Viper garage loadout.'},
 {id:'reaper',name:'Reaper Scout',build:'reaper',profile:'scout',description:'Fast light mech with machine gun and pistol.'},
 {id:'titan',name:'Titan',build:'titan',profile:'defender',description:'Heavy armored defender with autocannon and missiles.'},
 {id:'brawler',name:'Brawler',build:'brawler',profile:'assault',description:'Melee specialist with a Hydraulic Fist and Plasma Sword.'}, // preset
 {id:'wraith',name:'Wraith',build:'wraith',profile:'sniper',description:'Long-range sniper with light rocket launcher.'}
]); // combatant roster
export const maxSquadSize=5;
export function composeEncounter(mapId,friendly,enemy,mission={}){
 const base=scenarioById(mapId);
 const lists=[['friendly',friendly],['enemy',enemy]];
 const used=new Set([...base.terrain.map(([x,y])=>x+','+y),...(mission.objects??[]).map(o=>o.x+','+o.y)]),units=[];
 for(const [team,roster] of lists){
  if(!Array.isArray(roster)||roster.length<1||roster.length>maxSquadSize)throw Error('Select one to five combatants per side');
  const anchors=base.units.filter(u=>u.team===team);
  const cells=[];
  for(let y=0;y<base.height;y++)for(let x=0;x<base.width;x++)cells.push({x,y}); // candidate cells
  const dist=p=>Math.min(...anchors.map(a=>Math.abs(p.x-a.x)+Math.abs(p.y-a.y)));
  cells.sort((a,b)=>dist(a)-dist(b)||a.y-b.y||a.x-b.x);
  const opposing=base.units.filter(u=>u.team!==team);
  const preferred=[...anchors,...cells.filter(p=>!opposing.some(v=>v.x===p.x&&v.y===p.y))]; // reserve opposing deployment anchors
  for(const [i,id] of roster.entries()){
   const c=combatants.find(v=>v.id===id);
   if(!c)throw Error('Unknown combatant '+id);
   const pos=preferred.find(p=>!used.has(p.x+','+p.y));
   if(!pos)throw Error('Not enough deployment cells');
   used.add(pos.x+','+pos.y);
   units.push(unit(team+'-'+(i+1),c.name+' ('+(team==='friendly'?'Friendly':'Enemy')+' '+(i+1)+')',team,c.build,pos.x,pos.y,c.profile));
  } // roster slots
 } // teams
 return validateScenario({...base,units,...mission}); // custom encounter
} // composeEncounter
