// Read-only facility investment forecasts; no new state or accounting rules.
import * as B from './facilities.js?v=3813';
import {minutesPerDay,minutesToMidnight,validMinute} from './strategic-time.js?v=3812';

const net=flow=>flow.income-flow.wages-flow.upkeep;
const days=(cost,dailyNet)=>dailyNet>0?cost/dailyNet:null;

// Reuse the authoritative rates calculation with hypothetical completed staffing.
function staffingNet(s,f,workers){
 const preview={minute:s.minute,base:{facilities:{[f.id]:{readyMinute:s.minute,workers}}}};
 return net(B.rates(preview,f.id));
} // staffingNet

export function facilityFinance(s,id){
 const f=B.facilityById(id),r=B.record(s,id),workers=B.staff(s,id);
 let invested=0,operatingProfit=0;
 for(const row of s.ledger){
  if(row.entityId!==id)continue;
  if(row.category==='facilityConstruction'||row.category==='facilityHire')invested-=row.amount;
  else if(['facilityIncome','facilitySalary','facilityUpkeep'].includes(row.category))operatingProfit+=row.amount;
 } // actual posted transactions only
 const unrecovered=Math.max(0,invested-operatingProfit);
 const dailyNet=net(B.rates(s,id)),fullNet=staffingNet(s,f,f.capacity),oneNet=staffingNet(s,f,1);
 const nextWorkerNet=workers<f.capacity?staffingNet(s,f,workers+1)-staffingNet(s,f,workers):null;
 let breakEvenMinute=null;
 if(r&&unrecovered>0){
  const firstMinute=s.minute+minutesToMidnight(s.minute);
  const firstNet=net(B.midnightFlows(s,true).find(flow=>flow.id===id));
  // After the first settlement, constant integral daily rates leave the fractional carry unchanged.
  const candidate=firstNet>=unrecovered?firstMinute:dailyNet>0?firstMinute+Math.ceil((unrecovered-firstNet)/dailyNet)*minutesPerDay:null;
  if(validMinute(candidate))breakEvenMinute=candidate;
 } // forecast only under current staffing
 return {
  invested,operatingProfit,unrecovered,dailyNet,breakEvenMinute,recovered:!!r&&unrecovered===0,
  oneNet,oneWorkerDays:days(f.cost+f.hire,oneNet),
  fullNet,fullStaffDays:days(f.cost+f.hire*f.capacity,fullNet),
  nextWorkerNet,nextWorkerDays:nextWorkerNet===null?null:days(f.hire,nextWorkerNet)
 }; // lifetime actuals and hypothetical comparisons
} // facilityFinance
