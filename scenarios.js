// Shared scenario catalog for manual deployment and headless simulations.
const scrap=[[3,3,'concrete barrier'],[3,4,'concrete barrier'],[3,5,'concrete barrier'],[6,5,'rock'],[6,6,'rock'],[7,2,'scrap barricade'],[7,3,'scrap barricade']];
const unit=(id,name,team,build,x,y,profile='assault')=>({id,name,team,build,x,y,profile}); // unit specification
const atlas=(x,y)=>unit('atlas','Atlas','friendly','atlas',x,y);
const viper=(x,y)=>unit('viper','Viper','friendly','viper',x,y);
const reaper=(x,y)=>unit('reaper','Reaper Scout','enemy','reaper',x,y,'scout');
const titan=(x,y)=>unit('titan','Titan','enemy','titan',x,y,'defender');
const wraith=(x,y)=>unit('wraith','Wraith','enemy','wraith',x,y,'sniper');
const map=(id,name,width,height,terrain,units,description)=>({id,name,width,height,terrain,units,description}); // scenario
export const scenarios=[
 map('scrap-yard','Scrap Yard',10,10,scrap,[atlas(1,7),viper(2,8),reaper(5,4),titan(7,1),wraith(8,4)],'Two versus three. Original obstacle field.'),
 map('duel','Duel',8,8,[[3,3,'concrete barrier'],[4,4,'scrap barricade']],[atlas(1,6),titan(6,1)],'Atlas versus Titan. Compact arena.'),
 map('skirmish','Skirmish',10,10,scrap,[atlas(1,7),viper(2,8),titan(7,1),wraith(8,4)],'Two versus two. Original Scrap Yard layout.'),
 map('clustered','Clustered formations',10,10,scrap,[atlas(0,7),viper(1,7),reaper(5,1),titan(5,2),wraith(6,2)],'Two versus three. Closely grouped units for blast testing.'),
 map('fortified','Fortified positions',10,10,scrap,[atlas(7,0),viper(6,0),reaper(7,4),titan(8,4),wraith(9,4)],'Two versus three. Low cover divides the starting teams.'),
 map('mirror','Mirror duel',10,10,scrap,[atlas(1,7),unit('mirror','Mirror Atlas','enemy','atlas',8,2)],'Identical Atlas equipment on both sides.'),
 map('ambush','Ambush',8,8,[[3,2,'scrap barricade'],[4,3,'rock'],[2,4,'scrap barricade']],[atlas(2,3),viper(2,5),reaper(1,2),titan(5,3),wraith(5,6)],'Two versus three. Enemies start near the squad.'),
 map('siege','Siege',12,10,[[5,2,'concrete barrier'],[5,3,'concrete barrier'],[5,4,'scrap barricade'],[5,5,'scrap barricade'],[5,6,'concrete barrier'],[8,3,'rock'],[8,6,'rock']],[atlas(1,4),viper(1,6),titan(7,4),wraith(10,5)],'Two versus two. A fortified defensive line on a wider map.')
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
 if(!s.units.some(u=>u.team==='friendly')||!s.units.some(u=>u.team==='enemy'))throw new Error('Both teams required');
 return s;
} // validateScenario
