// Informational reports: read only the squad's public view, never hidden units or private equipment.
import * as E from './engine.js?v=380';
export function relativePosition(a,b){
 const dx=b.x-a.x,dy=b.y-a.y;
 return [dy?Math.abs(dy)+' '+(dy<0?'north':'south'):'',dx?Math.abs(dx)+' '+(dx<0?'west':'east'):''].filter(Boolean).join(', ')||'same square';
} // relativePosition
export function lineOfSightText(a,b,view){
 const {blockers,low}=E.sightDetails(a,b,view);
 return blockers.length?'Line of sight blocked by '+blockers.map(p=>p.type+' at '+E.coord(p.x,p.y)).join('; '):low.length?'Clear line of sight with '+low.length+' low-cover obstruction'+(low.length===1?'':'s')+': '+low.map(p=>p.type+' at '+E.coord(p.x,p.y)).join('; '):'Clear line of sight';
} // lineOfSightText
export function contactReport(g,observer,filter='all'){
 const team=observer.team;
 const view={...E.knownGame(g,team),displayName:u=>E.contactName(g,team,u)}; // firing-line privacy, including blocker names
 const friends=view.units.filter(u=>u.team===team&&E.alive(u));
 const friendly=filter==='friendly';
 const contacts=view.units.filter(u=>E.alive(u)&&u.id!==observer.id&&(friendly?u.team===team:u.team!==team)).map(unit=>{
  // Direct observation is the engine's visibility rule; firing LOS is a separate calculation.
  const visual=E.directContact(g,observer,unit);
  const shared=!visual&&friends.some(friend=>friend.id!==observer.id&&E.directContact(g,friend,unit));
  const kind=friendly?'friendly':visual?'visual':shared?'shared':g.fog?'radar':'known';
  return {unit,kind,range:E.distance(observer,unit),name:E.contactName(g,team,unit)}; // only public current contact
 }); // classify without reading detection history as present visibility
 const labels={friendly:'Friendly contact',visual:'Visual contact',shared:'Shared visual contact (no direct visual)',radar:'Radar contact only',known:'Known contact (no direct visual)'}; // no radar claims on maps without fog
 const priority={friendly:0,visual:0,shared:1,radar:2,known:3}; // visual before shared and sensor contacts
 const matches=contacts.filter(c=>filter==='all'||c.kind===filter).sort((a,b)=>priority[a.kind]-priority[b.kind]||a.range-b.range||a.name.localeCompare(b.name));
 const empty={all:'No enemy contacts.',visual:'No visual enemy contacts.',radar:'No radar-only enemy contacts.',shared:'No shared visual enemy contacts.',friendly:'No other friendly contacts.'}; // filter-specific result
 if(!matches.length)return observer.name+', '+empty[filter];
 return observer.name+', '+matches.map(({unit,kind,range,name})=>{
  const position=E.coord(unit.x,unit.y)+', '+relativePosition(observer,unit)+', range '+range;
  return labels[kind]+': '+name+', '+position+'. '+lineOfSightText(observer,unit,view)+'.';
 }).join(' '); // readable and speaks naturally
} // contactReport
