import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {defaultLoadout,buildUnit} from './engine.js';
import {scenarioById,composeEncounter,combatants} from './scenarios.js';
import {loadoutPresets} from './loadout-presets.js';
import {batch} from './simulation.js';

const defaultMatrix={
 maps:['scrap-yard','duel','fortified'],
 friendly:{
  'Indirect and evasion':['atlas-artillery','viper-hover'],
  'Shield and repair':['atlas-bulwark','viper-support'],
  'Precision and grenades':['atlas-railgun','viper-grenadier'],
  'Burst and close range':['atlas-plasma','viper-brawler']
 }, // complementary squads
 enemy:{'Map defaults':null,'Factory pair':['atlas-factory','viper-factory']},
 count:20,seed:1
}; // default matrix

export function loadoutCatalog(garage){
 const entries=new Map(combatants.map(c=>[c.id,{chassis:c.id,makeLoadout:()=>defaultLoadout(c.id)}])); // standard combatants
 for(const entry of loadoutPresets)entries.set(entry.id,entry);
 if(garage===undefined)return entries;
 if(garage?.version!==1||!garage.current?.atlas||!garage.current?.viper||!Array.isArray(garage.saved))throw Error('Expected a version 1 garage export.');
 for(const chassis of ['atlas','viper'])entries.set('current:'+chassis,{chassis,makeLoadout:()=>garage.current[chassis]}); // exported drafts
 for(const [i,entry] of garage.saved.entries()){
  if(typeof entry?.name!=='string'||!entry.loadout)throw Error('Invalid saved preset at position '+(i+1));
  const makeLoadout=()=>entry.loadout;
  entries.set('saved:'+(i+1),{chassis:entry.chassis??'atlas',name:entry.name,makeLoadout}); // legacy saves had no chassis metadata
 } // exported saves
 return entries;
} // loadoutCatalog

export function matrixCases(config,garage){
 const {maps,friendly,enemy,count=20,seed=1}=config;
 if(!Array.isArray(maps)||!maps.length||!Object.keys(friendly??{}).length||!Object.keys(enemy??{}).length)throw Error('Configure at least one map and one squad per side.');
 if(!Number.isInteger(count)||count<1||count>10000||!Number.isSafeInteger(seed)||!Number.isSafeInteger(seed+count-1))throw Error('Invalid matrix count or seed.');
 const catalog=loadoutCatalog(garage);
 function roster(keys,base,team){
  const ids=keys===null?base.units.filter(unit=>unit.team===team).map(unit=>unit.build):keys;
  if(!Array.isArray(ids))throw Error('Each squad must be an array of preset IDs or null for map defaults.');
  return ids.map(id=>{
   const entry=catalog.get(id);
   if(!entry)throw Error('Unknown preset: '+id);
   const loadout=entry.makeLoadout();
   if(!Array.isArray(loadout.items)||!loadout.reserves||!loadout.magazines)throw Error('Invalid loadout for '+id);
   try{buildUnit({id,team},loadout.items,loadout);}catch(error){throw Error(id+': '+error.message);} // identify invalid input
   return {id,chassis:entry.chassis,loadout};
  }); // squad entries
 } // roster
 return maps.flatMap(map=>{
  const base=scenarioById(map);
  return Object.entries(friendly).flatMap(([friendlyName,friendlyKeys])=>Object.entries(enemy).map(([enemyName,enemyKeys])=>{
   const allies=roster(friendlyKeys,base,'friendly'),opponents=roster(enemyKeys,base,'enemy');
   const scenario=composeEncounter(map,allies.map(entry=>entry.chassis),opponents.map(entry=>entry.chassis));
   const entries=[...allies,...opponents];
   const loadouts=Object.fromEntries(scenario.units.map((unit,i)=>[unit.id,entries[i].loadout]));
   return {map,friendlyName,enemyName,friendly:allies.map(entry=>entry.id),enemy:opponents.map(entry=>entry.id),count,seed,scenario,loadouts};
  })); // squad combinations
 }); // map combinations
} // matrixCases

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [configPath,garagePath]=process.argv.slice(2);
 const read=path=>JSON.parse(readFileSync(path,'utf8'));
 const garage=garagePath?read(garagePath):undefined;
 if(configPath==='--list'){
  for(const [id,entry] of loadoutCatalog(garage))console.log(id+'\t'+(entry.name??entry.chassis));
 }else{
  for(const {scenario,loadouts,...matchup} of matrixCases(configPath?read(configPath):defaultMatrix,garage)){
   const {results,scenario:map,...stats}=batch({scenario,loadouts,count:matchup.count,seed:matchup.seed});
   console.log(JSON.stringify({...matchup,...stats}));
  } // one JSON result per matchup
 } // run matrix
} // command entry point
