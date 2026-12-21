// One funded production order at a time. Campaign owns payment and strategic time.
import {validWork,workMinutes,addWork,workText,durationText,clockText} from './strategic-time.js?v=3812';
import {partById} from './equipment.js?v=330';
import {engineeringRate,hasResearch,projectById} from './research.js?v=3812';
export const recipes=Object.freeze([
 Object.freeze({partId:'ceramic-plate',technology:'composite-materials',minEngineers:2,unitCost:1400,unitWork:100}) // provisional first production recipe
]); // catalog part IDs, not new tactical equipment
export const maxQuantity=10;
export const recipeByPart=id=>recipes.find(r=>r.partId===id);
export const recipeName=recipe=>partById(recipe.partId).name;
export const newManufacturing=()=>({version:1,orders:[]}); // additive independent save schema
export function openOrder(s){
 const last=s.manufacturing?.orders.at(-1);
 return last&&last.completedMinute===null?last:null;
} // at most one unfinished batch; paused batches retain their slot
export const produced=order=>Math.floor(order.work/recipeByPart(order.partId).unitWork);
export function productionRequirements(s,recipe){
 const missing=[];
 if(!hasResearch(s,recipe.technology))missing.push('complete '+projectById(recipe.technology).name+' to unlock the blueprint');
 const count=s.research.workforce.engineers,deficit=recipe.minEngineers-count;
 if(deficit>0)missing.push('hire '+deficit+' more general '+(deficit===1?'engineer':'engineers')+' ('+count+' employed; '+recipe.minEngineers+' required)');
 return missing;
} // staffing gates both starting and continuing
export function productionMinutes(s,recipe,quantity,record){
 if(record?.work===recipe.unitWork*quantity)return 0;
 if(productionRequirements(s,recipe).length)return null;
 return workMinutes(recipe.unitWork*quantity,engineeringRate(s),record);
} // same exact arithmetic as progression
export function nextDeliveryMinutes(s){
 const order=openOrder(s);
 if(!order||order.paused)return null;
 const recipe=recipeByPart(order.partId);
 return productionMinutes(s,recipe,produced(order)+1,order);
} // advance to the next part, not necessarily batch completion
export function orderStatus(s,order){
 if(order.completedMinute!==null)return 'Completed';
 if(order.paused){
  const missing=productionRequirements(s,recipeByPart(order.partId));
  return 'Paused'+(missing.length?' — '+missing.join('; '):'');
 } // paid work retained
 return 'In production';
} // status
export function orderSummary(s){
 const order=openOrder(s);
 if(!order)return 'No open order.';
 const recipe=recipeByPart(order.partId),minutes=productionMinutes(s,recipe,order.quantity,order);
 return recipeName(recipe)+' — '+orderStatus(s,order)+'; '+produced(order)+' of '+order.quantity+' delivered; '+workText(order)+' / '+(recipe.unitWork*order.quantity)+' work units; '+(minutes===null?'requirements unmet':durationText(minutes)+' remaining'+(order.paused?' once resumed':', estimated '+clockText(s.minute+minutes)))+'.';
} // readable summary shared by R&D and Company
export function pauseUnqualifiedProduction(s){
 const order=openOrder(s);
 if(order&&productionRequirements(s,recipeByPart(order.partId)).length)order.paused=true;
} // staffing changes do not forfeit paid materials
export function progressManufacturing(s,minutes){
 const order=openOrder(s);
 if(!order||order.paused)return;
 const recipe=recipeByPart(order.partId),before=produced(order);
 addWork(order,recipe.unitWork*order.quantity,engineeringRate(s),minutes);
 const delivered=produced(order);
 for(let i=before;i<delivered;i++)s.spares.push(order.partId); // each finished part delivered exactly once
 if(delivered===order.quantity)order.completedMinute=s.minute;
} // one scheduled interval, independent of research
export function producedBetween(previous,next){
 return (next.manufacturing?.orders??[]).flatMap((order,i)=>{
  const previousOrder=previous?.manufacturing?.orders[i];
  const quantity=produced(order)-(previousOrder?produced(previousOrder):0);
  return quantity>0?[{orderId:order.id,quantity}]:[];
 }); // only newly delivered items, never repeat an announcement on reload
} // producedBetween
export function productionDeliveryText(s,delivery){
 const order=s.manufacturing.orders.find(o=>o.id===delivery.orderId);
 return delivery.quantity+' × '+recipeName(recipeByPart(order.partId))+' delivered to spare inventory';
} // validated receipt reference
export function validManufacturing(s){
 const m=s.manufacturing,integer=Number.isSafeInteger;
 if(!m||m.version!==1||!Array.isArray(m.orders))return false;
 const payments=s.ledger.filter(row=>row.category==='manufacturing');
 if(payments.length!==m.orders.length)return false;
 let previousCompletion=0;
 for(const [i,order] of m.orders.entries()){
  if(!order||order.id!=='manufacturing-'+(i+1))return false;
  const recipe=recipeByPart(order.partId);
  if(!recipe||!integer(order.quantity)||order.quantity<1||order.quantity>maxQuantity||!integer(order.startedMinute)||order.startedMinute<previousCompletion||order.startedMinute>s.minute||!hasResearch(s,recipe.technology)||s.research.projects[recipe.technology].completedMinute>order.startedMinute)return false;
  const work=recipe.unitWork*order.quantity;
  if(!validWork(order,work)||typeof order.paused!=='boolean'||((order.work>0||order.workRemainder>0)&&order.startedMinute===s.minute))return false;
  if(order.completedMinute===null){
   if(i!==m.orders.length-1||order.work===work||(!order.paused&&productionRequirements(s,recipe).length))return false;
  }else{
   if(!integer(order.completedMinute)||order.completedMinute<=order.startedMinute||order.completedMinute>s.minute||order.work!==work||order.paused)return false;
   previousCompletion=order.completedMinute;
  } // exact completed versus unfinished state
  const payment=payments[i];
  if(payment.reference!==order.id||payment.minute!==order.startedMinute||payment.amount!==-order.quantity*recipe.unitCost||payment.entityId!==order.partId)return false;
 } // every funded order has exactly one ledger charge, in chronological order
 return true;
} // validManufacturing
