// Accessible command center. All mutations persist before updating the screen.
import * as C from './campaign.js?v=375';
import {deriveBuild,partById} from './equipment.js?v=330';
import {scenarioById} from './scenarios.js?v=330';

const number=n=>n.toLocaleString('en-US')+' CR';
const signed=n=>(n>0?'+':'')+number(n);
const pilotName=id=>id==='atlas'?'Atlas':'Viper';
export function campaignCues(previous,next,extra=[]){
 const exchanged=next.ledger.slice(previous?.ledger.length??0).some(row=>row.amount!==0);
 return [...(exchanged?['cash-register']:[]),...extra];
} // one cash cue per committed transaction batch, even if its net is zero
export function initCampaign($,{storage,launch,returnToSetup,playCues=()=>{}} /* injected effects adapter */){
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
  if(!report)return;
  $('campaignDebriefSummary').textContent=report.id+'. '+report.outcome.toUpperCase()+'. Net mission settlement: '+signed(report.net)+'. Scheduled upkeep and salaries during operation: '+number(report.upkeep)+'.';
  lines($('campaignDebriefRows'),report.rows.map(r=>r.label+': '+signed(r.amount)));
  lines($('campaignDamage'),report.condition.map(m=>pilotName(m.id)+': '+m.hp+' of '+m.max+' armor. '+(m.repairCost?'Repair or recovery estimate '+number(m.repairCost)+' (not yet charged).':'No repair required.')));
 } // renderReport
 function renderBriefing(){
  if(!state)return;
  const c=state.board.find(v=>v.id===$('campaignContract').value);
  if(!c)return;
  const map=scenarioById(c.map);
  $('campaignBriefing').textContent=c.sponsor+'. '+map.name+', '+map.width+' columns by '+map.height+' rows. Objective: eliminate hostile mechs. Estimated enemy force: '+c.enemies.length+' mech'+(c.enemies.length===1?'':'s')+'. '+(map.fog?'Fog of war; exact contacts unknown.':'Full battlefield visibility on deployment.')+' Victory payment '+number(c.reward)+'. Operational duration '+c.hours+' hours. Ammunition is deducted; repairs are purchased separately.';
 } // renderBriefing
 function renderShop(){
  if(!state)return;
  const id=$('campaignMech').value,mech=state.mechs[id],stats=deriveBuild(mech.loadout.items),cost=C.repairQuote(mech);
  $('campaignMechSummary').textContent=pilotName(id)+': '+mech.hp+' of '+stats.armor+' armor, '+stats.maxAP+' action points, '+stats.capacity+' capacity. '+(cost?'Repair before changing equipment.':'Operational.');
  lines($('campaignEquipment'),mech.loadout.items.map(item=>partById(item.definitionId).name+' ('+item.slots.join(', ')+')'));
  $('campaignRepair').textContent='Repair / recover '+pilotName(id)+' — '+number(cost);
  $('campaignRepair').disabled=!cost||(state.credits<cost&&!C.pilotIds.every(p=>state.mechs[p].hp===0));
  choices=C.shopChoices(state,id);
  const previous=$('campaignPart').value;
  selectOptions($('campaignPart'),choices.map((p,i)=>[p.id+':'+p.mount,p.name+' — '+number(p.price)+(p.spare?', owned spare available':'')]),previous);
  $('campaignPart').disabled=!choices.length;
  renderPart();
  const counts=new Map();
  for(const id of state.spares)counts.set(id,(counts.get(id)??0)+1);
  lines($('campaignSpares'),counts.size?[...counts].map(([id,n])=>partById(id).name+' × '+n):['No spare parts.']);
 } // renderShop
 function selectedPart(){return choices.find(p=>p.id+':'+p.mount===$('campaignPart').value);} // selection by durable ID
 function renderPart(){
  const part=selectedPart();
  $('campaignPartSummary').textContent=part?(partById(part.id).description??part.name)+' Resulting maximum armor: '+part.armor+'. Replaced parts go to spare inventory.':'No compatible changes available.';
  $('campaignBuy').disabled=!part||state.credits<part.price;
  $('campaignFitSpare').disabled=!part?.spare;
 } // renderPart
 function render(){
  $('campaignCreate').hidden=!!state||!usable;
  $('campaignCompany').hidden=!state||!usable;
  if(!state||!usable)return;
  $('campaignCompanyName').textContent=state.name;
  $('campaignBalance').textContent=number(state.credits);
  $('campaignTime').textContent=C.clockText(state.hour)+' — paused';
  $('campaignNextEvent').textContent='Next daily upkeep and pilot payroll in '+C.nextPayroll(state)+' hours: '+number(C.dailyCosts.reduce((n,r)=>n+r[1],0))+'.';
  $('campaignPending').hidden=!state.active;
  $('campaignOperations').hidden=!!state.active;
  if(state.active){
   const mission=state.board.find(c=>c.id===state.active.id);
   $('campaignPendingText').textContent=C.contractTitle(mission)+'. Assigned: '+state.active.pilots.map(pilotName).join(', ')+'. This prototype saves the accepted contract, not individual combat turns. Resume restarts this deployment from its saved starting conditions.';
  }else{
   selectOptions($('campaignContract'),state.board.map(c=>[c.id,C.contractTitle(c)+' — '+number(c.reward)]));
   renderBriefing();
   for(const id of C.pilotIds){
    const input=$('campaign-'+id),mech=state.mechs[id];
    input.disabled=mech.hp===0;
    if(input.disabled)input.checked=false;
    $('campaign-'+id+'-label').textContent=pilotName(id)+', '+mech.hp+' armor'+(mech.hp===0?' — recovery required':'');
   } // explicit deployable condition
   $('campaignDeploy').disabled=!C.pilotIds.some(id=>$('campaign-'+id).checked&&!$('campaign-'+id).disabled);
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
  try{
   const loaded=C.readCampaign(storage);
   state=loaded.state;raw=loaded.raw;usable=true;status('Campaign saved on this device. Only use one campaign tab at a time.');
  }catch(error){state=null;usable=false;status('Campaign could not be opened: '+error.message+'. Existing save has not been changed.');} // no destructive reset
  render();
  (debrief&&state?.lastReport?$('campaignDebriefHeading'):$('campaignHeading')).focus();
 } // open
 $('openCampaign').onclick=()=>open();
 $('campaignBack').onclick=()=>{section.hidden=true;returnToSetup();$('openCampaign').focus();}; // return to independent sandbox
 $('campaignNew').onsubmit=event=>{
  event.preventDefault();
  if(!usable||state)return;
  if(act(()=>C.newCampaign($('campaignName').value),'Company created. Campaign saved.'))$('campaignCompanyName').focus();
 }; // create one local campaign
 $('campaignContract').onchange=renderBriefing;
 for(const id of C.pilotIds)$('campaign-'+id).onchange=()=>{$('campaignDeploy').disabled=!C.pilotIds.some(id=>$('campaign-'+id).checked&&!$('campaign-'+id).disabled);}; // selection
 $('campaignHour').onclick=()=>act(s=>C.advanceClock(s,1),'Advanced one hour. Campaign saved.');
 $('campaignDay').onclick=()=>act(s=>C.advanceClock(s,24),'Advanced one day; daily expenses recorded. Campaign saved.');
 $('campaignEvent').onclick=()=>act(s=>C.advanceClock(s,C.nextPayroll(s)),'Advanced to payroll; daily expenses recorded. Campaign saved.');
 $('campaignMech').onchange=renderShop;
 $('campaignPart').onchange=renderPart;
 $('campaignRepair').onclick=()=>act(s=>C.repairMech(s,$('campaignMech').value),'Mech repaired. Campaign saved.',['repair']);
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
 $('campaignDeploy').onclick=()=>{
  const pilots=C.pilotIds.filter(id=>$('campaign-'+id).checked&&!$('campaign-'+id).disabled);
  if(act(s=>C.acceptContract(s,$('campaignContract').value,pilots),'Deployment saved.'))deploy();
 }; // save accepted mission before flight
 $('campaignResume').onclick=deploy;
 $('campaignAbandon').onclick=()=>{
  if(confirm('Abandon this accepted contract? No payment; operational time will pass.'))act(s=>C.settleContract(s,C.battleResult(s,C.createBattle(s),true)),'Contract abandoned. Campaign saved.');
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
