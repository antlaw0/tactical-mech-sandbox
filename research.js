import {bonusPercent} from './facilities.js?v=3813';
import {validWork,workMinutes,addWork} from './strategic-time.js?v=3812';
// Research catalog and pure progression helpers. All paid mutations are owned by campaign.js.
export const disciplines=Object.freeze([
 ['materials','Materials Science'],['mechanical','Mechanical Engineering'],['computing','Computer Science'],['logistics','Logistics'],['weapons','Weapons Systems']
]); // initial relevant portion of the strategic competency catalog
export const specialistOffers=Object.freeze([
 {id:'scientist-ion',first:'Iris',last:'Vale',callsign:'Ion',ratings:{materials:90,mechanical:80,computing:45,logistics:40,weapons:55},fee:1500,salary:300}, // materials specialist
 {id:'scientist-vector',first:'Samir',last:'Kade',callsign:'Vector',ratings:{materials:55,mechanical:60,computing:91,logistics:85,weapons:70},fee:1500,salary:300}, // systems specialist
 {id:'scientist-flux',first:'Lena',last:'Park',callsign:'Flux',ratings:{materials:60,mechanical:65,computing:60,logistics:65,weapons:65},fee:600,salary:150} // lower-cost generalist
]); // provisional, stable recruitment offers; no mandatory initial staff
export const researchProjects=Object.freeze([
 {id:'field-maintenance',name:'Field maintenance protocols',disciplines:['materials','mechanical'],work:400,cost:600,minScientists:3,minEngineers:0,requires:[],benefit:'20% lower paid mech repair and recovery costs.'}, // operational technology
 {id:'supply-logistics',name:'Procurement optimization',disciplines:['computing','logistics'],work:400,cost:800,minScientists:2,minEngineers:0,requires:[],benefit:'10% lower prices for individual purchased parts (not complete mechs).'}, // shop efficiency
 {id:'composite-materials',name:'Composite armor engineering',disciplines:['materials','mechanical'],work:500,cost:1200,minScientists:5,minEngineers:2,benefit:'Unlocks the ceramic armor plating blueprint and delivers one ceramic plating prototype to spare inventory.',requires:['field-maintenance'],blueprint:'ceramic-plate'}, // existing equipment, no shop restriction
 {id:'munitions-logistics',name:'Munitions logistics',disciplines:['weapons','logistics'],work:600,cost:1000,minScientists:4,minEngineers:1,benefit:'10% lower ammunition replenishment charges after missions.',requires:['supply-logistics']} // follow-up research
]); // two small independent branches; numerical values are playtest defaults
export const projectById=id=>researchProjects.find(p=>p.id===id);
export const specialistById=id=>specialistOffers.find(p=>p.id===id);
export const specialistName=p=>p.first+' "'+p.callsign+'" '+p.last;
// General employees are headcounts; named specialists are never counted as workers.
export const workforceRules=Object.freeze({
 scientists:Object.freeze({label:'Scientists',fee:100,salary:20}),
 engineers:Object.freeze({label:'Engineers',fee:100,salary:20})
}); // provisional per-employee costs
export const maxWorkforce=100;
export const leadershipRoles=Object.freeze([
 ['chiefScience','Chief Science Officer'],['chiefEngineering','Chief Engineer']
]); // remaining executives are deferred
export const newResearch=()=>({version:3,workforce:{scientists:0,engineers:0},specialists:{},leaders:{chiefScience:null,chiefEngineering:null},projects:{},active:null}); // research schema independent of campaign protocol
export const employedSpecialists=s=>specialistOffers.filter(p=>Object.hasOwn(s.research?.specialists??{},p.id)).map(p=>({...p,callsign:s.research.specialists[p.id].callsign})); // retain saved identities
export const leader=(s,role)=>employedSpecialists(s).find(p=>p.id===s.research.leaders[role]);
export const workforcePay=(s,kind)=>s.research.workforce[kind]*workforceRules[kind].salary;
export const specialistPay=s=>employedSpecialists(s).reduce((total,p)=>total+p.salary,0);
export function leadershipMultiplier(s,role,keys){
 const chief=leader(s,role);
 if(!chief)return 1;
 const score=keys.reduce((total,key)=>total+chief.ratings[key],0)/keys.length;
 const anchors=[[1,.5],[25,.75],[50,1],[75,1.5],[90,1.8],[100,2.25]];
 for(let i=1;i<anchors.length;i++){
  const [hi,value]=anchors[i], [lo,base]=anchors[i-1];
  if(score<=hi)return base+(score-lo)/(hi-lo)*(value-base);
 } // interpolate numerical proficiency, not rounded letter grade
 return 2.25;
} // leadershipMultiplier
export const engineeringMultiplier=s=>leadershipMultiplier(s,'chiefEngineering',['mechanical','logistics']);
export const engineeringRate=s=>Math.round(10*s.research.workforce.engineers*engineeringMultiplier(s)*(100+bonusPercent(s,'workshop'))/100); // production capacity for manufacturing orders
export const hasResearch=(s,id)=>Number.isSafeInteger(s?.research?.projects?.[id]?.completedMinute);
export const blueprints=s=>researchProjects.filter(p=>p.blueprint&&hasResearch(s,p.id)).map(p=>p.blueprint);
export const completedBetween=(previous,next)=>researchProjects.filter(p=>hasResearch(next,p.id)&&!hasResearch(previous,p.id));
export function researchRate(s,project){
 return Math.round(10*s.research.workforce.scientists*leadershipMultiplier(s,'chiefScience',project.disciplines)*(100+bonusPercent(s,'laboratory'))/100);
} // general scientists supply work; optional chief modifies it
export function missingRequirements(s,project){
 const missing=project.requires.filter(id=>!hasResearch(s,id)).map(id=>'complete prerequisite research: '+projectById(id).name);
 for(const [kind,minimum] of [['scientists',project.minScientists],['engineers',project.minEngineers]]){
  const employed=s.research.workforce[kind];
  const deficit=minimum-employed,employee=deficit===1?kind.slice(0,-1):kind;
  if(deficit>0)missing.push('hire '+deficit+' more general '+employee+' ('+employed+' employed; '+minimum+' required)');
 } // minimums gate starting and continuing, not the work-rate formula
 return missing;
} // missingRequirements
export function researchMinutes(s,project){
 const entry=s.research.projects[project.id],rate=researchRate(s,project);
 if(hasResearch(s,project.id))return 0;
 return missingRequirements(s,project).length?null:workMinutes(project.work,rate,entry);
} // no estimate before all prerequisites are met
export function researchStatus(s,project){
 if(hasResearch(s,project.id))return 'Completed';
 if(s.research.active?.projectId===project.id)return 'In progress';
 const funded=Object.hasOwn(s.research.projects,project.id),missing=missingRequirements(s,project);
 if(missing.length)return (funded?'Paused — ':'Locked — ')+missing.join('; ');
 return funded?'Paused':'Available';
} // status remains explicit for funded projects that cannot resume
export function validResearch(s,schemaVersion=3){
 const r=s.research,legacy=schemaVersion===1;
 const record=value=>value&&typeof value==='object'&&!Array.isArray(value);
 const integer=Number.isSafeInteger;
 if(!record(r)||r.version!==schemaVersion||!record(r.projects))return false;
 const roster=legacy?r.scientists:r.specialists;
 if(!record(roster))return false;
 if(!legacy){
  if(!record(r.workforce)||Object.keys(r.workforce).length!==2||!Object.keys(workforceRules).every(kind=>integer(r.workforce[kind])&&r.workforce[kind]>=0&&r.workforce[kind]<=maxWorkforce))return false;
  if(!record(r.leaders)||Object.keys(r.leaders).length!==leadershipRoles.length||!leadershipRoles.every(([id])=>r.leaders[id]===null||Object.hasOwn(roster,r.leaders[id])))return false;
  const assigned=Object.values(r.leaders).filter(id=>id!==null);
  if(new Set(assigned).size!==assigned.length)return false;
 } // headcounts and exclusive leadership assignments
 if(s.ledger.some(row=>row.category==='research'&&!Object.keys(r.projects).some(id=>row.reference==='research-'+id)))return false; // never silently discard funded projects
 if(!Object.entries(roster).every(([id,p])=>specialistById(id)&&record(p)&&typeof p.callsign==='string'&&/^[a-z][a-z0-9]*(?:[ '-][a-z0-9]+)*$/i.test(p.callsign)&&p.callsign.length<=40))return false;
 if(new Set(Object.values(roster).map(p=>p.callsign.toLowerCase())).size!==Object.keys(roster).length)return false;
 for(const [id,record] of Object.entries(r.projects)){
  const p=projectById(id);
  if(!p||!record||!validWork(record,p.work)||!integer(record.startedMinute)||record.startedMinute<0||record.startedMinute>s.minute||(record.startedMinute===s.minute&&(record.work>0||record.workRemainder>0)))return false;
  if(p.requires.some(id=>!hasResearch(s,id)||s.research.projects[id].completedMinute>record.startedMinute))return false;
  if(record.work===p.work){
   if(!integer(record.completedMinute)||record.completedMinute<=record.startedMinute||record.completedMinute>s.minute)return false;
  }else if(record.completedMinute!==null)return false;
  const payments=s.ledger.filter(row=>row.reference==='research-'+id&&row.category==='research');
  if(payments.length!==1||payments[0].amount!==-p.cost||payments[0].minute!==record.startedMinute)return false;
 } // paid-once projects and valid timestamps
 if(r.active===null)return true;
 if(!record(r.active)||!Object.hasOwn(r.projects,r.active.projectId)||hasResearch(s,r.active.projectId))return false;
 if(legacy)return Object.hasOwn(roster,r.active.scientistId);
 if(schemaVersion===2)return r.workforce.scientists>0; // historical active requirement
 return missingRequirements(s,projectById(r.active.projectId)).length===0;
} // validate research state independently from tactical protocol
export function progressResearch(s,minutes){
 const active=s.research.active;
 if(!active)return;
 const project=projectById(active.projectId),entry=s.research.projects[project.id];
 addWork(entry,project.work,researchRate(s,project),minutes);
 if(entry.work!==project.work)return;
 entry.completedMinute=s.minute;s.research.active=null;
 if(project.blueprint)s.spares.push(project.blueprint); // one prototype, ownership separate from knowledge
} // one scheduled interval; never use wall-clock time
