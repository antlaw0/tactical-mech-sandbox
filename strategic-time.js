// Integer simulated minutes; no device clock or real-time timers.
export const minutesPerHour=60,minutesPerDay=24*minutesPerHour,recruitmentInterval=3*minutesPerDay;
export const maxClockMinute=Number.MAX_SAFE_INTEGER-recruitmentInterval; // leave room for the next scheduled refresh
export const validMinute=value=>Number.isSafeInteger(value)&&value>=0&&value<=maxClockMinute;
export const minutesToMidnight=minute=>minutesPerDay-minute%minutesPerDay;
export const nextRecruitment=minute=>(Math.floor(minute/recruitmentInterval)+1)*recruitmentInterval;
export function clockText(minute){
 const day=Math.floor(minute/minutesPerDay)+1,hours=Math.floor(minute%minutesPerDay/minutesPerHour),minutes=minute%minutesPerHour;
 return 'Day '+day+', '+String(hours).padStart(2,'0')+':'+String(minutes).padStart(2,'0');
} // clockText
export function durationText(minutes){
 const h=Math.floor(minutes/minutesPerHour),m=minutes%minutesPerHour;
 const hours=h?h+' hour'+(h===1?'':'s'):'',remainder=m?m+' minute'+(m===1?'':'s'):'';
 return [hours,remainder].filter(Boolean).join(', ')||'0 minutes';
} // durationText
// Preserve integer hourly work rates. Store whole units and exact sixtieths of one unit.
export const workTicks=record=>record.work*minutesPerHour+record.workRemainder;
export const validWork=(record,total)=>Number.isSafeInteger(record.work)&&record.work>=0&&Number.isSafeInteger(record.workRemainder)&&record.workRemainder>=0&&record.workRemainder<minutesPerHour&&workTicks(record)<=total*minutesPerHour;
export function workMinutes(total,rate,record={work:0,workRemainder:0}){
 const remaining=total*minutesPerHour-workTicks(record);
 return remaining<=0?0:rate>0?Math.ceil(remaining/rate):null;
} // round only the completion time, never progress
export function addWork(record,total,rate,minutes){
 const ticks=Math.min(total*minutesPerHour,workTicks(record)+rate*minutes);
 record.work=Math.floor(ticks/minutesPerHour);record.workRemainder=ticks%minutesPerHour;
} // preserve carry across intervals, staffing changes and pauses
export const workText=record=>record.workRemainder?String(Number((workTicks(record)/minutesPerHour).toFixed(2))):String(record.work);
