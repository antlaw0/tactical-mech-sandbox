// Native controls and tables; campaign UI provides validated save and live announcements.
import * as C from './campaign.js?v=388';
import * as R from './research.js?v=388';
import {grade} from './personnel.js?v=383';
import {partById} from './equipment.js?v=330';
const cr=n=>n.toLocaleString('en-US')+' CR';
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
 const scientistSelect=$('researchScientist'),projectSelect=$('researchProject');
 const activeProject=()=>R.projectById(state.research.active?.projectId);
 const activeScientist=()=>R.employedScientists(state).find(p=>p.id===state.research.active?.scientistId);
 function renderProjectTable(){
  const projects=$('researchProjectRows'),selected=R.employedScientists(state).find(p=>p.id===scientistSelect.value);projects.replaceChildren();
  for(const p of R.researchProjects){
   const entry=state.research.projects[p.id],status=R.researchStatus(state,p);
   row(projects,p.name,[status,entry?cr(p.cost)+' funded':cr(p.cost),R.disciplines.filter(([id])=>p.disciplines.includes(id)).map(([,name])=>name).join(', '),(entry?.work??0)+' / '+p.work,status==='Completed'?'Complete':selected?R.researchHours(state,p,selected)+' h with '+selected.callsign:'Hire a scientist',p.benefit]);
  } // forecast every project using selected scientist
 } // renderProjectTable
 function updateSelection(){
  const project=R.projectById(projectSelect.value),scientist=R.employedScientists(state).find(s=>s.id===scientistSelect.value);
  const started=project&&state.research.projects[project.id],cost=project&&!started?project.cost:0;
  const status=project?R.researchStatus(state,project):'No project selected';
  const valid=project&&scientist&&!status.startsWith('Locked')&&status!=='Completed'&&state.credits>=cost;
  $('researchAssign').disabled=!valid;
  $('researchAssign').textContent=started?'Resume / assign research':'Fund and start research';
  $('researchSelection').textContent=project?project.name+'. '+status+'. '+(started?'Already funded; no additional charge.':'One-time cost '+cr(cost)+'. ')+(scientist?' Estimated '+R.researchHours(state,project,scientist)+' hours with '+scientist.callsign+' ('+R.researchRate(project,scientist)+' work units/hour).':' Hire a scientist in R&D Personnel.')+(state.credits<cost?' Insufficient credits.':''):'All available research is complete, or no project is selected.';
 renderProjectTable();
 } // updateSelection
 scientistSelect.onchange=projectSelect.onchange=updateSelection;
 $('researchAssign').onclick=()=>act(s=>C.assignResearch(s,projectSelect.value,scientistSelect.value),'Research assignment saved.');
 $('researchPause').onclick=()=>act(C.pauseResearch,'Research paused. Funded progress retained; employed scientists still receive salaries.');
 $('researchHour').onclick=()=>act(s=>C.advanceClock(s,1),'Advanced one hour.');
 $('researchUntilComplete').onclick=()=>{
  const project=activeProject(),scientist=activeScientist();if(!project||!scientist)return;
  const hours=Math.min(24,R.researchHours(state,project,scientist));
  if(hours>=C.nextPayroll(state)&&!confirm('Advance '+hours+' hours? Payroll of '+cr(C.payroll(state))+' will be charged during this time.'))return;
  act(s=>C.advanceClock(s,hours),'Advanced '+hours+' hours.');
 }; // explicit simulated wait, same clock as Company and missions
 return next=>{
  state=next;
  $('researchLocked').hidden=!state.active;$('researchContent').hidden=!!state.active;
  if(state.active)return;
  const scientists=R.employedScientists(state),project=activeProject(),scientist=activeScientist(),completed=R.researchProjects.filter(p=>R.hasResearch(state,p.id));
  const hours=project?R.researchHours(state,project,scientist):null;
  const activeText=project?project.name+' — '+scientist.callsign+', '+state.research.projects[project.id].work+' of '+project.work+' work units; '+hours+' hours remaining, estimated '+C.clockText(state.hour+hours)+'.':'No active research.';
  statList($('researchOverviewStats'),[['Active project',activeText],['Completed projects',completed.length+' of '+R.researchProjects.length],['Employed scientists',String(scientists.length)],['Scientist salaries per day',cr(scientists.reduce((n,p)=>n+p.salary,0))],['Next total payroll',cr(C.payroll(state))+' in '+C.nextPayroll(state)+' hours']]);
  lines($('researchUnlocked'),completed.length?completed.map(p=>p.name+': '+p.benefit+' Completed '+C.clockText(state.research.projects[p.id].completedHour)+'.'):['No completed technologies.']);
  $('researchActive').textContent=activeText;
  $('researchPause').disabled=!project;$('researchUntilComplete').disabled=!project;
  $('researchUntilComplete').textContent=project?'Advance '+Math.min(24,hours)+' hours toward completion':'Advance to research completion';
  const options=R.researchProjects.filter(p=>!R.hasResearch(state,p.id)&&(!p.requires||R.hasResearch(state,p.requires)));
  selectOptions(projectSelect,options.map(p=>[p.id,p.name]),projectSelect.value||project?.id);
  selectOptions(scientistSelect,scientists.map(p=>[p.id,R.scientistName(p)]),scientistSelect.value||scientist?.id);
  projectSelect.disabled=!options.length;scientistSelect.disabled=!scientists.length;
  updateSelection();
  const roster=$('researchPersonnelRows');roster.replaceChildren();
  for(const offer of R.scientistOffers){
   const employed=scientists.find(p=>p.id===offer.id),p=employed??offer,actions=el('div');
   const button=el('button',employed?'Dismiss '+p.callsign:'Hire '+p.callsign);button.type='button';button.disabled=!employed&&state.credits<p.fee;
   button.onclick=()=>{
    if(employed&&!confirm('Dismiss '+R.scientistName(p)+'? Future salaries stop. Any assigned research is paused, with progress retained.'))return;
    act(s=>employed?C.dismissScientist(s,p.id):C.hireScientist(s,p.id),employed?'Scientist dismissed.':'Scientist hired.');
   }; // persist before reporting
   actions.append(button);
   if(employed){
    const rename=el('button','Rename '+p.callsign);rename.type='button';rename.id='rename-'+p.id;rename.onclick=()=>openRename('scientist',p.id,rename.id);actions.append(rename);
   } // shared native rename modal
   row(roster,R.scientistName(p),[employed?(scientist?.id===p.id?'Assigned: '+project.name:'Employed, unassigned'):'Available to hire',...R.disciplines.map(([id])=>p.ratings[id]+' ('+grade(p.ratings[id])+')'),employed?'—':cr(p.fee),cr(p.salary),actions]);
  } // all ratings have separate named columns and numerical/letter values
  const known=R.blueprints(state);
  lines($('researchBlueprints'),known.length?known.map(id=>partById(id).name+' — blueprint known; owned spare copies: '+state.spares.filter(part=>part===id).length+'.'):['No blueprints unlocked.']);
 }; // render
} // initResearch
