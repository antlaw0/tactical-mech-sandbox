import * as E from './engine.js?v=375';
import * as P from './equipment.js?v=330';
import {loadoutPresets} from './loadout-presets.js?v=375';
const $=id=>document.getElementById(id);
const KEY='tactical-mech-sandbox.garage.v1';
const ids=['atlas','viper'],names={atlas:'Atlas',viper:'Viper'};
const clone=value=>JSON.parse(JSON.stringify(value));
const defaults=()=>Object.fromEntries(ids.map(id=>[id,E.defaultLoadout(id)]));
let deployedIds=['atlas','viper'],encounterError='';
let state={version:1,current:defaults(),saved:[]},selected='atlas',slot='head',storageNotice='';
function validateShape(loadout){
 if(!loadout||!Array.isArray(loadout.items)||!loadout.reserves||typeof loadout.reserves!=='object'||!loadout.magazines||typeof loadout.magazines!=='object')throw new Error('Invalid loadout');
 for(const item of loadout.items)if(!item||typeof item.instanceId!=='string'||typeof item.definitionId!=='string'||!Array.isArray(item.slots))throw new Error('Invalid equipment instance');
 for(const [type,n] of Object.entries(loadout.reserves))if(!E.ammoTypes[type]||!Number.isInteger(n)||n<0)throw new Error('Invalid reserve ammunition');
 for(const n of Object.values(loadout.magazines))if(!Number.isInteger(n)||n<0)throw new Error('Invalid magazine');
} // validateShape
function restore(){
 try{
  const raw=localStorage.getItem(KEY);
  if(!raw)return;
  const parsed=JSON.parse(raw);
  if(parsed.version!==1||!Array.isArray(parsed.saved))throw new Error('Unsupported save format');
  for(const id of ids)validateShape(parsed.current[id]);
  for(const entry of parsed.saved){if(typeof entry.name!=='string')throw new Error('Invalid save name');validateShape(entry.loadout);} // saved records
  state=parsed;
  storageNotice='Restored local garage configurations.';
 }catch(error){storageNotice='Could not restore garage data: '+error.message+'. Using default configurations. Stored data has not been changed.';} // recovery
} // restore
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify(state));storageNotice='Changes saved on this device.';return true;}
 catch(error){storageNotice='Local save failed: '+error.message+'. Changes are available only for this page session.';return false;} // storage failure
} // persist
function status(message){
 $('garageStatus').textContent=message+' '+storageNotice;
} // status
function current(){return state.current[selected];} // current
function partText(p){
 const details=[p.name,'Armor '+p.armor,'weight '+p.weight];
 if(p.apMod)details.push('AP modifier '+(p.apMod>0?'+':'')+p.apMod);
 if(p.movement!==undefined)details.push('base MP '+p.movement,'capacity '+p.capacity);
 if(p.energy!==undefined)details.push('Energy capacity +'+p.energy);
 if(p.regen!==undefined)details.push('Energy regeneration +'+p.regen);
 if(p.storage)details.push('reserve storage +'+p.storage);
 if(p.accuracy&&!p.weapon)details.push('Accuracy modifier '+(p.accuracy>0?'+':'')+Math.round(p.accuracy*100)+' percentage points');
 if(p.stability!==undefined)details.push('Stability: Brace reduces damage '+Math.round(p.stability*100)+' percent');
 if(p.agility!==undefined)details.push('Agility: Evade rated at '+Math.round(p.agility*100)+' percentage points');
 if(p.evasion)details.push('evasion +'+Math.round(p.evasion*100)+' percentage points');
 for(const [type,value] of Object.entries(p.resistances??{}))details.push(type+(value<0?' vulnerability ':' resistance ')+Math.round(Math.abs(value)*100)+' percent');
 if(p.weapon){
  details.splice(1,0,p.damage+' '+p.type+' damage','Base accuracy '+Math.round(p.accuracy*100)+' percent',p.melee?'Melee, adjacent enemy only':'Range '+p.min+' to '+p.max+' squares',(p.energyCost??0)+' Energy per attack',p.apCost+' AP per attack');
  if(p.criticalChance)details.push(Math.round(p.criticalChance*100)+' percent critical chance on hit, '+p.criticalMultiplier+' times damage');
  if(p.falloff)details.push('Loses '+Number((p.falloff*100).toFixed(2))+' accuracy points per square beyond minimum range');
  if(p.ammoType)details.push(p.ammoCost+' '+p.ammoType+' ammo per shot','Magazine '+p.magazine,'Reload '+p.reloadAP+' AP');
  if(p.indirect)details.push('Indirect fire, arcs over obstacles');
  if(p.blastRadius)details.push('Blast radius '+p.blastRadius+' squares');
  if(p.scatterRadius)details.push('Miss scatter radius '+p.scatterRadius+' squares');
  if(p.id==='guided-missile')details.push('guided flight around obstacles, up to two turns within range');
  if(p.penetration)details.push('ignores '+Math.round(p.penetration*100)+' percent of damage resistance');
 } // weapon
 if(p.ability?.effect==='shield'){details.push('Toggle AP '+p.ability.ap,'Energy to activate '+p.ability.energy,'Energy upkeep per round '+p.ability.upkeep,...Object.entries(p.ability.resistances).map(([type,n])=>type+' active resistance +'+Math.round(n*100)+' percent'));} // shield stats
 else if(p.ability?.effect==='jam')details.push('Range '+p.ability.range,'AP cost '+p.ability.ap,'Energy cost '+p.ability.energy);
 else if(p.ability)details.push('Effect '+p.ability.effect,'Amount '+p.ability.amount,'AP cost '+p.ability.ap,'Energy cost '+p.ability.energy,'Range '+p.ability.range,'Uses per mission '+p.ability.uses);
 return details;
} // partText
export function inspectLoadout(id,loadout){
 const d=P.deriveBuild(loadout.items),errors=[...d.errors];
 let ammoWeight=0,storage=0;
 for(const [type,info] of Object.entries(E.ammoTypes)){
  const n=loadout.reserves[type]??0;
  if(!Number.isInteger(n)||n<0){errors.push('Invalid '+type+' reserve');continue;} // invalid
  ammoWeight+=n*info.weight;storage+=n*info.storage;
 } // reserves
 for(const w of d.weapons.filter(w=>w.ammoType)){
  const n=loadout.magazines[w.id]??w.magazine;
  if(!Number.isInteger(n)||n<0||n>w.magazine){errors.push('Invalid magazine for '+w.name);continue;} // invalid
  ammoWeight+=n*E.ammoTypes[w.ammoType].weight;
 } // magazines
 const weight=Math.round((d.weight+ammoWeight)*100)/100,m=P.movementFor(d.baseMP,weight,d.capacity);
 if(storage>d.storage)errors.push('Reserve storage exceeded by '+(storage-d.storage));
 if(m.ratio>2&&!errors.includes('Weight exceeds 200 percent of capacity'))errors.push('Loaded weight exceeds 200 percent of capacity');
 if(!errors.length){try{E.buildUnit({id,team:'friendly'},loadout.items,loadout);}catch(error){errors.push(error.message);}} // final engine validation
 return {...d,weight,ammoWeight:Math.round(ammoWeight*100)/100,usedStorage:storage,maxMP:m.movement,weightRatio:m.ratio,weightPenalty:m.penalty,errors,valid:!errors.length}; // preview
} // inspectLoadout
function lines(id,values){
 const holder=$(id);holder.replaceChildren();
 for(const value of values){const line=document.createElement('div');line.textContent=value;holder.append(line);} // individual accessible lines
} // lines
function summary(d){
 return ['Armor '+d.armor,'AP '+d.maxAP,'MP '+d.maxMP,'RP '+d.maxRP,'Energy '+d.energy,'Energy regeneration '+d.regen,'Loaded weight '+d.weight,'Weight capacity '+d.capacity,'Capacity used '+(Number.isFinite(d.weightRatio)?Math.round(d.weightRatio*100)+' percent':'no capacity'),'Ammo weight '+d.ammoWeight,'Movement penalty '+d.weightPenalty,'Reserve storage '+d.usedStorage+' of '+d.storage,'Accuracy modifier '+Math.round(d.accuracy*100)+' percentage points','Passive evasion '+Math.round(d.evasion*100)+' percentage points','Stability: Brace reduces damage '+Math.round(d.stability*100)+' percent','Agility: Evade adds up to '+Math.round(E.stanceBonus(d,'evade')*100)+' percentage points',...(Object.entries(d.resistances).length?Object.entries(d.resistances).map(([type,n])=>type+(n<0?' vulnerability ':' resistance ')+Math.round(Math.abs(n)*100)+' percent'):['Resistances: none']),...d.abilities.map(a=>a.name+': '+(a.effect==='shield'?'Energy upkeep '+a.upkeep+' per round':a.effect==='jam'?'Targeted radar disruption':a.uses+' uses per mission')),d.valid?'Ready to deploy.':'Cannot deploy: '+d.errors.join('; ')]; // individual stats
} // summary
function option(select,value,label){
 const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);
} // option
function renderSlots(){
 const select=$('garageSlot');select.replaceChildren();
 for(const s of P.slots){
  const item=current().items.find(i=>i.slots.includes(s));
  option(select,s,P.slotNames[s]+': '+(item?P.partById(item.definitionId)?.name??item.definitionId:'Empty')+(item?.slots.length>1?' (shared mount)':''));
 } // slots
 select.value=slot;renderCatalog();
} // renderSlots
function candidates(){
 return P.catalog.flatMap(p=>p.mounts.filter(m=>m.includes(slot)).map(m=>({p,m})));
} // candidates
function previewWeight(d){
 const penalty=d.weightPenalty?', movement penalty '+d.weightPenalty:'';
 return 'Loaded mech weight '+d.weight+' of '+d.capacity+penalty;
} // previewWeight
function catalogLabel(entry){
 const proposal=proposeLoadout(entry),after=inspectLoadout(selected,proposal.draft);
 const details=entry?partText(entry.p):['Remove equipped item'];
 if(entry?.m.length>1)details.push('Uses '+entry.m.map(s=>P.slotNames[s]).join(' and '));
 if(proposal.removed.length)details.push('Replaces '+proposal.removed.map(i=>P.partById(i.definitionId)?.name??i.definitionId).join(' and '));
 if(!after.valid)details.push('Cannot deploy: '+after.errors.join('; '));
 const weightPosition=entry?.p.weapon?5:1;
 details.splice(weightPosition,0,previewWeight(after));
 return details.join('. ');
} // catalogLabel
function renderCatalog(keepSelection=false){
 const select=$('garagePart'),previous=select.value;select.replaceChildren();
 const choices=candidates();
 if(!P.requiredSlots.includes(slot))option(select,'empty',catalogLabel(null));
 choices.forEach((entry,i)=>option(select,String(i),catalogLabel(entry)));
 const equipped=current().items.find(i=>i.slots.includes(slot));
 const index=choices.findIndex(({p,m})=>p.id===equipped?.definitionId&&m.length===equipped.slots.length&&m.every(s=>equipped.slots.includes(s)));
 if(keepSelection&&[...select.options].some(o=>o.value===previous))select.value=previous;
 else if(index>=0)select.value=String(index);
 else if(!P.requiredSlots.includes(slot))select.value='empty';
 renderComparison();
} // renderCatalog
function proposed(){
 const choice=$('garagePart').value;
 if(choice==='empty')return proposeLoadout(null);
 const entry=choice===''?null:candidates()[Number(choice)];
 return entry?proposeLoadout(entry):null;
} // proposed
function proposeLoadout(entry){
 const mount=entry?.m??[slot],draft=clone(current());
 const removed=draft.items.filter(i=>i.slots.some(s=>mount.includes(s)));
 if(entry&&removed.length===1&&removed[0].definitionId===entry.p.id&&removed[0].slots.length===mount.length&&mount.every(s=>removed[0].slots.includes(s)))return {draft,removed:[],unchanged:true,entry}; // identical item
 draft.items=draft.items.filter(i=>!removed.includes(i));
 for(const item of removed)delete draft.magazines[item.instanceId];
 if(entry)draft.items.push(P.makeInstance(entry.p.id,mount,selected+'-mount-'+mount[0]));
 return {draft,removed,entry}; // proposed loadout
} // proposeLoadout
function renderComparison(){
 const proposal=proposed();
 if(!proposal){$('garagePartDescription').textContent='Select a part.';$('garageComparison').textContent='Select a part.';return;} // no selection
 $('garagePartDescription').textContent=proposal.entry?proposal.entry.p.name+'. '+proposal.entry.p.description:'Removes the equipped item and frees its mounting slots.';
 const before=inspectLoadout(selected,current()),after=inspectLoadout(selected,proposal.draft);
 const changes=[['Armor',before.armor,after.armor],['AP',before.maxAP,after.maxAP],['MP',before.maxMP,after.maxMP],['Energy',before.energy,after.energy],['Regeneration',before.regen,after.regen],['Weight',before.weight,after.weight],['Capacity',before.capacity,after.capacity],['Storage capacity',before.storage,after.storage]].filter(([,a,b])=>a!==b).map(([name,a,b])=>name+' '+a+' to '+b);
 lines('garageComparison',[...(proposal.entry?partText(proposal.entry.p):['Remove item']),...proposal.removed.map(i=>'Replaces '+(P.partById(i.definitionId)?.name??i.definitionId)),...(changes.length?changes:['No stat changes.']),...summary(after).map(v=>'Result: '+v)]);
} // renderComparison
function renderAmmo(){
 const holder=$('garageAmmo');holder.replaceChildren();
 function field(id,label,value,max,change){
  const wrap=document.createElement('div'),l=document.createElement('label'),input=document.createElement('input');
  l.htmlFor=id;l.textContent=label;input.id=id;input.type='number';input.min='0';input.step='1';if(max!==undefined)input.max=String(max);input.value=String(value);
  input.addEventListener('change',()=>{
   const n=input.valueAsNumber;
   if(!Number.isInteger(n)||n<0||(max!==undefined&&n>max)){input.value=String(value);status('Enter a whole number from 0'+(max!==undefined?' to '+max:'')+'.');return;} // rejected
   change(n);value=n;persist();refreshSummary();renderCatalog(true);status('Ammunition updated.');
  }); // change
  wrap.append(l,input);holder.append(wrap);
 } // field
 for(const [type,info] of Object.entries(E.ammoTypes))field('reserve-'+type,type+' reserve ammunition (storage '+info.storage+' per unit)',current().reserves[type]??0,undefined,n=>{current().reserves[type]=n;}); // reserve
 for(const w of P.deriveBuild(current().items).weapons.filter(w=>w.ammoType))field('mag-'+w.id,w.name+' starting magazine, maximum '+w.magazine,current().magazines[w.id]??w.magazine,w.magazine,n=>{current().magazines[w.id]=n;}); // magazine
} // renderAmmo
export function refreshDeployment(activeIds,error=''){
 deployedIds=[...new Set(activeIds)].filter(id=>ids.includes(id));encounterError=error;refreshSummary();
} // refreshDeployment
function refreshSummary(){
 lines('garageSummary',summary(inspectLoadout(selected,current())));
 const checks=deployedIds.map(id=>[id,inspectLoadout(id,state.current[id])]);
 $('deploymentStatus').textContent=(encounterError?encounterError+'. ':'')+(checks.length?checks.map(([id,d])=>names[id]+': '+(d.valid?'ready':d.errors.join('; '))).join('. ')+'. ':'Preset combatants ready. ')+storageNotice;
 const valid=!encounterError&&checks.every(([,d])=>d.valid);
 $('start').disabled=!valid;$('garageStart').disabled=!valid;
} // refreshSummary
function chosenPreset(){
 const [source,key]=$('garageSaved').value.split(':');
 if(source==='saved')return state.saved[Number(key)];
 const preset=loadoutPresets.find(entry=>entry.id===key);
 if(preset)return {...preset,loadout:preset.makeLoadout()}; // fresh built-in copy
} // chosenPreset
function previewPreset(announce=false){
 const entry=chosenPreset(),personal=$('garageSaved').value.startsWith('saved:');
 $('garageLoad').disabled=!entry;$('garageDelete').disabled=!personal;
 $('garagePresetPreview').hidden=!entry;
 if(!entry)return;
 const d=inspectLoadout(selected,entry.loadout);
 $('garagePresetTitle').textContent=entry.name;
 $('garagePresetPurpose').textContent=entry.purpose??(names[entry.chassis]?'Saved from '+names[entry.chassis]+'.':'Personal loadout from this browser.');
 lines('garagePresetEquipment',entry.loadout.items.map(item=>{
  const part=P.partById(item.definitionId);
  return item.slots.map(s=>P.slotNames[s]??s).join(' and ')+': '+(part?partText(part).join('. '):item.definitionId);
 })); // mounted parts
 lines('garagePresetStats',summary(d));
 lines('garagePresetAmmo',[
  ...Object.keys(E.ammoTypes).map(type=>type+' reserve: '+(entry.loadout.reserves[type]??0)),
  ...d.weapons.filter(w=>w.ammoType).map(w=>w.name+': '+(entry.loadout.magazines[w.id]??w.magazine)+' of '+w.magazine+' starting rounds')
 ]); // ammunition
 if(announce)status(entry.name+'. Armor '+d.armor+', '+d.maxAP+' AP, '+d.maxMP+' MP, '+d.energy+' Energy. Full details follow.');
} // previewPreset
function renderSaves(nextSelection=$('garageSaved').value){
 const select=$('garageSaved');select.replaceChildren();
 option(select,'','Select a loadout preset');
 function group(label){
  const options=document.createElement('optgroup');options.label=label;select.append(options);return options;
 } // group
 if(state.saved.length){
  const personal=group('Your saved loadouts');
  state.saved.forEach((entry,i)=>option(personal,'saved:'+i,entry.name+(names[entry.chassis]?' (saved from '+names[entry.chassis]+')':'')));
 } // personal presets
 for(const id of [selected,...ids.filter(id=>id!==selected)]){
  const builtIn=group(names[id]+' built-in presets');
  for(const entry of loadoutPresets.filter(preset=>preset.chassis===id))option(builtIn,'built-in:'+entry.id,entry.name);
 } // catalog groups
 if([...select.options].some(o=>o.value===nextSelection))select.value=nextSelection;
 previewPreset();
} // renderSaves
function exportPresets(){
 const data={version:1,current:state.current,saved:state.saved}; // personal configurations only
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 const link=document.createElement('a');
 link.href=url;link.download='tactical-mech-garage.json';document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 status('Exported your Atlas and Viper drafts and named loadouts as JSON.');
} // exportPresets
function render(){
 $('garageMech').value=selected;renderSlots();renderAmmo();renderSaves();refreshSummary();
} // render
export function getLoadouts(){return clone(state.current);} // getLoadouts
export function showGarage(){
 $('setup').hidden=true;$('garage').hidden=false;render();$('garageHeading').focus();status('Editing '+names[selected]+'.');
} // showGarage
export function showSetup(){
 $('garage').hidden=true;$('setup').hidden=false;refreshSummary();$('enterGarage').focus();
} // showSetup
function installsPart(before,after){
 return after.items.some(item=>!before.items.some(old=>old.definitionId===item.definitionId&&old.slots.length===item.slots.length&&item.slots.every(slot=>old.slots.includes(slot))));
} // installsPart ignores identical mounts and pure removals
export function initGarage(start,playInstall=()=>{} /* optional cue */){
 restore();
 $('enterGarage').onclick=showGarage;
 $('garageBack').onclick=showSetup;
 $('garageStart').onclick=()=>start();
 $('garageMech').onchange=()=>{selected=$('garageMech').value;slot='head';render();status('Editing '+names[selected]+'.');}; // mech
 $('garageSlot').onchange=()=>{slot=$('garageSlot').value;renderCatalog();}; // slot
 $('garagePart').onchange=renderComparison;
 $('garageEquip').onclick=()=>{
  const p=proposed();if(!p)return;
  const installed=installsPart(current(),p.draft);
  state.current[selected]=p.draft;persist();render();if(installed)playInstall();
  status(p.unchanged?'Already equipped.':(p.entry?'Equipped '+p.entry.p.name+'.':'Removed equipment.')+(p.removed.length?' Removed '+p.removed.map(i=>P.partById(i.definitionId)?.name??i.definitionId).join(', ')+'.':''));
 }; // equip
 $('garageSave').onclick=()=>{
  const name=$('garageName').value.trim();
  if(!name){status('Enter a name for this loadout.');$('garageName').focus();return;} // name
  const existing=state.saved.findIndex(e=>e.name===name);
  if(existing>=0&&!confirm('Replace saved loadout '+name+'?'))return;
  const entry={name,chassis:selected,loadout:clone(current())}; // personal save
  if(existing>=0)state.saved[existing]=entry;else state.saved.push(entry);
  persist();renderSaves('saved:'+(existing>=0?existing:state.saved.length-1));refreshSummary();status('Saved '+name+'.');
 }; // save
 $('garageSaved').onchange=()=>previewPreset(true);
 $('garageExport').onclick=exportPresets;
 $('garageLoad').onclick=()=>{
  const entry=chosenPreset();if(!entry)return;
  const installed=installsPart(current(),entry.loadout);
  state.current[selected]=clone(entry.loadout);persist();render();if(installed)playInstall();status('Loaded '+entry.name+' onto '+names[selected]+'.');
 }; // load
 $('garageDelete').onclick=()=>{
  const [source,key]=$('garageSaved').value.split(':'),i=Number(key),entry=state.saved[i];
  if(source!=='saved'||!entry||!confirm('Delete saved loadout '+entry.name+'?'))return;
  state.saved.splice(i,1);persist();renderSaves('');refreshSummary();status('Deleted '+entry.name+'.');
 }; // delete
 $('garageReset').onclick=()=>{
  if(!confirm('Restore factory equipment for '+names[selected]+'? Named saves will be kept.'))return;
  const next=E.defaultLoadout(selected),installed=installsPart(current(),next);
  state.current[selected]=next;persist();render();if(installed)playInstall();status('Restored factory loadout for '+names[selected]+'.');
 }; // reset
 render();status('Garage ready.');
} // initGarage
