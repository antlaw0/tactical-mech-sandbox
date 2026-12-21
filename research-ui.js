import {confirmAction} from './modal.js?v=3815';
// Native controls and tables; campaign UI provides validated save and live announcements.
import * as C from './campaign.js?v=3813';
import * as R from './research.js?v=3813';
import * as M from './manufacturing.js?v=3813';
import {initManufacturing} from './manufacturing-ui.js?v=3815';
import {grade} from './personnel.js?v=3812';
import {partById} from './equipment.js?v=330';
const cr=n=>n.toLocaleString('en-US')+' CR';
const multiplier=n=>n.toFixed(2)+'×';
const el=(tag,text)=>{
 const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;
}; // safe text insertion
function row(holder,heading,values){
 const tr=el('tr'),th=el('th',heading);th.scope='row';tr.append(th);
 for(const value of values){
  const td=el('td');
  if(typeof value==='string')td.textContent=value;else td.append(value);
  tr.append(td);
 } // native cells and row headers
 holder.append(tr);
} // row
export function initResearch($,{act,selectOptions,statList,lines,openRename}){
 let state=null;
 const renderManufacturing=initManufacturing($,{act,selectOptions});
 const projectSelect=$('researchProject'),kindSelect=$('researchWorkforceKind'),quantity=$('researchWorkforceQuantity');
 const leadershipControls=[['chiefScience',$('researchChiefScience'),$('researchAppointScience')],['chiefEngineering',$('researchChiefEngineering'),$('researchAppointEngineering')]];
 const activeProject=()=>R.projectById(state.research.active?.projectId);
 const chiefName=role=>R.leader(state,role)?.callsign??'Vacant';
 const staffRequirement=(kind,minimum)=>state.research.workforce[kind]+' employed / '+minimum+' minimum';
 const prerequisites=p=>p.requires.length?p.requires.map(id=>R.projectById(id).name+' ('+(R.hasResearch(state,id)?'completed':'not completed')+')').join('; '):'None';
 const requirementsText=p=>'Scientists: '+staffRequirement('scientists',p.minScientists)+'. Engineers: '+staffRequirement('engineers',p.minEngineers)+'. Prerequisite research: '+prerequisites(p)+'.'; // explicit current vs minimum plus prior technology status

 function renderProjectTable(){
  const projects=$('researchProjectRows');projects.replaceChildren();
  for(const p of R.researchProjects){
   const entry=state.research.projects[p.id],status=R.researchStatus(state,p),minutes=R.researchMinutes(state,p);
   row(projects,p.name,[status,entry?cr(p.cost)+' funded':cr(p.cost),staffRequirement('scientists',p.minScientists),staffRequirement('engineers',p.minEngineers),prerequisites(p),R.disciplines.filter(([id])=>p.disciplines.includes(id)).map(([,name])=>name).join(', '),(entry?C.workText(entry):'0')+' / '+p.work,status==='Completed'?'Complete':minutes===null?'Requirements unmet':C.durationText(minutes)+' ('+R.researchRate(state,p)+' work/hour)',p.benefit]);
  } // same department forecast used for all projects
 } // renderProjectTable
 function updateSelection(){
  const project=R.projectById(projectSelect.value);
  const started=project&&state.research.projects[project.id],cost=project&&!started?project.cost:0;
  const status=project?R.researchStatus(state,project):'No project selected';
  const minutes=project?R.researchMinutes(state,project):null;
  const valid=project&&minutes!==null&&!R.hasResearch(state,project.id)&&state.credits>=cost;
  $('researchAssign').disabled=!valid;
  $('researchAssign').textContent=started?'Resume / assign research':'Fund and start research';
  $('researchSelection').textContent=project?project.name+'. '+status+'. '+requirementsText(project)+' '+(started?'Already funded; no additional charge.':'One-time cost '+cr(cost)+'. ')+(minutes!==null?' Estimated '+C.durationText(minutes)+' with '+state.research.workforce.scientists+' scientists ('+R.researchRate(state,project)+' work units/hour, chief multiplier '+multiplier(R.leadershipMultiplier(state,'chiefScience',project.disciplines))+').':' Meet the listed requirements before starting or resuming.')+(state.credits<cost?' Insufficient credits.':''):'All available research is complete, or no project is selected.';
  renderProjectTable();
 } // updateSelection
 projectSelect.onchange=updateSelection;
 $('researchAssign').onclick=()=>act(s=>C.assignResearch(s,projectSelect.value),'Research assignment saved.');
 $('researchPause').onclick=()=>act(C.pauseResearch,'Research paused. Funded progress retained; salaries continue.');
 $('researchHour').onclick=()=>act(s=>C.advanceClock(s,1),'Advanced one hour.');
 $('researchUntilComplete').onclick=async event=>{
  const project=activeProject();if(!project)return;
  const minutes=Math.min(1440,R.researchMinutes(state,project));
  if(minutes>=C.nextPayrollMinutes(state)&&!await confirmAction('Advance toward research completion?','Advance '+C.durationText(minutes)+' toward completion of '+project.name+'? Payroll of '+cr(C.payroll(state))+' will be charged during this time.','Advance time',event.currentTarget))return;
  act(s=>C.advanceMinutes(s,minutes),'Advanced '+C.durationText(minutes)+'.');
 }; // explicit simulated wait, same clock as Company and missions
 function updateWorkforceQuote(){
  const kind=kindSelect.value,n=quantity.valueAsNumber,rule=R.workforceRules[kind],count=state.research.workforce[kind];
  const valid=Number.isSafeInteger(n)&&n>=1&&n<=R.maxWorkforce;
  $('researchHireWorkers').disabled=!valid||count+n>R.maxWorkforce||state.credits<n*rule.fee;
  $('researchDismissWorkers').disabled=!valid||n>count;
  $('researchHireWorkers').textContent='Hire '+(valid?n+' '+kind:'employees');
  $('researchDismissWorkers').textContent='Dismiss '+(valid?n+' '+kind:'employees');
  $('researchWorkforceQuote').textContent=valid?'Currently employed: '+count+'. Hire cost '+cr(n*rule.fee)+', daily payroll change '+cr(n*rule.salary)+'. Dismissal has no fee or refund. Maximum '+R.maxWorkforce+' per department.'+(state.credits<n*rule.fee?' Insufficient credits to hire.':''):'Enter a whole quantity from 1 to '+R.maxWorkforce+'.';
 } // quote from same rules as validated mutations
 kindSelect.onchange=quantity.oninput=updateWorkforceQuote;
 $('researchHireWorkers').onclick=()=>act(s=>C.changeWorkforce(s,kindSelect.value,quantity.valueAsNumber),'Hired '+quantity.valueAsNumber+' '+kindSelect.value+'.');
 $('researchDismissWorkers').onclick=async event=>{
  const kind=kindSelect.value,n=quantity.valueAsNumber;
  const project=activeProject(),minimum=project?(kind==='scientists'?project.minScientists:project.minEngineers):0;
  const pauses=!!project&&state.research.workforce[kind]-n<minimum;
  const order=M.openOrder(state);
  const pausesProduction=kind==='engineers'&&order&&!order.paused&&state.research.workforce.engineers-n<M.recipeByPart(order.partId).minEngineers;
  const warning=(pauses?' Active research will pause; funded work is retained.':'')+(pausesProduction?' Manufacturing will pause; funded work and delivered parts are retained.':'');
  if(!await confirmAction('Dismiss research staff?','Dismiss '+n+' '+kind+'? Future wages stop.'+warning,'Dismiss staff',event.currentTarget))return;
  act(s=>C.changeWorkforce(s,kind,-n),'Dismissed '+n+' '+kind+'.'+(pauses?' Active research paused; funded work retained.':'')+(pausesProduction?' Manufacturing paused; funded work retained.':''));
 }; // prevent accidental mass dismissal
 for(const [role,select,button] of leadershipControls){
  select.onchange=()=>{button.disabled=(select.value||null)===state.research.leaders[role];}; // explicitly commit changed selection
  button.onclick=()=>act(s=>C.assignLeader(s,role,select.value||null),R.leadershipRoles.find(([id])=>id===role)[1]+' assignment saved.');
 } // exclusive assignment through model
 return next=>{
  state=next;
  $('researchLocked').hidden=!state.active;$('researchContent').hidden=!!state.active;
  if(state.active)return;
  const specialists=R.employedSpecialists(state),project=activeProject(),completed=R.researchProjects.filter(p=>R.hasResearch(state,p.id));
  const minutes=project?R.researchMinutes(state,project):null;
  const activeText=project?project.name+' — '+state.research.workforce.scientists+' scientists and '+state.research.workforce.engineers+' engineers, Chief Science Officer: '+chiefName('chiefScience')+'; '+C.workText(state.research.projects[project.id])+' of '+project.work+' work units; '+C.durationText(minutes)+' remaining, estimated '+C.clockText(state.minute+minutes)+'.':'No active research.';
  statList($('researchOverviewStats'),[['Active project',activeText],['Manufacturing',M.orderSummary(state)],['Completed projects',completed.length+' of '+R.researchProjects.length],['General scientists',String(state.research.workforce.scientists)],['General engineers',String(state.research.workforce.engineers)],['Chief Science Officer',chiefName('chiefScience')],['Chief Engineer',chiefName('chiefEngineering')],['R&D salaries per day',cr(R.workforcePay(state,'scientists')+R.workforcePay(state,'engineers')+R.specialistPay(state))],['Next total payroll',cr(C.payroll(state))+' in '+C.durationText(C.nextPayrollMinutes(state))]]);
  statList($('researchWorkforceStats'),Object.keys(R.workforceRules).flatMap(kind=>[
   [R.workforceRules[kind].label,String(state.research.workforce[kind])],[R.workforceRules[kind].label+' daily wages',cr(R.workforcePay(state,kind))],[R.workforceRules[kind].label+' per-person hire fee / daily wage',cr(R.workforceRules[kind].fee)+' / '+cr(R.workforceRules[kind].salary)]
  ])); // no identities or individual ratings for general workforce
  updateWorkforceQuote();
  lines($('researchUnlocked'),completed.length?completed.map(p=>p.name+': '+p.benefit+' Completed '+C.clockText(state.research.projects[p.id].completedMinute)+'.'):['No completed technologies.']);
  $('researchActive').textContent=activeText;
  $('researchPause').disabled=!project;$('researchUntilComplete').disabled=!project;
  $('researchUntilComplete').textContent=project?'Advance '+C.durationText(Math.min(1440,minutes))+' toward completion':'Advance to research completion';
  const options=R.researchProjects.filter(p=>!R.hasResearch(state,p.id)); // allow selection of locked projects to inspect missing prerequisites
  selectOptions(projectSelect,options.map(p=>[p.id,p.name]),projectSelect.value||project?.id);
  projectSelect.disabled=!options.length;
  updateSelection();
  for(const [role,select,button] of leadershipControls){
   selectOptions(select,[['','Vacant — no chief'],...specialists.map(p=>[p.id,R.specialistName(p)])],state.research.leaders[role]??'');
   button.disabled=true;
  } // sync controls to actual assignments
  statList($('researchLeadershipStats'),[['Chief Science Officer',chiefName('chiefScience')],['Chief Engineer',chiefName('chiefEngineering')],['Chief Engineer multiplier',multiplier(R.engineeringMultiplier(state))],['Specialist daily salaries',cr(R.specialistPay(state))]]);
  const roster=$('researchPersonnelRows');roster.replaceChildren();
  for(const offer of R.specialistOffers){
   const employed=specialists.find(p=>p.id===offer.id),p=employed??offer,actions=el('div');
   const role=R.leadershipRoles.find(([id])=>state.research.leaders[id]===p.id)?.[1];
   const button=el('button',employed?'Dismiss '+p.callsign:'Hire '+p.callsign);button.type='button';button.disabled=!employed&&state.credits<p.fee;
   if(employed)button.setAttribute('aria-haspopup','dialog');
   button.onclick=async event=>{
    if(employed&&!await confirmAction('Dismiss specialist?', 'Dismiss '+R.specialistName(p)+'? Future salaries stop and any leadership position becomes vacant.', 'Dismiss specialist',event.currentTarget))return;
    act(s=>employed?C.dismissSpecialist(s,p.id):C.hireSpecialist(s,p.id),employed?'Specialist dismissed.':'Specialist hired.');
   }; // persist before reporting
   actions.append(button);
   if(employed){
    const rename=el('button','Rename '+p.callsign);rename.type='button';rename.id='rename-'+p.id;rename.onclick=()=>openRename('specialist',p.id,rename.id);actions.append(rename);
   } // shared native rename modal
   row(roster,R.specialistName(p),[employed?(role??'Employed, unassigned'):'Available to hire',...R.disciplines.map(([id])=>p.ratings[id]+' ('+grade(p.ratings[id])+')'),employed?'—':cr(p.fee),cr(p.salary),actions]);
  } // all ratings have separate named columns and numerical/letter values
  statList($('researchEngineeringStats'),[['General engineers',String(state.research.workforce.engineers)],['Chief Engineer',chiefName('chiefEngineering')],['Leadership multiplier',multiplier(R.engineeringMultiplier(state))],['Production work per hour',String(R.engineeringRate(state))],['Engineer daily salaries',cr(R.workforcePay(state,'engineers'))]]);
  const known=R.blueprints(state);
  lines($('researchBlueprints'),known.length?known.map(id=>partById(id).name+' — blueprint known; owned spare copies: '+state.spares.filter(part=>part===id).length+'.'):['No blueprints unlocked.']);
  renderManufacturing(state);
 }; // render
} // initResearch
