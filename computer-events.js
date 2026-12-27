// Map only committed, player-visible strategic transitions to their V2 clip IDs.
import * as C from './campaign.js?v=392';
import * as R from './research.js?v=3813';
import * as B from './facilities.js?v=3813';
import {minutesPerDay} from './strategic-time.js?v=3812';

export function campaignAnnouncements(previous,next){
 if(!previous||!next)return [];
 const ids=[],add=id=>{if(!ids.includes(id))ids.push(id);}; // collapse simultaneous same-type events
 const rows=next.ledger.slice(previous.ledger.length),has=category=>rows.some(row=>row.category===category);
 const settled=!!previous.active&&!next.active;
 if(!previous.active&&next.active)add(1);
 if(settled){
  const outcome=next.lastReport?.outcome;
  if(outcome==='victory')add(5);
  else if(outcome==='defeat')add(6);
  else if(outcome==='abandoned')add(7);
  else if(outcome==='draw')add(72); // do not mislabel a draw as defeat
  if(rows.some(row=>row.label.startsWith('Bonus: ')&&row.amount>0))add(11);
  if(rows.some(row=>row.label==='Contract payment'&&row.amount>0))add(19);
  const available=new Set(C.availableContracts(previous).map(c=>c.id));
  if(C.availableContracts(next).some(c=>!available.has(c.id)))add(20);
 } // exactly one terminal event after successful settlement
 if(has('research'))add(27); // funding only, not resume
 if(R.completedBetween(previous,next).length){
  add(28);
  if(R.researchProjects.some(p=>p.requires.length&&p.requires.some(r=>!R.hasResearch(previous,r))&&p.requires.every(r=>R.hasResearch(next,r))))add(30);
 } // technology unlock
 if(has('manufacturing'))add(31);
 if(next.manufacturing.orders.some(o=>o.completedMinute!==null&&!previous.manufacturing.orders.some(p=>p.id===o.id&&p.completedMinute!==null)))add(32); // full order, not each unit
 if(has('facilityConstruction'))add(34);
 if(B.completedBetween(previous,next).length)add(35);
 let staffingChanged=false;
 for(const f of B.facilities){
  const before=B.staff(previous,f.id),after=B.staff(next,f.id);
  if(before===after)continue;
  staffingChanged=true;
  if(after===f.capacity)add(38);
  else if(!before&&after)add(37);
  else if(!after)add(40);
  else if(before===f.capacity)add(39);
  else add(after>before?41:44);
 } // transition-only staffing feedback
 if(['hire','scienceHire','engineeringHire','specialistHire'].some(has))add(41);
 const staffCount=s=>Object.keys(s.pilots).length+Object.keys(s.research.specialists).length+Object.values(s.research.workforce).reduce((n,v)=>n+v,0);
 if(!settled&&staffCount(next)<staffCount(previous))add(44);
 if(!settled&&!staffingChanged){
  for(const [role,id] of Object.entries(next.research.leaders)){
   if(id&&previous.research.leaders[role]!==id)add(Object.values(previous.research.leaders).includes(id)?43:42);
  } // leadership assignments
  for(const [id,p] of Object.entries(next.pilots)){
   if(!previous.pilots[id]||previous.pilots[id].mechId===p.mechId)continue;
   add(p.mechId?68:69);
  } // explicit assignment changes, never announce unassignment from death
 } // personnel
 if(has('mechs'))add(51);
 if(has('repair')){
  const recovery=Object.entries(next.mechs).some(([id,m])=>previous.mechs[id]?.hp===0&&m.hp>0);
  add(recovery?61:60); // repairs are instantly complete
 } // repair/recovery
 if(!settled){
  const fitted=Object.entries(next.mechs).some(([id,m])=>previous.mechs[id]&&m.loadout.items.some(item=>!previous.mechs[id].loadout.items.some(old=>old.instanceId===item.instanceId)));
  if(fitted)add(56);
  else if(has('parts'))add(55);
 } // a purchased-and-installed part is one specific acknowledgment
 if(Math.floor(previous.minute/minutesPerDay)!==Math.floor(next.minute/minutesPerDay))add(48); // single daily report, not a second redundant midnight line
 const operatingNet=s=>C.nextPassiveIncome(s)-C.payroll(s);
 const payrollBalance=s=>s.credits+operatingNet(s);
 if(operatingNet(previous)>=0&&operatingNet(next)<0)add(49);
 if(payrollBalance(previous)>=0&&payrollBalance(next)<0)add(50);
 return ids;
} // campaignAnnouncements
export function campaignErrorAnnouncement(message){
 if(/^Insufficient credits\b/i.test(message))return 47;
 if(/requirements unmet/i.test(message))return /prerequisite|blueprint/i.test(message)?46:45;
 if(/No owned spare/i.test(message))return 67;
 if(/weight capacity|overweight|weight exceeds/i.test(message))return 65;
 if(/incompatible|mount conflicts/i.test(message))return 66;
 return null; // leave unknown errors to their existing specific accessible text
} // campaignErrorAnnouncement
