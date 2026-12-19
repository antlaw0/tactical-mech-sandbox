// Provisional faction and authored contract definitions; not Echo Protocol canon.
export const factions=Object.freeze([
 {id:'meridian',name:'Meridian Industrial Consortium'},
 {id:'aegis',name:'Aegis Directorate'},
 {id:'coalition',name:'Free Systems Coalition'}
]); // placeholder identities
const [meridian,aegis,coalition]=factions;
export const authoredMissions=Object.freeze([
 {
  id:'main-first-contract',category:'main',title:'01 — First Contract',map:'duel',seed:1037,
  sponsor:meridian.name,opposition:'Independent raiders',enemies:['reaper'],reward:4500,hours:3,
  objective:{type:'elimination'},briefing:'Meridian has offered your newly formed company a trial contract. Clear a raider from an abandoned transfer station and establish your credentials as an independent operator.'
 }, // introduction
 {
  id:'main-broken-signal',category:'main',title:'02 — Broken Signal',requires:'main-first-contract',map:'skirmish',seed:2377,
  sponsor:aegis.name,opposition:'Rogue security detachment',enemies:['wraith','reaper'],reward:7000,hours:4,
  objective:{type:'assassination',targetId:'enemy-1'},briefing:'Aegis needs a rogue command mech disabled before its detachment can regroup. The Wraith is the designated target. Its escort is not required for victory.'
 }, // designated target
 {
  id:'main-hold-the-line',category:'main',title:'03 — Hold the Line',requires:'main-broken-signal',map:'crossfire',seed:3193,
  sponsor:coalition.name,opposition:'Independent raiders',enemies:['reaper','brawler','reaper'],reward:9500,hours:5,
  objective:{type:'survival',rounds:3},briefing:'The Coalition is evacuating a remote service depot. Hold the position through three complete hostile phases. At least one of your mechs must survive; clearing all hostiles early also secures the depot.'
 }, // survival
 {
  id:'special-blackout',category:'special',title:'Operation Blackout',map:'siege',seed:4817,
  sponsor:coalition.name,opposition:aegis.name,enemies:['titan','wraith','reaper','titan','brawler'],reward:14000,hours:6,
  objective:{type:'demolition',count:3},objects:[
   {id:'array-one',name:'Array One',x:4,y:1,hp:35},
   {id:'array-two',name:'Array Two',x:8,y:4,hp:35},
   {id:'array-three',name:'Array Three',x:8,y:8,hp:35}
  ], // public mission objects
  bonuses:{survivors:1500,roundLimit:6,early:1000},
  briefing:'The Coalition has contracted your company to disable an Aegis communications installation. Five defending mechs guard three arrays. You are not being paid to destroy every hostile: destroy all three arrays and the contract ends immediately. Expect overwhelming resistance.'
 } // special mission
]); // authored definitions
export function objectiveDescription(c){
 const o=c.objective;
 if(o?.type==='demolition')return 'Destroy '+o.count+' communications arrays. Enemy elimination is not required.';
 if(o?.type==='assassination')return 'Destroy the designated Wraith command mech. Enemy elimination is not required.';
 if(o?.type==='survival')return 'Survive '+o.rounds+' complete hostile phases, or eliminate all hostiles early.';
 return 'Eliminate all hostile mechs.';
} // objectiveDescription
