// First campaign slice. Balance values are provisional and separate from combat rules.
import * as E from './engine.js?v=381';
import {authoredMissions,factions} from './authored-missions.js?v=381';
export {objectiveDescription,factions} from './authored-missions.js?v=381';
import {catalog,deriveBuild,makeInstance,slotNames} from './equipment.js?v=330';
import {composeEncounter,scenarioById,maxSquadSize} from './scenarios.js?v=381';

export const campaignKey='tactical-mech.campaign.v1';
export const version=2;
export const pilotIds=['atlas','viper']; // legacy starting hull IDs only
import {starterPilots,refreshRecruits,validRatings,voices,compensation,pilotName} from './personnel.js?v=381';
import {loadoutPresets} from './loadout-presets.js?v=381';
export const ammoPrices=Object.freeze({light:3,heavy:15,missile:70,artillery:100}); // credits per round
export const dailyCosts=s=>[['Base upkeep',450],...Object.values(s.pilots).map(p=>[p.callsign+' pilot salary',p.salary])]; // reserve or assigned
export const payroll=s=>dailyCosts(s).reduce((n,row)=>n+row[1],0);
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
export const deployable=s=>Object.keys(s.mechs).filter(id=>s.mechs[id].hp>0&&assignedPilot(s,id));
export const missionCap=c=>Math.min(maxSquadSize,c.maxSquad??maxSquadSize);
export const recommendedSquad=c=>c.id==='special-blackout'?'4–5 mechs':null;

function post(state,label,amount,reference){
 check(integer(amount),'Invalid ledger amount');
 state.credits+=amount;
 state.ledger.push({hour:state.hour,label,amount,reference}); // itemized accounting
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
 const state={version,name,seed:seed>>>0,hour:0,nextContract:1,nextPart:1,credits:0,ledger:[],mechs:{},spares:[],board:[],active:null,lastReport:null}; // isolated campaign state
 for(const id of pilotIds){
  const loadout=E.defaultLoadout(id);
  state.mechs[id]={name:id==='atlas'?'Atlas':'Viper',chassis:id,loadout,hp:deriveBuild(loadout.items).armor}; // full starting hull
 } // initial company
 initializePersonnel(state);
 post(state,'Starting capital',10000,'initial');
 state.completedMissions=[];
 state.board=tiers.map((_,i)=>generate(state,i));
 return validateCampaign(state);
} // newCampaign
function initializePersonnel(s){
 s.pilots=starterPilots(s.seed);
 s.nextMech=1;
 s.recruitment={cycle:Math.floor(s.hour/72),nextRefresh:0,candidates:[]}; // initial or migrated pool
 for(const p of Object.values(s.pilots))if(!s.mechs[p.mechId]?.hp)p.mechId=null;
 refreshRecruits(s);
} // initializePersonnel
function snapshot(s,ids,legacy=false){
 return ids.map((id,i)=>{
  const p=assignedPilot(s,id),m=s.mechs[id];
  check(p&&m&&m.hp>0,'Select operational assigned mechs.');
  return {unitId:'friendly-'+(i+1),mechId:id,pilotId:p.id,callsign:p.callsign,voice:p.voice,ratings:legacy?null:copy(p.ratings),hp:m.hp,chassis:m.chassis,loadout:copy(m.loadout)}; // immutable accepted mapping
 }); // snapshot
} // snapshot
export function migrateCampaign(old){
 if(old?.version===version)return validateCampaign(old);
 check(old?.version===1,'Unsupported campaign save version.');
 const s=copy(old);
 check(integer(s.hour)&&s.hour>=0&&integer(s.seed)&&s.seed>=0&&s.seed<=4294967295,'Invalid legacy campaign clock or seed.');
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
 return validateCampaign(s);
} // migrateCampaign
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
 check(r&&integer(r.cycle)&&r.cycle===Math.floor(s.hour/72)+1&&r.nextRefresh===(Math.floor(s.hour/72)+1)*72&&Array.isArray(r.candidates)&&r.candidates.length<=6,'Invalid recruitment clock or pool.');
 check(r.candidates.every(p=>validPilot(p,p?.id,true)&&!s.pilots[p.id]&&Number(p.id.split('-').at(-1))>(r.cycle-1)*6&&Number(p.id.split('-').at(-1))<=r.cycle*6),'Invalid recruitment candidate.');
 const people=[...roster,...r.candidates];
 check(new Set(people.map(p=>p.id)).size===people.length&&new Set(people.map(p=>p.callsign.toLowerCase())).size===people.length,'Duplicate pilot identity or callsign.');
} // validatePersonnel
function validContract(c){
 return c&&typeof c.id==='string'&&/^contract-\d+$/.test(c.id)&&integer(c.tier)&&tiers[c.tier]&&integer(c.seed)&&c.seed>=0&&c.seed<=4294967295&&maps.includes(c.map)&&[...sponsors,...legacySponsors].includes(c.sponsor)&&c.reward===tiers[c.tier].reward&&c.hours===tiers[c.tier].hours&&tiers[c.tier].groups.some(group=>JSON.stringify(group)===JSON.stringify(c.enemies));
} // validContract
export function validateCampaign(s){
 check(s&&s.version===version,'Unsupported campaign save version.');
 check(typeof s.name==='string'&&s.name.trim()&&s.name.length<=60,'Invalid company name.');
 check(integer(s.hour)&&s.hour>=0&&integer(s.nextContract)&&s.nextContract>0&&integer(s.nextPart)&&s.nextPart>0&&integer(s.seed)&&s.seed>=0&&s.seed<=4294967295,'Invalid campaign clock or identifiers.');
 check(integer(s.credits)&&Array.isArray(s.ledger)&&s.ledger.every(r=>r&&integer(r.hour)&&r.hour>=0&&r.hour<=s.hour&&typeof r.label==='string'&&integer(r.amount)&&typeof r.reference==='string')&&sum(s.ledger)===s.credits,'Invalid credit ledger.');
 check(Array.isArray(s.board)&&s.board.length===3&&s.board.every(validContract)&&new Set(s.board.map(c=>c.tier)).size===3&&new Set(s.board.map(c=>c.id)).size===3,'Invalid contract board.');
 // Legacy v1 saves did not carry authored mission progress; absence means none completed.
 const completed=s.completedMissions??[];
 check(Array.isArray(completed)&&new Set(completed).size===completed.length&&completed.every(id=>authoredMissions.some(m=>m.id===id&&(!m.requires||completed.includes(m.requires)))),'Invalid authored mission progress.');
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
  const unit=E.buildUnit({id,team:'friendly'},mech.loadout.items,mech.loadout);
  check(integer(mech.hp)&&mech.hp>=0&&mech.hp<=unit.max,'Invalid armor for '+id);
 } // validate using the existing equipment rules
 validatePersonnel(s);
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
 } // report integrity
 return s;
} // validateCampaign
export function readCampaign(storage){
 const raw=storage.getItem(campaignKey);
 if(raw===null)return {raw,state:null};
 const parsed=JSON.parse(raw),state=migrateCampaign(parsed);
 if(parsed.version!==version)return {raw:writeCampaign(storage,state,raw),state}; // atomic validated migration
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
function advance(s,hours){
 check(integer(hours)&&hours>0&&hours<=24,'Invalid time advance.');
 const start=s.hour;
 s.hour+=hours;
 for(let due=(Math.floor(start/24)+1)*24;due<=s.hour;due+=24){
  const actual=s.hour;s.hour=due;
  for(const [label,cost] of dailyCosts(s))post(s,label,-cost,'day-'+(due/24));
  if(due===s.recruitment.nextRefresh)refreshRecruits(s); // payroll first at shared boundary
  s.hour=actual;
 } // process each chronological salary/upkeep event once
} // advance
export function advanceClock(state,hours){
 const s=copy(state);idle(s);advance(s,hours);return validateCampaign(s);
} // advanceClock
export function nextPayroll(state){return 24-state.hour%24;} // hours to next event
export function clockText(hour){return 'Day '+(Math.floor(hour/24)+1)+', '+String(hour%24).padStart(2,'0')+':00';} // simulated hours
export function missionStatus(state,c){
 const completed=state.completedMissions??[];
 if(completed.includes(c.id))return 'Completed';
 if(c.requires&&!completed.includes(c.requires))return 'Locked — complete '+authoredMissions.find(m=>m.id===c.requires).title;
 return 'Available';
} // missionStatus
export function allContracts(state){return [...authoredMissions,...state.board];} // display includes completed and locked story missions
export function availableContracts(state){return allContracts(state).filter(c=>missionStatus(state,c)==='Available');} // deployable only
export function contractById(state,id){return allContracts(state).find(c=>c.id===id);} // pending mission lookup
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
export function repairQuote(mech){
 const max=deriveBuild(mech.loadout.items).armor;
 return (max-mech.hp)*15+(mech.hp===0?1000:0);
} // repairQuote — actual charge occurs only at repair
export function settleContract(state,result){
 const s=copy(state),a=s.active;
 check(result&&result.version===version&&a&&result.id===a.id&&result.attempt===a.attempt,'No matching active contract (already settled or invalid).');
 check(['victory','defeat','draw','abandoned'].includes(result.outcome)&&Array.isArray(result.units)&&result.units.length===a.pilots.length,'Invalid mission outcome.');
 const c=contractById(s,a.id),rows=[],condition=[],initial=createBattle(state);
 if(c.objective)check(typeof result.objective==='string'&&integer(result.round)&&result.round>=1,'Invalid authored objective result.');
 const add=(label,amount)=>{rows.push({label,amount});post(s,label,amount,c.id);}; // each transaction recorded once
 add('Contract payment',result.outcome==='victory'?c.reward:0);
 for(const pair of a.pairs){
  const id=pair.mechId,p=s.pilots[pair.pilotId],matches=result.units.filter(u=>u.id===id&&u.pilotId===pair.pilotId),m=s.mechs[id],start=initial.units.find(u=>u.id===pair.unitId);
  check(matches.length===1,'Missing or duplicate deployed unit.');
  const u=matches[0],max=start.max;
  check(integer(u.hp)&&u.hp>=0&&u.hp<=max&&u.ammo&&Object.keys(u.ammo).length===Object.keys(ammoPrices).length,'Invalid unit condition.');
  for(const [type,price] of Object.entries(ammoPrices)){
   const n=u.ammo[type];
   check(integer(n)&&n>=0&&n<=ammoTotal(start,type),'Invalid ammunition consumption.');
   if(n)add(pair.callsign+' '+type+' ammunition ('+n+')',-n*price);
  } // consumed rounds only, energy free of per-shot fee
  m.hp=u.hp;
  p.missions++;if(result.outcome==='victory')p.victories++;if(!m.hp)p.mechId=null;
  condition.push({id,pilotId:p.id,label:pair.callsign+' — '+mechName(s,id),hp:m.hp,max,repairCost:repairQuote(m)}); // no repair charges until authorized
 } // deployed mechs only
 if(c.bonuses&&result.outcome==='victory'){
  check(integer(result.round)&&result.round>=1,'Invalid completion round.');
  if(condition.every(m=>m.hp>0))add('Bonus: all deployed mechs survived',c.bonuses.survivors);
  if(result.round<=c.bonuses.roundLimit)add('Bonus: completed within '+c.bonuses.roundLimit+' rounds',c.bonuses.early);
 } // calculated from the authoritative battle handoff, not from briefing text
 const before=s.credits;
 advance(s,c.hours);
 s.lastReport={id:c.id,...(c.title?{title:c.title,objective:result.objective??objectiveDescription(c)}:{}),outcome:result.outcome,rows,net:sum(rows),condition,upkeep:before-s.credits}; // separate scheduled expenses
 if(c.category){
  if(result.outcome==='victory')(s.completedMissions??=[]).push(c.id);
 }else s.board=s.board.map(v=>v.id===c.id?generate(s,v.tier):v); // only jobs rotate; authored missions retry after failure
 s.active=null;
 return validateCampaign(s);
} // settleContract
export function repairMech(state,id){
 const s=copy(state);idle(s);
 check(!!s.mechs[id],'Unknown mech.');
 const mech=s.mechs[id],cost=repairQuote(mech);
 check(cost>0,'Mech is already fully repaired.');
 // A recovery overdraft prevents a campaign softlock after losing every hull.
 check(s.credits>=cost||Object.values(s.mechs).every(m=>m.hp===0),'Insufficient credits for repair.');
 post(s,mechName(s,id)+' repair / recovery',-cost,'repair');
 mech.hp=deriveBuild(mech.loadout.items).armor;
 return validateCampaign(s);
} // repairMech
export function partPrice(part){return Math.round((1000+part.weight*85)/100)*100;} // provisional cost
function replacement(s,id,definitionId,mountIndex){
 check(!!s.mechs[id],'Unknown mech.');
 const mech=s.mechs[id],part=catalog.find(p=>p.id===definitionId),mount=part?.mounts[mountIndex];
 check(part&&mount,'Invalid equipment mounting.');
 const removed=mech.loadout.items.filter(item=>item.slots.some(slot=>mount.includes(slot)));
 check(!(removed.length===1&&removed[0].definitionId===definitionId&&removed[0].slots.length===mount.length),'That part is already installed.');
 const items=mech.loadout.items.filter(item=>!removed.includes(item));
 items.push(makeInstance(definitionId,[...mount],'campaign-part-'+s.nextPart));
 const loadout={...mech.loadout,items,magazines:{}}; // replenished magazines; reserve amounts remain unchanged
 const unit=E.buildUnit({id,team:'friendly'},items,loadout);
 const damage=deriveBuild(mech.loadout.items).armor-mech.hp;
 const hp=mech.hp===0?0:Math.max(0,unit.max-damage);
 const blockedReason=mech.hp===0?'Recover this destroyed mech before installing equipment.':hp===0?'Installation would leave zero armor. Repair the mech before fitting this part.':null;
 return {loadout,hp,removed,part,maxArmor:unit.max,blockedReason}; // preserve absolute damage; never revive or erase damage by swapping parts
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
    choices.push({id:part.id,mount:i,name:part.name+' — '+mount.map(s=>slotNames[s]).join(' + '),price:partPrice(part),armor:next.maxArmor,spare:state.spares.includes(part.id)}); // legal builds only
   }catch{/* invalid or already fitted */} // omit invalid options
  } // mounts
 } // catalog
 return choices;
} // shopChoices
export function purchasePart(state,definitionId){
 const s=copy(state);idle(s);
 const part=catalog.find(p=>p.id===definitionId);
 check(part,'Unknown equipment.');
 const price=partPrice(part);
 check(s.credits>=price,'Insufficient credits.');
 post(s,'Spare purchase: '+part.name,-price,'purchase');
 s.spares.push(part.id);
 return validateCampaign(s);
} // purchase to inventory without changing any mech or consuming an instance ID
export function equipPart(state,id,definitionId,mountIndex,useSpare=false){
 const s=copy(state);idle(s);
 const next=replacement(s,id,definitionId,mountIndex),price=partPrice(next.part);
 check(!next.blockedReason,next.blockedReason);
 if(useSpare){
  const index=s.spares.indexOf(definitionId);check(index>=0,'No owned spare available.');s.spares.splice(index,1);
 }else{
  check(s.credits>=price,'Insufficient credits.');post(s,mechName(s,id)+' purchase: '+next.part.name,-price,'purchase');
 } // acquisition
 s.nextPart++;
 s.spares.push(...next.removed.map(item=>item.definitionId));
 s.mechs[id]={...s.mechs[id],loadout:next.loadout,hp:next.hp}; // preserve hull damage on every successful installation
 return validateCampaign(s);
} // equipPart

export function hirePilot(state,id){
 const s=copy(state);idle(s);
 const index=s.recruitment.candidates.findIndex(p=>p.id===id);
 check(index>=0,'Recruit is no longer available.');
 const p=s.recruitment.candidates[index];check(s.credits>=p.fee,'Insufficient credits to hire.');
 post(s,'Hire '+pilotName(p),-p.fee,'hire-'+p.id);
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
  check(s.mechs[mechId]?.hp>0,'Select an operational owned mech.');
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
export function purchaseMech(state,offerId){
 const s=copy(state);idle(s);
 const offer=mechOffers().find(o=>o.id===offerId);
 check(offer,'Unknown mech package.');check(s.credits>=offer.price,'Insufficient credits to purchase mech.');
 const id='mech-'+s.nextMech++,loadout=copy(offer.loadout);
 const oldMagazines=loadout.magazines;
 loadout.magazines={};
 loadout.items=loadout.items.map(item=>{
  const instance=makeInstance(item.definitionId,[...item.slots],'campaign-part-'+s.nextPart++);
  if(oldMagazines[item.id]!==undefined)loadout.magazines[instance.id]=oldMagazines[item.id];
  return instance;
 }); // new independent mounted part instances
 s.mechs[id]={name:offer.name+' '+id.slice(5),chassis:offer.chassis,loadout,hp:offer.armor};
 post(s,'Purchase '+s.mechs[id].name,-offer.price,'purchase-'+id);
 return validateCampaign(s);
} // purchaseMech
