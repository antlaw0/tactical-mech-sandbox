// Optional facilities: one of each type, no geography or tactical base-defense simulation.
import {minutesPerDay,minutesToMidnight,validMinute} from './strategic-time.js?v=3812';
export const facilities=Object.freeze([
 Object.freeze({id:'commercial',name:'Commercial Operations',cost:2500,minutes:360,capacity:4,wage:100,hire:100,upkeep:100,income:1200,bonus:10,benefit:'Commercial contracts generate passive income proportional to staffing, plus 10% at full staffing.'}),
 Object.freeze({id:'laboratory',name:'Research Laboratory',cost:3500,minutes:480,capacity:2,wage:100,hire:100,upkeep:100,income:0,bonus:5,benefit:'Increases scientist research output by 5% per worker, plus 5% at full staffing.'}),
 Object.freeze({id:'workshop',name:'Engineering Workshop',cost:3000,minutes:480,capacity:2,wage:100,hire:100,upkeep:100,income:0,bonus:5,benefit:'Increases manufacturing output by 5% per worker, plus 5% at full staffing.'})
]); // provisional balance
export const facilityById=id=>facilities.find(f=>f.id===id);
export const newBase=()=>({version:1,facilities:{}}); // optional additive save schema
export const record=(s,id)=>Object.hasOwn(s.base?.facilities??{},id)?s.base.facilities[id]:null;
export const built=(s,id)=>{const r=record(s,id);return !!r&&r.readyMinute<=s.minute;}; // complete at exact minute
export const staff=(s,id)=>built(s,id)?record(s,id).workers:0;
export const bonusPercent=(s,id)=>{const f=facilityById(id),n=staff(s,id);return f&&id!=='commercial'?n*5+(n===f.capacity?f.bonus:0):0;}; // no bonus for unstaffed facilities
export function rates(s,id){
 const f=facilityById(id),n=staff(s,id);
 if(!f||!built(s,id))return {income:0,wages:0,upkeep:0}; // not operational
 return {income:Math.floor(f.income*n*(n===f.capacity?100+f.bonus:100)/(100*f.capacity)),wages:n*f.wage,upkeep:f.upkeep}; // CR per full day
} // rates
export const flowKeys=['income','wages','upkeep'];
export function validBase(s){
 const b=s.base;
 if(!b||b.version!==1||!b.facilities||Array.isArray(b.facilities)||typeof b.facilities!=='object')return false;
 const transactions=s.ledger.filter(row=>row.category.startsWith('facility'));
 if(transactions.some(row=>!Object.hasOwn(b.facilities,row.entityId)))return false; // no orphaned operating or purchase receipts
 return Object.entries(b.facilities).every(([id,r])=>{
  const f=facilityById(id);
  if(!f||!r||!validMinute(r.startedMinute)||r.startedMinute>s.minute||!validMinute(r.readyMinute)||r.readyMinute!==r.startedMinute+f.minutes||!Number.isSafeInteger(r.workers)||r.workers<0||r.workers>f.capacity||r.readyMinute>s.minute&&r.workers!==0)return false;
  const receipts=transactions.filter(row=>row.entityId===id&&row.category==='facilityConstruction');
  if(receipts.length!==1||receipts[0].amount!==-f.cost||receipts[0].minute!==r.startedMinute)return false;
  const hires=transactions.filter(row=>row.entityId===id&&row.category==='facilityHire');
  if(hires.some(row=>row.minute<r.readyMinute||row.amount>=0||row.amount%f.hire!==0)||-hires.reduce((total,row)=>total+row.amount,0)/f.hire<r.workers)return false;
  const limits={income:Math.round(f.income*(1+f.bonus/100)),wages:f.capacity*f.wage,upkeep:f.upkeep}; // largest daily rates
  return r.ticks&&Object.keys(r.ticks).length===flowKeys.length&&flowKeys.every(k=>Number.isSafeInteger(r.ticks[k])&&r.ticks[k]>=0&&r.ticks[k]<=limits[k]*Math.min(Math.max(0,s.minute-r.readyMinute),s.minute%minutesPerDay)+minutesPerDay-1)&&!(r.readyMinute>s.minute&&flowKeys.some(k=>r.ticks[k]!==0));
 }); // bounds include fractional carry from previous midnight
} // validBase
export function nextConstructionMinutes(s){
 const pending=facilities.map(f=>record(s,f.id)).filter(r=>r&&r.readyMinute>s.minute).map(r=>r.readyMinute-s.minute);
 return pending.length?Math.min(...pending):null;
} // nextConstructionMinutes
export const completedBetween=(previous,next)=>facilities.filter(f=>built(next,f.id)&&!built(previous??{},f.id));
export function accrue(s,minutes){
 for(const f of facilities){
  const r=record(s,f.id);if(!r)continue;
  const flow=rates(s,f.id);
  for(const k of flowKeys)r.ticks[k]+=flow[k]*minutes;
 } // exact credit-minutes before advancing the clock
} // accrue
export function midnightFlows(s,forecast=false){
 return facilities.flatMap(f=>{
  const r=record(s,f.id);if(!r)return [];
  const remaining=forecast?minutesToMidnight(s.minute):0;
  const activeMinutes=Math.max(0,remaining-Math.max(0,r.readyMinute-s.minute));
  const current=rates(s,f.id);
  // Construction ending before midnight incurs unstaffed upkeep for the remaining minutes.
  if(forecast&&!built(s,f.id)&&activeMinutes)current.upkeep=f.upkeep;
  const totals=Object.fromEntries(flowKeys.map(k=>[k,Math.floor((r.ticks[k]+current[k]*activeMinutes)/minutesPerDay)]));
  return [{id:f.id,name:f.name,...totals}]; // whole credits only
 }); // all facility flows
} // midnightFlows
export function consumeMidnight(s){
 const flows=midnightFlows(s);
 for(const flow of flows){
  const r=record(s,flow.id);
  for(const key of flowKeys)r.ticks[key]%=minutesPerDay;
 } // preserve fractional credits across dates
 return flows;
} // consumeMidnight
