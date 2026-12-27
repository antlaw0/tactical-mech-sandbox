import {parseDeveloperCommand,commitDeveloperEdit,undoDeveloperEdit,createDeveloperHistory} from './developer-console.js?v=392';
// Accessible command center. All mutations persist before updating the screen.
import * as C from './campaign.js?v=392';
import {partById,slotNames} from './equipment.js?v=330';
import {scenarioById} from './scenarios.js?v=382';
import {inspectLoadout,loadoutStatRows,partText} from './loadout-stats.js?v=383';

import {initResearch} from './research-ui.js?v=392';
import * as R from './research.js?v=3813';
import * as M from './manufacturing.js?v=3813';
import {initFacilities} from './facilities-ui.js?v=392';
import * as B from './facilities.js?v=3813';
import {initFinance} from './finance-ui.js?v=392';
import {missionProjection} from './finance.js?v=3813';
import {campaignAnnouncements,campaignErrorAnnouncement} from './computer-events.js?v=392';
const number=n=>n.toLocaleString('en-US')+' CR';
const signed=n=>(n>0?'+':'')+number(n);
import {skills,grade,strongest,pilotName,compensation,modifier,effectiveEvasion,accuracyBonus,reactionBonus,supportAmount,ewRange} from './personnel.js?v=3812';
export function campaignCues(previous,next,extra=[]){
 const exchanged=next.ledger.slice(previous?.ledger.length??0).some(row=>row.amount!==0);
 return [...(exchanged?['cash-register']:[]),...extra];
} // one cash cue per committed transaction batch, even if its net is zero
export function initCampaign($,{storage,launch,returnToSetup,developerMode=false,playCues=()=>{},announceComputer=()=>{}} /* injected effects adapter */){
 let state=null,raw=null,usable=false,choices=[],openedOnce=false;
 const section=$('campaign');
 const status=message=>{$('campaignStatus').textContent=message;}; // one live status for strategic actions
 function save(next,extra=[]){
  const previous=state,cues=campaignCues(previous,next,extra);
  const saved=C.writeCampaign(storage,next,raw);
  state=next;raw=saved;
  if(cues.length)playCues(cues);
  try{announceComputer(campaignAnnouncements(previous,next));}catch{/* optional presentation must never invalidate a saved transaction */} // committed announcements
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
  $('campaignDebriefSummary').textContent=(report.title??report.id)+'. '+report.outcome.toUpperCase()+'. Net mission settlement: '+signed(report.net)+'. Scheduled upkeep and salaries during operation: '+number(report.upkeep)+'.'+(report.passiveIncome?' Passive facility income during operation: '+number(report.passiveIncome)+'.':'');
  $('campaignDebriefObjective').textContent=(report.objective??'')+(report.researchCompleted?.length?' Research completed during operation: '+report.researchCompleted.map(id=>R.projectById(id).name+'. '+R.projectById(id).benefit).join(' '):'')+(report.manufactured?.length?' Manufacturing during operation: '+report.manufactured.map(d=>M.productionDeliveryText(state,d)).join('; ')+'.':'');
  lines($('campaignDebriefRows'),report.rows.map(r=>r.label+': '+signed(r.amount)));
  lines($('campaignDamage'),report.condition.map(m=>(m.label??C.mechName(state,m.id))+': '+m.hp+' of '+m.max+' armor. '+(m.repairCost?'Repair or recovery estimate '+number(m.repairCost)+' (not yet charged).':'No repair required.')));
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
 const renderFinance=initFinance($);
 const selectPersonnelTab=initTabs('campaignPersonnelTabs');
 const selectResearchTab=initTabs('researchTabs');
 const renderResearch=initResearch($,{act,selectOptions,statList,lines,openRename});
 const renderFacilities=initFacilities($,{act,selectOptions,statList});
 const settingsIds=['accessibilitySettings','commandHelp','audioSettings'];
 function moveSettings(host){
  for(const id of settingsIds)host.append($(id));
 } // reuse the existing settings controls and event bindings
 function restoreSettings(){
  $('setup').before(...settingsIds.map($));
 } // restore sandbox settings to their normal location
 let selectedHullIds=null;
 function selectedPilots(){
  return [...$('campaignSquad').querySelectorAll('input:checked:not(:disabled)')].map(input=>input.value);
 } // selected assigned hulls
 function renderSquad(){
  const allowed=C.deployable(state);
  if(selectedHullIds===null)selectedHullIds=new Set(allowed.slice(0,5));
  selectedHullIds=new Set([...selectedHullIds].filter(id=>allowed.includes(id)));
  const holder=$('campaignSquad');holder.replaceChildren();
  for(const [id,mech] of Object.entries(state.mechs)){
   const pilot=C.assignedPilot(state,id),input=document.createElement('input'),label=document.createElement('label'),span=document.createElement('span');
   input.type='checkbox';input.id='campaign-'+id;input.value=id;input.disabled=!allowed.includes(id);input.checked=selectedHullIds.has(id);
   span.id=input.id+'-label';span.textContent=(pilot?pilot.callsign+' — ':'')+C.mechName(state,id)+', '+mech.hp+' armor'+(C.deploymentIssue(mech)?' — cannot deploy: '+C.deploymentIssue(mech):!pilot?' — unassigned':'');
   input.onchange=()=>{
    selectedHullIds=new Set(selectedPilots());updateMissionActions();
   }; // remember explicit selections
   label.append(input,span);holder.append(label);
  } // deployability exposed in text
 } // renderSquad
 function updateMissionActions(){
  const count=selectedPilots().length;
  for(const button of section.querySelectorAll('[data-accept-mission]')){
   const mission=C.contractById(state,button.dataset.acceptMission);
   button.disabled=count===0||count>C.missionCap(mission)||button.dataset.status!=='Available';
  } // enforce each contract cap
  $('campaignSquadHint').textContent=count>5?'Select at most five operational assigned mechs.':count===0?'No operational assigned mechs selected. Assign a pilot, repair a hull or restore its equipment.':count+' operational mech'+(count===1?'':'s')+' selected. Select up to five; accepting deploys immediately.';
 } // keep row actions in sync
 function payrollWarning(c){
  const projection=missionProjection(state.minute,c);
  if(projection.remainingMinutes===0)return 'Payroll due on return';
  if(projection.payrollDue)return 'Payroll due during mission';
  return C.durationText(projection.remainingMinutes)+' before payroll';
 } // recompute against the current strategic clock
 function showMissionDetails(c,invoker){
  const map=scenarioById(c.map),title=C.contractTitle(c);
  missionInvoker=invoker;
  $('campaignMissionTitle').textContent=title;
  $('campaignMissionFlavor').textContent=c.briefing??c.sponsor+' is contracting an armed clearance operation at '+map.name+'. Your company has been called in to neutralize the hostile mech force and secure the area.';
  lines($('campaignMissionParameters'),[
   'Primary objective: '+C.objectiveDescription(c),
   'Status: '+C.missionStatus(state,c),
   'Maximum deployment: '+C.missionCap(c)+' mechs.',
   ...(C.recommendedSquad(c)?['Recommended deployment: '+C.recommendedSquad(c)+'.']:[]),
   ...(c.opposition?['Opposition: '+c.opposition]:[]),
   ...(c.objects?c.objects.map(o=>o.name+': '+String.fromCharCode(65+o.y)+(o.x+1)+', '+o.hp+' armor.'):[]),
   'Sponsor: '+c.sponsor,
   'Battlefield: '+map.name+', '+map.width+' columns by '+map.height+' rows.',
   'Operational duration: '+c.hours+' strategic hours. Estimated return: '+C.clockText(missionProjection(state.minute,c).returnMinute)+'.',
   'Visibility: '+(map.fog?'Fog of war; locate contacts using sensors and visual reconnaissance.':'Full battlefield visibility once deployed.')
  ]);
  $('campaignMissionIntel').textContent='Estimated force: '+c.enemies.length+' hostile mech'+(c.enemies.length===1?'':'s')+'. Exact types, equipment and positions have not been disclosed in the briefing.';
  lines($('campaignMissionRewards'),[
   'Victory payment: '+number(c.reward)+'.',
   'Gross victory reward per strategic hour: '+number(Math.round(missionProjection(state.minute,c).grossPerHour))+'/hour (before bonuses and expenses).',
   'Defeat, draw or abandonment: no contract payment.',
   'Ammunition consumption is deducted at settlement: '+Object.entries(C.ammoPrices).map(([type,price])=>type+' '+number(price)+' per round').join('; ')+'. Energy weapons have no per-shot charge.',
   'Payroll deadline if deployed now: '+payrollWarning(c)+'. Scheduled payroll and upkeep '+number(C.payroll(state))+'; due charges apply even without a victory.',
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
  const boardKey=JSON.stringify([state.board,state.completedMissions??[],state.debugMissionStates??{}]);
  if(renderedBoard!==boardKey){
   for(const id of ['missionRowsMain','missionRowsSpecial','missionRowsJobs'])$(id).replaceChildren();
   for(const c of C.allContracts(state)){
    const rows=$(c.category==='main'?'missionRowsMain':c.category==='special'?'missionRowsSpecial':'missionRowsJobs');
    const status=C.missionStatus(state,c);
    const row=document.createElement('tr'),title=C.contractTitle(c);
    const name=document.createElement('th');name.scope='row';name.textContent=title+(c.category?' — '+status:'')+(C.recommendedSquad(c)?' — recommended '+C.recommendedSquad(c):'');row.append(name);
    for(const value of [c.sponsor,number(c.reward),c.hours+' h',Math.round(missionProjection(state.minute,c).grossPerHour).toLocaleString('en-US')]){
     const cell=document.createElement('td');cell.textContent=value;row.append(cell);
    } // public columns
    const deadline=document.createElement('td');deadline.dataset.payrollMission=c.id;row.append(deadline); // clock-dependent cell updated below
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
   for(const id of ['missionRowsMain','missionRowsSpecial','missionRowsJobs']){
    const rows=$(id);
    if(!rows.children.length){
     const row=document.createElement('tr'),cell=document.createElement('td');
     cell.colSpan=7;cell.textContent='No missions on this board.';row.append(cell);rows.append(row);
    } // explicit empty board after developer hide
   } // mission categories
   renderedBoard=boardKey;
  } // preserve controls and focus across unrelated campaign updates
  $('campaignMissionFinanceHint').textContent='Next payroll: '+number(C.payroll(state))+ ' in '+C.durationText(C.nextPayrollMinutes(state))+'. Gross CR/hour assumes victory, excluding costs and bonuses.';
  for(const cell of section.querySelectorAll('[data-payroll-mission]')){
   const mission=C.contractById(state,cell.dataset.payrollMission);cell.textContent=payrollWarning(mission);
  } // update deadlines without recreating mission buttons or losing focus
  updateMissionActions();
 } // renderMissions
 function mechRows(id,mech){
  const stats=inspectLoadout(id,mech.loadout);
  const rows=loadoutStatRows(stats,mech.hp+' of '+stats.armor);
  if(mech.hp===0&&stats.valid)rows.find(([label])=>label==='Loadout')[1]='Valid equipment; zero armor prevents deployment.';
  const pilot=C.assignedPilot(state,id);
  if(pilot){
   const r=pilot.ratings;
   rows.push(['Assigned pilot',pilotName(pilot)],['Effective passive evasion',Math.round(effectiveEvasion(stats.evasion,r)*100)+' percentage points'],['Overwatch pilot accuracy modifier',points(reactionBonus(r))]);
   for(const weapon of stats.weapons)rows.push([weapon.name+' pilot accuracy modifier',points(accuracyBonus(r,weapon))]);
   for(const ability of stats.abilities){
    if(['repair','recharge'].includes(ability.effect))rows.push([ability.name+' effective amount',String(supportAmount(ability.amount,r))]);
    if(ability.effect==='jam')rows.push([ability.name+' effective range',String(ewRange(ability.range,r))+' squares']);
   } // skill effects for this loadout
  } // display equipment values separately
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
  const id=$('campaignMech').value,mech=state.mechs[id],cost=C.repairQuote(mech,state),issue=C.deploymentIssue(mech);
  $('campaignRenameMech').setAttribute('aria-label','Rename mech: '+C.mechName(state,id));
  $('campaignMechSummary').textContent=C.mechName(state,id)+': '+(issue?'Cannot deploy: '+issue+'.':cost?'Damaged; refitting preserves existing damage.':'Operational.');
  renderMechStats(mechRows(id,mech));
  lines($('campaignEquipment'),mech.loadout.items.map(item=>partById(item.definitionId).name+' ('+item.slots.map(slot=>slotNames[slot]).join(', ')+')'));
  $('campaignRepair').textContent='Repair / recover '+C.mechName(state,id)+' — '+number(cost);
  $('campaignRepair').disabled=!cost||(state.credits<cost&&!Object.values(state.mechs).every(m=>m.hp===0));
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
  renderRemoval();
  renderPart();
 } // garage-style slot filter only; the model still validates all equipment changes
 function renderRemoval(){
  const button=$('campaignRemovePart'),notice=$('campaignRemovalNotice'),id=$('campaignMech').value,slot=$('campaignSlot').value;
  const item=state.mechs[id].loadout.items.find(item=>item.slots.includes(slot));
  button.disabled=true;
  button.textContent='Remove part';
  if(!item){
   notice.textContent=slot==='all'?'Select an occupied equipment slot to remove its part without purchasing a replacement.':slotNames[slot]+' is empty.';
   return;
  } // no installed instance at this slot
  const preview=C.previewRemoval(state,id,slot),name=partById(item.definitionId).name,issue=C.deploymentIssue(preview);
  button.textContent='Remove part: '+name;
  button.disabled=!!preview.blockedReason;
  notice.textContent=preview.blockedReason??('Returns '+name+' to spare inventory; empties '+item.slots.map(s=>slotNames[s]).join(' and ')+'. No charge. '+(issue?'Cannot deploy after removal: '+issue+'.':'Mech equipment remains deployable.'));
 } // clear consequence before activation, including both mounts of a two-slot part
 function selectedPart(){return choices.find(p=>p.id+':'+p.mount===$('campaignPart').value);} // selection by durable ID
 function renderPart(){
  const part=selectedPart(),id=$('campaignMech').value;
  $('campaignPartSummary').textContent=part?(partById(part.id).description??part.name):'No compatible changes available.';
  $('campaignPartPreview').hidden=!part;
  let blocked=false;
  if(part){
   const preview=C.previewPart(state,id,part.id,part.mount);
   blocked=!!preview.blockedReason;
   $('campaignInstallNotice').textContent=preview.blockedReason??('Installation preserves accumulated armor damage. No repair is included.'+(C.deploymentIssue(preview)?' Cannot deploy after installation: '+C.deploymentIssue(preview)+'.':''));
   $('campaignPartReplaces').textContent=preview.removed.length?'Replaces '+preview.removed.map(key=>partById(key).name).join(', ')+'. Replaced parts go to spare inventory.':'Fills an empty mount; no equipment removed.';
   renderComparison(mechRows(id,state.mechs[id]),mechRows(id,preview));
   lines($('campaignPartSpecs'),partText(partById(part.id)));
  } // exact engine-validated draft, never deduct credits or modify the saved mech during preview
  $('campaignBuyOnly').disabled=!part||state.credits<part.price;
  $('campaignBuy').disabled=!part||blocked||state.credits<part.price;
  $('campaignFitSpare').disabled=!part?.spare||blocked;
 } // renderPart
 const points=n=>(n>=0?'+':'')+Number((n*100).toFixed(2))+' percentage points';
 const pilotDialog=$('campaignPilotDialog');
 let pilotInvoker=null;
 function statList(holder,rows){
  holder.replaceChildren();
  for(const [key,value] of rows){
   const div=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=key;dd.textContent=value;div.append(dt,dd);holder.append(div);
  } // accessible definition list
 } // statList
 function pilotSkillText(p,key){
  const n=p.ratings[key],effect=['ballistics','energy','ordnance','melee'].includes(key)?points(modifier(n,.15)):key==='piloting'?points(modifier(n,.05)):key==='awareness'?points(modifier(n,.10)):key==='technical'?Number((modifier(n,.20)*100).toFixed(2))+' percent relative restoration':key==='ew'?(ewRange(8,p.ratings)-8)+' squares active scan/jam range':'Reserved; no effect';
  return n+' ('+grade(n)+'); '+effect;
 } // exact effect details
 function showPilot(p,offer,invoker){
  pilotInvoker=invoker;
  $('campaignPilotHeading').textContent=pilotName(p);
  $('campaignPilotDetails').textContent=p.background+'. Voice profile: '+p.voice+'. '+(offer?'Candidate.':p.mechId?'Assigned to '+C.mechName(state,p.mechId):'Reserve.');
  statList($('campaignPilotSkills'),skills.map(([id,label])=>[label,pilotSkillText(p,id)]));
  $('campaignPilotFinance').textContent=offer?compensation(p.ratings).tier+'; hire '+number(p.fee)+', daily salary '+number(p.salary)+'. Projected total daily expenses '+number(C.payroll(state)+p.salary)+'. '+(state.credits<p.fee?'Insufficient credits.':''):'Daily salary '+number(p.salary)+'. Missions '+p.missions+', victories '+p.victories+'. Dismissing retains the mech and stops future wages.';
  const action=$('campaignPilotAction');action.textContent=offer?'Hire '+p.callsign:'Dismiss '+p.callsign;action.disabled=offer&&state.credits<p.fee;
  action.onclick=()=>{
   if(!offer&&!confirm('Dismiss '+pilotName(p)+'? This cannot be undone.'))return;
   if(act(s=>offer?C.hirePilot(s,p.id):C.dismissPilot(s,p.id),offer?'Pilot hired into reserve.':'Pilot dismissed.')){
    pilotDialog.close();$('campaignStatus').focus();
   } // one successful committed transaction
  }; // modal action
  pilotDialog.showModal();$('campaignPilotHeading').focus();
 } // showPilot
 $('campaignPilotClose').onclick=()=>pilotDialog.close();
 pilotDialog.addEventListener('close',()=>{
  const previous=pilotInvoker;pilotInvoker=null;
  if(previous?.isConnected&&!section.hidden)previous.focus();
  else if(!section.hidden)$('campaignStatus').focus();
 }); // focus restore, removed offers use status
 pilotDialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const targets=[$('campaignPilotAction'),$('campaignPilotClose')].filter(b=>!b.disabled);
  const i=targets.indexOf(document.activeElement);
  event.preventDefault();targets[(i<0?(event.shiftKey?targets.length-1:0):(i+(event.shiftKey?-1:1)+targets.length)%targets.length)].focus();
 }); // trap native modal sequential focus
 function peopleRows(holder,people,offer){
  holder.replaceChildren();
  if(!people.length){
   const row=document.createElement('tr'),cell=document.createElement('td');cell.colSpan=6;cell.textContent=offer?'No candidates available until refresh.':'No employed pilots. Hire from Recruitment.';row.append(cell);holder.append(row);return;
  } // empty state
  for(const p of people){
   const [key,label]=strongest(p.ratings),row=document.createElement('tr'),th=document.createElement('th');
   th.scope='row';th.textContent=pilotName(p);row.append(th);
   const strongestText=label+' '+p.ratings[key]+' ('+grade(p.ratings[key])+')';
   for(const value of offer?[p.background,strongestText,number(p.fee),number(p.salary)]:[p.mechId?C.mechName(state,p.mechId):'Reserve',strongestText,number(p.salary),p.missions+' / '+p.victories]){
    const td=document.createElement('td');td.textContent=value;row.append(td);
   } // compare offers and roster
   const td=document.createElement('td'),button=document.createElement('button');
   button.type='button';button.textContent=offer?'Details / hire':'Details / dismiss';button.setAttribute('aria-label',button.textContent+': '+p.callsign);button.setAttribute('aria-haspopup','dialog');
   button.onclick=()=>showPilot(p,offer,button);td.append(button);
   if(!offer){
    const rename=document.createElement('button');
    rename.type='button';rename.id='campaignRenamePilot-'+p.id;rename.textContent='Rename callsign';
    rename.setAttribute('aria-label','Rename callsign: '+p.callsign);rename.setAttribute('aria-haspopup','dialog');
    rename.onclick=()=>openRename('pilot',p.id,rename.id);td.append(rename);
   } // employed pilots only, including reserves
   row.append(td);holder.append(row);
  } // native table rows
 } // peopleRows
 function renderAssignments(reset=false){
  const id=$('campaignAssignPilot').value,p=state.pilots[id],select=$('campaignAssignMech');
  if(!p){selectOptions(select,[['','Reserve']]);select.disabled=true;$('campaignAssignButton').disabled=true;$('campaignAssignmentSummary').textContent='Hire a pilot before assigning a mech.';return;} // no pilot
  select.disabled=false;
  if(reset)selectOptions(select,[['','Reserve'],...Object.keys(state.mechs).filter(id=>(!C.deploymentIssue(state.mechs[id])||id===p.mechId)).map(id=>[id,C.mechName(state,id)+(C.assignedPilot(state,id)?' — '+C.assignedPilot(state,id).callsign:' — unassigned')])],p.mechId??'');
  const other=C.assignedPilot(state,select.value);
  $('campaignAssignmentSummary').textContent=p.callsign+': '+(p.mechId?C.mechName(state,p.mechId):'Reserve')+' → '+(select.value?C.mechName(state,select.value):'Reserve')+(other&&other.id!==id?'. '+other.callsign+' will move to reserve.':'.');
  $('campaignAssignButton').disabled=(p.mechId??'')===select.value;
 } // renderAssignments
 function renderPersonnel(){
  const roster=Object.values(state.pilots);
  $('campaignPayroll').textContent='Pilot wages '+number(Object.values(state.pilots).reduce((n,p)=>n+p.salary,0))+' per day; total company payroll and upkeep '+number(C.payroll(state))+'. Next payroll in '+C.durationText(C.nextPayrollMinutes(state))+'.';
  $('campaignRecruitmentTime').textContent=state.recruitment.candidates.length+' candidates. Next refresh in ' +C.durationText(state.recruitment.nextRefreshMinute-state.minute)+' ('+C.clockText(state.recruitment.nextRefreshMinute)+').';
  peopleRows($('campaignRosterRows'),roster,false);peopleRows($('campaignRecruitRows'),state.recruitment.candidates,true);
  selectOptions($('campaignAssignPilot'),roster.map(p=>[p.id,pilotName(p)]));
  renderAssignments(true);
  lines($('campaignHullAssignments'),Object.entries(state.mechs).map(([id,m])=>C.mechName(state,id)+': '+(C.deploymentIssue(m)?'Cannot deploy: '+C.deploymentIssue(m):m.hp+' armor')+', '+(C.assignedPilot(state,id)?.callsign??'unassigned')));
 } // renderPersonnel
 $('campaignAssignPilot').onchange=()=>renderAssignments(true);
 $('campaignAssignMech').onchange=()=>renderAssignments();
 $('campaignAssignButton').onclick=()=>{
  const id=$('campaignAssignPilot').value,mechId=$('campaignAssignMech').value||null,other=C.assignedPilot(state,mechId),replace=!!other&&other.id!==id;
  if(replace&&!confirm('Move '+other.callsign+' to reserve and assign this pilot?'))return;
  act(s=>C.assignPilot(s,id,mechId,replace),'Assignment updated.');
 }; // explicit displacement
 const offers=C.mechOffers();
 function renderProcurement(){
  selectOptions($('campaignMechOffer'),offers.map(o=>[o.id,o.name+' — '+number(o.price)]));
  const offer=offers.find(o=>o.id===$('campaignMechOffer').value);
  if(!offer)return;
  $('campaignOfferCost').textContent='Purchase price '+number(offer.price)+'. '+(state.credits<offer.price?'Insufficient credits.':'Available to purchase.');
  $('campaignOfferPurpose').textContent=offer.purpose;
  statList($('campaignOfferStats'),loadoutStatRows(inspectLoadout(offer.id,offer.loadout)));
  lines($('campaignOfferEquipment'),offer.loadout.items.map(item=>partById(item.definitionId).name+' ('+item.slots.map(slot=>slotNames[slot]).join(', ')+')'));
  $('campaignPurchaseMech').disabled=state.credits<offer.price;
 } // complete equipment package quote
 $('campaignMechOffer').onchange=renderProcurement;
 $('campaignPurchaseMech').onclick=()=>{
  const offer=offers.find(o=>o.id===$('campaignMechOffer').value);
  if(offer&&confirm('Purchase '+offer.name+' for '+number(offer.price)+'?'))act(s=>C.purchaseMech(s,offer.id),'Mech purchased. Assign a pilot in Personnel.');
 }; // confirmed complete purchase
 function render(){
  $('campaignNew').hidden=!!state||!usable;
  $('campaignCreate').hidden=!!state||!usable;
  $('campaignCompany').hidden=!state||!usable;
  $('campaignInitial').hidden=!!state&&usable;
  moveSettings(state&&usable?$('campaignSettingsHost'):$('campaignInitialSettings')); // preferences remain available before company creation
  if(!state||!usable)return;
  $('campaignCompanyName').textContent=state.name;
  $('campaignBalance').textContent=number(state.credits);
  $('campaignTime').textContent=C.clockText(state.minute)+' — paused';
  $('campaignNextEvent').textContent='Next daily upkeep and personnel payroll in '+C.durationText(C.nextPayrollMinutes(state))+': '+number(C.payroll(state))+'. Projected facility income: '+number(C.nextPassiveIncome(state))+'.';
  $('campaignPending').hidden=!state.active;
  $('campaignOperations').hidden=!!state.active;
  $('campaignGarageContent').hidden=!!state.active;
  $('campaignGarageLocked').hidden=!state.active;
  $('campaignClockControls').hidden=!!state.active;
  $('campaignClockLocked').hidden=!state.active;
  $('campaignScheduledEvent').textContent='Advance '+C.durationText(C.nextEventMinutes(state))+' to next scheduled event';
  $('campaignPersonnelLocked').hidden=!state.active;
  $('campaignPersonnelContent').hidden=!!state.active;
  if(state.active){
   const mission=C.contractById(state,state.active.id);
   $('campaignPendingText').textContent=C.contractTitle(mission)+'. Assigned: '+state.active.pairs.map(p=>p.callsign+' — '+C.mechName(state,p.mechId)).join(', ')+'. This prototype saves the accepted contract, not individual combat turns. Resume restarts this deployment from its saved starting conditions.';
  }else{
   renderSquad();
   selectOptions($('campaignMech'),Object.keys(state.mechs).map(id=>[id,C.mechName(state,id)]));
   renderPersonnel();
   renderProcurement();
   renderMissions();
   renderShop();
  } // between missions
  renderReport();
  renderFinance(state);
  renderResearch(state);
  renderFacilities(state);
 } // render
 function developmentAnnouncement(previous,next){
  const done=R.completedBetween(previous,next),deliveries=M.producedBetween(previous,next);
  const built=B.completedBetween(previous,next);
  return (built.length?' Construction completed: '+built.map(f=>f.name).join(', ')+'.':'')+(done.length?' Research completed: '+done.map(p=>p.name+'. '+p.benefit).join(' '):'')+(deliveries.length?' Manufacturing: '+deliveries.map(d=>M.productionDeliveryText(next,d)).join('; ')+'.':'');
 } // announce research and new deliveries once per committed transition
 function act(operation,message,cues=[],returnFocus=null){
  try{
   const focus=document.activeElement,previous=state;save(operation(state),cues);render();
   if(returnFocus&&!section.hidden)returnFocus.focus();
   status(message+developmentAnnouncement(previous,state)+' Balance '+number(state.credits)+'. '+C.clockText(state.minute)+'.');
   if(!returnFocus&&(focus?.disabled||!focus?.isConnected)&&!section.hidden)$('campaignStatus').focus();
   return true;
  }
  catch(error){status(error.message);const id=campaignErrorAnnouncement(error.message);if(id)announceComputer([id]);return false;} // rejected operation, retain specific text
 } // act
 // Shared native rename dialog; identify the owner by stable ID, not by the mutable display name.
 const renameDialog=$('campaignRenameDialog'),renameInput=$('campaignRenameInput'),renameError=$('campaignRenameError');
 let renameTarget=null,renameResult='';
 function openRename(kind,id,invokerId){
  const pilot=kind==='pilot',specialist=kind==='specialist',person=pilot||specialist,owner=pilot?state.pilots[id]:specialist?R.employedSpecialists(state).find(p=>p.id===id):state.mechs[id];
  if(state.active||!owner||renameDialog.open)return;
  renameTarget={kind,id,invokerId};renameResult='';
  $('campaignRenameHeading').textContent=person?'Rename callsign: '+(specialist?R.specialistName(owner):pilotName(owner)):'Rename mech: '+owner.name;
  $('campaignRenameLabel').textContent=person?'New callsign':'New mech name';
  $('campaignRenameHint').textContent=person?'1–40 characters. Start with a letter. Use letters, numbers, spaces, hyphens or apostrophes. Choose a distinct callsign.':'1–80 printable characters. Choose a distinct name for this owned hull.';
  renameInput.maxLength=person?40:80;renameInput.value=person?owner.callsign:owner.name;
  renameError.textContent='';renameInput.removeAttribute('aria-invalid');
  renameDialog.showModal();renameInput.focus();renameInput.select();
 } // openRename
 $('campaignRenameMech').onclick=()=>openRename('mech',$('campaignMech').value,'campaignRenameMech');
 $('campaignRenameCancel').onclick=()=>renameDialog.close();
 renameInput.addEventListener('input',()=>{
  renameError.textContent='';renameInput.removeAttribute('aria-invalid');
 }); // clear previous validation feedback while editing
 $('campaignRenameForm').onsubmit=event=>{
  event.preventDefault();
  if(!renameTarget)return;
  const {kind,id} /* target identity */=renameTarget,pilot=kind==='pilot';
  try{
   const next=pilot?C.renamePilot(state,id,renameInput.value):kind==='specialist'?C.renameSpecialist(state,id,renameInput.value):C.renameMech(state,id,renameInput.value);
   save(next);render();
   renameResult=(pilot?'Callsign changed to '+next.pilots[id].callsign:kind==='specialist'?'Callsign changed to '+next.research.specialists[id].callsign:'Mech renamed to '+C.mechName(next,id))+'. Campaign saved.';
   renameDialog.close();
  }catch(error){
   renameInput.setAttribute('aria-invalid','true');renameInput.focus();
   renameError.replaceChildren(document.createTextNode(error.message));
  } // invalid or stale save stays in the modal; nothing is committed on validation failure
 }; // submit rename
 renameDialog.addEventListener('close',()=>{
  const target=renameTarget,message=renameResult;
  renameTarget=null;renameResult='';
  if(section.hidden)return;
  const invoker=target&&$(target.invokerId);
  (invoker??$('campaignStatus')).focus(); // roster rows are rebuilt after save, find the new button by stable ID
  if(message)status(message);
 }); // shared cancellation/success focus return and one live success message
 renameDialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const targets=[renameInput,$('campaignRenameSave'),$('campaignRenameCancel')],i=targets.indexOf(document.activeElement);
  event.preventDefault();targets[(i<0?(event.shiftKey?targets.length-1:0):(i+(event.shiftKey?-1:1)+targets.length)%targets.length)].focus();
 }); // wrap modal keyboard focus; Escape uses native cancellation

 // Developer console lives within the strategic screen; no tactical or voice input path.
 const devDialog=$('campaignDeveloperDialog'),devInput=$('campaignDeveloperInput'),devOpen=$('campaignDeveloperOpen');
 devOpen.hidden=!developerMode;
 if(developerMode){
  let history=createDeveloperHistory(storage);const output=$('campaignDeveloperOutput'),live=$('campaignDeveloperAnnouncement');
  let invoker=null;
  function respond(command,message,announce=message){
   const line=document.createElement('div'),heading=document.createElement('p'),result=document.createElement('p');
   heading.className='developerCommandEcho';heading.textContent='Command: '+command;result.textContent=message;
   line.append(heading,result);output.append(line);
   while(output.children.length>60)output.firstElementChild.remove(); // bounded transcript
   output.scrollTop=output.scrollHeight;
   live.replaceChildren(document.createTextNode(announce)); // one polite spoken result, transcript remains navigable
  } // respond
  function openDeveloper(){
   history=createDeveloperHistory(storage); // reload only the active campaign history
   if(section.hidden||devDialog.open||document.querySelector('dialog[open]'))return;
   invoker=document.activeElement;devDialog.showModal();history.reset();devInput.focus();
  } // openDeveloper
  function syncDeveloperShortcut(){
   devOpen.setAttribute('aria-keyshortcuts',$('singleKeyShortcuts').checked?'`':'Control+`');
  } // reflect keyboard preference
  syncDeveloperShortcut();
  $('singleKeyShortcuts').addEventListener('change',syncDeveloperShortcut);
  devOpen.onclick=openDeveloper;
  $('campaignDeveloperClose').onclick=()=>devDialog.close();
  devDialog.addEventListener('close',()=>{
   if(section.hidden)return;
   if(invoker?.isConnected&&!invoker.disabled)invoker.focus();
   if(document.activeElement!==invoker||invoker===document.body)devOpen.focus();
   invoker=null;
  }); // focus returns to shortcut origin or explicit button
  document.addEventListener('keydown',event=>{
   if(section.hidden||event.repeat||event.key!=='`'||event.altKey||event.metaKey||event.shiftKey)return;
   if(devDialog.open){
    event.preventDefault();event.stopPropagation();devDialog.close();return;
   } // close from anywhere inside console
   const target=event.target;
   if(target?.closest?.('input,textarea,select,[contenteditable="true"]')||document.querySelector('dialog[open]'))return;
   if(!$('singleKeyShortcuts').checked&&!event.ctrlKey)return;
   event.preventDefault();event.stopPropagation();openDeveloper();
  },true); // only strategic, respect single-key preference and text entry
  devDialog.addEventListener('keydown',event=>{
   if(event.key!=='Tab')return;
   const items=[$('campaignDeveloperClose'),output,devInput,$('campaignDeveloperForm').querySelector('button')],i=items.indexOf(document.activeElement);
   event.preventDefault();items[i<0?(event.shiftKey?items.length-1:0):(i+(event.shiftKey?-1:1)+items.length)%items.length].focus();
  }); // explicit native modal focus containment
  devInput.addEventListener('keydown',event=>{
   if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return;
   event.preventDefault();devInput.value=history.navigate(event.key==='ArrowUp'?-1:1,devInput.value);
   devInput.setSelectionRange(devInput.value.length,devInput.value.length);
  }); // keyboard recall with draft restoration
  $('campaignDeveloperForm').onsubmit=event=>{
   event.preventDefault();const command=devInput.value.trim();
   if(!command)return;
   history.record(command);devInput.value='';
   try{
    const parsed=parseDeveloperCommand(usable?state:null,command,developerMode);
    if(parsed.kind==='clear'){output.replaceChildren();live.textContent='Console output cleared.';devInput.focus();return;} // display-only
    if(parsed.kind==='read'){respond(command,parsed.message,parsed.announce);devInput.focus();return;} // no save
    if(state?.active)throw Error('Complete or abandon the current deployment before developer changes.');
    if(parsed.confirm&&!confirm(parsed.confirm)){respond(command,'Cancelled. No campaign change.');devInput.focus();return;} // destructive confirmation
    const previous=state;
    const committed=parsed.kind==='undo'?undoDeveloperEdit(storage,state,raw,developerMode):commitDeveloperEdit(storage,state,raw,parsed.edit,developerMode);
    state=committed.state;raw=committed.raw; // persistence succeeded before UI update
    render();
    const message=(parsed.kind==='undo'?'Last developer change undone.':parsed.message)+developmentAnnouncement(previous,state)+' Balance '+number(state.credits)+'. Saved.';
    respond(command,message);
    const cues=campaignCues(previous,state);
    if(cues.length)playCues(cues);
   }catch(error){respond(command,'Error: '+error.message);} // errors never silently mutate state
   devInput.focus();
  }; // clear submitted line, maintain input focus, announce only result
 } // developer release gate
 function open({debrief=false,switching=false}={}){
  if(switching){selectedHullIds=null;choices=[];openedOnce=false;$('campaignDeveloperOutput').replaceChildren();$('campaignDeveloperInput').value='';} // reset campaign-local transient controls
  $('setup').hidden=true;$('garage').hidden=true;section.hidden=false;
  moveSettings($('campaignSettingsHost'));
  try{
   const loaded=C.readCampaign(storage);
   state=loaded.state;raw=loaded.raw;usable=true;status('Campaign saved on this device. Only use one campaign tab at a time.'+(loaded.migrationMessage??''));
  }catch(error){state=null;usable=false;status('Campaign could not be opened: '+error.message+'. Existing save has not been changed.');} // no destructive reset
  selectMissionTab($('missionTabMain'));
  selectGarageTab($('campaignMaintenanceTab'));
  selectCompanyTab($('campaignOverviewTab'));
  selectPersonnelTab($('campaignRosterTab'));
  selectResearchTab($('researchOverviewTab'));
  selectPrimaryTab($(debrief&&state?.lastReport&&!state.active?'campaignReportsTab':'campaignMissionsTab'));
  $('campaignPageViewport').scrollTop=0;
  render();
  (debrief&&state?.lastReport&&!state.active?$('campaignDebriefHeading'):$('campaignHeading')).focus();
  if(usable&&!openedOnce){openedOnce=true;announceComputer([state?22:21]);}
  else if(debrief&&state?.lastReport&&!state.active)announceComputer([18]); // never on ordinary render or tab navigation
 } // open
 $('openCampaign').onclick=()=>open();
 $('campaignBack').hidden=!developerMode;
 $('campaignBack').onclick=()=>{if(!developerMode)return;section.hidden=true;restoreSettings();returnToSetup();$('openCampaign').focus();}; // return to independent sandbox
 $('campaignNew').onsubmit=event=>{
  event.preventDefault();
  if(!usable||state)return;
  if(act(()=>C.newCampaign($('campaignName').value),'Company created. Campaign saved.'))$('campaignCompanyName').focus();
 }; // create one local campaign
 // Squad controls are generated from owned hulls.
 $('campaignQuarterHour').onclick=()=>act(s=>C.advanceMinutes(s,15),'Advanced 15 minutes. Campaign saved.');
 $('campaignSixHours').onclick=()=>act(s=>C.advanceClock(s,6),'Advanced six hours. Campaign saved.');
 $('campaignScheduledEvent').onclick=()=>{
  const minutes=C.nextEventMinutes(state);
  if(minutes===C.nextPayrollMinutes(state)&&!confirm('Advance '+C.durationText(minutes)+'? Payroll of '+number(C.payroll(state))+' is due at the next event.'))return;
  act(s=>C.advanceMinutes(s,minutes),'Advanced to next scheduled event. Campaign saved.');
 }; // warn if a generic event advance reaches payroll
 $('campaignHour').onclick=()=>act(s=>C.advanceClock(s,1),'Advanced one hour. Campaign saved.');
 $('campaignDay').onclick=()=>act(s=>C.advanceClock(s,24),'Advanced one day; daily expenses recorded. Campaign saved.');
 $('campaignEvent').onclick=()=>act(s=>C.advanceMinutes(s,C.nextPayrollMinutes(s)),'Advanced to payroll; daily expenses recorded. Campaign saved.');
 $('campaignMech').onchange=renderShop;
 $('campaignSlot').onchange=renderShopChoices;
 $('campaignPart').onchange=renderPart;
 $('campaignRemovePart').onclick=()=>{
  const id=$('campaignMech').value,slot=$('campaignSlot').value,item=state.mechs[id].loadout.items.find(item=>item.slots.includes(slot));
  if(!item)return;
  const preview=C.previewRemoval(state,id,slot),issue=C.deploymentIssue(preview);
  const message=partById(item.definitionId).name+' removed and returned to spare inventory. '+item.slots.map(s=>slotNames[s]).join(' and ')+' now empty. '+(issue?'Cannot deploy: '+issue+'. ':'')+'Campaign saved.';
  act(s=>C.removeInstalledPart(s,id,slot),message,[],$('campaignSlot'));
 }; // keep focus on the selected slot after the now-disabled removal button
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
   selectPrimaryTab($('campaignReportsTab'));$('campaignPageViewport').scrollTop=0;$('campaignDebriefHeading').focus();announceComputer([18]);
  } // expose settlement and restore focus outside the retired deployment
 }; // abandon an interrupted deployment from its saved starting state
 function finish(game,abandon=false){
  if(!state?.active)return true; // already settled during this battle
  try{
   const previous=state;save(C.settleContract(state,C.battleResult(state,game,abandon)));
   $('campaignBattleStatus').textContent='Campaign result saved.'+developmentAnnouncement(previous,state)+' Return to command center to review the debrief.';
   return true;
  }catch(error){
   $('campaignBattleStatus').textContent='Campaign result not saved: '+error.message+'. Retry returning to command center; do not reload.';
   return false;
  } // never leave a battle on failed settlement
 } // finish
 return {open,finish}; // browser integration only
} // initCampaign
