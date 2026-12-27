// First campaign slice. Balance values are provisional and separate from combat rules.
import * as E from './engine.js?v=383';
import {authoredMissions,factions} from './authored-missions.js?v=382';
export {objectiveDescription,factions} from './authored-missions.js?v=382';
import {catalog,deriveBuild,makeInstance,slotNames,requiredSlots} from './equipment.js?v=330';
import {composeEncounter,scenarioById,maxSquadSize} from './scenarios.js?v=382';

export const campaignKey='tactical-mech.campaign.v1';
export const version=2; // tactical result protocol unchanged
import {newEntry,enrichLedger,validLedger,missionCategory} from './finance.js?v=3813';
export const pilotIds=['atlas','viper']; // legacy starting hull IDs only
import {starterPilots,refreshRecruits,validRatings,voices,compensation,pilotName,validateCallsign} from './personnel.js?v=3812';
import {loadoutPresets} from './loadout-presets.js?v=383';
import {newResearch,validResearch,employedSpecialists,specialistById,specialistName,projectById,hasResearch,progressResearch,completedBetween,workforceRules,workforcePay,maxWorkforce,leadershipRoles,missingRequirements,researchMinutes} from './research.js?v=3813';
import * as M from './manufacturing.js?v=3813';
import * as B from './facilities.js?v=3813';
import {minutesPerHour,minutesPerDay,recruitmentInterval,validMinute,minutesToMidnight,nextRecruitment} from './strategic-time.js?v=3812';
export {clockText,durationText,workText} from './strategic-time.js?v=3812';
export const ammoPrices=Object.freeze({light:3,heavy:15,missile:70,artillery:100}); // credits per round
export const dailyCosts=s=>[['Base upkeep',450],...Object.values(s.pilots).map(p=>[p.callsign+' pilot salary',p.salary]),...Object.keys(workforceRules).filter(kind=>s.research.workforce[kind]>0).map(kind=>[workforceRules[kind].label+' salaries',workforcePay(s,kind)]),...employedSpecialists(s).map(p=>[p.callsign+' specialist salary',p.salary]),...B.midnightFlows(s,true).flatMap(f=>[[f.name+' wages',f.wages],[f.name+' upkeep',f.upkeep]]).filter(row=>row[1])]; // reserve or assigned
export const payroll=s=>dailyCosts(s).reduce((n,row)=>n+row[1],0);
export const nextPassiveIncome=s=>B.midnightFlows(s,true).reduce((n,f)=>n+f.income,0);
const tiers=[
 {name:'Routine',reward:4000,hours:3,groups:[['reaper'],['brawler']]}, // tier 1
 {name:'Moderate',reward:7000,hours:4,groups:[['reaper','reaper'],['titan'],['wraith','reaper']]}, // tier 2
 {name:'High risk',reward:11000,hours:6,groups:[['titan','wraith'],['titan','reaper','reaper'],['wraith','wraith','reaper']]} // tier 3
]; // fixed threats, never scale with player equipment
const maps=['scrap-yard','skirmish','duel','cover-lab','open-range','first-contact','support-bay'];
const sponsors=factions.map(f=>f.name); // new jobs use the three provisional factions
const legacySponsors=['Independent Logistics','Meridian Industrial','Frontier Transit']; // accept saves from earlier versions
const copy=value=>JSON.parse(JSON.stringify(value));
const check=(condition,message)=>{if(!condition)throw Error(message);}; // fail without modifying persisted state
const integer=value=>Number.isSafeInteger(value);
const sum=rows=>rows.reduce((n,row)=>n+row.amount,0);
export const mechName=(s,id)=>s.mechs[id]?.name??id;
export const assignedPilot=(s,id)=>id?Object.values(s.pilots).find(p=>p.mechId===id):undefined;
export function deploymentIssue(mech){
 if(!mech||mech.hp===0)return 'Recovery required';
 try{
  E.buildUnit({id:mech.name,team:'friendly'},mech.loadout.items,mech.loadout);
  return null;
 }catch(error){return error.message;} // use the tactical engine's complete readiness gate
} // garage readiness is independent of pilot assignment
export const deployable=s=>Object.keys(s.mechs).filter(id=>!deploymentIssue(s.mechs[id])&&assignedPilot(s,id));
export const missionCap=c=>Math.min(maxSquadSize,c.maxSquad??maxSquadSize);
export const recommendedSquad=c=>c.id==='special-blackout'?'4–5 mechs':null;

function post(state,label,amount,reference,category,metadata){
 check(integer(amount)&&integer(state.credits+amount),'Invalid ledger amount');
 const entry=newEntry(state,label,amount,reference,category,metadata);
 state.credits=entry.balance;state.ledger.push(entry); // itemized accounting
} // post
function generate(state,tier){
 const seq=state.nextContract++,rng=E.seededRandom((state.seed+Math.imul(seq,2654435761))>>>0);
 const pick=list=>list[Math.floor(rng()*list.length)];
 const t=tiers[tier];
 return {id:'contract-'+seq,tier,seed:Math.floor(rng()*4294967296),map:pick(maps),sponsor:pick(sponsors),enemies:[...pick(t.groups)],reward:t.reward,hours:t.hours}; // durable contract definition
} // generate
export function newCampaign(name,seed=Date.now()>>>0){
 name=name.trim();
 check(name.length>0&&name.length<=60,'Enter a company name of 1–60 characters.');
 const state={version,financeVersion:1,timeVersion:1,name,seed:seed>>>0,minute:0,nextContract:1,nextPart:1,credits:0,ledger:[],mechs:{},spares:[],board:[],active:null,lastReport:null}; // isolated campaign state
 for(const id of pilotIds){
  const loadout=E.defaultLoadout(id);
  state.mechs[id]={name:id==='atlas'?'Atlas':'Viper',chassis:id,loadout,hp:deriveBuild(loadout.items).armor}; // full starting hull
 } // initial company
 initializePersonnel(state);
 state.research=newResearch(); // no new staff or payroll on existing or new companies
 state.manufacturing=M.newManufacturing();
 state.base=B.newBase();
 post(state,'Starting capital',10000,'initial','capital');
 state.completedMissions=[];
 state.board=tiers.map((_,i)=>generate(state,i));
 return validateCampaign(state);
} // newCampaign
function initializePersonnel(s){
 s.pilots=starterPilots(s.seed);
 s.nextMech=1;
 s.recruitment={cycle:Math.floor(s.minute/recruitmentInterval),nextRefreshMinute:0,candidates:[]}; // initial or migrated pool
 for(const p of Object.values(s.pilots))if(!s.mechs[p.mechId]?.hp)p.mechId=null;
 refreshRecruits(s);
} // initializePersonnel
function snapshot(s,ids,legacy=false){
 return ids.map((id,i)=>{
  const p=assignedPilot(s,id),m=s.mechs[id];
  check(p&&m&&!deploymentIssue(m),'Select operational assigned mechs.');
  return {unitId:'friendly-'+(i+1),mechId:id,pilotId:p.id,callsign:p.callsign,voice:p.voice,ratings:legacy?null:copy(p.ratings),hp:m.hp,chassis:m.chassis,loadout:copy(m.loadout)}; // immutable accepted mapping
 }); // snapshot
} // snapshot
// Old saves use integer hours throughout. Convert before the independent schema migrations.
function migrateTime(old){
 if(old?.timeVersion!==undefined){
  check(old.timeVersion===1,'Unsupported campaign time version.');
  return old;
 } // already minute-based
 const s=copy(old);
 const convert=(record,from,to,nullable=false)=>{
  check(record&&typeof record==='object','Invalid legacy campaign timestamp.');
  const value=record[from];
  check(!Object.hasOwn(record,to)&&(nullable&&value===null||integer(value)&&value>=0&&validMinute(value*minutesPerHour)),'Invalid legacy campaign timestamp.');
  record[to]=value===null?null:value*minutesPerHour;delete record[from];
 }; // reject ambiguous, incomplete or unsafe timestamps
 convert(s,'hour','minute');
 check(Array.isArray(s.ledger),'Invalid legacy credit ledger.');
 for(const row of s.ledger)convert(row,'hour','minute');
 if(s.recruitment!==undefined)convert(s.recruitment,'nextRefresh','nextRefreshMinute');
 const migrateWork=record=>{
  convert(record,'startedHour','startedMinute');convert(record,'completedHour','completedMinute',true);
  check(!Object.hasOwn(record,'workRemainder'),'Invalid legacy work remainder.');
  record.workRemainder=0; // preserve exact historical progress; do not retroactively deliver items
 }; // each funded record
 for(const record of Object.values(s.research?.projects??{}))migrateWork(record);
 for(const order of s.manufacturing?.orders??[])migrateWork(order);
 s.timeVersion=1;
 return s;
} // migrateTime
export function migrateCampaign(old){
 check(old?.version===1||old?.version===version,'Unsupported campaign save version.');
 old=migrateTime(old);
 if(old?.version===version)return validateCampaign(migrateBase(migrateManufacturing(migrateResearch(migrateFinance(old)))));
 check(old?.version===1,'Unsupported campaign save version.');
 const s=copy(old);
 check(validMinute(s.minute)&&integer(s.seed)&&s.seed>=0&&s.seed<=4294967295,'Invalid legacy campaign clock or seed.');
 check(s.mechs&&Object.keys(s.mechs).length===2&&pilotIds.every(id=>s.mechs[id]?.loadout),'Invalid legacy hull records.');
 for(const id of pilotIds){
  s.mechs[id]={...s.mechs[id],name:id==='atlas'?'Atlas':'Viper',chassis:id}; // preserve armor and all mounted instances
 } // migrate hulls
 s.version=version;initializePersonnel(s);
 s.completedMissions??=[];
 if(s.active){
  check(Array.isArray(s.active.pilots)&&s.active.pilots.every(id=>pilotIds.includes(id)),'Invalid legacy deployment.');
  const c=contractById(s,s.active.id);
  check(c&&(!c.category||integer(s.active.attempt)&&s.active.attempt>0&&s.active.attempt===s.nextAttempt),'Invalid legacy mission attempt.');
  s.active={...s.active,legacy:true,attempt:s.active.attempt??((s.nextAttempt??0)+1),pairs:snapshot(s,s.active.pilots,true)};
  s.nextAttempt=s.active.attempt;
 } // prior accepted deployment retains neutral ratings and exact original build
 if(s.lastReport)for(const row of s.lastReport.condition)row.label??=mechName(s,row.id);
 return validateCampaign(migrateBase(migrateManufacturing(migrateResearch(migrateFinance(s)))));
} // migrateCampaign
function migrateBase(state){
 return state.base===undefined?{...state,base:B.newBase()}:state; // no free facilities or retroactive charges
} // migrateBase
function migrateManufacturing(state){
 return state.manufacturing===undefined?{...state,manufacturing:M.newManufacturing()}:state; // additive, no retroactive orders or costs
} // migrateManufacturing
function migrateResearch(state){
 if(state.research===undefined)return {...state,research:newResearch()}; // no new expenses on pre-R&D saves
 if(state.research?.version===2){
  check(validResearch(state,2),'Invalid legacy research records.');
  const research={...state.research,version:3};
  return pauseUnqualifiedResearch({...state,research});
 } // retain v2 workforce, leadership, project funding and ledger without new fees
 if(state.research?.version!==1)return state;
 check(validResearch(state,1),'Invalid legacy research records.');
 const old=state.research,next=newResearch();
 next.specialists=copy(old.scientists);
 next.workforce.scientists=5*Object.keys(old.scientists).length; // free transition crew for each retained specialist
 next.projects=copy(old.projects);
 if(old.active){
  next.leaders.chiefScience=old.active.scientistId;
  next.active={projectId:old.active.projectId};
 } // active legacy scientist becomes the chief
 const ledger=state.ledger.map(row=>row.category==='scienceSalary'?{...row,category:'specialistSalary'}:row.category==='scienceHire'?{...row,category:'specialistHire'}:row); // preserve amounts, labels and balances
 return pauseUnqualifiedResearch({...state,ledger,research:next}); // preserve paid progress; pause only if new minimums not met
} // migrateResearch
function pauseUnqualifiedResearch(s){
 const project=projectById(s.research.active?.projectId);
 if(project&&missingRequirements(s,project).length)s.research.active=null;
 return s;
} // same ongoing eligibility rule for save migration and layoffs
function migrateFinance(state){
 if(state.financeVersion!==undefined)return state;
 check(Array.isArray(state.ledger)&&state.ledger.every(r=>r&&typeof r.label==='string'&&typeof r.reference==='string'&&integer(r.amount)),'Invalid legacy credit ledger.');
 return {...state,financeVersion:1,ledger:enrichLedger(state.ledger)}; // separate schema from tactical protocol
} // migrateFinance
function validPilot(p,id,offer=false){
 if(!p||p.id!==id||typeof id!=='string'||!/^pilot-(atlas|viper|recruit-\d+)$/.test(id)||!['first','last','callsign','background'].every(k=>typeof p[k]==='string'&&p[k].trim()&&p[k].length<=80)||!voices.includes(p.voice)||!validRatings(p.ratings))return false;
 if(!integer(p.missions)||!integer(p.victories)||p.missions<0||p.victories<0||p.victories>p.missions)return false;
 const pay=compensation(p.ratings);
 return p.starter===true?!offer&&['pilot-atlas','pilot-viper'].includes(id)&&p.fee===0&&p.salary===200:p.starter===false&&/^pilot-recruit-\d+$/.test(id)&&p.fee===pay.fee&&p.salary===pay.salary&&(!offer||p.mechId===null&&p.missions===0&&p.victories===0);
} // validPilot
function validatePersonnel(s){
 check(s.pilots&&typeof s.pilots==='object'&&!Array.isArray(s.pilots)&&integer(s.nextMech)&&s.nextMech>=1,'Invalid personnel or hull counter.');
 const roster=Object.values(s.pilots),r=s.recruitment;
 check(Object.entries(s.pilots).every(([id,p])=>validPilot(p,id)),'Invalid pilot record.');
 check(roster.every(p=>p.mechId===null||s.mechs[p.mechId]?.hp>0),'Invalid pilot assignment.');
 const assigned=roster.map(p=>p.mechId).filter(Boolean);
 check(new Set(assigned).size===assigned.length,'Duplicate mech assignment.');
 check(r&&integer(r.cycle)&&r.cycle===Math.floor(s.minute/recruitmentInterval)+1&&r.nextRefreshMinute===nextRecruitment(s.minute)&&Array.isArray(r.candidates)&&r.candidates.length<=6,'Invalid recruitment clock or pool.');
 const generation=r.generation??r.cycle;
 check(integer(generation)&&generation>=r.cycle&&generation<=Math.floor(Number.MAX_SAFE_INTEGER/6),'Invalid recruitment generation.');
 check(r.candidates.every(p=>validPilot(p,p?.id,true)&&!s.pilots[p.id]&&Number(p.id.split('-').at(-1))>(generation-1)*6&&Number(p.id.split('-').at(-1))<=generation*6),'Invalid recruitment candidate.');
 const people=[...roster,...r.candidates];
 check(new Set(people.map(p=>p.id)).size===people.length&&new Set(people.map(p=>p.callsign.toLowerCase())).size===people.length,'Duplicate pilot identity or callsign.');
} // validatePersonnel
function validContract(c){
 return c&&typeof c.id==='string'&&/^contract-\d+$/.test(c.id)&&integer(c.tier)&&tiers[c.tier]&&integer(c.seed)&&c.seed>=0&&c.seed<=4294967295&&maps.includes(c.map)&&[...sponsors,...legacySponsors].includes(c.sponsor)&&c.reward===tiers[c.tier].reward&&c.hours===tiers[c.tier].hours&&tiers[c.tier].groups.some(group=>JSON.stringify(group)===JSON.stringify(c.enemies));
} // validContract
export function validateCampaign(s){
 check(s&&s.version===version,'Unsupported campaign save version.');
 check(typeof s.name==='string'&&s.name.trim()&&s.name.length<=60,'Invalid company name.');
 check(s.timeVersion===1&&validMinute(s.minute)&&integer(s.nextContract)&&s.nextContract>0&&integer(s.nextPart)&&s.nextPart>0&&integer(s.seed)&&s.seed>=0&&s.seed<=4294967295,'Invalid campaign clock or identifiers.');
 check(s.financeVersion===1&&integer(s.credits)&&Array.isArray(s.ledger)&&validLedger(s.ledger,s.credits,s.minute),'Invalid credit ledger.');
 check(Array.isArray(s.board)&&s.board.length===3&&s.board.every(validContract)&&new Set(s.board.map(c=>c.tier)).size===3&&new Set(s.board.map(c=>c.id)).size===3,'Invalid contract board.');
 // Legacy v1 saves did not carry authored mission progress; absence means none completed.
 const completed=s.completedMissions??[];
 check(Array.isArray(completed)&&new Set(completed).size===completed.length&&completed.every(id=>authoredMissions.some(m=>m.id===id&&(!m.requires||completed.includes(m.requires)))),'Invalid authored mission progress.');
 const debug=s.debugMissionStates;
 if(debug!==undefined){
  check(debug&&typeof debug==='object'&&!Array.isArray(debug)&&Object.entries(debug).every(([id,value])=>authoredMissions.some(m=>m.id===id)&&['hidden','available','completed'].includes(value)||s.board.some(m=>m.id===id)&&value==='hidden'),'Invalid developer mission override.');
 } // optional backward-compatible fields
 check(Array.isArray(s.spares)&&s.spares.every(id=>catalog.some(p=>p.id===id)),'Invalid spare parts.');
 check(s.mechs&&typeof s.mechs==='object'&&!Array.isArray(s.mechs)&&pilotIds.every(id=>s.mechs[id]),'Invalid owned hulls.');
 const mountedIds=new Set();
 for(const id of Object.keys(s.mechs)){
  const mech=s.mechs[id];
  check((pilotIds.includes(id)||/^mech-\d+$/.test(id)&&Number(id.slice(5))<s.nextMech)&&typeof mech.name==='string'&&['atlas','viper'].includes(mech.chassis),'Invalid owned hull identity.');
  check(mech&&mech.loadout&&Array.isArray(mech.loadout.items),'Missing mech '+id);
  for(const part of mech.loadout.items){
   check(typeof part.instanceId==='string'&&!mountedIds.has(part.instanceId),'Duplicate or invalid mounted part instance.');mountedIds.add(part.instanceId);
   if(/^campaign-part-\d+$/.test(part.instanceId))check(Number(part.instanceId.slice(14))<s.nextPart,'Invalid mounted part counter.');
  } // distinct installed inventory across hulls
  const max=validateGarageLoadout(mech.loadout);
  check(max>0&&integer(mech.hp)&&mech.hp>=0&&mech.hp<=max,'Invalid armor for '+id);
 } // validate using the existing equipment rules
 validatePersonnel(s);
 check(validResearch(s),'Invalid research records.');
 check(M.validManufacturing(s),'Invalid manufacturing records.');
 check(B.validBase(s),'Invalid base facility records.');
 check(s.nextAttempt===undefined||integer(s.nextAttempt)&&s.nextAttempt>=0,'Invalid attempt counter.');
 if(s.active!==null){
  const a=s.active;
  const c=contractById(s,a.id);
  check(a&&c&&availableContracts(s).some(c=>c.id===a.id)&&Array.isArray(a.pilots)&&a.pilots.length>0&&a.pilots.length<=missionCap(c)&&new Set(a.pilots).size===a.pilots.length&&a.pilots.every(id=>deployable(s).includes(id)),'Invalid pending deployment.');
  check(integer(a.attempt)&&a.attempt>0&&a.attempt===s.nextAttempt,'Invalid deployment attempt.');
  check(JSON.stringify(a.pairs)===JSON.stringify(snapshot(s,a.pilots,a.legacy===true)),'Invalid accepted deployment snapshot.');
 } // active mission is immutable until settlement
 if(s.lastReport!==null){
  const r=s.lastReport;
  check(r&&typeof r.id==='string'&&['victory','defeat','draw','abandoned'].includes(r.outcome)&&Array.isArray(r.rows)&&r.rows.every(row=>row&&typeof row.label==='string'&&integer(row.amount))&&integer(r.net)&&sum(r.rows)===r.net&&Array.isArray(r.condition)&&r.condition.every(m=>m&&!!s.mechs[m.id]&&integer(m.hp)&&integer(m.max)&&m.hp>=0&&m.hp<=m.max&&integer(m.repairCost))&&integer(r.upkeep)&&r.upkeep>=0,'Invalid debrief.');
  if(r.passiveIncome!==undefined)check(integer(r.passiveIncome)&&r.passiveIncome>=0,'Invalid passive income receipt.');
  if(r.manufactured!==undefined)check(Array.isArray(r.manufactured)&&new Set(r.manufactured.map(d=>d?.orderId)).size===r.manufactured.length&&r.manufactured.every(d=>{
   const order=s.manufacturing.orders.find(o=>o.id===d?.orderId);
   return order&&integer(d.quantity)&&d.quantity>0&&d.quantity<=M.produced(order);
  }), 'Invalid debrief manufacturing deliveries.'); // receipt references are validated
  if(r.researchCompleted!==undefined)check(Array.isArray(r.researchCompleted)&&new Set(r.researchCompleted).size===r.researchCompleted.length&&r.researchCompleted.every(id=>projectById(id)&&hasResearch(s,id)),'Invalid debrief research completions.');
 } // report integrity
 return s;
} // validateCampaign
export function readCampaign(storage){
 const raw=storage.getItem(campaignKey);
 if(raw===null)return {raw,state:null};
 const parsed=JSON.parse(raw),state=migrateCampaign(parsed);
 if(parsed.version!==version||parsed.timeVersion!==state.timeVersion||parsed.financeVersion!==state.financeVersion||parsed.research?.version!==state.research.version||parsed.manufacturing===undefined||parsed.base===undefined){
  const migratedRaw=writeCampaign(storage,state,raw);
  const count=parsed.research?.version===1?state.research.workforce.scientists:0;
  let migrationMessage=count?' R&D staffing updated: your named scientists are now specialists. '+count+' general scientists were added without a hire fee. Their '+workforcePay(state,'scientists')+' CR daily wages begin at the next payroll; adjust in R&D Workforce. Funded research is retained.':'';
  if(parsed.research?.active&&!state.research.active) migrationMessage+=' Active research paused because its new staffing minimums are unmet. All funded work is retained. Review R&D Research to resume.';
  return {raw:migratedRaw,state,migrationMessage};
 } // atomic validated migration; announce newly granted staff and future costs
 return {raw,state}; // invalid saves never silently reset
} // readCampaign
export function writeCampaign(storage,state,expectedRaw){
 check(storage.getItem(campaignKey)===expectedRaw,'Campaign changed in another tab. Reload before continuing.');
 validateCampaign(state);
 const raw=JSON.stringify(state);
 storage.setItem(campaignKey,raw); // persist before exposing committed state
 return raw;
} // writeCampaign
const idle=s=>check(!s.active,'Complete or abandon the current contract first.'); // no clock/shop changes during deployment
export function nextPayrollMinutes(state){return minutesToMidnight(state.minute);} // minutes to next midnight
export function nextEventMinutes(state){
 const project=projectById(state.research.active?.projectId);
 const research=project?researchMinutes(state,project):null;
 return Math.min(nextPayrollMinutes(state),research??Infinity,M.nextDeliveryMinutes(state)??Infinity,B.nextConstructionMinutes(state)??Infinity);
} // payroll, recruitment (at midnight), research or the next manufactured unit
function advance(s,minutes){
 check(integer(minutes)&&minutes>0&&minutes<=minutesPerDay&&validMinute(s.minute+minutes),'Invalid time advance.');
 const target=s.minute+minutes;
 while(s.minute<target){
  const step=Math.min(target-s.minute,nextEventMinutes(s));
  check(integer(step)&&step>0,'Invalid scheduled event.');
  B.accrue(s,step);
  s.minute+=step;
  progressResearch(s,step);
  M.progressManufacturing(s,step);
  if(s.minute%minutesPerDay!==0)continue;
  const due=s.minute,reference='day-'+(due/minutesPerDay);
  post(s,'Base upkeep',-dailyCosts(s)[0][1],reference,'upkeep');
  for(const p of Object.values(s.pilots))post(s,p.callsign+' pilot salary',-p.salary,reference,'salary',{entityId:p.id});
  for(const kind of Object.keys(workforceRules)){
   const cost=workforcePay(s,kind);
   if(cost)post(s,workforceRules[kind].label+' salaries',-cost,reference,kind==='scientists'?'scienceSalary':'engineeringSalary');
  } // aggregated daily payroll
  for(const p of employedSpecialists(s))post(s,p.callsign+' specialist salary',-p.salary,reference,'specialistSalary',{entityId:p.id});
  for(const f of B.consumeMidnight(s)){
   if(f.income)post(s,f.name+' income',f.income,reference,'facilityIncome',{entityId:f.id});
   if(f.wages)post(s,f.name+' wages',-f.wages,reference,'facilitySalary',{entityId:f.id});
   if(f.upkeep)post(s,f.name+' upkeep',-f.upkeep,reference,'facilityUpkeep',{entityId:f.id});
  } // integral, prorated operating flows
  if(due===s.recruitment.nextRefreshMinute)refreshRecruits(s);
 } // jump to each event in chronological order; exact integer progress between boundaries
} // advance
export function advanceMinutes(state,minutes){
 const s=copy(state);idle(s);advance(s,minutes);return validateCampaign(s);
} // advanceMinutes
export function advanceClock(state,hours){
 check(integer(hours)&&hours>0&&hours<=24,'Invalid time advance.');
 return advanceMinutes(state,hours*minutesPerHour);
} // preserve existing whole-hour callers
export function missionStatus(state,c){
 const override=state.debugMissionStates?.[c.id];
 if(override==='hidden')return 'Hidden';
 if(override==='available')return 'Available';
 if(override==='completed')return 'Completed (developer)';
 const completed=state.completedMissions??[];
 if(completed.includes(c.id))return 'Completed';
 if(c.requires&&!completed.includes(c.requires))return 'Locked — complete '+authoredMissions.find(m=>m.id===c.requires).title;
 return 'Available';
} // missionStatus
export function missionCatalog(state){return [...authoredMissions,...state.board];} // includes developer-hidden missions for lookup
export function allContracts(state){return missionCatalog(state).filter(c=>missionStatus(state,c)!=='Hidden');} // visible main, special and jobs
export function availableContracts(state){return allContracts(state).filter(c=>missionStatus(state,c)==='Available');} // deployable only
export function contractById(state,id){return missionCatalog(state).find(c=>c.id===id);} // pending mission lookup
export function contractTitle(c){if(c.title)return c.title;return tiers[c.tier].name+' — '+scenarioById(c.map).name;} // public information
export function acceptContract(state,id,pilots){
 const s=copy(state);idle(s);
 check(availableContracts(s).some(c=>c.id===id),'Contract is no longer available.');
 const mission=contractById(s,id);
 check(Array.isArray(pilots)&&pilots.length>0&&pilots.length<=missionCap(mission)&&new Set(pilots).size===pilots.length&&pilots.every(p=>deployable(s).includes(p)),'Select one to '+missionCap(mission)+' operational assigned mechs.');
 s.nextAttempt=(s.nextAttempt??0)+1;
 s.active={id,pilots:[...pilots],attempt:s.nextAttempt,pairs:snapshot(s,pilots)}; // persist immutable deployment before launch
 createBattle(s); // verify before persisting the accepted contract
 return validateCampaign(s);
} // acceptContract
export function createBattle(s){
 check(s.active,'No accepted contract.');
 const c=contractById(s,s.active.id),pairs=s.active.pairs;
 const config=composeEncounter(c.map,pairs.map(p=>p.chassis),c.enemies,c.objective?{objective:c.objective,objects:c.objects??[]}:{});
 const loadouts=Object.fromEntries(pairs.map(p=>[p.unitId,copy(p.loadout)]));
 const game=E.newGame(c.seed,loadouts,config);
 if(c.objective?.type==='assassination'){
  const target=game.units.find(u=>u.id===c.objective.targetId);target.name='Wraith Command Mech';
 } // mark designated target in accessible names and tactical telemetry
 if(c.title)game.missionTitle=c.title;
 game.campaignAttempt=s.active.attempt;
 game.campaignMissionId=c.id; // bind outcome to the accepted contract
 for(const pair of pairs){
  const unit=game.units.find(u=>u.id===pair.unitId);
  unit.hp=pair.hp;unit.name=pair.callsign;unit.voiceProfile=pair.voice;unit.pilotId=pair.pilotId;unit.mechId=pair.mechId;
  if(pair.ratings)unit.pilotRatings=copy(pair.ratings);
 } // persistent identity and condition, no mutation of campaign data
 return game;
} // createBattle
function ammoTotal(unit,type){
 return (unit.reserves[type]??0)+E.weaponsFor(unit).filter(w=>w.ammoType===type).reduce((n,w)=>n+(unit.magazines[w.id]??0),0);
} // ammoTotal includes magazine and reserve to avoid charging reloads
export function battleResult(state,game,abandon=false){
 const initial=createBattle(state);
 check(game.campaignMissionId===state.active.id&&game.campaignAttempt===state.active.attempt&&game.seed===initial.seed&&game.scenario===initial.scenario,'Battle does not match accepted contract.');
 const result=E.outcome(game);
 check(abandon||result,'Battle is not complete.');
 const outcome=result?result.startsWith('Victory')?'victory':result.startsWith('Defeat')?'defeat':'draw':'abandoned';
 const units=initial.units.filter(u=>u.team==='friendly').map((u,i)=>{
  const end=game.units.find(v=>v.id===u.id);
  check(end&&end.team==='friendly'&&end.max===u.max&&end.pilotId===u.pilotId&&end.mechId===u.mechId,'Invalid deployed unit result.');
  const ammo=Object.fromEntries(Object.keys(ammoPrices).map(type=>[type,ammoTotal(u,type)-ammoTotal(end,type)]));
  return {id:state.active.pairs[i].mechId,pilotId:state.active.pairs[i].pilotId,hp:Math.max(0,end.hp),ammo}; // no hidden enemy telemetry in strategic report
 }); // friendly condition and resource usage
 return {version,id:state.active.id,outcome,units,attempt:state.active.attempt,...(initial.objective?{objective:E.objectiveStatus(game),round:game.round}:{} /* authored result */)}; // narrow data-only handoff
} // battleResult
export function repairQuote(mech,state){
 const max=deriveBuild(mech.loadout.items).armor;
 const base=(max-mech.hp)*15+(mech.hp===0?1000:0);
 return hasResearch(state,'field-maintenance')?Math.round(base*.8):base;
} // repairQuote — actual charge occurs only at repair
export function settleContract(state,result){
 const s=copy(state),a=s.active;
 check(result&&result.version===version&&a&&result.id===a.id&&result.attempt===a.attempt,'No matching active contract (already settled or invalid).');
 check(['victory','defeat','draw','abandoned'].includes(result.outcome)&&Array.isArray(result.units)&&result.units.length===a.pilots.length,'Invalid mission outcome.');
 const c=contractById(s,a.id),rows=[],condition=[],initial=createBattle(state);
 if(c.objective)check(typeof result.objective==='string'&&integer(result.round)&&result.round>=1,'Invalid authored objective result.');
 const source=missionCategory(c.id);
 const add=(label,amount,category=source,metadata={})=>{rows.push({label,amount});post(s,label,amount,c.id,category,{attempt:a.attempt,...metadata});}; // each transaction recorded once
 add('Contract payment',result.outcome==='victory'?c.reward:0,source,{outcome:result.outcome,missionTitle:contractTitle(c)});
 for(const pair of a.pairs){
  const id=pair.mechId,p=s.pilots[pair.pilotId],matches=result.units.filter(u=>u.id===id&&u.pilotId===pair.pilotId),m=s.mechs[id],start=initial.units.find(u=>u.id===pair.unitId);
  check(matches.length===1,'Missing or duplicate deployed unit.');
  const u=matches[0],max=start.max;
  check(integer(u.hp)&&u.hp>=0&&u.hp<=max&&u.ammo&&Object.keys(u.ammo).length===Object.keys(ammoPrices).length,'Invalid unit condition.');
  for(const [type,price] of Object.entries(ammoPrices)){
   const n=u.ammo[type];
   check(integer(n)&&n>=0&&n<=ammoTotal(start,type),'Invalid ammunition consumption.');
   if(n)add(pair.callsign+' '+type+' ammunition ('+n+')',-Math.round(n*price*(hasResearch(s,'munitions-logistics') ? .9 : 1)),'ammo',{entityId:id});
  } // consumed rounds only, energy free of per-shot fee
  m.hp=u.hp;
  p.missions++;if(result.outcome==='victory')p.victories++;if(!m.hp)p.mechId=null;
  condition.push({id,pilotId:p.id,label:pair.callsign+' — '+mechName(s,id),hp:m.hp,max,repairCost:repairQuote(m,s)}); // no repair charges until authorized
 } // deployed mechs only
 if(c.bonuses&&result.outcome==='victory'){
  check(integer(result.round)&&result.round>=1,'Invalid completion round.');
  if(condition.every(m=>m.hp>0))add('Bonus: all deployed mechs survived',c.bonuses.survivors);
  if(result.round<=c.bonuses.roundLimit)add('Bonus: completed within '+c.bonuses.roundLimit+' rounds',c.bonuses.early);
 } // calculated from the authoritative battle handoff, not from briefing text
 const before=s.ledger.length;
 advance(s,c.hours*minutesPerHour);
 const scheduled=s.ledger.slice(before);
 for(const row of condition)row.repairCost=repairQuote(s.mechs[row.id],s); // quote includes completed research at return
 s.lastReport={id:c.id,...(c.title?{title:c.title,objective:result.objective??objectiveDescription(c)}:{}),outcome:result.outcome,rows,net:sum(rows),condition,upkeep:-sum(scheduled.filter(r=>r.amount<0))||0,passiveIncome:sum(scheduled.filter(r=>r.category==='facilityIncome')),researchCompleted:completedBetween(state,s).map(p=>p.id),manufactured:M.producedBetween(state,s)}; // separate scheduled expenses
 if(c.category){
  if(result.outcome==='victory'){
   const completed=s.completedMissions??=[];
   if(!c.requires||completed.includes(c.requires)){
    if(!completed.includes(c.id))completed.push(c.id);
    if(s.debugMissionStates)delete s.debugMissionStates[c.id];
   }else{
    // A debug-bypassed prerequisite must not fabricate normal story completions.
    (s.debugMissionStates??={})[c.id]='completed';
   } // debug-only completion, without unlocking the story chain
  } // victory only
 }else s.board=s.board.map(v=>v.id===c.id?generate(s,v.tier):v); // only jobs rotate; authored missions retry after failure
 s.active=null;
 return validateCampaign(s);
} // settleContract
export function repairMech(state,id){
 const s=copy(state);idle(s);
 check(!!s.mechs[id],'Unknown mech.');
 const mech=s.mechs[id],cost=repairQuote(mech,s);
 check(cost>0,'Mech is already fully repaired.');
 // A recovery overdraft prevents a campaign softlock after losing every hull.
 check(s.credits>=cost||Object.values(s.mechs).every(m=>m.hp===0),'Insufficient credits for repair.');
 post(s,mechName(s,id)+' repair / recovery',-cost,'repair','repair',{entityId:id});
 mech.hp=deriveBuild(mech.loadout.items).armor;
 return validateCampaign(s);
} // repairMech
export function partPrice(part,state){
 const base=Math.round((1000+part.weight*85)/100)*100;
 return hasResearch(state,'supply-logistics')?Math.round(base*.9):base;
} // individual purchase discount; factory package baseline unchanged
// A stored garage build may be unready, but never structurally corrupt.
function validateGarageLoadout(loadout){
 const d=deriveBuild(loadout.items);
 const readinessErrors=new Set([...requiredSlots.map(slot=>'Missing '+slotNames[slot]),'Weight exceeds 200 percent of capacity']);
 const invalid=d.errors.filter(error=>!readinessErrors.has(error));
 check(!invalid.length,invalid.join('. '));
 for(const [type,n] of Object.entries(loadout.reserves??{})){
  check(Object.hasOwn(E.ammoTypes,type)&&integer(n)&&n>=0,'Invalid reserve ammunition: '+type);
 } // retain reserve quantities even when storage is temporarily insufficient
 for(const w of d.weapons.filter(w=>w.ammoType)){
  const n=loadout.magazines?.[w.id]??w.magazine;
  check(integer(n)&&n>=0&&n<=w.magazine,'Invalid magazine: '+w.name);
 } // same ammunition integrity as the tactical engine
 return d.armor;
} // validateGarageLoadout
function removal(s,id,slot){
 check(!!s.mechs[id],'Unknown mech.');
 const mech=s.mechs[id],part=mech.loadout.items.find(item=>item.slots.includes(slot));
 check(part,'Select an occupied equipment slot.');
 const items=mech.loadout.items.filter(item=>item!==part);
 const magazines={...mech.loadout.magazines};
 delete magazines[part.instanceId]; // keep every remaining magazine and all reserves intact
 const loadout={...mech.loadout,items,magazines};
 const maxArmor=validateGarageLoadout(loadout);
 const damage=deriveBuild(mech.loadout.items).armor-mech.hp;
 const hp=Math.max(0,maxArmor-damage);
 const blockedReason=mech.hp===0?'Recover this destroyed mech before removing equipment.':hp===0?'Removal would leave zero armor. Repair the mech or keep at least one armor-bearing part.':null;
 return {loadout,hp,part,blockedReason};
} // removal
export function previewRemoval(state,id,slot){
 idle(state);
 const next=removal(state,id,slot);
 return copy(next);
} // pure exact removal preview
export function removeInstalledPart(state,id,slot){
 const s=copy(state);idle(s);
 const next=removal(s,id,slot);
 check(!next.blockedReason,next.blockedReason);
 s.spares.push(next.part.definitionId);
 s.mechs[id]={...s.mechs[id],loadout:next.loadout,hp:next.hp};
 return validateCampaign(s);
} // one mounted instance becomes one pooled spare
function replacement(s,id,definitionId,mountIndex){
 check(!!s.mechs[id],'Unknown mech.');
 const mech=s.mechs[id],part=catalog.find(p=>p.id===definitionId),mount=part?.mounts[mountIndex];
 check(part&&mount,'Invalid equipment mounting.');
 const removed=mech.loadout.items.filter(item=>item.slots.some(slot=>mount.includes(slot)));
 check(!(removed.length===1&&removed[0].definitionId===definitionId&&removed[0].slots.length===mount.length),'That part is already installed.');
 const items=mech.loadout.items.filter(item=>!removed.includes(item));
 items.push(makeInstance(definitionId,[...mount],'campaign-part-'+s.nextPart));
 const loadout={...mech.loadout,items,magazines:{}}; // replenished magazines; reserve amounts remain unchanged
 const maxArmor=validateGarageLoadout(loadout);
 // A ready hull still accepts only legal replacements; dismantled hulls can be rebuilt in stages.
 if(!deploymentIssue({...mech,hp:1}))E.buildUnit({id,team:'friendly'},items,loadout);
 const damage=deriveBuild(mech.loadout.items).armor-mech.hp;
 const hp=mech.hp===0?0:Math.max(0,maxArmor-damage);
 const blockedReason=mech.hp===0?'Recover this destroyed mech before installing equipment.':hp===0?'Installation would leave zero armor. Repair the mech before fitting this part.':null;
 return {loadout,hp,removed,part,maxArmor,blockedReason}; // preserve absolute damage; never revive or erase damage by swapping parts
} // replacement
export function previewPart(state,id,definitionId,mountIndex){
 idle(state);
 const next=replacement(state,id,definitionId,mountIndex);
 return {loadout:copy(next.loadout),hp:next.hp,removed:next.removed.map(item=>item.definitionId),blockedReason:next.blockedReason}; // pure snapshot of the actual installation result
} // previewPart
export function shopChoices(state,id){
 if(!state.mechs[id])return [];
 const choices=[];
 for(const part of catalog){
  for(const [i,mount] of part.mounts.entries()){
   try{
    const next=replacement(state,id,part.id,i);
    choices.push({id:part.id,mount:i,name:part.name+' — '+mount.map(s=>slotNames[s]).join(' + '),price:partPrice(part,state),armor:next.maxArmor,spare:state.spares.includes(part.id)}); // legal builds only
   }catch{/* invalid or already fitted */} // omit invalid options
  } // mounts
 } // catalog
 return choices;
} // shopChoices
export function purchasePart(state,definitionId){
 const s=copy(state);idle(s);
 const part=catalog.find(p=>p.id===definitionId);
 check(part,'Unknown equipment.');
 const price=partPrice(part,s);
 check(s.credits>=price,'Insufficient credits.');
 post(s,'Spare purchase: '+part.name,-price,'purchase','parts',{entityId:part.id});
 s.spares.push(part.id);
 return validateCampaign(s);
} // purchase to inventory without changing any mech or consuming an instance ID
export function equipPart(state,id,definitionId,mountIndex,useSpare=false){
 const s=copy(state);idle(s);
 const next=replacement(s,id,definitionId,mountIndex),price=partPrice(next.part,s);
 check(!next.blockedReason,next.blockedReason);
 if(useSpare){
  const index=s.spares.indexOf(definitionId);check(index>=0,'No owned spare available.');s.spares.splice(index,1);
 }else{
  check(s.credits>=price,'Insufficient credits.');post(s,mechName(s,id)+' purchase: '+next.part.name,-price,'purchase','parts',{entityId:id});
 } // acquisition
 s.nextPart++;
 s.spares.push(...next.removed.map(item=>item.definitionId));
 s.mechs[id]={...s.mechs[id],loadout:next.loadout,hp:next.hp}; // preserve hull damage on every successful installation
 return validateCampaign(s);
} // equipPart

// Player-owned labels are mutable; identities and accepted deployments are not.
export function renamePilot(state,id,value){
 const s=copy(state);idle(s);
 check(Object.hasOwn(s.pilots,id),'Unknown pilot.');
 const p=s.pilots[id];
 p.callsign=validateCallsign(value,[...Object.values(s.pilots),...s.recruitment.candidates],id);
 return validateCampaign(s);
} // renamePilot
const hullNameKey=name=>name.trim().normalize('NFKC').toLowerCase();
export function renameMech(state,id,value){
 const s=copy(state);idle(s);
 check(Object.hasOwn(s.mechs,id),'Unknown mech.');
 const name=typeof value==='string'?value.trim():'';
 check(name.length>=1&&name.length<=80&&!/[\u0000-\u001f\u007f-\u009f]/.test(name),'Enter a mech name of 1–80 printable characters.');
 check(!Object.entries(s.mechs).some(([other,m])=>other!==id&&hullNameKey(m.name)===hullNameKey(name)),'A different owned mech already has that name.');
 s.mechs[id].name=name;
 return validateCampaign(s);
} // renameMech

// Optional research department; all changes use the same immutable, idle-only save path.
export function changeWorkforce(state,kind,delta){
 const s=copy(state);idle(s);
 check(Object.hasOwn(workforceRules,kind)&&integer(delta)&&delta!==0,'Enter a valid whole employee quantity.');
 const count=s.research.workforce[kind]+delta,rule=workforceRules[kind];
 check(count>=0&&count<=maxWorkforce,'Workforce must stay between 0 and '+maxWorkforce+' employees.');
 if(delta>0){
  const cost=delta*rule.fee;
  check(s.credits>=cost,'Insufficient credits to hire workforce.');
  post(s,'Hire '+delta+' '+kind,-cost,'hire-workforce-'+kind,kind==='scientists'?'scienceHire':'engineeringHire');
 } // dismissal has no fee or refund
 s.research.workforce[kind]=count;
 pauseUnqualifiedResearch(s); // preserve paid progress; explicit resume when requirements are met
 M.pauseUnqualifiedProduction(s);
 return validateCampaign(s);
} // changeWorkforce
export function assignLeader(state,role,id){
 const s=copy(state);idle(s);
 check(leadershipRoles.some(([key])=>key===role),'Unknown leadership position.');
 check(id===null||Object.hasOwn(s.research.specialists,id),'Select an employed specialist.');
 if(id!==null){
  for(const [other] of leadershipRoles){
   if(s.research.leaders[other]===id)s.research.leaders[other]=null;
  } // transferring a person vacates their old position
 } // exclusive assignment
 s.research.leaders[role]=id;
 return validateCampaign(s);
} // assignLeader
export function hireSpecialist(state,id){
 const s=copy(state);idle(s);
 const p=specialistById(id);
 check(p&&!Object.hasOwn(s.research.specialists,id),'Specialist is unavailable.');
 check(s.credits>=p.fee,'Insufficient credits to hire specialist.');
 // Retain distinctive names if another hired scientist has renamed to this callsign.
 let callsign=p.callsign,suffix=2;
 while(employedSpecialists(s).some(other=>other.callsign.toLowerCase()===callsign.toLowerCase()))callsign=p.callsign+' '+suffix++;
 s.research.specialists[id]={callsign}; // fixed expertise, saved nickname
 post(s,'Hire '+specialistName({...p,callsign}),-p.fee,'hire-'+id,'specialistHire',{entityId:id});
 return validateCampaign(s);
} // hireSpecialist
export function dismissSpecialist(state,id){
 const s=copy(state);idle(s);
 check(Object.hasOwn(s.research.specialists,id),'Unknown employed specialist.');
 for(const [role] of leadershipRoles){
  if(s.research.leaders[role]===id)s.research.leaders[role]=null;
 } // research continues at baseline if workers remain
 delete s.research.specialists[id];
 return validateCampaign(s);
} // dismissSpecialist
export function renameSpecialist(state,id,value){
 const s=copy(state);idle(s);
 check(Object.hasOwn(s.research.specialists,id),'Unknown employed specialist.');
 s.research.specialists[id].callsign=validateCallsign(value,employedSpecialists(s),id);
 return validateCampaign(s);
} // renameSpecialist
export function assignResearch(state,projectId){
 const s=copy(state);idle(s);
 const p=projectById(projectId);
 check(p,'Select a valid project.');
 check(!hasResearch(s,projectId),'Research is already completed.');
 const missing=missingRequirements(s,p);
 check(!missing.length,'Requirements unmet: '+missing.join('; ')+'.');
 if(!Object.hasOwn(s.research.projects,projectId)){
  check(s.credits>=p.cost,'Insufficient credits to start research.');
  post(s,'Research: '+p.name,-p.cost,'research-'+p.id,'research',{entityId:p.id});
  s.research.projects[p.id]={work:0,workRemainder:0,startedMinute:s.minute,completedMinute:null}; // one-time funding
 } // switching or resuming never charges again
 s.research.active={projectId};
 return validateCampaign(s);
} // assignResearch
export function pauseResearch(state){
 const s=copy(state);idle(s);
 check(s.research.active,'No active research project.');
 s.research.active=null;
 return validateCampaign(s);
} // pauseResearch
// Manufacturing orders are paid up front; finished units enter existing spare inventory.
export function startManufacturing(state,partId,quantity){
 const s=copy(state);idle(s);
 const recipe=M.recipeByPart(partId);
 check(recipe,'Select a valid manufacturing blueprint.');
 check(!M.openOrder(s),'Finish the existing manufacturing order before starting another.');
 check(integer(quantity)&&quantity>=1&&quantity<=M.maxQuantity,'Enter a whole quantity from 1 to '+M.maxQuantity+'.');
 const missing=M.productionRequirements(s,recipe);
 check(!missing.length,'Manufacturing requirements unmet: '+missing.join('; ')+'.');
 const cost=quantity*recipe.unitCost;
 check(s.credits>=cost,'Insufficient credits to manufacture this order.');
 const id='manufacturing-'+(s.manufacturing.orders.length+1);
 post(s,'Manufacture '+quantity+' × '+M.recipeName(recipe),-cost,id,'manufacturing',{entityId:partId}); // one funding receipt
 s.manufacturing.orders.push({id,partId,quantity,work:0,workRemainder:0,startedMinute:s.minute,completedMinute:null,paused:false});
 return validateCampaign(s);
} // startManufacturing
export function pauseManufacturing(state){
 const s=copy(state);idle(s);
 const order=M.openOrder(s);
 check(order&&!order.paused,'No active manufacturing order to pause.');
 order.paused=true;
 return validateCampaign(s);
} // pauseManufacturing
export function resumeManufacturing(state){
 const s=copy(state);idle(s);
 const order=M.openOrder(s);
 check(order&&order.paused,'No paused manufacturing order to resume.');
 const missing=M.productionRequirements(s,M.recipeByPart(order.partId));
 check(!missing.length,'Manufacturing requirements unmet: '+missing.join('; ')+'.');
 order.paused=false; // no extra payment
 return validateCampaign(s);
} // resumeManufacturing
export function hirePilot(state,id){
 const s=copy(state);idle(s);
 const index=s.recruitment.candidates.findIndex(p=>p.id===id);
 check(index>=0,'Recruit is no longer available.');
 const p=s.recruitment.candidates[index];check(s.credits>=p.fee,'Insufficient credits to hire.');
 post(s,'Hire '+pilotName(p),-p.fee,'hire-'+p.id,'hire',{entityId:p.id});
 s.recruitment.candidates.splice(index,1);s.pilots[p.id]=p;
 return validateCampaign(s);
} // hirePilot
export function dismissPilot(state,id){
 const s=copy(state);idle(s);check(!!s.pilots[id],'Unknown pilot.');
 delete s.pilots[id];return validateCampaign(s);
} // dismissPilot
export function assignPilot(state,id,mechId,replace=false){
 const s=copy(state);idle(s);
 const p=s.pilots[id];check(p,'Unknown pilot.');
 if(mechId!==null){
  check(!deploymentIssue(s.mechs[mechId]),'Select an operational owned mech.');
  const other=assignedPilot(s,mechId);
  check(!other||other.id===id||replace,'Confirm reassignment of the current pilot.');
  if(other&&other.id!==id)other.mechId=null;
 } // assign or unassign
 p.mechId=mechId;
 return validateCampaign(s);
} // assignPilot
const procurementIds=['viper-factory','atlas-factory','atlas-bulwark','atlas-railgun','viper-brawler'];
export function mechOffers(){
 return procurementIds.map(id=>{
  const preset=loadoutPresets.find(p=>p.id===id),loadout=preset.makeLoadout();
  const built=E.buildUnit({id,team:'friendly'},loadout.items,loadout);
  const catalogValue=loadout.items.reduce((n,item)=>n+partPrice(catalog.find(p=>p.id===item.definitionId)),0);
  // Ready-made package pricing is discounted relative to buying each part separately.
  const price=Math.round(catalogValue*.55/100)*100;
  return {id,name:preset.name,chassis:preset.chassis,purpose:preset.purpose,price,loadout,armor:built.max}; // quoted factory package
 }); // legal build catalog
} // mechOffers
function acquireMech(state,offerId,free=false){
 const s=copy(state);idle(s);
 const offer=mechOffers().find(o=>o.id===offerId);
 check(offer,'Unknown mech package.');check(free||s.credits>=offer.price,'Insufficient credits to purchase mech.');
 const id='mech-'+s.nextMech++,loadout=copy(offer.loadout);
 const oldMagazines=loadout.magazines;
 loadout.magazines={};
 loadout.items=loadout.items.map(item=>{
  const instance=makeInstance(item.definitionId,[...item.slots],'campaign-part-'+s.nextPart++);
  if(oldMagazines[item.id]!==undefined)loadout.magazines[instance.id]=oldMagazines[item.id];
  return instance;
 }); // new independent mounted part instances
 const baseName=offer.name+' '+id.slice(5);let name=baseName,suffix=2;
 while(Object.values(s.mechs).some(m=>hullNameKey(m.name)===hullNameKey(name)))name=baseName+' ('+(suffix++)+')'; // a previous custom hull name may match the factory label
 s.mechs[id]={name,chassis:offer.chassis,loadout,hp:offer.armor};
 post(s,(free?'Developer grant: ':'Purchase ')+s.mechs[id].name,free?0:-offer.price,(free?'developer-':'purchase-')+id,free?'developer':'mechs',{entityId:id});
 return validateCampaign(s);
} // acquireMech
export function purchaseMech(state,offerId){return acquireMech(state,offerId);} // normal paid purchase

// Explicit developer edits only. The caller must pass the trusted release flag; none of
// these operations is exposed through native voice, the tactical console, or regular shop controls.
export function developerCampaignEdit(state,edit,developerMode=false){
 check(developerMode,'Developer mode is disabled.');
 validateCampaign(state);idle(state);
 const s=copy(state);
 if(edit.type==='credits'){
  check(integer(edit.amount)&&edit.amount!==0&&integer(s.credits+edit.amount),'Invalid credit adjustment.');
  post(s,'Developer credit adjustment',edit.amount,'developer-credits','developer');
 }else if(edit.type==='part'){
  check(catalog.some(p=>p.id===edit.id)&&integer(edit.amount)&&edit.amount!==0&&Math.abs(edit.amount)<=1000,'Invalid spare part adjustment (maximum 1000).');
  if(edit.amount>0)s.spares.push(...Array(edit.amount).fill(edit.id));
  else{
   check(s.spares.filter(id=>id===edit.id).length>=-edit.amount,'Not enough spare copies; mounted equipment is not removed.');
   for(let n=0;n<-edit.amount;n++)s.spares.splice(s.spares.indexOf(edit.id),1);
  } // adjustment affects spare inventory only
 }else if(edit.type==='mission'){
  const c=contractById(s,edit.id);
  check(c&&['add','remove','complete'].includes(edit.action),'Unknown mission or action.');
  const overrides=s.debugMissionStates??={},completed=s.completedMissions??=[];
  if(edit.action==='remove')overrides[c.id]='hidden';
  else if(edit.action==='complete'){
   check(c.category,'Only authored missions can be marked complete.');
   check(!c.requires||completed.includes(c.requires),'Complete the prerequisite first, or use add mission to play a locked mission.');
   if(!completed.includes(c.id))completed.push(c.id);
   delete overrides[c.id]; // no reward or service record
  }else if(!c.category)delete overrides[c.id]; // restore hidden generated job
  else{
   const dependent=authoredMissions.some(m=>m.requires===c.id&&completed.includes(m.id));
   if(!dependent)s.completedMissions=completed.filter(id=>id!==c.id); // ordinary reopen clears completion flag
   overrides[c.id]='available'; // allow testing locked/replayed story missions, preserving downstream progress
  } // authored add/reopen
 }else if(edit.type==='refresh-jobs'){
  const ids=new Set(s.board.map(c=>c.id));
  for(const key of Object.keys(s.debugMissionStates??{}))if(ids.has(key))delete s.debugMissionStates[key];
  s.board=tiers.map((_,i)=>generate(s,i));
 }else if(edit.type==='repair'){
  const ids=edit.id==='all'?Object.keys(s.mechs):[edit.id];
  check(ids.every(id=>Object.hasOwn(s.mechs,id)),'Unknown owned mech.');
  for(const id of ids)s.mechs[id].hp=deriveBuild(s.mechs[id].loadout.items).armor;
 }else if(edit.type==='refresh-recruits'){
  refreshRecruits(s,true); // no time or wage changes, no reused identities
 }else if(edit.type==='pilot-skill'){
  const p=s.pilots[edit.id];check(p&&Object.hasOwn(p.ratings,edit.skill)&&integer(edit.rating)&&edit.rating>=1&&edit.rating<=100,'Unknown pilot/skill or rating outside 1–100.');
  p.ratings[edit.skill]=edit.rating;
  if(!p.starter){
   const pay=compensation(p.ratings);p.salary=pay.salary;p.fee=pay.fee;
  } // ordinary quoted salary tier, no retroactive payroll
 }else if(edit.type==='grant-mech'){
  return acquireMech(s,edit.id,true);
 }else if(edit.type==='hire'){
  const index=s.recruitment.candidates.findIndex(p=>p.id===edit.id);check(index>=0,'Recruit is no longer available.');
  const p=s.recruitment.candidates[index];s.recruitment.candidates.splice(index,1);s.pilots[p.id]=p;
  post(s,'Developer hire: '+pilotName(p),0,'developer-hire-'+p.id,'developer',{entityId:p.id}); // waive fee, normal future salary
 }else if(edit.type==='assign'){
  return assignPilot(s,edit.id,edit.mechId,edit.replace===true);
 }else if(edit.type==='dismiss'){
  return dismissPilot(s,edit.id);
 }else if(edit.type==='time'){
  const minutes=edit.minutes??(integer(edit.hours)?edit.hours*minutesPerHour:NaN);
  check(integer(minutes)&&minutes>=1&&minutes<=30*minutesPerDay&&validMinute(s.minute+minutes),'Advance 1 minute to 720 hours per command.');
  for(let remaining=minutes;remaining>0;remaining-=minutesPerDay)advance(s,Math.min(minutesPerDay,remaining));
 }else throw Error('Unsupported developer edit.');
 return validateCampaign(s);
} // developerCampaignEdit

export function constructFacility(state,id){
 const s=copy(state);idle(s);
 const f=B.facilityById(id);
 check(f&&!B.record(s,id),'Select an unbuilt facility.');
 check(s.credits>=f.cost,'Insufficient credits for construction.');
 check(validMinute(s.minute+f.minutes),'Construction exceeds the strategic clock limit.');
 post(s,'Construct '+f.name,-f.cost,'facility-'+id,'facilityConstruction',{entityId:id});
 s.base.facilities[id]={startedMinute:s.minute,readyMinute:s.minute+f.minutes,workers:0,ticks:{income:0,wages:0,upkeep:0}}; // no income or upkeep during construction
 return validateCampaign(s);
} // constructFacility
export function changeFacilityWorkers(state,id,delta){
 const s=copy(state);idle(s);
 const f=B.facilityById(id),r=B.record(s,id);
 check(f&&B.built(s,id),'Complete construction before assigning workers.');
 check(integer(delta)&&delta!==0&&r.workers+delta>=0&&r.workers+delta<=f.capacity,'Worker count exceeds facility capacity or available workers.');
 if(delta>0){
  check(s.credits>=delta*f.hire,'Insufficient credits for worker recruitment.');
  post(s,'Recruit '+delta+' '+f.name+' workers',-delta*f.hire,'facility-'+id,'facilityHire',{entityId:id});
 } // pay only when hiring
 r.workers+=delta;
 return validateCampaign(s);
} // changeFacilityWorkers
