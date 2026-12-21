import {nextRecruitment} from './strategic-time.js?v=3812';
// Persistent procedural pilots; no combat RNG or wall-clock use.
export const skills=Object.freeze([
 ['ballistics','Ballistics'],['energy','Energy Weapons'],['ordnance','Ordnance'],['melee','Melee Combat'],
 ['piloting','Piloting'],['awareness','Tactical Awareness'],['technical','Technical Operations'],['ew','Electronic Warfare'],['leadership','Leadership']
]);
export const voices=Object.freeze(['atlas','viper','bravo','charlie','echo','delta']);
const first=['Maya','Jonah','Aria','Dante','Nadia','Silas','Renee','Victor','Amara','Kai','Leona','Ilya','Tessa','Mateo','Zara','Finn','Avery','Soren','Imani','Rowan'];
const last=['Reyes','Hale','Chen','Okafor','Nakamura','Voss','Singh','Morales','Park','Kade','Navarro','Kovacs','Shaw','Sato','Diaz','Quinn','Reed','Bennett','Patel','Rossi'];
const pools={
 ballistics:['Longshot','Deadeye','Slug','Ranger','Bullseye','Tracer','Marksman','Hawkeye'],
 energy:['Photon','Prism','Nova','Ember','Flare','Spectrum','Neon','Lumen'],
 ordnance:['Mortar','Thunder','Salvo','Fuse','Boomer','Crater','Shrapnel','Meteor'],
 melee:['Hammer','Fang','Crusher','Knuckle','Claw','Anvil','Razor','Blade'],
 piloting:['Drift','Swift','Glider','Falcon','Comet','Dart','Sparrow','Jet'],
 awareness:['Sentinel','Watchtower','Owl','Scout','Lookout','Rook','Oracle','Sentry'],
 technical:['Wrench','Patch','Sparks','Socket','Rivet','Mender','Bolt','Weld'],
 ew:['Circuit','Ghost','Static','Signal','Cipher','Jammer','Glitch','Relay'],
 leadership:['Captain','Marshal','Chief','Banner','Anchor','Crown','Beacon','Compass']
}; // specialty-themed callsigns
const backgrounds=[
 ['Sharpshooter','ballistics','awareness','piloting'],['Energy weapons specialist','energy','technical','awareness'],
 ['Ordnance technician','ordnance','ballistics','technical'],['Close-combat veteran','melee','piloting','awareness'],
 ['Reconnaissance pilot','piloting','awareness','ew'],['Systems technician','technical','energy','ew'],
 ['Electronic warfare operator','ew','technical','awareness'],['Squad coordinator','leadership','awareness','piloting']
]; // coherent primary, secondary and supporting competencies
const starterRatings=[
 [75,65,75,50,60,65,50,45,50],[80,65,45,45,75,70,50,70,50]
]; // approved initial scores
export const grade=n=>n>=95?'S':n>=80?'A':n>=65?'B':n>=50?'C':n>=35?'D':n>=20?'E':'F';
export function compensation(ratings){
 const mean=Object.values(ratings).sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b,0)/3;
 const [tier,fee,salary]=mean>=95?['Exceptional',12000,1000]:mean>=80?['Elite',6000,600]:mean>=65?['Experienced',3000,350]:mean>=50?['Competent',1500,200]:['Recruit',500,100];
 return {mean,tier,fee,salary}; // thresholds apply before rounding
} // compensation
export const strongest=ratings=>skills.reduce((a,b)=>ratings[b[0]]>ratings[a[0]]?b:a);
export const pilotName=p=>p?p.first+' "'+p.callsign+'" '+p.last:'Unassigned';
// Match tactical console identity rules: compact full name and first-word alias.
export function callsignAliases(value){
 const words=value.toLowerCase().trim().replace(/[^a-z0-9]+/g,' ').trim().split(' ');
 return [...new Set([words.join(''),words[0]])].filter(Boolean);
} // callsignAliases
export function validateCallsign(value,people,id){
 const name=typeof value==='string'?value.trim().replace(/ +/g,' '):'';
 if(!/^[a-z][a-z0-9]*(?:[ '-][a-z0-9]+)*$/i.test(name)||name.length>40)throw Error('Enter a callsign of 1–40 characters, starting with a letter. Use letters, numbers, spaces, hyphens or apostrophes.');
 const aliases=callsignAliases(name);
 const reserved=new Set('help read inspect examine go scan end finish skip repeat undo squad weapons autoresolve autowin autolose enemy friendly radar unidentified move advance reposition proceed send attack engage fire shoot reload report status aim brace evade select focus switch overwatch contacts targets position ap'.split(' '));
 if(aliases.some(alias=>reserved.has(alias)))throw Error('Choose a callsign that does not conflict with a tactical command or contact label.');
 if(people.some(p=>p.id!==id&&callsignAliases(p.callsign).some(alias=>aliases.includes(alias))))throw Error('That callsign conflicts with an employed pilot or recruitment candidate. Choose a distinct callsign.');
 return name;
} // validateCallsign
export const validRatings=r=>r&&Object.keys(r).length===skills.length&&skills.every(([id])=>Number.isInteger(r[id])&&r[id]>=1&&r[id]<=100);
export function modifier(rating,max){
 const n=(rating??50)-50;
 return max*n/(n<0?49:50);
} // exact endpoints; neutral missing rating
export const weaponSkill=w=>w.melee?'melee':({gun:'ballistics',laser:'energy',missile:'ordnance'} /* delivery classification */)[w.kind];
export const accuracyBonus=(ratings,w)=>modifier(ratings?.[weaponSkill(w)],.15);
export const reactionBonus=ratings=>modifier(ratings?.awareness,.10);
export const evasionBonus=ratings=>modifier(ratings?.piloting,.05);
export const effectiveEvasion=(base,ratings)=>ratings?Math.max(0,Math.min(.10,base+evasionBonus(ratings))):base;
export const supportAmount=(amount,ratings)=>Math.round(amount*(1+modifier(ratings?.technical,.20)));
export function ewRange(range,ratings){
 const n=modifier(ratings?.ew,1);
 return Math.max(0,range+Math.sign(n)*Math.round(Math.abs(n)));
} // symmetric rounding of signed range delta
function rng(seed){
 let value=seed>>>0;
 return ()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;}; // independent deterministic stream
} // rng
const pick=(r,list)=>list[Math.floor(r()*list.length)];
const roll=(r,min,max)=>min+Math.floor(r()*(max-min+1));
function identity(r){
 return {first:pick(r,first),last:pick(r,last)}; // identity
} // identity
export function starterPilots(seed){
 const r=rng(seed^0x51ade);
 return Object.fromEntries(['atlas','viper'].map((id,i)=>{
  const p={id:'pilot-'+id,...identity(r),callsign:i?'Viper':'Atlas',background:i?'Reconnaissance pilot':'Combined-arms veteran',voice:id,ratings:Object.fromEntries(skills.map(([key],j)=>[key,starterRatings[i][j]])),fee:0,salary:200,mechId:id,missions:0,victories:0,starter:true}; // starter contract
  return [p.id,p];
 })); // named pilots distinct from hull keys
} // starterPilots
export function refreshRecruits(state,early=false){
 const pool=state.recruitment,generation=pool.generation??pool.cycle;
 if(!early)pool.cycle++;
 if(early||pool.generation!==undefined)pool.generation=generation+1; // debug rerolls use a separate monotonic identity sequence
 const r=rng(state.seed^Math.imul(generation+1,0x7f4a7c15));
 const used=new Set(Object.values(state.pilots).flatMap(p=>callsignAliases(p.callsign)));
 const voiceUse=Object.fromEntries(voices.map(v=>[v,Object.values(state.pilots).filter(p=>p.voice===v).length]));
 const candidates=[];
 for(let i=0;i<6;i++){
  const n=generation*6+i+1,id='pilot-recruit-'+n,profile=pick(r,backgrounds),general=r()<.22,exceptional=!general&&r()<.025;
  const ratings=Object.fromEntries(skills.map(([key])=>{
   const j=profile.indexOf(key);
   return [key,general?roll(r,20,60):j===1?(exceptional?roll(r,96,100):roll(r,65,95)):j===2?roll(r,50,85):j===3?roll(r,35,65):roll(r,15,50)];
  })); // skill affinities
  // Rare exceptional specialists can have three high specialties, making S-tier contracts possible.
  if(exceptional&&r()<.18)for(const key of profile.slice(1))ratings[key]=roll(r,95,100);
  const pool=pools[strongest(ratings)[0]],available=pool.filter(name=>!used.has(name.toLowerCase()));
  let callsign=available.length?pick(r,available):pick(r,pool)+n;
  while(callsignAliases(callsign).some(alias=>used.has(alias)))callsign+='X';
  for(const alias of callsignAliases(callsign))used.add(alias);
  const low=Math.min(...Object.values(voiceUse)),voice=pick(r,voices.filter(v=>voiceUse[v]===low));voiceUse[voice]++;
  const {fee,salary}=compensation(ratings);
  candidates.push({id,...identity(r),callsign,background:general?'Generalist':profile[0],voice,ratings,fee,salary,mechId:null,missions:0,victories:0,starter:false}); // offer
 } // six persistent offers
 state.recruitment.candidates=candidates;
 state.recruitment.nextRefreshMinute=nextRecruitment(state.minute);
} // refreshRecruits
