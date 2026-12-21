import {confirmAction} from './modal.js?v=3815';
import * as C from './campaign.js?v=3813';
import * as B from './facilities.js?v=3813';
import {facilityFinance} from './facility-finance.js?v=3814';
const cr=n=>n.toLocaleString('en-US')+' CR';
const dayText=n=>n===null?'No positive daily net':(Number(n.toFixed(2))||'<0.01')+' days';
export function initFacilities($,{act,selectOptions,statList}){
 let state=null;
 const select=$('facilitySelection');
 function renderSelection(){
  const f=B.facilityById(select.value);
  if(!state||!f)return;
  const r=B.record(state,f.id),ready=B.built(state,f.id),n=B.staff(state,f.id),flow=B.rates(state,f.id);
  const financial=facilityFinance(state,f.id);
  const payback=!r?'Not constructed':financial.recovered?'Recovered':financial.breakEvenMinute!==null?C.clockText(financial.breakEvenMinute):f.income===0?'No direct income; benefit is productivity':ready?'No projected recovery at current staffing':'Awaiting completion and staffing';
  const locked=!!state.active;
  const status=!r?'Not constructed':ready?(n?'Operational':'Unstaffed'):'Under construction — '+C.durationText(r.readyMinute-state.minute)+' remaining';
  statList($('facilityStats'),[
   ['Status',status],['Purpose',f.benefit],['Construction cost',cr(f.cost)],['Construction duration',C.durationText(f.minutes)],
   ['Workers',n+' of '+f.capacity],['Staffing',Math.round(100*n/f.capacity)+'%'],['Full-staff bonus',n===f.capacity?'Active':'Inactive'],
   ['Recruitment per worker',cr(f.hire)],['Worker wage per day',cr(f.wage)],['Completed facility upkeep per day',cr(f.upkeep)],
   ['Current gross income per day',cr(flow.income)],['Current operating cost per day',cr(flow.wages+flow.upkeep)],
   ['Current net per day',cr(financial.dailyNet)],
   ['Total invested (construction and recruitment)',cr(financial.invested)],
   ['Lifetime operating profit / loss (posted)',cr(financial.operatingProfit)],
   ['Unrecovered investment',cr(financial.unrecovered)],['Projected cash break-even (current staffing)',payback],
   ['Full staffing net per day',cr(financial.fullNet)],
   ...(f.income>0?[
    ['New facility with one worker — net per day',cr(financial.oneNet)],
    ['New facility with one worker — estimated operating payback',dayText(financial.oneWorkerDays)],
    ['New facility fully staffed — estimated operating payback',dayText(financial.fullStaffDays)],
    ...(ready&&financial.nextWorkerNet!==null?[
     ['Additional worker — change in daily net',cr(financial.nextWorkerNet)],
     ['Additional worker — estimated recruitment payback',dayText(financial.nextWorkerDays)]
    ]:[])
   ]:[]),
   ['Payback assumptions','Posted cash recovery occurs at midnight, including accrued income and costs. Operating payback estimates use steady staffing, exclude construction time and ignore indirect productivity benefits.'],...(f.id==='commercial'?[['Full staffing gross income per day',cr(f.income*(100+f.bonus)/100)]]:[['Current output bonus',B.bonusPercent(state,f.id)+'%']])
  ]); // aligned accessible stats
  $('facilityBuild').disabled=locked||!!r||state.credits<f.cost;
  $('facilityHire').disabled=locked||!ready||n>=f.capacity||state.credits<f.hire;
  $('facilityDismiss').disabled=locked||!ready||!n;
  $('facilityAdvance').disabled=locked||!r||ready;
  $('facilityActionHint').textContent=locked?'Facility management is locked during an accepted deployment.':!r&&state.credits<f.cost?'Insufficient credits for construction.':ready&&n<f.capacity&&state.credits<f.hire?'Insufficient credits to hire a worker.':'Workers are hired directly into this facility; dismissing stops future wage accrual.';
 } // render selection
 select.onchange=renderSelection;
 $('facilityBuild').onclick=()=>{
  const f=B.facilityById(select.value);
  act(s=>C.constructFacility(s,f.id),f.name+' construction started. Campaign saved.');
 }; // construct
 $('facilityHire').onclick=()=>{
  const f=B.facilityById(select.value);
  act(s=>C.changeFacilityWorkers(s,f.id,1),'Worker hired and assigned to '+f.name+'. Campaign saved.');
 }; // hire and assign
 $('facilityDismiss').onclick=()=>{
  const f=B.facilityById(select.value);
  act(s=>C.changeFacilityWorkers(s,f.id,-1),'Worker dismissed from '+f.name+'. Campaign saved.');
 }; // dismiss
 $('facilityAdvance').onclick=async event=>{
  const f=B.facilityById(select.value),remaining=B.record(state,f.id).readyMinute-state.minute;
  if(remaining>=C.nextPayrollMinutes(state)&&!await confirmAction('Advance to facility completion?','Advance '+C.durationText(remaining)+' to finish construction of '+f.name+'? Daily charges and income will be processed.','Advance time',event.currentTarget))return;
  act(s=>C.advanceMinutes(s,remaining),'Advanced to construction completion. Campaign saved.');
 }; // explicit time advance
 return next=>{
  state=next;selectOptions(select,B.facilities.map(f=>[f.id,f.name]));
  const rows=B.facilities.map(f=>{
   const r=B.record(state,f.id),ready=B.built(state,f.id),n=B.staff(state,f.id),flow=B.rates(state,f.id),tr=document.createElement('tr');
   const values=[f.name,!r?'Not constructed':ready?(n?'Operational':'Unstaffed'):'Building — '+C.durationText(r.readyMinute-state.minute),n+' / '+f.capacity,cr(flow.income),cr(flow.wages+flow.upkeep),n===f.capacity?'Active':'Inactive'];
   for(const [i,value] of values.entries()){
    const cell=document.createElement(i?'td':'th');if(!i)cell.scope='row';cell.textContent=value;tr.append(cell);
   } // accessible row header
   return tr;
  }); // facility summary
  $('facilityRows').replaceChildren(...rows);renderSelection();
 }; // render
} // initFacilities
