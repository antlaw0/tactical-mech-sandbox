// Accessible command center. All mutations persist before updating the screen.
import * as C from './campaign.js?v=380';
import {partById,slotNames} from './equipment.js?v=330';
import {scenarioById} from './scenarios.js?v=380';
import {inspectLoadout,loadoutStatRows,partText} from './loadout-stats.js?v=380';

const number=n=>n.toLocaleString('en-US')+' CR';
const signed=n=>(n>0?'+':'')+number(n);
const pilotName=id=>id==='atlas'?'Atlas':'Viper';
export function campaignCues(previous,next,extra=[]){
 const exchanged=next.ledger.slice(previous?.ledger.length??0).some(row=>row.amount!==0);
 return [...(exchanged?['cash-register']:[]),...extra];
} // one cash cue per committed transaction batch, even if its net is zero
export function initCampaign($,{storage,launch,returnToSetup,developerMode=false,playCues=()=>{}} /* injected effects adapter */){
 let state=null,raw=null,usable=false,choices=[];
 const section=$('campaign');
 const status=message=>{$('campaignStatus').textContent=message;}; // one live status for strategic actions
 function save(next,extra=[]){
  const cues=campaignCues(state,next,extra);
  const saved=C.writeCampaign(storage,next,raw);
  state=next;raw=saved;
  if(cues.length)playCues(cues);
 } // save: one cash cue per successful transaction batch, including upkeep and settlement

 function selectOptions(select,items,selected=select.value){
  select.replaceChildren();
  for(const [value,label] of items){
   const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);
  } // native select choices
  if(items.some(([id])=>id===selected))select.value=selected;
 } // selectOptions
 function lines(element,items){
  element.replaceChildren();
  for(const item of items){
   const li=document.createElement('li');li.textContent=item;element.append(li);
  } // no HTML injection from company name or saves
 } // lines
 function renderReport(){
  const report=state.lastReport;
  $('campaignDebrief').hidden=!report;
  $('campaignNoReport').hidden=!!report;
  if(!report)return;
  $('campaignDebriefSummary').textContent=(report.title??report.id)+'. '+report.outcome.toUpperCase()+'. Net mission settlement: '+signed(report.net)+'. Scheduled upkeep and salaries during operation: '+number(report.upkeep)+'.';
  $('campaignDebriefObjective').textContent=report.objective??'';
  lines($('campaignDebriefRows'),report.rows.map(r=>r.label+': '+signed(r.amount)));
  lines($('campaignDamage'),report.condition.map(m=>pilotName(m.id)+': '+m.hp+' of '+m.max+' armor. '+(m.repairCost?'Repair or recovery estimate '+number(m.repairCost)+' (not yet charged).':'No repair required.')));
 } // renderReport
 const missionDialog=$('campaignMissionDialog');
 let missionInvoker=null,renderedBoard=null;
 function initTabs(id){
  const tabs=[...$(id).querySelectorAll('[role="tab"]')];
  function select(tab,focus=false){
   for(const item of tabs){
    const selected=item===tab;
    item.setAttribute('aria-selected',String(selected));
    item.tabIndex=selected?0:-1;
    $(item.getAttribute('aria-controls')).hidden=!selected;
   } // independent roving tab stop for each tablist
   if(focus){
    $('campaignPageViewport').scrollTop=0;
    tab.focus();
   } // keep selected tab and the start of its content visible
  } // select
  for(const tab of tabs){
   tab.onclick=()=>select(tab,true);
   tab.onkeydown=event=>{
    const index=tabs.indexOf(tab),last=tabs.length-1;
    const next=({ArrowRight:(index+1)%tabs.length,ArrowLeft:(index+last)%tabs.length,Home:0,End:last} /* tab navigation */)[event.key];
    if(typeof next!=='number')return;
    event.preventDefault();event.stopPropagation();select(tabs[next],true);
   }; // keyboard navigation in this tablist only
  } // bind tabs
  return select;
 } // initTabs
 const selectPrimaryTab=initTabs('campaignPrimaryTabs');
 const selectMissionTab=initTabs('campaignMissionTabs');
 const selectGarageTab=initTabs('campaignGarageTabs');
 const selectCompanyTab=initTabs('campaignCompanyTabs');
 const settingsIds=['accessibilitySettings','commandHelp','audioSettings'];
 function moveSettings(host){
  for(const id of settingsIds)host.append($(id));
 } // reuse the existing settings controls and event bindings
 function restoreSettings(){
  $('setup').before(...settingsIds.map($));
 } // restore sandbox settings to their normal location
 function selectedPilots(){
  return C.pilotIds.filter(id=>$('campaign-'+id).checked&&!$('campaign-'+id).disabled);
 } // current squad selection
 function updateMissionActions(){
  const disabled=!selectedPilots().length;
  for(const button of section.querySelectorAll('[data-accept-mission]'))button.disabled=disabled||button.dataset.status!=='Available';
  $('campaignSquadHint').textContent=disabled?'No operational mechs selected. Select or repair a mech before accepting a mission.':'Selected squad will deploy immediately when you accept a mission.';
 } // keep row actions in sync
 function showMissionDetails(c,invoker){
  const map=scenarioById(c.map),title=C.contractTitle(c);
  missionInvoker=invoker;
  $('campaignMissionTitle').textContent=title;
  $('campaignMissionFlavor').textContent=c.briefing??c.sponsor+' is contracting an armed clearance operation at '+map.name+'. Your company has been called in to neutralize the hostile mech force and secure the area.';
  lines($('campaignMissionParameters'),[
   'Primary objective: '+C.objectiveDescription(c),
   'Status: '+C.missionStatus(state,c),
   ...(c.opposition?['Opposition: '+c.opposition]:[]),
   ...(c.objects?c.objects.map(o=>o.name+': '+String.fromCharCode(65+o.y)+(o.x+1)+', '+o.hp+' armor.'):[]),
   'Sponsor: '+c.sponsor,
   'Battlefield: '+map.name+', '+map.width+' columns by '+map.height+' rows.',
   'Operational duration: '+c.hours+' strategic hours.',
   'Visibility: '+(map.fog?'Fog of war; locate contacts using sensors and visual reconnaissance.':'Full battlefield visibility once deployed.')
  ]);
  $('campaignMissionIntel').textContent='Estimated force: '+c.enemies.length+' hostile mech'+(c.enemies.length===1?'':'s')+'. Exact types, equipment and positions have not been disclosed in the briefing.';
  lines($('campaignMissionRewards'),[
   'Victory payment: '+number(c.reward)+'.',
   'Defeat, draw or abandonment: no contract payment.',
   'Ammunition consumption is deducted at settlement: '+Object.entries(C.ammoPrices).map(([type,price])=>type+' '+number(price)+' per round').join('; ')+'. Energy weapons have no per-shot charge.',
   'Scheduled daily payroll and upkeep: '+number(C.dailyCosts.reduce((n,row)=>n+row[1],0))+', if due during the operation.',
   'Armor damage persists. Repairs and recovery are paid separately if authorized.'
  ]);
  $('campaignMissionBonus').textContent=c.bonuses?'All deployed mechs survive: '+number(c.bonuses.survivors)+'. Complete within '+c.bonuses.roundLimit+' rounds: '+number(c.bonuses.early)+'. Bonus payments require victory.':'No bonus objectives or bonus payments are assigned to this contract.';
  missionDialog.showModal();
  $('campaignMissionTitle').focus();
 } // public briefing only; no hidden spawn or equipment information
 $('campaignMissionClose').onclick=()=>missionDialog.close();
 missionDialog.addEventListener('close',()=>{
  const invoker=missionInvoker;missionInvoker=null;
  if(invoker?.isConnected&&!section.hidden)invoker.focus();
 }); // restore even when opened with touch or dismissed with Escape
 missionDialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const close=$('campaignMissionClose');
  // Close is the only sequential focus target; contain both Tab directions, including from the heading.
  event.preventDefault();close.focus();
 }); // explicit keyboard containment; native modal makes background inert
 function renderMissions(){
  const boardKey=JSON.stringify([state.board,state.completedMissions??[]]);
  if(renderedBoard!==boardKey){
   for(const id of ['missionRowsMain','missionRowsSpecial','missionRowsJobs'])$(id).replaceChildren();
   for(const c of C.allContracts(state)){
    const rows=$(c.category==='main'?'missionRowsMain':c.category==='special'?'missionRowsSpecial':'missionRowsJobs');
    const status=C.missionStatus(state,c);
    const row=document.createElement('tr'),title=C.contractTitle(c);
    const name=document.createElement('th');name.scope='row';name.textContent=title+(c.category?' — '+status:'');row.append(name);
    for(const value of [c.sponsor,number(c.reward),c.hours+' h']){
     const cell=document.createElement('td');cell.textContent=value;row.append(cell);
    } // public columns
    const actions=document.createElement('td');
    const info=document.createElement('button');info.type='button';info.textContent='More info';
    info.setAttribute('aria-label','More info: '+title);info.setAttribute('aria-haspopup','dialog');
    info.onclick=()=>showMissionDetails(c,info);
    const accept=document.createElement('button');accept.type='button';accept.textContent='Accept';
    accept.setAttribute('aria-label','Accept: '+title);accept.dataset.acceptMission=c.id;accept.dataset.status=status;
    accept.onclick=()=>{
     if(act(s=>C.acceptContract(s,c.id,selectedPilots()),'Deployment saved.')){
      $('campaignResume').focus();deploy();
     } // pending deployment remains available even on launch failure
    }; // save accepted contract before flight
    actions.append(info,accept);row.append(actions);rows.append(row);
   } // native table rows with contextual action names
   renderedBoard=boardKey;
  } // preserve controls and focus across unrelated campaign updates
  updateMissionActions();
 } // renderMissions
 function mechRows(id,mech){
  const stats=inspectLoadout(id,mech.loadout);
  const rows=loadoutStatRows(stats,mech.hp+' of '+stats.armor);
  if(mech.hp===0&&stats.valid)rows.find(([label])=>label==='Loadout')[1]='Valid equipment; zero armor prevents deployment.';
  return rows;
 } // shared full statistics, including persistent armor and loaded ammo
 function renderMechStats(rows){
  const holder=$('campaignMechStats');holder.replaceChildren();
  for(const [label,value] of rows){
   const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');
   term.textContent=label;detail.textContent=value;row.append(term,detail);holder.append(row);
  } // one labelled statistic per line
 } // renderMechStats
 function renderComparison(before,after){
  const table=$('campaignPartComparisonRows');table.replaceChildren();
  const current=new Map(before),projected=new Map(after);
  const always=new Set(['Armor','Loaded weight','Weight capacity','Capacity used','MP','Movement penalty','Reserve storage']);
  for(const label of new Set([...current.keys(),...projected.keys()])){
   const a=current.get(label)??'Not equipped',b=projected.get(label)??'Not equipped';
   if(a===b&&!always.has(label))continue;
   const row=document.createElement('tr'),header=document.createElement('th');
   header.scope='row';header.textContent=label;row.append(header);
   for(const value of [a,b]){
    const cell=document.createElement('td');cell.textContent=value;row.append(cell);
   } // current and post-installation values
   table.append(row);
  } // essential build limits and all affected statistics
 } // renderComparison
 function renderShop(){
  if(!state)return;
  const id=$('campaignMech').value,mech=state.mechs[id],cost=C.repairQuote(mech);
  $('campaignMechSummary').textContent=pilotName(id)+': '+(mech.hp===0?'Recovery required.':cost?'Damaged; refitting preserves existing damage.':'Operational.');
  renderMechStats(mechRows(id,mech));
  lines($('campaignEquipment'),mech.loadout.items.map(item=>partById(item.definitionId).name+' ('+item.slots.map(slot=>slotNames[slot]).join(', ')+')'));
  $('campaignRepair').textContent='Repair / recover '+pilotName(id)+' — '+number(cost);
  $('campaignRepair').disabled=!cost||(state.credits<cost&&!C.pilotIds.every(p=>state.mechs[p].hp===0));
  choices=C.shopChoices(state,id);
  selectOptions($('campaignSlot'),[['all','All slots'],...Object.entries(slotNames).map(([slot,label])=>{
   const installed=mech.loadout.items.find(item=>item.slots.includes(slot));
   return [slot,label+': '+(installed?partById(installed.definitionId).name:'Empty')];
  }) /* show current mounted item */]);
  renderShopChoices();
  const counts=new Map();
  for(const id of state.spares)counts.set(id,(counts.get(id)??0)+1);
  lines($('campaignSpares'),counts.size?[...counts].map(([id,n])=>partById(id).name+' × '+n):['No spare parts.']);
 } // renderShop
 function renderShopChoices(){
  const slot=$('campaignSlot').value,previous=$('campaignPart').value;
  const matching=choices.filter(part=>slot==='all'||partById(part.id).mounts[part.mount].includes(slot));
  selectOptions($('campaignPart'),matching.map(p=>[p.id+':'+p.mount,p.name+' — '+number(p.price)+(p.spare?', owned spare available':'')]),previous);
  $('campaignPart').disabled=!matching.length;
  renderPart();
 } // garage-style slot filter only; the model still validates all equipment changes
 function selectedPart(){return choices.find(p=>p.id+':'+p.mount===$('campaignPart').value);} // selection by durable ID
 function renderPart(){
  const part=selectedPart(),id=$('campaignMech').value;
  $('campaignPartSummary').textContent=part?(partById(part.id).description??part.name):'No compatible changes available.';
  $('campaignPartPreview').hidden=!part;
  let blocked=false;
  if(part){
   const preview=C.previewPart(state,id,part.id,part.mount);
   blocked=!!preview.blockedReason;
   $('campaignInstallNotice').textContent=preview.blockedReason??'Installation preserves accumulated armor damage. No repair is included.';
   $('campaignPartReplaces').textContent=preview.removed.length?'Replaces '+preview.removed.map(key=>partById(key).name).join(', ')+'. Replaced parts go to spare inventory.':'Fills an empty mount; no equipment removed.';
   renderComparison(mechRows(id,state.mechs[id]),mechRows(id,preview));
   lines($('campaignPartSpecs'),partText(partById(part.id)));
  } // exact engine-validated draft, never deduct credits or modify the saved mech during preview
  $('campaignBuyOnly').disabled=!part||state.credits<part.price;
  $('campaignBuy').disabled=!part||blocked||state.credits<part.price;
  $('campaignFitSpare').disabled=!part?.spare||blocked;
 } // renderPart
 function render(){
  $('campaignNew').hidden=!!state||!usable;
  $('campaignCreate').hidden=!!state||!usable;
  $('campaignCompany').hidden=!state||!usable;
  $('campaignInitial').hidden=!!state&&usable;
  moveSettings(state&&usable?$('campaignSettingsHost'):$('campaignInitialSettings')); // preferences remain available before company creation
  if(!state||!usable)return;
  $('campaignCompanyName').textContent=state.name;
  $('campaignBalance').textContent=number(state.credits);
  $('campaignTime').textContent=C.clockText(state.hour)+' — paused';
  $('campaignNextEvent').textContent='Next daily upkeep and pilot payroll in '+C.nextPayroll(state)+' hours: '+number(C.dailyCosts.reduce((n,r)=>n+r[1],0))+'.';
  $('campaignPending').hidden=!state.active;
  $('campaignOperations').hidden=!!state.active;
  $('campaignGarageContent').hidden=!!state.active;
  $('campaignGarageLocked').hidden=!state.active;
  $('campaignClockControls').hidden=!!state.active;
  $('campaignClockLocked').hidden=!state.active;
  if(state.active){
   const mission=C.contractById(state,state.active.id);
   $('campaignPendingText').textContent=C.contractTitle(mission)+'. Assigned: '+state.active.pilots.map(pilotName).join(', ')+'. This prototype saves the accepted contract, not individual combat turns. Resume restarts this deployment from its saved starting conditions.';
  }else{
   for(const id of C.pilotIds){
    const input=$('campaign-'+id),mech=state.mechs[id];
    input.disabled=mech.hp===0;
    if(input.disabled)input.checked=false;
    $('campaign-'+id+'-label').textContent=pilotName(id)+', '+mech.hp+' armor'+(mech.hp===0?' — recovery required':'');
   } // explicit deployable condition
   renderMissions();
   renderShop();
  } // between missions
  renderReport();
  lines($('campaignLedger'),state.ledger.slice(-20).reverse().map(r=>C.clockText(r.hour)+': '+r.label+' '+signed(r.amount)));
 } // render
 function act(operation,message,cues=[]){
  try{
   const focus=document.activeElement;save(operation(state),cues);render();
   status(message+' Balance '+number(state.credits)+'. '+C.clockText(state.hour)+'.');
   if(focus?.disabled&&!section.hidden)$('campaignStatus').focus();
   return true;
  }
  catch(error){status(error.message);return false;} // never silently fail or overwrite
 } // act
 function open({debrief=false}={}){
  $('setup').hidden=true;$('garage').hidden=true;section.hidden=false;
  moveSettings($('campaignSettingsHost'));
  try{
   const loaded=C.readCampaign(storage);
   state=loaded.state;raw=loaded.raw;usable=true;status('Campaign saved on this device. Only use one campaign tab at a time.');
  }catch(error){state=null;usable=false;status('Campaign could not be opened: '+error.message+'. Existing save has not been changed.');} // no destructive reset
  selectMissionTab($('missionTabMain'));
  selectGarageTab($('campaignMaintenanceTab'));
  selectCompanyTab($('campaignClockTab'));
  selectPrimaryTab($(debrief&&state?.lastReport&&!state.active?'campaignReportsTab':'campaignMissionsTab'));
  $('campaignPageViewport').scrollTop=0;
  render();
  (debrief&&state?.lastReport&&!state.active?$('campaignDebriefHeading'):$('campaignHeading')).focus();
 } // open
 $('openCampaign').onclick=()=>open();
 $('campaignBack').hidden=!developerMode;
 $('campaignBack').onclick=()=>{if(!developerMode)return;section.hidden=true;restoreSettings();returnToSetup();$('openCampaign').focus();}; // return to independent sandbox
 $('campaignNew').onsubmit=event=>{
  event.preventDefault();
  if(!usable||state)return;
  if(act(()=>C.newCampaign($('campaignName').value),'Company created. Campaign saved.'))$('campaignCompanyName').focus();
 }; // create one local campaign
 for(const id of C.pilotIds)$('campaign-'+id).onchange=updateMissionActions; // selection
 $('campaignHour').onclick=()=>act(s=>C.advanceClock(s,1),'Advanced one hour. Campaign saved.');
 $('campaignDay').onclick=()=>act(s=>C.advanceClock(s,24),'Advanced one day; daily expenses recorded. Campaign saved.');
 $('campaignEvent').onclick=()=>act(s=>C.advanceClock(s,C.nextPayroll(s)),'Advanced to payroll; daily expenses recorded. Campaign saved.');
 $('campaignMech').onchange=renderShop;
 $('campaignSlot').onchange=renderShopChoices;
 $('campaignPart').onchange=renderPart;
 $('campaignRepair').onclick=()=>act(s=>C.repairMech(s,$('campaignMech').value),'Mech repaired. Campaign saved.',['repair']);
 $('campaignBuyOnly').onclick=()=>{const p=selectedPart();if(p)act(s=>C.purchasePart(s,p.id),'Purchased and added to spare inventory. Campaign saved.');}; // purchase only, cash cue but no installation cue
 $('campaignBuy').onclick=()=>{const p=selectedPart();if(p)act(s=>C.equipPart(s,$('campaignMech').value,p.id,p.mount),'Purchased and installed. Campaign saved.',['install']);}; // purchase
 $('campaignFitSpare').onclick=()=>{const p=selectedPart();if(p)act(s=>C.equipPart(s,$('campaignMech').value,p.id,p.mount,true),'Owned part installed. Campaign saved.',['install']);}; // use stock
 function deploy(){
  try{
   const game=C.createBattle(state);
   // Check that this tab still owns the saved deployment before starting.
   if(storage.getItem(C.campaignKey)!==raw)throw Error('Campaign changed in another tab. Reload before deployment.');
   launch(game);
  }catch(error){status(error.message);} // accepted contract remains available on launch failure
 } // deploy
 $('campaignResume').onclick=deploy;
 $('campaignAbandon').onclick=()=>{
  if(confirm('Abandon this accepted contract? No payment; operational time will pass.')&&act(s=>C.settleContract(s,C.battleResult(s,C.createBattle(s),true)),'Contract abandoned. Campaign saved.')){
   selectPrimaryTab($('campaignReportsTab'));$('campaignPageViewport').scrollTop=0;$('campaignDebriefHeading').focus();
  } // expose settlement and restore focus outside the retired deployment
 }; // abandon an interrupted deployment from its saved starting state
 function finish(game,abandon=false){
  if(!state?.active)return true; // already settled during this battle
  try{
   save(C.settleContract(state,C.battleResult(state,game,abandon)));
   $('campaignBattleStatus').textContent='Campaign result saved. Return to command center to review the debrief.';
   return true;
  }catch(error){
   $('campaignBattleStatus').textContent='Campaign result not saved: '+error.message+'. Retry returning to command center; do not reload.';
   return false;
  } // never leave a battle on failed settlement
 } // finish
 return {open,finish}; // browser integration only
} // initCampaign
