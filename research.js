// Research catalog and pure progression helpers. All paid mutations are owned by campaign.js.
export const disciplines=Object.freeze([
 ['materials','Materials Science'],['mechanical','Mechanical Engineering'],['computing','Computer Science'],['logistics','Logistics'],['weapons','Weapons Systems']
]); // initial relevant portion of the strategic competency catalog
export const scientistOffers=Object.freeze([
 {id:'scientist-ion',first:'Iris',last:'Vale',callsign:'Ion',ratings:{materials:90,mechanical:80,computing:45,logistics:40,weapons:55},fee:1500,salary:300}, // materials specialist
 {id:'scientist-vector',first:'Samir',last:'Kade',callsign:'Vector',ratings:{materials:55,mechanical:60,computing:91,logistics:85,weapons:70},fee:1500,salary:300}, // systems specialist
 {id:'scientist-flux',first:'Lena',last:'Park',callsign:'Flux',ratings:{materials:60,mechanical:65,computing:60,logistics:65,weapons:65},fee:600,salary:150} // lower-cost generalist
]); // provisional, stable recruitment offers; no mandatory initial staff
export const researchProjects=Object.freeze([
 {id:'field-maintenance',name:'Field maintenance protocols',disciplines:['materials','mechanical'],work:400,cost:600,benefit:'20% lower paid mech repair and recovery costs.'}, // operational technology
 {id:'supply-logistics',name:'Procurement optimization',disciplines:['computing','logistics'],work:400,cost:800,benefit:'10% lower prices for individual purchased parts (not complete mechs).'}, // shop efficiency
 {id:'composite-materials',name:'Composite armor engineering',disciplines:['materials','mechanical'],work:500,cost:1200,benefit:'Unlocks the ceramic armor plating blueprint and delivers one ceramic plating prototype to spare inventory.',requires:'field-maintenance',blueprint:'ceramic-plate'}, // existing equipment, no shop restriction
 {id:'munitions-logistics',name:'Munitions logistics',disciplines:['weapons','logistics'],work:600,cost:1000,benefit:'10% lower ammunition replenishment charges after missions.',requires:'supply-logistics'} // follow-up research
]); // two small independent branches; numerical values are playtest defaults
export const projectById=id=>researchProjects.find(p=>p.id===id);
export const scientistById=id=>scientistOffers.find(p=>p.id===id);
export const scientistName=p=>p.first+' "'+p.callsign+'" '+p.last;
export const newResearch=()=>({version:1,scientists:{},projects:{},active:null});
export const employedScientists=s=>scientistOffers.filter(p=>Object.hasOwn(s.research?.scientists??{},p.id)).map(p=>({...p,callsign:s.research.scientists[p.id].callsign})); // merge immutable ratings with saved identity
export const hasResearch=(s,id)=>Number.isSafeInteger(s?.research?.projects?.[id]?.completedHour);
export const blueprints=s=>researchProjects.filter(p=>p.blueprint&&hasResearch(s,p.id)).map(p=>p.blueprint);
export const completedBetween=(previous,next)=>researchProjects.filter(p=>hasResearch(next,p.id)&&!hasResearch(previous,p.id));
export function researchRate(project,scientist){
 return Math.round(project.disciplines.reduce((total,key)=>total+scientist.ratings[key],0)/project.disciplines.length);
} // 50 proficiency = 50 work units per simulated hour
export function researchHours(s,project,scientist){
 return Math.ceil((project.work-(s.research.projects[project.id]?.work??0))/researchRate(project,scientist));
} // forecast using the same integer arithmetic as progress
export function researchStatus(s,project){
 if(hasResearch(s,project.id))return 'Completed';
 if(project.requires&&!hasResearch(s,project.requires))return 'Locked — complete '+projectById(project.requires).name;
 if(s.research.active?.projectId===project.id)return 'In progress';
 return s.research.projects[project.id]?'Paused':'Available';
} // never infer completion from presentation
export function validResearch(s){
 const r=s.research;
 const record=value=>value&&typeof value==='object'&&!Array.isArray(value);
 const integer=Number.isSafeInteger;
 if(!record(r)||r.version!==1||!record(r.scientists)||!record(r.projects))return false;
 if(s.ledger.some(row=>row.category==='research'&&!Object.keys(r.projects).some(id=>row.reference==='research-'+id)))return false; // never silently discard funded projects
 if(!Object.entries(r.scientists).every(([id,p])=>scientistById(id)&&record(p)&&typeof p.callsign==='string'&&/^[a-z][a-z0-9]*(?:[ '-][a-z0-9]+)*$/i.test(p.callsign)&&p.callsign.length<=40))return false;
 if(new Set(Object.values(r.scientists).map(p=>p.callsign.toLowerCase())).size!==Object.keys(r.scientists).length)return false;
 for(const [id,record] of Object.entries(r.projects)){
  const p=projectById(id);
  if(!p||!record||!integer(record.work)||record.work<0||record.work>p.work||!integer(record.startedHour)||record.startedHour<0||record.startedHour>s.hour)return false;
  if(p.requires&&(!hasResearch(s,p.requires)||s.research.projects[p.requires].completedHour>record.startedHour))return false;
  if(record.work===p.work){
   if(!integer(record.completedHour)||record.completedHour<=record.startedHour||record.completedHour>s.hour)return false;
  }else if(record.completedHour!==null)return false;
  const payments=s.ledger.filter(row=>row.reference==='research-'+id&&row.category==='research');
  if(payments.length!==1||payments[0].amount!==-p.cost||payments[0].hour!==record.startedHour)return false;
 } // paid-once projects and valid timestamps
 return r.active===null||(record(r.active)&&Object.hasOwn(r.scientists,r.active.scientistId)&&Object.hasOwn(r.projects,r.active.projectId)&&!hasResearch(s,r.active.projectId));
} // validate research state independently from tactical protocol
export function progressResearch(s,hour){
 const active=s.research.active;
 if(!active)return;
 const project=projectById(active.projectId),entry=s.research.projects[project.id],scientist=scientistById(active.scientistId);
 entry.work=Math.min(project.work,entry.work+researchRate(project,scientist));
 if(entry.work!==project.work)return;
 entry.completedHour=hour;s.research.active=null;
 if(project.blueprint)s.spares.push(project.blueprint); // one prototype, ownership separate from knowledge
} // one simulated hour; never use wall-clock time
