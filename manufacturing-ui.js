import {confirmAction} from './modal.js?v=3815';
// Native manufacturing controls; use existing validated campaign mutations and strategic clock.
import * as C from './campaign.js?v=3813';
import * as M from './manufacturing.js?v=3813';
import * as R from './research.js?v=3813';
import {partById} from './equipment.js?v=330';
const cr=n=>n.toLocaleString('en-US')+' CR';
export function initManufacturing($,{act,selectOptions}){
 let state=null;
 const choice=$('manufacturingBlueprint'),quantity=$('manufacturingQuantity');
 function updateQuote(){
  const recipe=M.recipeByPart(choice.value),n=quantity.valueAsNumber,order=M.openOrder(state);
  const valid=recipe&&Number.isSafeInteger(n)&&n>=1&&n<=M.maxQuantity;
  const missing=recipe?M.productionRequirements(state,recipe):[];
  const cost=valid?n*recipe.unitCost:0,shop=valid?n*C.partPrice(partById(recipe.partId),state):0;
  const minutes=valid?M.productionMinutes(state,recipe,n):null;
  $('manufacturingStart').disabled=!!order||!valid||!!missing.length||state.credits<cost;
  $('manufacturingStart').textContent='Fund and manufacture '+(valid?n+' '+M.recipeName(recipe):'order');
  if(order){
   const funded=M.recipeByPart(order.partId);
   $('manufacturingQuote').textContent='Current batch already paid: '+cr(order.quantity*funded.unitCost)+'. No additional production charge for resuming. Finish this order before funding another.';
   return;
  } // never imply an already paid order requires new credits
  $('manufacturingQuote').textContent=recipe?M.recipeName(recipe)+'. Blueprint: '+(R.hasResearch(state,recipe.technology)?'Unlocked':'Locked — complete '+R.projectById(recipe.technology).name)+'. Engineers: '+state.research.workforce.engineers+' employed / '+recipe.minEngineers+' minimum. '+(valid?'Total production cost '+cr(cost)+'; buy from shop '+cr(shop)+'; gross savings '+cr(shop-cost)+' before wages and research costs. '+(minutes===null?'Estimate unavailable until requirements are met.':'Estimated production time: '+C.durationText(minutes)+' at '+R.engineeringRate(state)+' work units/hour.'):'Enter a whole quantity from 1 to '+M.maxQuantity+'.')+(missing.length?' Requirements unmet: '+missing.join('; ')+'.':'')+(valid&&state.credits<cost?' Insufficient credits.':''):'No production blueprint selected.';
 } // same catalog and price helpers used by campaign
 choice.onchange=quantity.oninput=updateQuote;
 $('manufacturingStart').onclick=()=>act(s=>C.startManufacturing(s,choice.value,quantity.valueAsNumber),'Manufacturing order funded and started.');
 $('manufacturingPause').onclick=()=>act(C.pauseManufacturing,'Manufacturing paused. Paid work and delivered parts retained.');
 $('manufacturingResume').onclick=()=>act(C.resumeManufacturing,'Manufacturing resumed at no additional charge.');
 $('manufacturingHour').onclick=()=>act(s=>C.advanceClock(s,1),'Advanced one strategic hour.');
 $('manufacturingUntilComplete').onclick=async event=>{
  const order=M.openOrder(state);if(!order||order.paused)return;
  const minutes=Math.min(1440,M.productionMinutes(state,M.recipeByPart(order.partId),order.quantity,order));
  if(minutes>=C.nextPayrollMinutes(state)&&!await confirmAction('Advance toward manufacturing completion?','Advance '+C.durationText(minutes)+' toward completion of '+M.recipeName(M.recipeByPart(order.partId))+'? Total payroll of '+cr(C.payroll(state))+' will be charged during this time.','Advance time',event.currentTarget))return;
  act(s=>C.advanceMinutes(s,minutes),'Advanced '+C.durationText(minutes)+'.');
 }; // research, production and payroll all advance together
 return next=>{
  state=next;
  const order=M.openOrder(state),last=state.manufacturing.orders.at(-1);
  const recipe=order&&M.recipeByPart(order.partId),minutes=order?M.productionMinutes(state,recipe,order.quantity,order):null;
  $('manufacturingActive').textContent=M.orderSummary(state);
  $('manufacturingLast').textContent=!order&&last?('Last completed order: '+M.produced(last)+' × '+M.recipeName(M.recipeByPart(last.partId))+'; completed '+C.clockText(last.completedMinute)+'.'):'';
  $('manufacturingPause').disabled=!order||order.paused;
  $('manufacturingResume').disabled=!order||!order.paused||M.productionRequirements(state,recipe).length>0;
  $('manufacturingUntilComplete').disabled=!order||order.paused||minutes===null;
  $('manufacturingUntilComplete').textContent=order&&!order.paused&&minutes!==null?'Advance '+C.durationText(Math.min(1440,minutes))+' toward production completion':'Advance to production completion';
  selectOptions(choice,M.recipes.map(r=>[r.partId,M.recipeName(r)+(R.hasResearch(state,r.technology)?' — unlocked':' — locked')]),order?.partId??choice.value);
  choice.disabled=!!order;quantity.disabled=!!order;
  if(order)quantity.value=String(order.quantity);
  updateQuote();
 }; // render after committed save or reload
} // initManufacturing
