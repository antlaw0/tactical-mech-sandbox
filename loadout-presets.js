import {defaultLoadout} from './engine.js?v=330';
import {presetBuild} from './equipment.js?v=330';

const structureSlots=['head','core','arms','mobility','reactor'];

function preset(id,chassis,name,purpose,structure,mounts,reserves={}) {
 return {id,chassis,name,purpose,makeLoadout:()=>({
  items:presetBuild(id,[...structure.map((part,index)=>[part,structureSlots[index]]),...mounts]),
  reserves:{...reserves},magazines:{}
 })}; // preset definition
} // preset

export const loadoutPresets=[
 {id:'atlas-factory',chassis:'atlas',name:'Atlas Factory Combined Arms',purpose:'Reference build with ballistic, energy, and explosive weapons.',makeLoadout:()=>defaultLoadout('atlas')}, // Atlas reference
 {id:'viper-factory',chassis:'viper',name:'Viper Factory Skirmisher',purpose:'Reference build for fast movement, laser sustain, and pistol backup.',makeLoadout:()=>defaultLoadout('viper')}, // Viper reference
 preset('atlas-artillery','atlas','Atlas Indirect Artillery','Tests indirect blast, minimum range, reserve weight, reload turns, and laser backup.',
  ['head-tactical','core-balanced','arms-precision','mobility-heavy','reactor-standard'],
  [['artillery','leftShoulder','rightShoulder'],['laser','rightHand']],{artillery:4}), // artillery
 preset('atlas-bulwark','atlas','Atlas Shield Bulwark','Tests passive and powered shield stacking, upkeep, and Brace on treads.',
  ['head-armored','core-heavy','arms-heavy','mobility-treads','reactor-standard'],
  [['autocannon','rightHand'],['armored-shield','leftHand'],['shield-generator','rightShoulder'],['shoulder-shield','leftShoulder']],{heavy:18}), // bulwark
 preset('atlas-railgun','atlas','Atlas Railgun Marksman','Tests long-range precision, armor penetration, critical hits, and blind spots at close range.',
  ['head-targeting','core-balanced','arms-stabilized','mobility-quad','reactor-light'],
  [['railgun','leftHand','rightHand'],['targeting-module','leftShoulder'],['rocket','rightShoulder']],{heavy:8,missile:3}), // railgun
 preset('atlas-plasma','atlas','Atlas Plasma Burst','Tests Energy depletion, splash, an emergency capacitor, and a guided ammo-fed backup.',
  ['head-tactical','core-insulated','arms-standard','mobility-heavy','reactor-capacitor'],
  [['plasma-cannon','leftHand','rightHand'],['guided-missile','rightShoulder'],['emergency-capacitor','leftShoulder']],{missile:4}), // plasma
 preset('viper-hover','viper','Viper Hover Evasion','Tests passive evasion, active Evade, mobility, and sustained laser fire.',
  ['head-light','core-light','arms-light','mobility-hover','reactor-efficient'],
  [['laser','rightHand'],['pulse-laser','leftHand'],['evasion-module','rightShoulder']]), // evasion
 preset('viper-grenadier','viper','Viper Cover Grenadier','Tests hand-mounted indirect fire, short-range scatter, and secondary ammunition.',
  ['head-tactical','core-balanced','arms-light','mobility-quad','reactor-light'],
  [['grenade-launcher','rightHand'],['assault-rifle','leftHand']],{artillery:2,light:18}), // grenadier
 preset('viper-support','viper','Viper Field Support','Tests adjacent ally repair, limited charges, capacitor recovery, and Energy budgeting.',
  ['head-tactical','core-light','arms-light','mobility-quad','reactor-light'],
  [['laser','rightHand'],['repair-module','leftHand'],['emergency-capacitor','rightShoulder'],['ceramic-plate','leftShoulder']]), // support
 preset('viper-brawler','viper','Viper Close-Range Brawler','Tests short-range pressure, shotgun reloads, and the cost of running a compact energy shield.',
  ['head-tactical','core-blast','arms-light','mobility-quad','reactor-light'],
  [['shotgun','rightHand'],['hand-shield-generator','leftHand']],{heavy:15}) // brawler
]; // built-in loadout presets
