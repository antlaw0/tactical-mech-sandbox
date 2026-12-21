import {minutesPerHour,minutesPerDay,minutesToMidnight} from './strategic-time.js?v=3812';
// Financial metadata and read-only reports; campaign.js remains the authority for mutations.
export const categories=Object.freeze({
 capital:'Starting capital / opening balance',developer:'Developer adjustments',jobs:'Job board contracts',main:'Main mission rewards',special:'Special mission rewards',sales:'Equipment sales',facilityIncome:'Facility income',
 parts:'Equipment / parts',mechs:'Mech procurement',repair:'Repair / recovery',ammo:'Ammunition',hire:'Pilot recruitment',salary:'Pilot salaries',scienceSalary:'Scientist salaries',scienceHire:'Scientist recruitment',engineeringSalary:'Engineer salaries',engineeringHire:'Engineer recruitment',specialistSalary:'Specialist salaries',specialistHire:'Specialist recruitment',upkeep:'Base upkeep',research:'Research',manufacturing:'Manufacturing',facilityConstruction:'Facility construction',facilityHire:'Facility worker recruitment',facilitySalary:'Facility worker wages',facilityUpkeep:'Facility upkeep',otherIncome:'Other / legacy income',otherExpense:'Other / legacy expense',info:'Other informational records'
}); // stable category labels
const incomes=new Set(['jobs','main','special','sales','facilityIncome','otherIncome']);
const expenses=new Set(['parts','mechs','repair','ammo','hire','salary','scienceSalary','scienceHire','engineeringSalary','engineeringHire','specialistSalary','specialistHire','upkeep','research','manufacturing','facilityConstruction','facilityHire','facilitySalary','facilityUpkeep','otherExpense']);
export function classification(category,amount){
 if(category==='capital')return 'capital';
 if(category==='developer')return 'adjustment';
 if(amount===0)return 'information';
 return incomes.has(category)?'income':expenses.has(category)?'expense':'information';
} // classification
export function missionCategory(reference){
 return /^contract-\d+$/.test(reference)?'jobs':reference.startsWith('main-')?'main':reference.startsWith('special-')?'special':null;
} // stable contract ID prefixes
export function legacyCategory(row){
 const {label,reference,amount}=row; // preserve historical names
 if(reference==='initial'&&label==='Starting capital')return 'capital';
 if(reference==='developer-credits'||reference.startsWith('developer-'))return 'developer';
 if(reference==='repair')return 'repair';
 if(reference==='purchase')return 'parts';
 if(/^purchase-mech-\d+$/.test(reference))return 'mechs';
 if(/^hire-pilot-/.test(reference))return 'hire';
 if(/^day-\d+$/.test(reference)){
  if(label==='Base upkeep')return 'upkeep';
  if(/ pilot salary$/.test(label))return 'salary';
 } // scheduled expenses
 const mission=missionCategory(reference);
 if(mission&&(/^(Contract payment|Bonus: )/.test(label)))return mission;
 if(mission&&/ ammunition \(\d+\)$/.test(label))return 'ammo';
 return amount>0?'otherIncome':amount<0?'otherExpense':'info';
} // conservative fallback for old records
export function enrichLedger(rows){
 let balance=0;
 return rows.map((row,i)=>{
  let category=legacyCategory(row);
  const kind=classification(category,row.amount);
  if(row.amount>0&&!['income','capital','adjustment'].includes(kind)||row.amount<0&&!['expense','adjustment'].includes(kind))category=row.amount>0?'otherIncome':'otherExpense';
  balance+=row.amount;
  return {...row,id:'tx-'+(i+1),category,classification:classification(category,row.amount),balance}; // deterministic IDs, original posting order
 }); // legacy migration
} // enrichLedger
export function newEntry(state,label,amount,reference,category,metadata={}){
 return {minute:state.minute,label,amount,reference,id:'tx-'+(state.ledger.length+1),category,classification:classification(category,amount),balance:state.credits+amount,...metadata}; // source-defined
} // newEntry
export function validLedger(rows,credits,minute){
 let balance=0,previous=0;const attempts=new Set();
 return rows.every((r,i)=>{
  if(!r||!Number.isSafeInteger(r.minute)||r.minute<previous||r.minute>minute||typeof r.label!=='string'||typeof r.reference!=='string'||!Number.isSafeInteger(r.amount)||r.id!=='tx-'+(i+1)||!Object.hasOwn(categories,r.category))return false;
  previous=r.minute;balance+=r.amount;
  if(!Number.isSafeInteger(balance)||r.balance!==balance||r.classification!==classification(r.category,r.amount))return false;
  if(r.amount>0&&r.classification!=='income'&&r.classification!=='capital'&&r.classification!=='adjustment'||r.amount<0&&r.classification!=='expense'&&r.classification!=='adjustment')return false;
  if(r.outcome!==undefined){
   if(!['victory','defeat','draw','abandoned'].includes(r.outcome)||!Number.isSafeInteger(r.attempt)||r.attempt<1||attempts.has(r.attempt)||!['jobs','main','special'].includes(r.category)||r.label!=='Contract payment')return false;
   attempts.add(r.attempt);
  } // only one authoritative outcome per attempt
  return true;
 })&&balance===credits; // reconcile all records
} // validLedger
export function periodStart(minute,period){
 if(period==='today')return Math.floor(minute/minutesPerDay)*minutesPerDay;
 return period==='all'?0:Math.max(0,minute-Number(period)*minutesPerDay);
} // strategic minutes
export function report(state,period='all'){
 const start=periodStart(state.minute,period),rows=state.ledger.filter(r=>r.minute>=start&&r.minute<=state.minute);
 const opening=state.ledger.filter(r=>r.minute<start).at(-1)?.balance??0;
 let income=0,expense=0,capital=0,adjustment=0;const sources={},costs={};
 for(const row of rows){
  if(row.classification==='income'){income+=row.amount;sources[row.category]=(sources[row.category]??0)+row.amount;} // income category
  if(row.classification==='expense'){expense-=row.amount;costs[row.category]=(costs[row.category]??0)-row.amount;} // expense magnitude
  if(row.classification==='capital')capital+=row.amount;
  if(row.classification==='adjustment')adjustment+=row.amount;
 } // report sums
 const bucketDays=Math.max(1,Math.ceil((Math.floor(state.minute/minutesPerDay)-Math.floor(start/minutesPerDay)+1)/30));
 const bucketMinutes=bucketDays*minutesPerDay, trend=[];let earned=0,spent=0,index=0;
 for(let begin=start;begin<=state.minute;){
  const end=Math.min(state.minute,(Math.floor(begin/bucketMinutes)+1)*bucketMinutes-1);
  while(index<rows.length&&rows[index].minute<=end){
   const row=rows[index++];
   if(row.classification==='income')earned+=row.amount;
   if(row.classification==='expense')spent-=row.amount;
  } // cumulative within reporting period
  trend.push({minute:end,income:earned,expense:spent,net:earned-spent});begin=end+1;
 } // up to approximately 30 buckets
 return {start,rows,opening,income,expense,net:income-expense,capital,adjustment,closing:opening+income-expense+capital+adjustment,sources,costs,trend}; // reconciled
} // report
// Payroll at midnight belongs to the new day. Do not subtract it from today's actual profit.
export function dailyPlan(state,nextCost,nextIncome=0){
 const today=report(state,'today'),minutesLeft=minutesToMidnight(state.minute);
 const afterPayroll=state.credits-nextCost+nextIncome;
 return {today,minutesLeft,nextCost,nextIncome,afterPayroll,breakEvenGap:Math.max(0,-today.net),payrollGap:Math.max(0,-afterPayroll)}; // assumes no further transactions or roster changes
} // dailyPlan
// Compare completed calendar days, including quiet days, without mixing in a partial current day.
export function dailyHistory(state,maxDays=7){
 const endDay=Math.floor(state.minute/minutesPerDay),firstDay=Math.max(0,endDay-maxDays);
 const days=Array.from({length:endDay-firstDay},(_,i)=>({day:firstDay+i+1,minute:(firstDay+i+1)*minutesPerDay-1,income:0,expense:0,net:0})); // day numbering matches clockText
 let income=0,expense=0;
 for(const row of state.ledger){
  const index=Math.floor(row.minute/minutesPerDay)-firstDay;
  if(index<0||index>=days.length)continue;
  const day=days[index];
  if(row.classification==='income'){day.income+=row.amount;income+=row.amount;} // realized income
  if(row.classification==='expense'){day.expense-=row.amount;expense-=row.amount;} // realized expenses
  day.net=day.income-day.expense;
 } // midnight transactions belong to the new day; no capital or developer adjustments
 const count=days.length;
 return {days,count,average:count?{income:income/count,expense:expense/count,net:(income-expense)/count}:null}; // no invented average before a full day
} // dailyHistory
// All values are conditional estimates if the mission launches now.
export function missionProjection(minute,contract){
 const minutesLeft=minutesToMidnight(minute),remainingMinutes=minutesLeft-contract.hours*minutesPerHour;
 return {grossPerHour:contract.reward/contract.hours,returnMinute:minute+contract.hours*minutesPerHour,minutesLeft,remainingMinutes,payrollDue:remainingMinutes<=0}; // gross base victory reward only
} // missionProjection
export function history(rows,{type='all',category='all',sort='newest'}={}){
 const filtered=rows.filter(r=>(type==='all'||r.classification===type)&&(category==='all'||r.category===category));
 if(sort==='newest')return filtered.reverse();
 if(sort==='oldest')return filtered;
 if(sort==='amount-high')return filtered.reverse().sort((a,b)=>b.amount-a.amount);
 if(sort==='amount-low')return filtered.reverse().sort((a,b)=>a.amount-b.amount);
 return filtered.reverse().sort((a,b)=>categories[a.category].localeCompare(categories[b.category]));
} // stable sorting without changing original balances
