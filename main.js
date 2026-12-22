import {createRadio,rejectionReason} /* radio factory */ from './pilot-radio.js?v=3814';
import * as E from './engine.js?v=383';
import * as A from './audio.js?v=375';
import {createMusic} /* music factory */ from './music.js?v=391';
import {bindAudioPreferences} /* preference binding */ from './audio-preferences.js?v=3814';
import {phaseSummary,cueGain,attackSounds,compactEvents,cinematicEvents,sequentialEvents,createPresenter,isModifierKey} from './presentation.js?v=375';
import * as G from './garage.js?v=383';
import {scenarios,scenarioById,combatants,composeEncounter,maxSquadSize} from './scenarios.js?v=382';
import {partById} from './equipment.js?v=330';
import {gridSize,revealOffset,panOffset,maxZoom} from './mission-layout.js?v=363';
import {createCombatLog} /* public telemetry view */ from './combat-log.js?v=369';
import {commands,resolveShortcut,createCommandDispatcher,keyboardHelpText} /* shared command metadata */ from './tactical-commands.js?v=375';
import {parseOrder,resolveClarification,orderHelp,createOrderHistory} /* deterministic order grammar and history */ from './tactical-console.js?v=375';
import {contactReport,relativePosition,lineOfSightText} /* public contact presentation */ from './contact-report.js?v=383';
import {createVoiceController} /* optional speech input */ from './voice-commands.js?v=370';
import {initCampaign} from './campaign-ui.js?v=390';
import {createCampaignStore} from './campaign-store.js?v=390';
import {initCampaignMenu} from './campaign-menu.js?v=390';
import {createComputerVoice} from './computer-voice.js?v=3814';
const $=id=>document.getElementById(id);
const developerMode=true; // Set false before shipping; never enable from URL, voice or user settings.
const campaignStore=createCampaignStore(localStorage);
let campaignBattle=false; // campaign battle flag remains set until exit
const campaign=initCampaign($,{storage:campaignStore.adapter,launch:game=>{A.init();start(false,game);},returnToSetup:()=>G.showSetup(),developerMode,playCues:A.playSequence,announceComputer:ids=>computer.enqueue(ids)}); // separate campaign controller
const terminalMedia=matchMedia('(min-width:900px) and (min-height:650px) and (hover:hover) and (pointer:fine)');
const consoleHistory=createOrderHistory();
let consoleAction=null; // exact currently dispatched console combat action
let pendingClarification=null; // one mission-local, non-mutating unresolved weapon order
const combatLog=createCombatLog({list:$('log'),terminal:$('combatTerminal'),mobileHost:$('mobileLogHost'),viewport:$('telemetryViewport'),jump:$('telemetryLatest'),media:terminalMedia,onLayout:syncConsoleLayout} /* shared log */);
let g,unitId,targetId,delay=0,cursor={x:1,y:7}; // cursor state
const pilotControls={results:$('pilotResults'),enabled:$('pilotEnabled'),volume:$('pilotVolume')}; // independent of navigation speech
const music=createMusic({media:new Audio()} /* streaming music player */);
let voiceControl=null,radioSpeaking=false,assistantSpeaking=false,computerSpeaking=false; // recognition pauses during known spoken output
const radio=createRadio(A.radioContext,pilotControls,active=>{
 radioSpeaking=active;if(active)computer.interrupt();
 A.duckEffects(active||computerSpeaking);music.duck('radio',active);voiceControl?.refresh();
 if(!active)computer.pump();
}); // independent radio and music gains
const computer=createComputerVoice({
 context:A.musicContext,controls:{enabled:$('computerEnabled'),volume:$('computerVolume')},
 blocked:scope=>document.hidden||radio.busy()||radioSpeaking||assistantSpeaking||(scope!=='phase'&&(phasePlaying||phaseCollecting)),
 onSpeaking:active=>{computerSpeaking=active;A.duckEffects(active||radioSpeaking);music.duck('computer',active);voiceControl?.refresh();} /* independent voice channel */
}); // queued system announcements never own pilot events
let narrationToken=0;
function speakWithMusic(msg,key){
 const token=++narrationToken;
 music.duck('assistant',true);assistantSpeaking=true;computer.interrupt();voiceControl?.refresh();
 return A.speak(msg,key).finally(()=>{
  if(token===narrationToken){music.duck('assistant',false);assistantSpeaking=false;voiceControl?.refresh();computer.pump();} // resume after latest speech
 }); // restore after latest narration
} // speakWithMusic
function syncMusicScreen(){
 music.setScreen(!$('titleScreen').hidden?'title':!$('game').hidden?'combat':!$('garage').hidden?'garage':'menu');
} // track follows actual screen, not victory flag or command panel
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){voiceControl?.stop();radio.stop('Tab hidden');computer.clear();} // never keep microphone armed in hidden tabs
 music.setHidden(document.hidden);
}); // silence background tabs
const active=()=>g.units.find(u=>u.id===unitId);
const unitName=unit=>E.contactName(g,'friendly',unit);
const intel=unit=>unit&&!unit.square?E.intelligenceLevel(g,'friendly',unit):3;
const playerView=()=>({...E.knownGame(g,'friendly'),displayName:unitName,displayWeapon:(unit,weapon)=>intel(unit)>=2?weapon.name:''}); // render from squad knowledge
const target=()=>playerView().units.find(u=>u.id===targetId&&E.alive(u));
const contactAt=(x,y)=>E.lastKnown(g,'friendly').filter(contact=>contact.x===x&&contact.y===y).map(contact=>'Last known: '+contact.name+', round '+contact.round).join('. '); // historical marker
let observations=[];
function commandUnit(id,chatter=true){
 if(chatter&&id!==unitId&&!phasePlaying&&!phaseCollecting)radio.select(g,id);
 unitId=id;
} // explicit player selection
const contactReports=[];
function takeContacts(preferred){
 const reports=contactReports.splice(0);
 if(!reports.length)return [];
 const speaker=g.units.find(u=>u.id===preferred&&u.team==='friendly'&&u.hp>0)??g.units.find(u=>u.team==='friendly'&&u.hp>0);
 if(!speaker)return [];
 const gained=reports.filter(m=>!m.startsWith('Contact lost:'));
 if(!gained.length&&reports.every(m=>m.startsWith('Contact lost: Radar contact ')))return [];
 return [{actor:speaker.id,type:'intel',count:gained.length,radar:gained.some(m=>m.includes(': Radar contact ')),result:{ok:true} /* observed */ } /* public contact */];
} // takeContacts
function observe(message,sound,detail){
 if(/^Contact (gained|regained|lost):/.test(message))contactReports.push(message);
 observations.push({message,sound,...detail}); // order captured as events resolve
} // observe
function reportObservations(){
 for(const {message,sound,attack,actor,type} /* public observation */ of observations)report(message,sound,{attack,actor,type} /* public classification */);
 return observations.map(event=>event.message);
} // reportObservations
const squareAt=(x,y)=>$('board').querySelector('[data-square="'+E.key(x,y)+'"]');
let selectedPanel='unit',zoomLevel=0,tileSize=1; // presentation only
const panelButtons=[...$('commandTabs').querySelectorAll('[data-panel]')];
function showPanel(name){
 // The same mobile input is available in Commands after returning from the Log panel.
 if(name==='view'&&!terminalMedia.matches&&$('consoleEntry').parentElement!==$('mobileConsoleHost'))$('mobileConsoleHost').append($('consoleEntry'));
 if(!panelButtons.some(button=>button.dataset.panel===name))return;
 const changed=selectedPanel!==name;
 selectedPanel=name;
 for(const button of panelButtons){
  const selected=button.dataset.panel===name;
  button.setAttribute('aria-pressed',String(selected));
  $(button.getAttribute('aria-controls')).hidden=!selected;
 } // inactive content is removed from visual and accessibility navigation
 if(changed)$('missionControls').scrollTop=0;
} // showPanel
for(const button of panelButtons)button.onclick=()=>{button.focus({preventScroll:true});showPanel(button.dataset.panel);}; // keep native and VoiceOver focus on the chosen panel control
function revealIn(container,element,center=false,both=true){
 if(!element)return;
 const viewport=container.getBoundingClientRect(),rect=element.getBoundingClientRect();
 const left=rect.left-viewport.left-container.clientLeft+container.scrollLeft;
 const top=rect.top-viewport.top-container.clientTop+container.scrollTop;
 if(both)container.scrollLeft=revealOffset(container.scrollLeft,container.clientWidth,container.scrollWidth,left,left+rect.width,center);
 container.scrollTop=revealOffset(container.scrollTop,container.clientHeight,container.scrollHeight,top,top+rect.height,center);
} // scroll only the designated region, never the page
function focusControl(id){
 const element=$(id),panel=element.closest('.commandPanel');
 if(panel){setExpanded(false);showPanel(panel.id.slice(6));} // keyboard shortcuts can reopen the command dock
 // A command may live inside a collapsed native disclosure.
 for(let details=element.closest('details');details;details=details.parentElement.closest('details')){
  if(element!==details.querySelector('summary'))details.open=true;
 } // expose intended focus destination
 element.focus({preventScroll:true});
 if(panel)revealIn($('missionControls'),element,false,false);
} // ensure programmatic focus never lands in a hidden panel
function syncConsoleLayout(desktop,previousFocus){
 const entry=$('consoleEntry'),focused=entry.contains(previousFocus);
 const selection=previousFocus===$('commandInput')?[previousFocus.selectionStart,previousFocus.selectionEnd,previousFocus.selectionDirection]:null;
 const host=desktop?$('desktopConsoleHost'):$('mobileConsoleHost');
 if(entry.parentElement!==host)host.append(entry);
 if(focused){
  if(!desktop){showPanel('view');$('typedConsole').open=true;} // maintain visible input after responsive change
  previousFocus.focus({preventScroll:true});
  if(selection)previousFocus.setSelectionRange(...selection);
  if(!desktop)revealIn($('missionControls'),previousFocus,false,false);
 } // restore the same DOM control after reparenting
 return focused;
} // syncConsoleLayout
function openCommandConsole(fromLog=false){
 setExpanded(false);
 if(!terminalMedia.matches){
  showPanel(fromLog?'log':'view');
  if(fromLog)$('mobileLogConsoleHost').append($('consoleEntry'));
  else $('typedConsole').open=true;
 } // mobile uses the selected scrolling panel
 focusControl('commandInput');
} // openCommandConsole
function revealCursor(center=false){
 if(g&&!$('game').hidden)revealIn($('battlefield'),squareAt(cursor.x,cursor.y),center);
} // follow cursor without relocating focus
function layoutBoard(center=false){
 if(!g||$('game').hidden)return;
 const viewport=$('battlefield'),board=$('board');
 if(!viewport.clientWidth||!viewport.clientHeight)return;
 const size=gridSize(viewport.clientWidth,viewport.clientHeight,g.width+1,g.height+1,zoomLevel);
 tileSize=size.tile;
 board.style.width=size.width+'px';board.style.height=size.height+'px';
 board.style.setProperty('--tile',tileSize+'px');
 if(center)revealCursor(true);
} // measure the actual available map viewport
function setZoom(level){
 zoomLevel=Math.max(0,Math.min(maxZoom,level));
 layoutBoard(true);
 $('mapFit').setAttribute('aria-pressed',String(zoomLevel===0));
 $('mapZoomOut').setAttribute('aria-disabled',String(zoomLevel===0));
 $('mapZoomIn').setAttribute('aria-disabled',String(zoomLevel===maxZoom));
 $('viewportStatus').textContent=zoomLevel?'Zoom level '+zoomLevel+' of '+maxZoom+'. '+tileSize+' pixel squares. View follows the cursor.':'Entire battlefield fitted to the viewport.';
} // accessible zoom level, first enlarged level has touch-sized cells
$('mapFit').setAttribute('aria-pressed','true');
$('mapFit').onclick=()=>setZoom(0);
$('mapZoomOut').onclick=()=>setZoom(zoomLevel-1);
$('mapZoomIn').onclick=()=>setZoom(zoomLevel+1);
$('mapCenterCursor').onclick=()=>{
 revealCursor(true);
 $('viewportStatus').textContent='View centered on cursor '+E.coord(cursor.x,cursor.y)+'.';
}; // camera only
$('mapCenterMech').onclick=()=>{
 const a=active();
 if(!a)return;
 revealIn($('battlefield'),squareAt(a.x,a.y),true);
 $('viewportStatus').textContent='View centered on '+a.name+' at '+E.coord(a.x,a.y)+'. Cursor unchanged.';
}; // camera only
for(const button of $('panControls').querySelectorAll('[data-pan]')){
 button.onclick=()=>{
  const [dx,dy]=button.dataset.pan.split(',').map(Number),viewport=$('battlefield');
  const left=panOffset(viewport.scrollLeft,viewport.clientWidth,viewport.scrollWidth,dx,tileSize);
  const top=panOffset(viewport.scrollTop,viewport.clientHeight,viewport.scrollHeight,dy,tileSize);
  const moved=left!==viewport.scrollLeft||top!==viewport.scrollTop;
  viewport.scrollLeft=left;viewport.scrollTop=top;
  $('viewportStatus').textContent=moved?'View panned '+button.textContent.slice(4)+'. Cursor unchanged.':zoomLevel?'Viewport edge.':'Entire battlefield visible. Zoom in to pan.';
 }; // pan without moving the exploration cursor
} // pan controls
function setExpanded(expanded){
 const changed=$('commandRegion').hidden!==expanded;
 $('commandRegion').hidden=expanded;
 $('game').classList.toggle('map-expanded',expanded);
 $('mapExpand').setAttribute('aria-pressed',String(expanded));
 $('mapExpand').setAttribute('aria-label',expanded?'Restore command panels':'Expand battlefield');
 $('mapExpand').textContent=expanded?'Restore':'Expand';
 if(changed)layoutBoard(true);
} // optional full-screen map; toolbar remains accessible
$('mapExpand').onclick=()=>setExpanded(!$('commandRegion').hidden);
function focusCommands(){
 setExpanded(false);
 panelButtons.find(button=>button.dataset.panel===selectedPanel)?.focus({preventScroll:true});
} // skip all square buttons
function openCommandPanel(){
 setExpanded(false);showPanel('view');
 panelButtons.find(button=>button.dataset.panel==='view')?.focus({preventScroll:true});
} // direct access from map toolbar
$('mapCommands').onclick=openCommandPanel;
$('openSettings').onclick=()=>{ $('accessibilitySettings').open=true;focusControl('settingsSummary'); }; // settings on demand
$('openHelp').onclick=()=>{ $('commandHelp').open=true;focusControl('helpSummary'); }; // help on demand
function openMechActions(){
 const a=active();
 if(a&&!g.done)openActions(a.x,a.y,false,false,false,false,$('mobileActions'));
} // shared active-mech action menu
function positionActionMenu(){
 const dialog=$('squareMenu');
 if(!dialog.open)return;
 const rect=$('commandRegion').getBoundingClientRect();
 dialog.style.left=rect.left+'px';dialog.style.top=rect.top+'px';
 dialog.style.width=rect.width+'px';dialog.style.height=rect.height+'px';
} // keep native modal entirely within the command dock
function resizeMission(){
 layoutBoard(true);positionActionMenu();
} // orientation or browser chrome changes
if(typeof ResizeObserver!=='undefined'){
 const layoutObserver=new ResizeObserver(resizeMission);
 layoutObserver.observe($('battlefield'));
 layoutObserver.observe($('commandRegion'));
} // measure actual panes when supported
window.addEventListener('resize',resizeMission);
let targetingMode=false,menuOrigin=null,menuInvoker=null,keyboardLocked=false,actionTimer=0,lastAction='',batching=false; // keyboard exploration mode
function returnSquare(x=cursor.x,y=cursor.y){
 if(cursor.x!==x||cursor.y!==y)cursor={x,y};
 refreshCursor(false);if(keyboardLocked)focusControl('cursorPad');else squareAt(x,y)?.focus({preventScroll:true});
 revealCursor();
} // returnSquare
function restoreActionOrigin(origin,invoker){
 if(invoker&&invoker.isConnected&&!invoker.disabled&&!invoker.closest('[hidden]')){
  invoker.focus({preventScroll:true});
  return;
 } // return to the actual command control when still available
 if(invoker){focusCommands();return;} // command became unavailable
 if(origin)returnSquare(origin.x,origin.y);
} // restoreActionOrigin
function closeActions(restore=true){
 const origin=menuOrigin,invoker=menuInvoker;menuOrigin=null;menuInvoker=null;
 if($('squareMenu').open)$('squareMenu').close();
 if(restore)restoreActionOrigin(origin,invoker);
} // closeActions
function weaponResources(u,w){
 if(w.ammoType)return ' Ammo cost '+w.ammoCost+', '+u.magazines[w.id]+' of '+w.magazine+' loaded, '+u.reserves[w.ammoType]+' '+w.ammoType+' reserve.';
 if(w.energyCost)return ' Energy cost '+w.energyCost+', '+u.energy+' remaining.';
 return '';
} // weaponResources
function resourceInfo(u){
 if(!u?.build)return '';
 return ' Energy '+u.energy+' of '+u.maxEnergy+', regenerates '+u.energyRegen+' per turn. Reserve storage '+E.reserveStorage(u)+' of '+u.build.storage+'. '+Object.entries(u.reserves).map(([type,n])=>type+' reserve '+n).join(', ')+'.';
} // resourceInfo
function tacticalText(u){
 return u?(E.radarJammed(u)?' Radar jammed.':'')+' Energy shield '+(E.abilitiesFor(u).find(v=>v.id===u.activeShield)?.name??'off')+'. Aim level '+u.aim+', accuracy bonus '+Math.round(E.aimBonus(u.aim)*1000)/10+' percentage points. '+(u.braced?'Braced, '+Math.round(E.stanceBonus(u,'brace')*100)+' percent damage reduction.':u.evading?'Evading.':'No defensive stance.')+E.evasionText({passiveEvasion:E.pilotEvasion(u),activeEvasion:u.evading?E.stanceBonus(u,'evade'):0}).replace('Target evasion:', 'Evasion:')+' RP '+(u.rp??0)+'. '+(u.overwatch?'Overwatch: '+E.weaponsFor(u).find(w=>w.id===u.overwatch)?.name+'.':'Not on overwatch.'):'';
} // tacticalText
function stanceName(u){
 return u.overwatch?'Overwatch':u.braced?'Brace':u.evading?'Evade':'Neutral';
} // stanceName
function statusReport(){
 const u=active();
 if(!u||g.done)return;
 const mount=E.attacksFor(u).find(w=>w.id===u.aimWeapon);
 const enemy=playerView().units.find(v=>v.id===u.aimTarget&&E.alive(v));
 const lock=mount?mount.name+' targeting '+(enemy?unitName(enemy):u.aimTarget?.startsWith('square:')?E.coord(...u.aimTarget.slice(7).split(',').map(Number)):'lost contact')+'.':'Next attack sets the target.';
 const watch=u.overwatch?' with '+E.weaponsFor(u).find(w=>w.id===u.overwatch)?.name:'';
 const msg=u.ap+' of '+u.maxAP+' AP. '+u.name+'. '+u.mp+' of '+u.maxMP+' MP, '+u.rp+' of '+u.maxRP+' RP. Armor '+u.hp+' of '+u.max+'. '+u.energy+' of '+u.maxEnergy+' Energy. '+stanceName(u)+watch+'. '+(u.aim?'Level '+u.aim+' Aim. '+lock:'No Aim.');
 $('announcement').textContent=msg;
 announceAction(msg);
 return msg;
} // statusReport
function confirmStance(u,next){
 const dialog=$('stanceDialog');
 $('stanceDetails').textContent=stanceName(u)+' will end. Switch to '+next+'? Previously spent AP will not be refunded.';
 dialog.returnValue='cancel';
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>resolve(dialog.returnValue==='switch'),{once:true}); // confirm replacement
  dialog.showModal();
 }); // explicit choice
} // confirmStance
async function reserveWatch(u,w,reply){
 if((u.braced||u.evading)&&E.overwatchPreview(g,u,w).available&&!await confirmStance(u,'Overwatch')){reply?.('canceled');return false;} // explicit modal cancellation
 const result=E.resolveAction(g,u,{type:'overwatch',weapon:w});
 if(!result.ok){report(result.reasons.join('. '));reply?.(rejectionReason(result.reasons));return false;} // rejected
 render();report(result.message,result.sound,{type:result.type} /* resolved action type */);return true;
} // reserveWatch
function openWatch(event){
 const u=active();if(!u||g.done)return;
 if(!E.weaponsFor(u).some(w=>!w.melee)){announceAction('Overwatch requires a ranged weapon.');return;} // melee only
 openActions(u.x,u.y,false,false,true,false,event?.currentTarget??null);
} // openWatch
function useUtility(unit,target,ability){
 observations=[];
 const result=E.resolveAction(g,unit,{type:'utility',target,ability});
 if(!result.ok){report(result.reasons.join('. '));return;} // rejected
 batching=true;
 const updates=reportObservations();
 report(result.message,result.sound,{type:result.type} /* resolved action type */);render();batching=false;
 announceAction([result.message,...updates].join(' '));
 if(result.effect==='scan')void computer.enqueue([95],{scope:'combat'}); // no pilot scan callout exists
} // useUtility
function openUtilities(event){
 const u=active();if(u&&!g.done)openActions(u.x,u.y,false,false,false,true,event?.currentTarget??null);
} // openUtilities
async function tacticalAction(type,reply){
 const u=active();
 if(type!=='aim'&&u&&stanceName(u)!=='Neutral'&&E.tacticalPreview(g,u,type).available&&!await confirmStance(u,type==='brace'?'Brace':'Evade')){reply?.('canceled');return false;} // explicit modal cancellation
 const result=E.resolveAction(g,active(),{type});
 if(!result.ok){report(result.reasons.join('. '));reply?.(rejectionReason(result.reasons));return false;} // unavailable
 render();report(result.message,result.sound,{type:result.type} /* resolved action type */);return true;
} // tacticalAction
function reloadAt(a,w,reply){
 delay=0;const result=E.resolveAction(g,a,{type:'reload',weapon:w});
 if(!result.ok){report(result.reasons.join('. '));reply?.(rejectionReason(result.reasons));return false;} // rejected
 render();report(result.message,result.sound,{type:result.type} /* resolved action type */);return true;
} // reloadAt
function buildInfo(u){
 if(!u.build)return '';
 const d=u.build;
 return ' '+E.resistanceText(u)+'. Weight '+d.weight+' of '+d.capacity+'. '+Math.round(d.weightRatio*100)+' percent capacity. Movement penalty '+d.weightPenalty+'. Maximum actions '+d.maxAP+'. Maximum movement '+d.maxMP+'. Equipped weapons: '+(E.weaponsFor(u).map(w=>w.name).join(', ')||'none')+'.'+resourceInfo(u)+' '+E.weaponsFor(u).map(w=>w.name+weaponResources(u,w)).join('; ')+'.';
} // buildInfo
function intelligence(u){
 if(u.team==='enemy'&&g.fog?.electronicWarfare)return describe(active()??u,u);
 const units=playerView().units.filter(v=>E.alive(v)&&v.id!==u.id);
 return buildInfo(u)+' '+units.map(v=>unitName(v)+' at '+E.coord(v.x,v.y)+(intel(v)>=2?', armor '+v.hp+' of '+v.max:'')).join('; ')+'.';
} // intelligence
function forecast(p,target){
 if(!p.available)return '';
 const odds=E.chanceText(p,intel(target));
 if(intel(target)<3)return odds+(intel(target)===2?p.baseDamage+' base damage. ':'')+'Target defenses unknown.';
 return odds+p.damage+' damage'+resistanceNote(p)+E.evasionText(p)+(p.criticalChance?' Critical damage '+p.criticalDamage+'.':'');
} // forecast
function attackReason(a,b,w){
 return E.attackPreview(a,b,w,playerView()).reasons.join('. ');
} // attackReason
function resistanceNote(p){const n=Math.round((p.resistance??0)*100);return n<0?', target vulnerability '+(-n)+' percent':n>0?', effective resistance '+n+' percent':', no effective resistance';} // resistanceNote
function blastText(a,b,w,p){
 const route=w.indirect?' Indirect fire arcs over obstacles. ':p.guidedRoute?' Guided route, '+p.range+' squares, via '+p.guidedRoute.map(v=>E.coord(v.x,v.y)).join(', ')+'. ':'';
 if(!w.blastRadius||!p.available)return route;
 const hits=p.blast??[];
 const friendly=E.friendlyFireRisk(a,b,w,playerView(),p);
 return route+' Blast radius '+w.blastRadius+'. On intended impact: '+(hits.length?hits.map(e=>unitName(e.unit)+(intel(e.unit)>=3?', '+e.damage+' damage':', damage unknown')).join('; '):'no mechs affected')+'. '+(friendly.length?'Friendly fire risk: '+friendly.map(risk=>risk.unit.name).join(', ')+'. ':'')+(w.indirect?'Misses may scatter and damage other mechs.':'Misses may scatter or hit cover and damage other mechs.');
} // blastText
function setTargetingMode(enabled){
 targetingMode=enabled;
 $('targetingMode').setAttribute('aria-pressed',String(enabled));
 $('targetingMode').textContent=enabled?'Targeting mode on. Turn off':'Targeting mode off. Turn on';
} // setTargetingMode
function confirmFriendlyFire(target,weapon,risks){
 const dialog=$('friendlyFireDialog');
 if(dialog.open)return Promise.resolve(false);
 const details=risks.map(({unit,onTarget,onMiss,maxDamage})=>{
  const when=onTarget?(onMiss?'on a hit or some misses':'on a hit'):'on some misses';
  const danger=maxDamage>=unit.hp?' Could destroy this mech.':'';
  return unit.name+' could take up to '+maxDamage+' damage '+when+'. '+unit.hp+' Armor remaining.'+danger;
 }); // name the units and explain the risk
 $('friendlyFireDetails').textContent=weapon.name+' aimed at '+E.coord(target.x,target.y)+'. '+details.join(' ')+' Fire anyway?';
 dialog.returnValue='cancel';
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>resolve(dialog.returnValue==='fire'),{once:true});
  dialog.showModal();
 }); // wait for a deliberate choice
} // confirmFriendlyFire
async function fireAt(a,b,w,leaveTargeting=false,reply){
 const view=playerView(),preview=E.attackPreview(a,b,w,view);
 if(!preview.available){
  const empty=preview.ammoCost>0&&preview.loaded===0;
  report(preview.reasons.join('. '),empty?'empty-magazine':'');reply?.(rejectionReason(preview.reasons));return false;
 } // reject unavailable shots before prompting
 const risks=E.friendlyFireRisk(a,b,w,view,preview);
 if(risks.length&&!await confirmFriendlyFire(b,w,risks)){reply?.('canceled');return false;} // explicit modal cancellation
 if(leaveTargeting)setTargetingMode(false);
 friendlyCycle=null;
 delay=0;observations=[];A.init();const result=E.resolveAction(g,a,{type:'attack',target:b,weapon:w});
 if(!result.ok){report(result.reasons.join('. '));reply?.('rejected');return false;} // post-preview rejection, no additional hidden detail
 batching=true;
 const messages=g.fog?reportObservations():[result.message];
 if(!g.fog)report(result.message,w.definitionId??result.sound,{attack:{blastDistance:result.blastDistance,impact:!!result.impact,damage:result.damage,hit:result.hit,critical:result.critical,destroyed:result.destruction}});
 finish();render();batching=false;
 const feedback=messages.join(' ')+(g.done?' '+E.outcome(g):g.objective?' '+E.objectiveStatus(g):'');
 $('fireResult').textContent=feedback;announceAction(feedback);
 return true;
} // fireAt
function openActions(x,y,reloadsOnly=false,targetOnly=false,watchOnly=false,utilityOnly=false,invokerOverride=null){
 if(g.done)return;
 setExpanded(false); // reserve space for the contextual menu
 const u=playerView().units.find(v=>E.alive(v)&&v.x===x&&v.y===y),a=active(),object=E.objectAt(g,x,y);
 menuOrigin={x:cursor.x,y:cursor.y};
 menuInvoker=invokerOverride??(document.activeElement!==$('cursorPad')&&$('missionControls').contains(document.activeElement)?document.activeElement:null);
 const origin=menuOrigin,invoker=menuInvoker;
 const dialog=$('squareMenu'),list=$('squareActions');
 $('squareMenuTitle').textContent=E.coord(x,y)+' actions'+(u?' for '+unitName(u):'');
 list.replaceChildren();
 function add(label,reason,run,keep=false,unavailableCue){
  const button=document.createElement('button');button.type='button';
  button.textContent=label+(reason?'. Unavailable. '+reason:'. Available');
  if(reason)button.setAttribute('aria-disabled','true');
  button.onclick=async()=>{
   if(reason){$('menuFeedback').textContent=reason;if(unavailableCue)A.play(unavailableCue);return;} // unavailable
   if(!keep)closeActions(false);
   await run();
   if(!keep){if(g.done){keyboardLocked=false;$('cursorPad').classList.remove('locked');focusControl('restart');}else restoreActionOrigin(origin,invoker);} // restore focus
  }; // action
  list.append(button);
 } // add
 function addReloads(unit){
  for(const w of E.weaponsFor(unit).filter(w=>w.ammoType)){
   const p=E.reloadPreview(unit,w,g);
   add('Reload '+w.name+'. '+p.cost+' action points. '+p.loaded+' of '+w.magazine+' loaded. '+p.reserve+' '+w.ammoType+' reserve',p.reasons.join('. '),()=>dispatchCommand('reloadWeapon',{unit,weapon:w} /* chosen weapon */));
  } // reload options
 } // addReloads
 function addWatch(unit){
  for(const w of E.weaponsFor(unit).filter(w=>!w.melee)){
   const p=E.overwatchPreview(g,unit,w);
   add('Overwatch with '+w.name+', '+p.cost+' AP, 1 RP when triggered',p.reasons.join('. '),()=>dispatchCommand('reserveWeapon',{unit,weapon:w} /* chosen weapon */));
  } // weapon choices
 } // addWatch
 function addUtilities(unit){
  for(const ability of E.missionAbilities(g,unit))for(const target of playerView().units.filter(v=>E.alive(v)&&(ability.target==='enemy'?v.team!==unit.team:ability.target==='self'?v===unit:v.team===unit.team))){
   if(ability.target==='enemy'){
    const p=E.utilityPreview(g,unit,target,ability);
    add(ability.name+' on '+unitName(target)+', '+p.cost+' AP, '+p.energy+' Energy',p.reasons.join('. '),()=>dispatchCommand('useAbility',{unit,target,ability} /* chosen utility */));
    continue;
   } // electronic warfare options
   const p=E.utilityPreview(g,unit,target,ability);
   add(ability.effect==='shield'?(p.off?'Deactivate ':'Activate ')+ability.name+', '+p.cost+' AP, '+p.energy+' Energy, upkeep '+ability.upkeep+' per round':ability.name+' on '+target.name+', '+ability.ap+' AP, '+ability.energy+' Energy, '+p.amount+' effect, '+unit.utilityUses[ability.id]+' uses remaining',p.reasons.join('. '),()=>dispatchCommand('useAbility',{unit,target,ability} /* chosen utility */));
  } // utility choices
 } // addUtilities
 if(utilityOnly&&a){
  $('squareMenuTitle').textContent='Active utilities for '+a.name;addUtilities(a);
 }else if(watchOnly&&a){
  $('squareMenuTitle').textContent='Overwatch weapons for '+a.name;addWatch(a);
 }else if(reloadsOnly&&a){
  $('squareMenuTitle').textContent='Reload weapons for '+a.name;
  addReloads(a);
  if(!E.weaponsFor(a).some(w=>w.ammoType))add('No reloadable weapons','No ammunition-fed weapons equipped',()=>{});
 }else if(targetOnly||object||u&&u.team==='enemy'){
  const selected=E.squareTarget(playerView(),x,y);
  if(u?.team==='enemy'){targetId=u.id;render();} // select enemy
  $('squareMenuTitle').textContent='Target '+E.coord(x,y)+(u?', '+unitName(u):object?', '+object.name+', '+object.hp+' of '+object.max+' armor':'');
  for(const w of E.attacksFor(a)){
   const p=E.attackPreview(a,selected,w,playerView());
   if(w.melee&&(selected.square||selected.team===a.team))continue;
   add((w.melee?'Strike with ':'Fire ')+w.name+'. '+p.cost+' AP. '+forecast(p,selected)+weaponResources(a,w)+blastText(a,selected,w,p),p.reasons.join('. '),()=>dispatchCommand('fireWeapon',{unit:a,target:selected,weapon:w,leaveTargeting:true} /* chosen attack */),false,p.ammoCost>0&&p.loaded===0?'empty-magazine':undefined);
  } // weapons
  if(!list.childElementCount)add('No ranged weapons','Melee requires an adjacent enemy',()=>{}); // targeting empty ground
  if(u?.team==='enemy')for(const ability of E.missionAbilities(g,a).filter(item=>item.target==='enemy')){
   const p=E.utilityPreview(g,a,u,ability);
   add(ability.name+', '+p.cost+' AP, '+p.energy+' Energy',p.reasons.join('. '),()=>dispatchCommand('useAbility',{unit:a,target:u,ability} /* chosen utility */));
  } // scan or jam this contact
  if(u)add('Inspect target','',()=>{$('menuFeedback').textContent=intelligence(u)+' '+(a?describe(a,u):'');},true);
 }else if(u){
  add('Command '+u.name,'',()=>{commandUnit(u.id);render();report('Commanding '+u.name);});
  if(u.id===a?.id){
   addReloads(u);addWatch(u);addUtilities(u);
   for(const [type,label] of [['aim','Aim, 1 AP, increase accuracy and critical chance'],['brace','Brace, 2 AP, reduce incoming damage '+Math.round(E.stanceBonus(a,'brace')*100)+' percent'],['evade','Evade, 2 AP, reduce incoming hit chance by up to '+Math.round(E.stanceBonus(a,'evade')*100)+' additional percentage points']]){
    add(label,E.tacticalPreview(g,u,type).reasons.join('. '),()=>dispatchCommand(type,{source:'context'} /* chosen stance */));
   } // tactical menu
  } // active mech
  add('Inspect unit and detected mechs','',()=>{$('menuFeedback').textContent=intelligence(u);},true);
 } // entity actions
 if(!reloadsOnly&&!targetOnly&&!watchOnly&&!utilityOnly)add('End friendly round','',()=>dispatchCommand('endRound',{source:'context'} /* end round */));
 const cancel=$('cancelSquareMenu');cancel.textContent=invoker?'Cancel and return to controls':'Cancel and return to '+E.coord(origin.x,origin.y);cancel.onclick=()=>closeActions();
 $('menuFeedback').textContent='';
 dialog.showModal();
 positionActionMenu();
 list.scrollTop=0;
 (list.querySelector('button')??cancel).focus({preventScroll:true});
} // openActions
function activateSquare(x,y,invoker=null){
 if(g.done)return;
 cursor={x,y};refreshCursor(false);revealCursor();
 if(targetingMode){openActions(x,y,false,true,false,false,invoker);return;} // targeting mode
 const u=cursorUnit(),a=active(),type=E.terrainOf(g).get(E.key(x,y));
 if(u){
  if(u.team==='friendly'&&u.id!==unitId){commandUnit(u.id);render();report('Commanding '+u.name);returnSquare(x,y);}
  else openActions(x,y,false,false,false,false,invoker);
  return;
 } // unit activation
 if(E.objectAt(g,x,y)){openActions(x,y,false,true,false,false,invoker);return;} // mission object action menu
 if(type){report(E.coord(x,y)+'. '+type+'. '+E.coverType(x,y,g)+' cover. Blocks movement.');return;}
 if(a&&E.reachable(playerView(),a).some(p=>p.x===x&&p.y===y)){dispatchCommand('moveTo',{x,y} /* square activation */);returnSquare();return;}
 const route=a?E.reachable(playerView(),{...a,mp:100}).find(p=>p.x===x&&p.y===y):null;
 report(E.coord(x,y)+'. Cannot move. '+(route?'Requires '+route.cost+' movement points; '+a.mp+' remaining.':'No legal path.'));
} // activateSquare
let actionSerial=0; // distinguish repeated or canceled orders
function announceAction(msg){
 if(!msg)return;
 lastAction=msg;actionSerial++;
 clearTimeout(actionTimer);
 $('actionSpeech').textContent='';
 $('cursorSpeech').textContent='';
 // Publish after synchronous rendering and focus restoration, including identical results.
 actionTimer=setTimeout(()=>{$('actionSpeech').textContent=msg;},140);
} // announceAction
let battleReport=null;
let phasePlaying=false,phaseCollecting=false,lastPhaseSummary='',phaseToken=0;
const attackStates=new WeakMap();
let remainingRadio=new Set();
function transmit(event){
 remainingRadio.delete(event);
 return radio.submit(attackStates.get(event)??g,[event]);
} // transmit
const presenter=createPresenter({transmit,cueSeconds:A.cueSeconds,play:A.play,speak:speakWithMusic,cancelSpeech:()=>A.cancelVoice()});
function stopPhase(){
 if(phasePlaying){
  radio.stop('Phase skipped');
  if(remainingRadio.size)radio.submit(g,[...remainingRadio],0,'Phase skipped');
  remainingRadio.clear();
 } // discard unplayed actions
 phaseToken++;presenter.stop();computer.clear('phase');phasePlaying=false;phaseCollecting=false;$('skipPhase').disabled=true;computer.pump();} // cancel presentation
function skipPhase(){if(!phasePlaying)return;stopPhase();announceAction(lastPhaseSummary); } // skip to summary
$('repeatPhase').onclick=()=>announceAction(lastPhaseSummary||'No enemy phase yet.');

function briefMessage(msg){
 return msg.replace(/\. [^.]+ has \d+ action points remaining\..*$/,' .').replace(/\. Movement remaining \d+\.$/,'.').replace(/\s+\.$/,'.');
} // briefMessage
function snapshotUnit(u){
 return {id:u.id,name:u.name,team:u.team,profile:u.profile,pilotId:u.pilotId,mechId:u.mechId,voiceProfile:u.voiceProfile,pilotRatings:u.pilotRatings,effectiveEvasion:E.pilotEvasion(u),tacticalIntelligence:u.tacticalIntelligence,radarJammed:E.radarJammed(u),position:E.coord(u.x,u.y),x:u.x,y:u.y,armor:u.hp,maxArmor:u.max,activeShield:u.activeShield,abilities:E.abilitiesFor(u),utilityUses:{...u.utilityUses},aim:u.aim,aimWeapon:u.aimWeapon,aimTarget:u.aimTarget,braced:u.braced,evading:u.evading,stability:u.stability,agility:u.agility,overwatch:u.overwatch,ap:u.ap,maxAP:u.maxAP,mp:u.mp,maxMP:u.maxMP,rp:u.rp,maxRP:u.maxRP,energy:u.energy,maxEnergy:u.maxEnergy,regeneration:u.energyRegen,accuracy:u.accuracy,evasion:u.evasion,resistances:{...u.resistances},weight:u.build.weight,capacity:u.build.capacity,weightPenalty:u.build.weightPenalty,reserveStorage:E.reserveStorage(u),storageCapacity:u.build.storage,items:u.items.map(i=>({instanceId:i.instanceId,definitionId:i.definitionId,name:partById(i.definitionId)?.name,slots:[...i.slots]})),weapons:E.attacksFor(u).map(w=>({id:w.id,melee:!!w.melee,fallback:!!w.fallback,name:w.name,definitionId:w.definitionId,damage:w.damage,type:w.type,min:w.min,max:w.max,apCost:w.apCost,accuracy:w.accuracy,criticalChance:w.criticalChance,criticalMultiplier:w.criticalMultiplier,falloff:w.falloff,penetration:w.penetration,indirect:!!w.indirect,blastRadius:w.blastRadius,energyCost:w.energyCost,ammoType:w.ammoType,ammoCost:w.ammoCost,magazine:w.magazine,reloadAP:w.reloadAP,loaded:u.magazines[w.id]})),reserves:{...u.reserves},magazines:{...u.magazines}}; // complete deployed configuration
} // snapshotUnit
function beginReport(){
 battleReport={format:1,version:'0.39.1',scenario:g.scenario,scenarioName:g.scenarioName,missionTitle:g.missionTitle,fog:g.fog?{sensorRange:g.fog.sensorRange,sightRange:g.fog.sightRange}:undefined,seed:g.seed,width:g.width,height:g.height,terrain:[...E.terrainOf(g)].map(([key,type])=>({key,type})),initialUnits:g.units.map(snapshotUnit),...(g.objective?{objective:g.objective,initialObjects:g.objects.map(o=>({...o}))}:{}),actions:[],log:[]}; // initial snapshot
 contactReports.length=0;
 radio.reset(g.units,battleReport.radio=[]);
 const reactions=[];
 g.onAction=event=>{
  event.actionNumber=battleReport.actions.push(event);
  if(event.result.ok)pendingClarification=null; // never resume an order across a committed combat action
  if(phaseCollecting){
   if(event.type==='attack'&&event.result.ok){
    const units=g.units.map(u=>({id:u.id,team:u.team,hp:u.hp,max:u.max,maxEnergy:u.maxEnergy} /* state at impact */));
    attackStates.set(event,{units,round:g.round,fog:!!g.fog}); // later hits may destroy this pilot
    if(event.result.reportedAttack){
     const report=observations.findLast(o=>o.type==='attack'&&!o.radioAction);
     if(report)report.radioAction=event;
    } // match only public attacks
   } // attack
   return;
  } // phase collection
  if(phasePlaying&&event.result.ok)stopPhase(); // a new command takes precedence
  if(event.reaction)reactions.push(event);
  else{
   const commanded=consoleAction?.actor===event.actor&&consoleAction?.type===event.type;
   const group=[...reactions.splice(0),commanded?{...event,commanded:true} /* presentation only */:event,...takeContacts(event.actor)];
   const resolvedGame=g;
   queueMicrotask(()=>{
    if(resolvedGame!==g||phasePlaying)return;
    const impact=event.type==='attack'||group.some(item=>item.reaction);
    radio.submit(g,group,impact?Math.round(delay*1000):0);
   }); // read scheduled cue length after rendering
  } // player action
 }; // group overwatch reactions with the single move that triggered them
 g.onIntel=observe;
 $('battleReportText').hidden=true;$('battleReportText').value='';$('battleReportStatus').textContent='';
} // beginReport
function exportReport(){
 if(!battleReport||!g)return '';
 return JSON.stringify({...battleReport,outcome:E.outcome(g)||'In progress',round:g.round,finalUnits:g.units.map(snapshotUnit),...(g.objective?{objectiveStatus:E.objectiveStatus(g),finalObjects:g.objects.map(o=>({...o}))}:{})}); // compact for pasting
} // exportReport
async function copyBattleReport(){
 const value=exportReport();if(!value)return;
 try{await navigator.clipboard.writeText(value);$('battleReportStatus').textContent='Complete battle report copied to clipboard.';}
 catch(error){const field=$('battleReportText');field.hidden=false;field.value=value;field.focus({preventScroll:true});field.select();$('battleReportStatus').textContent='Clipboard unavailable. Report selected; copy using your device copy command.';} // fallback
} // copyBattleReport
$('copyBattleReport').onclick=copyBattleReport;
$('showBattleReport').onclick=()=>{
 const field=$('battleReportText');field.hidden=false;field.value=exportReport();field.focus({preventScroll:true});field.select();
}; // manual copy
function report(msg,sound='',{attack,steps=1,actor,type} /* report metadata */={} /* defaults */){
 if(!msg)return;
 battleReport?.log.push({round:g.round,message:msg}); // full chronological log
 // Never classify from diagnostic actions or hidden enemy names. In fog only friendly names
 // and currently public enemy contacts may be used; unknown or lost contacts remain neutral.
 const names=(g.fog?playerView().units:g.units).map(unit=>({name:g.fog?unitName(unit):unit.name,team:unit.team} /* public identity */));
 combatLog.append(briefMessage(msg),{attack,steps,actor,type,sound,names} /* log-only metadata */);
 $('announcement').textContent=msg;
 if(!batching)announceAction(msg);
 if(!phaseCollecting){
  const cues=attack?attackSounds(sound,attack):sound?Array(steps).fill(sound):[];
  for(const cue of cues){A.play(cue,delay,cueGain(cue,attack));delay+=A.cueSeconds(cue)||(attack&&cue===sound ? .55 : .35);} // ordered local actions
 } // local effects
} // report
function options(el,items,selected){
 el.replaceChildren();
 for(const [value,label] of items){
  const o=document.createElement('option');o.value=value;o.textContent=label;el.append(o);
 } // options loop
 if(items.some(i=>i[0]===selected))el.value=selected;
} // options
const relative=relativePosition; // shared contact geometry
function losText(a,b,game=playerView()){
 return lineOfSightText(a,b,game);
} // losText
function describe(a,b){
 const level=intel(b),name=unitName(b);
 const contact=g.fog&&b.team==='enemy'?(E.directContact(g,a,b)?'Direct observation. ':'Shared or sensor contact. '):'';
 const location=contact+name+', '+E.coord(b.x,b.y)+', '+relative(a,b)+', range '+E.distance(a,b)+'.';
 if(level<2)return location+' Identity and stats unknown.';
 const armor=' '+b.hp+' of '+b.max+' armor. ';
 const analysis=level>=3?E.resistanceText(b)+'.'+E.evasionText({passiveEvasion:E.pilotEvasion(b),activeEvasion:b.evading?E.stanceBonus(b,'evade'):0}):' Resistance profile unknown.';
 return location+armor+analysis+' '+losText(a,b)+'.';
} // describe
function cursorUnit(){
 return playerView().units.find(u=>E.alive(u)&&u.x===cursor.x&&u.y===cursor.y);
} // cursorUnit
// Ask the movement preview about one step, independent of the path used to reach it.
function coveredBy(view,watchTeam,mover,x,y){
 const candidate=mover??Object.assign(Object.create(null),{
  team:watchTeam==='friendly'?'enemy':'friendly',hp:1,id:'coverage-preview',x,y
 }); // neutral candidate for friendly coverage even with no detected hostiles
 return E.movementThreat(view,candidate,x,y,[{x,y}]).length>0; // single step
} // coveredBy
function boardPreference(id,cssClass,offText,onText){
 const button=$(id),key='tactical-mech.'+id;
 let enabled=true;
 try{
  enabled=localStorage.getItem(key)!=='off';
 }catch{
  // Storage can be unavailable in private browsing.
 } // read preference
 function apply(){
  button.setAttribute('aria-pressed',String(enabled));
  $('board').classList.toggle(cssClass,!enabled);
 } // apply preference
 button.onclick=()=>{
  enabled=!enabled;
  apply();
  try{
   localStorage.setItem(key,enabled?'on':'off');
  }catch{
   // Keep the session setting.
  } // persist preference
  $('cursorSpeech').textContent=enabled?onText:offText;
 }; // toggle
 apply();
 return button.onclick; // shared toggle for the command dispatcher
} // boardPreference
const toggleGridLabels=boardPreference('gridLabels','no-coordinates','Square coordinates hidden.','Square coordinates shown.');
boardPreference('cursorPulse','steady','Cursor steady.','Cursor pulse enabled unless reduced motion is set.');
function overwatchWarning(view,unit,destination){
 if(!destination)return '';
 return E.movementThreat(view,unit,destination.x,destination.y,destination.path).map(threat=>{
  const trigger=E.coord(destination.x,destination.y);
  return threat.enemy+' overwatch'+(threat.weapon?', '+threat.weapon:'')+'. '+(threat.position===trigger?'Triggers here.':'First triggers at '+threat.position+'.'+(threat.destination?' This square is also covered.':''));
 }).join(' '); // detected threats on the chosen path
} // overwatchWarning
function refreshCursor(announce=false){
 const u=cursorUnit(),a=active(),b=target(),type=E.terrainOf(g).get(E.key(cursor.x,cursor.y));
 const object=E.objectAt(g,cursor.x,cursor.y);
 const p=a&&!g.done?E.reachable(playerView(),a).find(p=>p.x===cursor.x&&p.y===cursor.y):null;
 const parts=[E.coord(cursor.x,cursor.y),u?u.team+' mech '+unitName(u)+(intel(u)>=2?', armor '+u.hp+' of '+u.max:'')+(u.team==='friendly'?', Energy '+u.energy+' of '+u.maxEnergy:''):object?'mission object '+object.name+', '+object.hp+' of '+object.max+' armor':type?type+', '+E.coverType(cursor.x,cursor.y,g)+' cover':'open ground'];
 const historical=contactAt(cursor.x,cursor.y);
 if(historical)parts.push(historical);
 if(a&&u!==a)parts.push(relative(a,cursor)+' of '+a.name);
 if(p){
  parts.push('reachable, movement cost '+p.cost);
  const warning=overwatchWarning(playerView(),a,p);if(warning)parts.push(warning);
 } // movement and reaction danger
 else if(!u&&!type&&!object&&a)parts.push('not reachable this turn');
 if(p&&b)parts.push(losText({...a,...cursor},b,{...playerView(),units:playerView().units.map(u=>u===a?{...a,...cursor}:u)}));
 const msg=parts.join('. ')+'.';
 $('cursorInfo').textContent=msg;
 $('cursorMove').disabled=!p;
 $('cursorActivate').disabled=g.done;
 $('cursorAttack').disabled=g.done;
 $('cursorReload').disabled=g.done||!a;
 $('cursorSelect').disabled=g.done||!u;
 $('cursorSelect').textContent=u?(u.team==='friendly'?'Command '+u.name:'Target '+unitName(u)):'Select unit at cursor';
 for(const cell of $('board').querySelectorAll('[data-square]')){
  cell.classList.toggle('cursor',cell.dataset.square===E.key(cursor.x,cursor.y));
 } // visual cursor
 if(announce)$('cursorSpeech').textContent=keyboardLocked?(squareAt(cursor.x,cursor.y)?.getAttribute('aria-label')||msg):msg;
} // refreshCursor
function setCursor(x,y){
 if(!E.inBounds(g,x,y)){$('cursorSpeech').textContent='Battlefield edge. '+E.coord(cursor.x,cursor.y);return;} // boundary
 cursor={x,y};refreshCursor(true);revealCursor();A.play('select');
} // setCursor
function selectCursor(restoreFocus=true){
 const u=cursorUnit();if(!u||g.done)return;
 if(u.team==='friendly')commandUnit(u.id);else targetId=u.id;
 render();report(u.team==='friendly'?'Commanding '+u.name:'Targeting '+unitName(u)+'. '+$('targetInfo').textContent);if(restoreFocus===true){if(keyboardLocked)focusControl('cursorPad');else revealCursor();} // preserve command panel focus
} // selectCursor
function render(){
 $('utilityAction').disabled=g.done||!E.missionAbilities(g,active()).length;
 $('overwatchAction').disabled=g.done||!E.weaponsFor(active()).some(w=>E.overwatchPreview(g,active(),w).available);
 for(const [id,type] of [['aimAction','aim'],['braceAction','brace'],['evadeAction','evade']]){
  const p=E.tacticalPreview(g,active(),type);$(id).disabled=!p.available;$(id).title=p.reasons.join('. ');
 } // tactical buttons
 $('threatResult').textContent='';
 $('undoMove').disabled=g.done||!g.movementHistory?.length;
 const friends=g.units.filter(u=>u.team==='friendly'&&E.alive(u)), enemies=playerView().units.filter(u=>u.team==='enemy'&&E.alive(u));
 options($('unit'),friends.map(u=>[u.id,u.name]),unitId);unitId=$('unit').value;
 options($('target'),enemies.map(u=>[u.id,unitName(u)]),targetId);targetId=$('target').value;
 const a=active(),b=target(),end=E.outcome(g);
 $('missionObjective').hidden=!g.objective;$('missionObjective').textContent=g.objective?E.objectiveStatus(g):''; // explicit objective progress
 g.done=!!end;if(g.done&&voiceControl?.isArmed())voiceControl.stop('Mission complete. Voice listening off.');$('round').textContent=end||(g.missionTitle??g.scenarioName)+'. Round '+g.round+(g.objective?'. '+E.objectiveStatus(g):'');
 $('mobileStatus').textContent=(end||'Round '+g.round)+(a?' · '+a.name+' '+E.coord(a.x,a.y)+' · AP '+a.ap+' · MP '+a.mp+' · Armor '+a.hp+'/'+a.max+' · Energy '+a.energy:' · No surviving friendly units');
 $('mobileActions').disabled=g.done||!a;
 $('targetingMode').disabled=g.done||!a;
 $('mobileEnd').disabled=g.done;
 $('stats').textContent=a?a.name+' at '+E.coord(a.x,a.y)+'. Armor '+a.hp+' of '+a.max+'. Movement '+a.mp+'. Actions '+a.ap+'.'+tacticalText(a)+buildInfo(a):'No surviving friendly units.';
 $('targetInfo').textContent=a&&b?describe(a,b):'No target available.';
 const buttons=$('weapons');buttons.replaceChildren();
 for(const w of E.attacksFor(a)){
  const btn=document.createElement('button');const preview=E.attackPreview(a,b,w,playerView());
  btn.textContent=(w.melee?'Melee, ':'')+w.name+' (range '+w.min+' to '+w.max+', '+preview.cost+' AP, '+w.type+') '+(b?forecast(preview,b):w.damage+' base damage.')+weaponResources(a,w)+(preview.available?'':', unavailable: '+preview.reasons.join('. '))+blastText(a,b,w,preview);
  btn.dataset.weapon=w.id;
  btn.disabled=g.done||!a||!b||!E.canFire(a,b,w,playerView());
  btn.onclick=async()=>{
   if(!await dispatchCommand('fireWeapon',{unit:a,target:b,weapon:w} /* selected weapon */)){btn.focus({preventScroll:true});return;} // restore canceled weapon selection
   const next=[...$('weapons').querySelectorAll('button')].find(el=>el.dataset.weapon===w.id&&!el.disabled);
   if(next)next.focus({preventScroll:true});else focusControl('fireResult');
  }; // fire handler
  buttons.append(btn);
 } // weapons
 const view=playerView();
 const dest=a&&E.alive(a)&&!g.done?E.reachable(view,a):[];
 const watchers=view.units.filter(u=>!g.done&&E.alive(u)&&u.overwatch&&u.rp>0);
 const alliedWatch=watchers.some(u=>u.team==='friendly');
 const enemyWatch=watchers.some(u=>u.team==='enemy');
 const hypothetical=p=>({...playerView(),units:playerView().units.map(u=>u===a?{...a,...p}:u)}); // projected positions
 const clear= a&&b?dest.filter(p=>E.sight({...a,...p},b,hypothetical(p))):[];
 const firing=dest.filter(p=>E.attacksFor(a).some(w=>E.canFire({...a,...p},b,w,hypothetical(p))));
 $('losAdvice').textContent=a&&b&&!g.done?(clear.length?'Reachable positions with clear line of sight: '+clear.map(p=>E.coord(p.x,p.y)).join(', ')+'. '+(firing.length?'Within at least one weapon range: '+firing.map(p=>E.coord(p.x,p.y)).join(', ')+'.':'None within weapon range.'):'No reachable position has clear line of sight to '+unitName(b)+'.'):'';
 const old=$('destination').value;
 options($('destination'),dest.map(p=>[E.key(p.x,p.y),E.coord(p.x,p.y)+', '+relative(a,p)+', cost '+p.cost+(b?', '+losText({...a,...p},b,hypothetical(p)):'')]),old);
 $('move').disabled=!dest.length;
 for(const btn of $('directions').querySelectorAll('button')){
  const [dx,dy]=btn.dataset.dir.split(',').map(Number);
  btn.disabled=g.done||!a||!dest.some(p=>p.x===a.x+dx&&p.y===a.y+dy&&p.cost===1);
 } // direction controls
 $('end').disabled=g.done;$('unit').disabled=!friends.length||g.done;$('target').disabled=!enemies.length||g.done;
 $('destination').disabled=!dest.length;
 const board=$('board');
 board.style.gridTemplateColumns='repeat('+(g.width+1)+',minmax(0,1fr))';
 board.style.setProperty('--rows',g.height+1);
 board.style.setProperty('--cols',g.width+1);
 board.style.setProperty('--map-ratio',String((g.width+1)/(g.height+1)));
 const oldCells=new Map([...board.querySelectorAll('[data-square]')].map(el=>[el.dataset.square,el]));
 const firstBuild=oldCells.size===0;
 const blockers=a&&b?E.sightBlockers(a,b,playerView()):[];
 function axis(label){
  const cell=document.createElement('span');cell.className='axis';cell.setAttribute('aria-hidden','true');cell.textContent=label;board.append(cell);
 } // axis
 if(firstBuild){
  const menu=document.createElement('button');
  menu.id='boardMenu';
  menu.type='button';
  menu.textContent='Menu';
  menu.setAttribute('aria-label','Menu, open commands');
  menu.setAttribute('aria-controls','panel-view');
  menu.onclick=openCommandPanel; // jump to command navigation
  board.append(menu);
  for(let x=0;x<g.width;x++)axis(String(x+1));
 } // axis header 
 for(let y=0;y<g.height;y++){
 if(firstBuild)axis(String.fromCharCode(65+y));
 for(let x=0;x<g.width;x++){
  const cell=oldCells.get(E.key(x,y))||document.createElement('button'),u=playerView().units.find(u=>E.alive(u)&&u.x===x&&u.y===y);
  const object=E.objectAt(g,x,y);
  cell.className=object?'mission-object':u?u.team+(u.id===unitId?' selected':''):E.wallsOf(g).has(E.key(x,y))?'wall':'empty';
  if(u&&u.id===targetId)cell.classList.add('targeted');
  if(blockers.some(p=>p.x===x&&p.y===y))cell.classList.add('los-blocker');
  const type=E.terrainOf(g).get(E.key(x,y));
  if(type)cell.classList.add(E.coverType(x,y,view)==='low'?'low-cover':'full-cover');
  cell.dataset.square=E.key(x,y);
  cell.type='button';
  const p=dest.find(p=>p.x===x&&p.y===y);
  if(p)cell.classList.add('reachable');
  const open=!type&&!u&&!object;
  const green=open&&alliedWatch&&coveredBy(view,'friendly',null,x,y);
  const red=open&&enemyWatch&&coveredBy(view,'enemy',a,x,y);
  if(green)cell.classList.add('ally-watch');
  if(red)cell.classList.add('enemy-watch');
  const mode=$('verbosity').value;
  const historical=contactAt(x,y);
  if(historical&&!u)cell.classList.add('last-known');
  const short=E.coord(x,y)+', '+(u?(u.team==='friendly'?'friendly ':'enemy ')+unitName(u)+(u.id===unitId?', active':u.id===targetId?', targeted':''):object?'mission object '+object.name+', '+object.hp+' of '+object.max+' armor':type?type+', '+E.coverType(x,y,g)+' cover':'open')+(historical?'. '+historical:'');
  const description=mode==='brief'?short:u?.team==='enemy'&&g.fog?.electronicWarfare?short+(a?' '+describe(a,u):''):u?short+'. Armor '+u.hp+' of '+u.max+(u.team==='friendly'?'. Energy '+u.energy+' of '+u.maxEnergy:'')+'. Movement '+u.mp+'. Actions '+u.ap+'. '+tacticalText(u)+' '+(a&&u.team==='enemy'?describe(a,u):'')+(mode==='full'?'. '+intelligence(u):''):short+(p?', reachable, cost '+p.cost:object?', blocks movement, targetable':!type?', not reachable':'');
  const warning=overwatchWarning(view,a,p);
  const coverage=(green?' Allied overwatch.':'')+(red&&!warning?' Enemy overwatch.':'');
  cell.setAttribute('aria-label',description+coverage+(warning?' '+warning:''));
  cell.onfocus=()=>{cursor={x,y};refreshCursor(false);revealCursor();}; // keyboard focus
  cell.onclick=()=>activateSquare(x,y); // contextual activation
  cell.onkeydown=event=>{
   const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[event.key];
   if(d){event.preventDefault();const next=board.querySelector('[data-square="'+E.key(x+d[0],y+d[1])+'"]');if(next)next.focus({preventScroll:true});}
  }; // native button keyboard exploration
  cell.removeAttribute('title');
  const mark=document.createElement('span');mark.className='tile-mark';mark.setAttribute('aria-hidden','true');mark.textContent=object?'◆':u?unitName(u)[0]:type?(type==='rock'?'R':type==='scrap barricade'?'S':'B'):historical?'?':E.coord(x,y);cell.replaceChildren(mark);if(firstBuild)board.append(cell);
 } // board cells
 } // board rows
 refreshCursor();
} // render
function finish(){
 const end=E.outcome(g);if(end&&!g.done){g.done=true;voiceControl?.stop('Mission complete. Voice listening off.');report(end,end.startsWith('Victory')?'victory':'defeat');if(!campaignBattle)void computer.enqueue([72],{scope:'combat',priority:2});} // end
 if(end&&campaignBattle){campaign.finish(g);$('restart').textContent='Return to command center and review debrief';} // persist terminal result exactly once
} // finish
function planShot(){
 const msg=E.firingPlan(g,active(),target(),cursor.x,cursor.y);
 $('threatResult').textContent=msg;
 announceAction(msg);
} // planShot
function assessCursor(){
 if(!g||$('game').hidden)return;
 const view=playerView();
 const result=E.assessThreat({...view,units:view.units.filter(unit=>intel(unit)>=3)},active(),cursor.x,cursor.y);
 if(view.units.some(unit=>intel(unit)<3))result.message+=' Unscanned contacts are excluded from damage estimates.';
 const threats=active()?E.movementThreat(playerView(),active(),cursor.x,cursor.y):[];
 if(threats.length)result.message+=' Reaction danger along movement path: '+threats.map(t=>t.enemy+' at '+t.position+(t.weapon?', '+t.weapon:'')).join('; ')+'.';
 $('threatResult').textContent=result.message;
 announceAction(result.message);
} // assessCursor
function undoLastMove(context={}){
 const result=E.undoMovement(g);
 if(result.ok){
  friendlyCycle=null;unitId=result.unit.id;cursor={x:result.unit.x,y:result.unit.y};render();if(context.source==='console')revealCursor();else returnSquare(cursor.x,cursor.y);
 } // restore position and command
 delay=0;report(result.message,result.ok?'select':'');return result.ok;
} // undoLastMove
function moveTo(x,y,reply){
 friendlyCycle=null;
 delay=0;observations=[];
 const a=active();if(g.done||!a)return false;
 const result=E.resolveAction(g,a,{type:'move',x,y});
 if(!result.ok){
  let reasons=result.reasons;
  if(reply&&reasons.includes('Destination unreachable')){
   const route=E.reachable(playerView(),{...a,mp:g.width*g.height} /* public route, no budget cap */).find(p=>p.x===x&&p.y===y);
   if(route&&route.cost>a.mp)reasons=['Requires '+route.cost+' movement points; '+a.mp+' remaining'];
  } // expose only reachable public geometry, never hidden blockers
  report(reasons.join('. '));reply?.(rejectionReason(reasons));return false;
 } // rejected movement
 batching=true;
 const messages=g.fog?reportObservations():[result.message,...result.reactions.map(reaction=>reaction.message)];
 if(!g.fog)E.reportMove(result,report);
 cursor={x:a.x,y:a.y}; // follow actual position even if interrupted by overwatch
 finish();render();revealCursor();batching=false;
 announceAction([...messages,E.outcome(g)].filter(Boolean).join(' '));
 if(document.activeElement.disabled)focusControl('unit');
 return true;

} // moveTo
let lastEncounter=null;
function start(restart=false,preparedCampaignGame=null){
 voiceControl?.stop();friendlyCycle=null;
 stopPhase();computer.clear('combat');lastPhaseSummary='';
 let next;
 try{if(preparedCampaignGame){next=preparedCampaignGame;}else{const config=restart&&lastEncounter?lastEncounter:encounterConfig();next=E.newGame(Date.now(),G.getLoadouts(),config);lastEncounter=config;}}catch(error){if(!$('garage').hidden)$('garageStatus').textContent=error.message;else $('deploymentStatus').textContent=error.message;return;} // validate before launch
 campaignBattle=!!preparedCampaignGame;
 $('campaign').hidden=true;$('campaignBattleStatus').hidden=!campaignBattle;$('campaignBattleStatus').textContent='';
 $('restart').textContent=campaignBattle?'Abandon contract and return to command center':'Restart mission with same loadouts';
 $('missionGarage').hidden=campaignBattle;$('missionMenu').hidden=campaignBattle;
 setTargetingMode(false);keyboardLocked=false;$('cursorPad').classList.remove('locked');$('cursorPad').hidden=true;clearTimeout(actionTimer);lastAction='';$('actionSpeech').textContent='';
 g=next;pendingClarification=null;consoleHistory.clear();$('commandForm').reset();$('consoleResult').textContent='';$('typedConsole').open=false;beginReport();$('board').replaceChildren();$('threatResult').textContent='';$('garage').hidden=true;unitId=g.units.find(u=>u.team==='friendly').id;targetId=playerView().units.find(u=>u.team==='enemy')?.id??'';cursor={x:active().x,y:active().y};delay=0;combatLog.clear();$('fireResult').textContent='';$('scanResult').textContent='';$('setup').hidden=true;$('game').hidden=false;syncMusicScreen();document.body.classList.add('in-mission');document.documentElement.classList.add('in-mission');$('panel-mission').append($('accessibilitySettings'),$('commandHelp'),$('audioSettings'));setExpanded(false);showPanel('unit');render();setZoom(0);report((g.missionTitle??g.scenarioName)+' started. '+g.width+' columns, '+g.height+' rows. Round 1. Explore the battlefield.'+(g.objective?' '+E.objectiveStatus(g):'')+(g.fog?' Fog of war. '+(targetId?'Enemy contacts detected.':'No enemy contacts at deployment.'):''),'turn');squareAt(cursor.x,cursor.y)?.focus({preventScroll:true});
 void computer.enqueue([campaignBattle?3:71],{scope:'combat'}); // actual successful initialization
} // start
$('start').onclick=()=>{A.init();start();}; // start button
$('restart').onclick=()=>campaignBattle?exitMission(false):start(true);
function exitMission(toGarage){
 if(campaignBattle){
  if(!g.done&&!confirm('Abandon this contract? No payment; ammunition, armor damage and operation time will be recorded.'))return;
  if(!campaign.finish(g,!g.done))return;
 }else if(!g.done&&!confirm('End the current playtest? Your garage loadouts will be kept.'))return; // sandbox exit unchanged
 pendingClarification=null;voiceControl?.stop();radio.stop('Mission closed');
 stopPhase();computer.clear('combat');
 if($('squareMenu').open)closeActions(false);
 keyboardLocked=false;$('cursorPad').hidden=true;setTargetingMode(false);clearTimeout(actionTimer);$('actionSpeech').textContent='';$('game').hidden=true;document.body.classList.remove('in-mission');document.documentElement.classList.remove('in-mission');
 $('setup').before($('accessibilitySettings'),$('commandHelp'),$('audioSettings'));
 if(campaignBattle){campaignBattle=false;campaign.open({debrief:true});}else if(toGarage)G.showGarage();else G.showSetup();
 syncMusicScreen();
} // exitMission
$('missionGarage').onclick=()=>exitMission(true);
$('missionMenu').onclick=()=>exitMission(false);
for(const scenario of scenarios){const option=document.createElement('option');option.value=scenario.id;option.textContent=scenario.name+' ('+scenario.width+' by '+scenario.height+')';$('scenario').append(option);} // scenario choices
function roster(team){
 return Array.from({length:maxSquadSize},(_,i)=>$(team+'Slot'+i).value).filter(Boolean);
} // roster
function encounterConfig(){
 const config=composeEncounter($('scenario').value,roster('friendly'),roster('enemy'));
 const levels=[];
 for(let i=0;i<maxSquadSize;i++)if($('enemySlot'+i).value)levels.push(Number($('training'+i).value));
 config.units.filter(u=>u.team==='enemy').forEach((u,i)=>{u.tacticalIntelligence=levels[i]||E.training[u.build]||3;}); // preserve occupied slot order
 return config;
} // encounterConfig
function refreshEncounter(){
 const f=roster('friendly'),e=roster('enemy');
 for(let i=0;i<maxSquadSize;i++){
  const build=$('enemySlot'+i).value,level=$('training'+i);
  level.disabled=!build;
  level.options[0].textContent=build?'Default level '+E.training[build]+', '+(20*E.training[build])+'% overwatch awareness':'Default for mech';
 } // announce defaults
 let error='';
 try{encounterConfig();}catch(ex){error=ex.message;} // validate
 $('encounterSummary').textContent=f.length+' friendly versus '+e.length+' enemy combatants.';
 G.refreshDeployment([...f,...e],error);
} // refreshEncounter
function createRoster(team){
 const holder=$(team+'Roster');
 for(let i=0;i<maxSquadSize;i++){
  const id=team+'Slot'+i,label=document.createElement('label'),select=document.createElement('select'),wrap=document.createElement('div');
  label.htmlFor=id;label.textContent=(team==='friendly'?'Friendly':'Enemy')+' slot '+(i+1);
  select.id=id;
  for(const entry of [{id:'',name:'Empty',description:'No combatant'},...combatants]){
   const opt=document.createElement('option');opt.value=entry.id;opt.textContent=entry.name+(entry.id?' - '+entry.description:'');select.append(opt);
  } // choices
  select.onchange=refreshEncounter;wrap.append(label,select);holder.append(wrap);
  if(team==='enemy'){
   const level=document.createElement('select'),caption=document.createElement('label');
   level.id='training'+i;caption.htmlFor=level.id;caption.textContent='Enemy slot '+(i+1)+' tactical intelligence';
   options(level,[['','Default for mech'],[1,'1 Rookie, 20%'],[2,'2 Trained, 40%'],[3,'3 Experienced, 60%'],[4,'4 Veteran, 80%'],[5,'5 Elite, 100%']],'');
   level.onchange=refreshEncounter;wrap.append(caption,level);
  } // enemy training selector
 } // slots
} // createRoster
function defaultRoster(){
 for(let i=0;i<maxSquadSize;i++)$('training'+i).value='';
 const s=scenarioById($('scenario').value);
 for(const team of ['friendly','enemy']){
  const choices=s.units.filter(u=>u.team===team).map(u=>u.build);
  for(let i=0;i<maxSquadSize;i++)$(team+'Slot'+i).value=choices[i]??'';
 } // defaults
 refreshEncounter();
} // defaultRoster
function scenarioInfo(){
 const s=scenarioById($('scenario').value);
 $('scenarioDescription').textContent=s.name+'. '+s.description+' '+s.width+' columns, '+s.height+' rows.'+(s.fog?'':' Full visibility. Enemy positions are visible at deployment.');
 refreshEncounter();
} // scenarioInfo
createRoster('friendly');createRoster('enemy');
G.initGarage(()=>start(),()=>A.play('install'));
$('scenario').onchange=scenarioInfo;
$('defaultRoster').onclick=defaultRoster;
$('scenario').value='first-contact'; // default browser playtest
defaultRoster();scenarioInfo();
function applyAudioPreferences(){
 A.settings($('sound').checked,Number($('volume').value)/100);
 A.voiceSettings($('assistantVoice').checked,Number($('voiceVolume').value)/100,Number($('voiceRate').value));
 radio.volume();computer.settings();
 $('testComputer').disabled=!computer.enabled();
 music.settings($('musicEnabled').checked,Number($('musicVolume').value)/100,$('musicDuck').checked);
 $('testSound').disabled=!$('sound').checked||!Number($('volume').value);
 audioStatus();
} // applyAudioPreferences
bindAudioPreferences($,applyAudioPreferences,()=>localStorage);
music.setHidden(document.hidden);
syncMusicScreen();
const screenObserver=new MutationObserver(syncMusicScreen);
for(const id of ['setup','garage','game','campaign','titleScreen'])screenObserver.observe($(id),{attributes:true,attributeFilter:['hidden']} /* screen visibility */);
$('unit').onchange=()=>{friendlyCycle=null;commandUnit($('unit').value);A.play('select');render();const a=active();if(a){cursor={x:a.x,y:a.y};refreshCursor(false);revealCursor();} // follow newly commanded unit
 report($('stats').textContent);}; // unit selection
$('target').onchange=()=>{targetId=$('target').value;A.play('select');render();const b=target();if(b){cursor={x:b.x,y:b.y};refreshCursor(false);revealCursor();} // follow explicitly selected target
 report($('targetInfo').textContent);}; // target selection
$('move').onclick=()=>{const [x,y]=$('destination').value.split(',').map(Number);dispatchCommand('moveTo',{x,y} /* chosen destination */);}; // destination selector
for(const btn of $('directions').querySelectorAll('button'))btn.onclick=()=>{const [dx,dy]=btn.dataset.dir.split(',').map(Number),a=active();dispatchCommand('moveTo',{x:a.x+dx,y:a.y+dy} /* adjacent square */);}; // direction handler
function scanBattlefield(){
 const a=active();const msg='Round '+g.round+'. '+playerView().units.filter(E.alive).map(u=>a?describe(a,u):u.name+' at '+E.coord(u.x,u.y)).join('. ')+'.'+(g.fog?' '+(playerView().units.some(unit=>unit.team==='enemy'&&E.alive(unit))?'Current enemy contacts included.':'No current enemy contacts.')+' '+E.lastKnown(g,'friendly').map(contact=>'Last known: '+contact.name+' at '+E.coord(contact.x,contact.y)+', round '+contact.round+'.').join(' '):'');
 $('scanResult').textContent=msg;report(msg,'',{type:'intel'} /* scan report */);
} // scanBattlefield
function scanTerrain(){
 const a=active();if(!a)return;
 const view=playerView();
 const obstacles=[...E.terrainOf(view)].map(([key,type])=>{
  const [x,y]=key.split(',').map(Number);
  return {x,y,type};
 }).filter(square=>E.distance(a,square)<=4).sort((left,right)=>E.distance(a,left)-E.distance(a,right));
 const nearby=obstacles.map(square=>square.type+', '+E.coverType(square.x,square.y,view)+' cover at '+E.coord(square.x,square.y)+', '+relative(a,square));
 const msg='Terrain near '+a.name+'. '+(nearby.length?nearby.join('. ')+'.':'No obstacles within four squares.')+' '+E.reachable(view,a).length+' reachable destinations.';
 $('scanResult').textContent=msg;report(msg,'',{type:'intel'} /* terrain report */);
} // scanTerrain
async function endFriendlyRound(context={}){
 pendingClarification=null;friendlyCycle=null;
 if(g.done)return;
 if(phasePlaying)stopPhase();
 const ready=radio.settle();
 setTargetingMode(false);delay=0;clearTimeout(actionTimer);$('actionSpeech').textContent='';$('cursorSpeech').textContent='';
 observations=[];
 const before=(g.fog?g.units.filter(unit=>unit.team==='friendly'):g.units).map(u=>({id:u.id,name:u.name,team:u.team,hp:u.hp,max:u.max}));
 const startIndex=battleReport.actions.length,entries=[],mode=$('phaseMode').value;
 batching=true;phaseCollecting=true;
 try{
  E.enemyRound(g,(msg,sound)=>{if(!g.fog){entries.push(msg);report(msg,sound);}}); // raw events remain in diagnostic actions
  if(g.fog)entries.push(...reportObservations());
  finish();
  if(!g.done)report('Round '+g.round+'. Friendly turn.','turn');
 }finally{batching=false;phaseCollecting=false;} // logging remains synchronous
 const summary=phaseSummary(before,g.units,E.outcome(g),g.round,{fog:!!g.fog})+(g.objective?' '+E.objectiveStatus(g):'');
 lastPhaseSummary=summary;
 const actions=battleReport.actions.slice(startIndex);
 const contacts=takeContacts(unitId);
 $('announcement').textContent=summary;
 render();
 // Combat is already resolved. Audio playback never blocks command availability.
 if(g.done){if(keyboardLocked)leaveKeyboardMode();focusControl('restart');}
 else if(context.source==='console'){} /* keep the console focus */
 else if(keyboardLocked)returnSquare();else $('mobileEnd').focus({preventScroll:true});
 const events=g.fog?compactEvents(observations):mode==='cinematic'?cinematicEvents(actions,g.units):sequentialEvents(actions,g.units);
 const voice=$('assistantVoice').checked&&A.voiceAvailable();
 const fallback=!voice||mode==='instant'||mode==='detailed';
 if(fallback){
  const speech=mode==='instant'?[]:mode==='detailed'?entries:events.filter(event=>event.text).map(event=>event.text);
  announceAction([...speech,summary].join(' '));
 } // retain accessible phase announcements
 if(!g.fog&&mode==='cinematic'&&voice){
  for(const event of actions.filter(e=>e.reaction&&e.result?.ok)){const actor=g.units.find(u=>u.id===event.actor),target=g.units.find(u=>u.id===event.target?.id);events.push({text:(actor?.name??'Friendly mech')+' overwatch. '+(event.result.critical?'Critical hit. ':event.result.hit?'Hit. ':'Miss. ')+(target?.name??'Target')+'. '+event.result.damage+' total Armor damage.'});} // reaction summary
  for(const old of before.filter(u=>u.team==='friendly'&&u.hp>0)){
   const now=g.units.find(u=>u.id===old.id);
   if(now.hp<=0)events.push({text:old.name+' lost.'});
   else if(now.hp<=old.max*.25&&now.hp<old.hp)events.push({text:'Armor critical. '+old.name+'.'});
   else if(old.hp-now.hp>=old.max*.3)events.push({text:'Heavy damage. '+old.name+'.'});
  } // important warnings
  if(before.some(u=>u.team==='enemy'&&u.hp>0&&g.units.find(v=>v.id===u.id)?.hp<=0))events.push({text:'Target eliminated.',key:'target_eliminated'});
 } // cinematic voice
 const sequence=fallback?events.filter(event=>event.sound||event.radioAction).map(event=>({
  sound:event.sound,gain:event.gain,duration:event.duration,radioAction:event.radioAction
 } /* effects and radio only */)):events;
 remainingRadio=new Set(sequence.map(item=>item.radioAction).filter(Boolean));
 const omitted=actions.filter(action=>!remainingRadio.has(action)&&action.type==='attack');
 if(omitted.length)radio.submit(g,omitted,0,'Unobserved or rejected attack');
 phasePlaying=true;$('skipPhase').disabled=false;const token=++phaseToken;
 try{
  if(ready)await ready;
  if(token!==phaseToken)return;
  if(mode!=='instant')await computer.enqueue([74],{scope:'phase'}); // speak before enemy audio, not before engine resolution
  if(token!==phaseToken)return;
  await presenter.run(sequence,{speed:Number($('phaseSpeed').value)} /* playback options */);
  if(token===phaseToken&&contacts.length&&mode!=='instant')await radio.submit(g,contacts);
 } // phase presentation
 finally{
  if(token===phaseToken){
   phasePlaying=false;$('skipPhase').disabled=true;
   if(!fallback)announceAction(summary);
   if(!g.done)void computer.enqueue([73],{scope:'combat'}); // input available, never after terminal result
   computer.pump();
  } // current phase
 } // playback
} // endFriendlyRound
$('end').onclick=()=>endFriendlyRound(); // original native control

let friendlyCycle=null;
function cycleCombatant(team,backward=false,mode='all'){
 if(!g||g.done)return;
 const a=active(),friendly=team==='friendly';
 // Keep a fixed origin during consecutive friendly cycling so selection does not bounce between two mechs.
 if(friendly&&(mode==='nearest'||friendlyCycle?.selected!==a?.id||friendlyCycle?.mode!==mode))friendlyCycle={origin:a,selected:a?.id,mode};
 if(!friendly)friendlyCycle=null;
 const origin=friendly?friendlyCycle.origin:a;
 const next=E.selectRankedTarget(g,origin,friendly?unitId:targetId,mode,backward,team);
 if(!next){$('cursorSpeech').textContent=(g.fog&&!friendly?'No detected enemy contacts':'No other '+(friendly?'friendly mechs':'enemies'))+(mode==='clear'?' with line of sight from '+origin?.name:'')+'.';return;} // empty list
 if(friendly){commandUnit(next.id);friendlyCycle.selected=next.id;}else targetId=next.id;
 cursor={x:next.x,y:next.y,fromCombatantShortcut:true}; // next arrow starts at the commanded mech
 render();revealCursor();A.play('select');
 const details=origin?describe(origin,next):next.name;
 const availability=!friendly&&a?E.attacksFor(a).map(w=>({w,p:E.attackPreview(a,next,w,playerView())})).filter(({p})=>p.available).map(({w,p})=>w.name+'. '+forecast(p,next)+(w.indirect?' Indirect fire.':'')+weaponResources(a,w)):[];
 const suffix=friendly?' Energy '+next.energy+' of '+next.maxEnergy+'. '+next.ap+' AP, '+next.mp+' MP. '+tacticalText(next):availability.length?' Available weapons: '+availability.join('; ')+'.':' No weapons currently available.';
 $('cursorSpeech').textContent=(friendly?'Commanding ':mode==='nearest'?'Nearest enemy: ':'Targeting ')+details+'. '+suffix;
} // cycleCombatant
// Navigation remains cursor-only until the player explicitly activates or moves.
function exploreDirection(dx,dy,fromKeyboard){
 if(fromKeyboard&&cursor.fromCombatantShortcut){
  const a=active();
  if(a)cursor={x:a.x,y:a.y} /* resume from active mech */;
  refreshCursor(false);
 } // consume shortcut jump
 setCursor(cursor.x+dx,cursor.y+dy);
} // exploreDirection
function readCurrentSquare(){
 $('cursorSpeech').textContent=squareAt(cursor.x,cursor.y)?.getAttribute('aria-label')||$('cursorInfo').textContent;
} // readCurrentSquare
function readKeyboardHelp(){
 if($('game').hidden)announceAction($('keyboardHelp').textContent);
 else $('cursorSpeech').textContent=$('keyboardHelp').textContent;
} // readKeyboardHelp
function openCursorAttack(context){
 if(!g.done)openActions(cursor.x,cursor.y,false,true,false,false,context.event?.currentTarget??null);
} // openCursorAttack
function openCursorReload(context){
 const a=active();
 if(a&&!g.done)openActions(a.x,a.y,true,false,false,false,context.event?.currentTarget??null);
} // openCursorReload
function openCursorActivation(context){
 activateSquare(cursor.x,cursor.y,context.event?.currentTarget??null);
} // openCursorActivation
$('targetingMode').onclick=()=>{if(!g.done){setTargetingMode(!targetingMode);$('cursorSpeech').textContent=targetingMode?'Targeting mode. Activate a square to choose a weapon.':'Movement mode.';} /* available */}; // mobile targeting
function loadCommandPreferences(){
 try{
  const detail=localStorage.getItem('tactical-mech.verbosity');
  if(['brief','tactical','full'].includes(detail))$('verbosity').value=detail;
  $('singleKeyShortcuts').checked=localStorage.getItem('tactical-mech.singleKeyShortcuts')!=='off';
 }catch{ /* use markup defaults */ } // unavailable storage
} // loadCommandPreferences
function syncShortcutLabels(){
 for(const command of commands){
  const element=$(command.control);
  if(!element||!command.shortcut)continue;
  if(!$('singleKeyShortcuts').checked&&command.shortcut.length===1)element.removeAttribute('aria-keyshortcuts');
  else element.setAttribute('aria-keyshortcuts',command.shortcut);
 } // expose currently supported shortcuts
 $('keyboardHelp').textContent=keyboardHelpText($('singleKeyShortcuts').checked)+($('singleKeyShortcuts').checked?'':' Unmodified letter shortcuts are currently disabled.');
} // syncShortcutLabels
loadCommandPreferences();
syncShortcutLabels();
$('verbosity').onchange=()=>{
 try{localStorage.setItem('tactical-mech.verbosity',$('verbosity').value);}catch{ /* session only */ } // save
 if(g)render();
}; // persisted tile detail
$('singleKeyShortcuts').onchange=()=>{
 try{localStorage.setItem('tactical-mech.singleKeyShortcuts',$('singleKeyShortcuts').checked?'on':'off');}catch{ /* session only */ } // save
 syncShortcutLabels();
}; // speech-input safe shortcut preference
$('squareMenu').addEventListener('cancel',event=>{event.preventDefault();closeActions();}); // Escape
$('squareMenu').addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
 const items=[...$('squareMenu').querySelectorAll('button')];
 const i=items.indexOf(document.activeElement);
 event.preventDefault();items[(i+(event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1)+items.length)%items.length]?.focus();
}); // menu keyboard

function audioStatus(){
 const status=A.status();if($('audioStatus').textContent!==status)$('audioStatus').textContent=status;
} // audioStatus
window.addEventListener('gameaudiochange',audioStatus);
function activateAudio(event){
 if(!event.isTrusted)return;
 if(event.type==='keydown'&&(event.repeat||isModifierKey(event.key)))return;
 if($('sound').checked||pilotControls.enabled.checked||$('musicEnabled').checked||computer.enabled()){
  A.init().then(ok=>{audioStatus();if(ok)computer.activate();});
 } // music and radio work even when effects are off
 music.activate(A.musicContext());
} // activateAudio
document.addEventListener('click',activateAudio,true);
document.addEventListener('keydown',activateAudio,true);
$('testComputer').onclick=()=>{if(computer.enabled())A.init().then(ok=>{if(ok){computer.activate();void computer.enqueue([114],{scope:'test'});}});}; // explicit accessible sample
$('testSound').onclick=()=>{
 A.init().then(ok=>{audioStatus();if(ok)A.play('test');else $('audioStatus').textContent='Audio could not start. Try activating Test sound again.';}); // explicit effects test
}; // test audio

// Focus can reveal a control only inside its own scroll region.
$('game').addEventListener('focusin',event=>{
 if($('board').contains(event.target))revealIn($('battlefield'),event.target);
 else if($('missionControls').contains(event.target))revealIn($('missionControls'),event.target,false,false);
}); // bounded focus routing
function enterKeyboardMode(){
 if(!g||$('game').hidden)return;
 if($('squareMenu').open)closeActions(false);
 keyboardLocked=true;$('cursorPad').hidden=false;$('cursorPad').classList.add('locked');
 focusControl('cursorPad');
 $('cursorSpeech').textContent=squareAt(cursor.x,cursor.y)?.getAttribute('aria-label')||E.coord(cursor.x,cursor.y);
} // enterKeyboardMode
function leaveKeyboardMode(backward=false){
 keyboardLocked=false;$('cursorPad').classList.remove('locked');
 if(backward)focusControl('returnSquare');else focusControl('keyboardMode');
 $('cursorSpeech').textContent='Battlefield keyboard mode exited.';
} // leaveKeyboardMode
$('cursorPad').addEventListener('focus',()=>{keyboardLocked=true;$('cursorPad').classList.add('locked');}); // keyboard mode entry
$('cursorPad').addEventListener('blur',()=>{
 // A contextual dialog temporarily takes focus. Preserve mode until it closes.
 if(!$('squareMenu').open&&!menuOrigin){keyboardLocked=false;$('cursorPad').classList.remove('locked');$('cursorPad').hidden=true;} // ordinary focus departure
}); // blur
// All static tactical command controls and shortcut handlers dispatch the same command IDs.
const dispatchCommand=createCommandDispatcher({
 keyboard:enterKeyboardMode,console:()=>openCommandConsole(),
 consoleHelp:context=>consoleInfo(orderHelp(context.topic)),
 consoleSquad:()=>consoleInfo('Friendly squad: '+(consoleContext().units.map(unit=>unit.name+(unit.id===unitId?' (active)':'')).join('; ')||'None remaining')+'.'),
 consoleAP:context=>consoleInfo(context.unit.name+': '+context.unit.ap+' of '+context.unit.maxAP+' AP.'),
 consoleContacts:context=>consoleInfo(contactReport(g,context.unit,context.filter)+(g.objective?' '+E.objectiveStatus(g):'')),
 consolePosition:context=>{
  const subject=context.unit??context.target;
  return consoleInfo((subject.team==='friendly'?subject.name:unitName(subject))+': '+E.coord(subject.x,subject.y)+'.');
 }, // text and AT only, no game-generated voice

 consoleWeapons:()=>{
  const u=active();
  if(!u)return consoleInfo('No active friendly mech.');
  return consoleInfo(u.name+' equipped weapons: '+(E.weaponsFor(u).map(w=>w.name).join('; ')||'None')+'. Other attacks: '+(E.attacksFor(u).filter(w=>!E.weaponsFor(u).some(weapon=>weapon.id===w.id)).map(w=>w.name).join('; ')||'None')+'.');
 } /* public friendly loadout */,
 commandMech:()=>{report('Commanding '+active().name);return true;} /* explicit selection */,
 inspectSquare:context=>{cursor={x:context.x,y:context.y};refreshCursor(false);revealCursor();const msg=squareAt(cursor.x,cursor.y)?.getAttribute('aria-label')??$('cursorInfo').textContent;$('cursorSpeech').textContent=msg;return msg;} /* inspect without moving */,
 returnSquare:()=>returnSquare(),
 north:context=>exploreDirection(0,-1,context.source==='keyboard'),south:context=>exploreDirection(0,1,context.source==='keyboard'),
 west:context=>exploreDirection(-1,0,context.source==='keyboard'),east:context=>exploreDirection(1,0,context.source==='keyboard'),
 activate:openCursorActivation,home:context=>{
  const a=active();
  if(a){if(context.source==='keyboard')setCursor(a.x,a.y);else returnSquare(a.x,a.y);} // keep original focus behavior
 } /* jump to mech */,target:()=>{const b=target();if(b)setCursor(b.x,b.y);} /* target cursor */,
 select:()=>selectCursor(),move:()=>{dispatchCommand('moveTo',{x:cursor.x,y:cursor.y} /* cursor destination */);revealCursor();} /* move to cursor */,
 friendlyNearest:context=>cycleCombatant('friendly',!!context.backward,'nearest'),
 friendlyClear:context=>cycleCombatant('friendly',!!context.backward,'clear'),
 friendlyAll:context=>cycleCombatant('friendly',!!context.backward,'all'),
 enemyNearest:context=>cycleCombatant('enemy',!!context.backward,'nearest'),
 enemyClear:context=>cycleCombatant('enemy',!!context.backward,'clear'),
 enemyAll:context=>cycleCombatant('enemy',!!context.backward,'all'),
 status:statusReport,aim:context=>tacticalAction('aim',context.reply),brace:context=>tacticalAction('brace',context.reply),evade:context=>tacticalAction('evade',context.reply),
 overwatch:context=>openWatch(context.event),utility:context=>openUtilities(context.event),
 terrain:scanTerrain,forecast:planShot,danger:assessCursor,undo:undoLastMove,
 attack:openCursorAttack,reload:openCursorReload,coordinates:toggleGridLabels,
 repeat:()=>announceAction(lastAction||'No action result yet.'),help:readKeyboardHelp,readSquare:readCurrentSquare,
 endRound:context=>endFriendlyRound(context),mechActions:openMechActions,scan:scanBattlefield,skip:skipPhase,
 moveTo:context=>moveTo(context.x,context.y,context.reply),
 fireWeapon:context=>fireAt(context.unit,context.target,context.weapon,context.leaveTargeting,context.reply),
 reserveWeapon:context=>reserveWatch(context.unit,context.weapon,context.reply),
 reloadWeapon:context=>reloadAt(context.unit,context.weapon,context.reply),
 useAbility:context=>useUtility(context.unit,context.target,context.ability)
} /* action adapters */);
for(const command of commands){
 const element=$(command.control);
 if(element)element.onclick=event=>dispatchCommand(command.id,{source:'control',event} /* native invocation */);
} // bind visible native controls
function dispatchShortcut(event,scope){
 const command=resolveShortcut(event,{scope,singleKeys:$('singleKeyShortcuts').checked} /* preference */);
 if(!command)return false;
 event.preventDefault();
 if((command.id==='coordinates'||command.id==='console')&&event.repeat)return true;
 // For keyboard dialogs retain original battlefield focus restoration, not a menu invoker.
 dispatchCommand(command.id,{source:'keyboard',backward:command.backward} /* shortcut invocation */);
 return true;
} // dispatchShortcut
$('cursorPad').addEventListener('keydown',event=>{
 if(isModifierKey(event.key)||event.isComposing)return;
 if(event.key==='Escape'){
  event.preventDefault();
  if(phasePlaying)dispatchCommand('skip',{source:'keyboard'} /* explicit skip */);
  return;
 } // stay in battlefield navigation
 if(event.key==='Tab'){event.preventDefault();leaveKeyboardMode(event.shiftKey);return;} // explicit exit
 if(event.key.toLowerCase()!=='f')friendlyCycle=null;
 dispatchShortcut(event,'pad');
}); // scoped gameplay shortcuts
$('game').addEventListener('keydown',event=>{
 if(event.target.hasAttribute('data-square'))dispatchShortcut(event,'square');
}); // G on native map squares
document.addEventListener('keydown',event=>{
 if(!g||$('game').hidden||event.defaultPrevented||document.querySelector('dialog[open]'))return;
 const command=resolveShortcut(event,{scope:'global'} /* explicit global shortcuts */);
 if(!command)return;
 if(command.id==='console'){
  // Explicit console shortcuts also work from form fields, but cannot interrupt confirmations.
  if(document.querySelector('dialog[open]'))return;
 }else if(event.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
 dispatchShortcut(event,'global');
},true); // global modified shortcut

// The console translates only public names to existing dispatcher arguments.
function consoleContext(){
 const view=playerView();
 const descriptor=weapon=>({id:weapon.id,name:weapon.name} /* public equipped weapon */);
 return {width:g.width,height:g.height,activeId:unitId,
  units:view.units.filter(u=>u.team==='friendly'&&E.alive(u)).map(u=>({id:u.id,name:u.name,aliases:[u.name.match(/\((Friendly \d+)\)$/i)?.[1]].filter(Boolean),weapons:E.weaponsFor(u).map(descriptor),attacks:E.attacksFor(u).map(descriptor)} /* friendly loadout */)),
  targets:[...view.units,...(view.objects??[])].filter(u=>u.team==='enemy'&&E.alive(u)).map(u=>{const name=unitName(u);return {id:u.id,name,aliases:[name.match(/\((Enemy \d+)\)$/i)?.[1]].filter(Boolean)} /* current public contact */;}) /* no hidden roster */
 } /* parser input */;
} // consoleContext
function consoleInfo(message){announceAction(message);return message;} // informational command
function consoleFeedback(message,announce=false,log=true){
 $('consoleResult').textContent=message;
 if(log)combatLog.append(message,{type:'console'} /* public command response */);
 if(announce)announceAction(message);
 if(document.activeElement===$('sendOrder'))$('commandInput').focus({preventScroll:true}); // enter the next order or recall history
} // consoleFeedback
function commandRadio(actor,feedback){
 if(!actor||!g.units.some(u=>u.id===actor&&u.team==='friendly'&&E.alive(u)))return;
 // Feedback rows describe an order, not a fabricated successful combat action.
 void radio.submit(g,[{actor,type:'command-feedback',feedback} /* presentation only */],0,phasePlaying?'Enemy presentation active':'');
} // commandRadio
$('openLogConsole').onclick=()=>openCommandConsole(true); // mobile Log access
const commandInput=$('commandInput');
commandInput.addEventListener('input',()=>consoleHistory.resetNavigation()); // editing starts a new draft
commandInput.addEventListener('keydown',event=>{
 if(event.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 if(event.key==='ArrowUp'||event.key==='ArrowDown'){
  event.preventDefault();
  commandInput.value=consoleHistory.navigate(event.key==='ArrowUp'?-1:1,commandInput.value);
  commandInput.setSelectionRange(commandInput.value.length,commandInput.value.length);
 }else if(event.key==='Escape'){
  event.preventDefault();if(pendingClarification){const actor=pendingClarification.unitId;pendingClarification=null;consoleFeedback('Clarification canceled.',true);commandRadio(actor,'canceled');} /* discard unresolved order */ enterKeyboardMode();
 } // return directly to the battlefield
}); // command-line keyboard controls
let consoleBusy=false;
$('commandForm').onsubmit=event=>{
 event.preventDefault();
 const submitted=commandInput.value;
 commandInput.value=''; // every typed submission clears immediately (including failures and cancellation)
 consoleHistory.record(submitted); // retain the original for Up-arrow recall
 if(document.activeElement===$('sendOrder')&&!g?.done)commandInput.focus({preventScroll:true});
 void submitConsoleOrder(submitted);
}; // typed order entry
async function submitConsoleOrder(submitted,source='typed'){
 if(!g||$('game').hidden||document.querySelector('dialog[open]'))return;
 if(consoleBusy){if(source==='typed')consoleFeedback('Another order is still executing. Recall this order with Up to try again.',true);return;} // do not dispatch a concurrent order
 if(g.done){consoleFeedback(campaignBattle?'Mission complete. Return to command center in the Mission panel.':'Mission complete. Restart or return to the menu.',true);return;} // no post-mission orders
 if(source==='voice'){consoleHistory.record(submitted);combatLog.append('Voice order: '+submitted,{type:'console'} /* recognized speech, never an engine observation */);} // voice leaves the typed draft intact
 const view={...consoleContext(),developerMode,source} /* trusted input channel */ ,previous=pendingClarification;
 pendingClarification=null; // a new full order supersedes the pending order
 if(/^(cancel|cancel order|cancel clarification)$/i.test(submitted.trim())){
  consoleFeedback(previous?'Clarification canceled.':'No clarification pending.',true);
  if(previous)commandRadio(previous.unitId,'canceled');
  return;
 } // explicit cancel
 let order=parseOrder(submitted,view);
 if(!order.ok&&!order.clarification&&previous){
  order=resolveClarification(submitted,previous,view)??order;
 } // a short reply only applies to the previously offered public mount IDs
 if(order.clarification){
  pendingClarification=order.clarification;
  consoleFeedback(order.message,true);
  commandRadio(order.clarification.unitId,order.feedback);
  return;
 } // ask before selecting, spending resources or dispatching
 if(!order.ok){consoleFeedback(order.message,true);if(order.unitId)commandRadio(order.unitId,order.feedback);else void computer.enqueue([79],{scope:'combat'});return;} // rejected syntax never changes selection or resources
 if(order.id==='developerBattle'){
  if(developerMode&&source==='typed')runDeveloperBattle(order.mode);
  return;
 } // hidden commands have no native control, key shortcut or speech dispatch
 const unit=order.unitId?g.units.find(u=>u.id===order.unitId&&u.team==='friendly'&&E.alive(u)):null;
 const enemy=order.targetId?[...playerView().units,...(g.objects??[])].find(u=>u.id===order.targetId&&u.team==='enemy'&&E.alive(u)):null;
 const weapon=order.weaponId?E.attacksFor(unit).find(w=>w.id===order.weaponId):null;
 if((order.unitId&&!unit)||(order.targetId&&!enemy)||(order.weaponId&&!weapon)){
  consoleFeedback('Order no longer available. Check current units, contacts and weapons.',true);commandRadio(unit?.id,order.targetId&&!enemy?'target-unavailable':order.weaponId&&!weapon?'weapon-unavailable':'rejected');return;
 } // validate resolved references against current public state
 if(unit&&unit.id!==unitId&&!['consoleContacts','consolePosition'].includes(order.id)){
  friendlyCycle=null;commandUnit(unit.id,false);cursor={x:unit.x,y:unit.y};render();revealCursor();
 } // explicit named action selects its friendly mech; reports leave selection unchanged
 let feedback;
 const context={source:'console',unit,target:enemy,weapon,x:order.x,y:order.y,topic:order.topic,filter:order.filter,reply:reason=>{feedback=reason;} /* validated adapter outcome */} /* existing dispatcher argument shape */;
 const actionType={moveTo:'move',fireWeapon:'attack',reserveWeapon:'overwatch',reloadWeapon:'reload',aim:'aim',brace:'brace',evade:'evade'}[order.id];
 consoleAction=actionType?{actor:unit.id,type:actionType} /* match only this direct engine action */:null;
 const prior=actionSerial,priorLog=$('log').childElementCount,mission=g;
 consoleBusy=true;voiceControl?.refresh();
 try{
  if(order.id==='endRound'){
   // Resolution is synchronous; narration must not lock future commands.
   void dispatchCommand(order.id,context);
   consoleFeedback($('announcement').textContent,false,false);
   return;
  } // end round
  if(order.id==='skip'&&!phasePlaying){consoleFeedback('No enemy presentation is playing.',true);return;} // no-op
  const result=await dispatchCommand(order.id,context);
  if(mission!==g||$('game').hidden)return;
  const alreadyLogged=$('log').childElementCount!==priorLog;
  if(typeof result==='string'){
   consoleFeedback(result,false,!alreadyLogged);
   if(['consoleAP','status','consoleContacts'].includes(order.id)&&$('assistantVoice').checked&&!phasePlaying&&!radioSpeaking&&!assistantSpeaking&&!computerSpeaking&&A.voiceAvailable())void speakWithMusic(result);
  } // spoken resource/status/contact feedback uses existing optional assistant settings and AT announcement
  else if(actionSerial!==prior)consoleFeedback(lastAction,false,!alreadyLogged);
  else if(result===false)consoleFeedback(feedback==='canceled'?'Order canceled.':'Order unavailable.',true,!alreadyLogged);
  else consoleFeedback('Order accepted.',true,!alreadyLogged);
  if(result===false&&feedback)commandRadio(unit?.id,feedback);
  else if(order.id==='commandMech'&&result===true)commandRadio(unit?.id,'confirmed');
 } // command execution
 finally{consoleAction=null;consoleBusy=false;voiceControl?.refresh();} // release after any native confirmation
} // shared typed and recognized order submission

function runDeveloperBattle(mode){
 if(!developerMode||g.done||!['simulate','win','lose'].includes(mode))return;
 stopPhase();radio.stop('Developer battle resolution');voiceControl?.stop();
 pendingClarification=null;friendlyCycle=null;setTargetingMode(false);
 delay=0;observations=[];batching=true;phaseCollecting=true;
 const startRound=g.round;
 try{
  if(mode==='simulate')E.resolveRemainingBattle(g);
  else E.forceBattleOutcome(g,mode);
  battleReport.developerResolution={mode,startRound,endRound:g.round} /* diagnostic label, not fabricated attacks */;
  report('Developer '+(mode==='simulate'?'simulation completed':mode==='win'?'forced victory':'forced defeat')+'.');
 }finally{batching=false;phaseCollecting=false;observations=[];contactReports.length=0;} // suppress simulation chatter, keep diagnostic actions
 // Use normal mission finalization and settlement, including the outcome cue.
 finish();render();
 consoleFeedback(E.outcome(g),true,false);
 focusControl('restart');
} // runDeveloperBattle

// Voice input is opt-in and shares the typed parser without changing the current text draft.
function voicePermitted(){
 return !!g&&!g.done&&!$('game').hidden&&!document.hidden&&$('voiceEnabled').checked;
} // voicePermitted
function voiceBlocked(){
 return consoleBusy||radioSpeaking||assistantSpeaking||computerSpeaking||!!document.querySelector('dialog[open]');
} // avoid recognition of known game dialogue and never bypass modal confirmation
function showVoiceState({supported,armed,listening,status} /* recognition state */){
 const button=$('voiceToggle');
 button.disabled=!supported;
 button.setAttribute('aria-pressed',String(armed));
 button.textContent=!supported?'Voice unavailable':listening?'Voice listening':armed?'Voice armed':'Voice off';
 if(!/^Voice armed; (waiting|reconnecting)/.test(status)&&$('voiceState').textContent!==status)$('voiceState').textContent=status; // reduce repeated reconnect announcements
} // showVoiceState
voiceControl=createVoiceController({
 Recognition:window.SpeechRecognition??window.webkitSpeechRecognition,
 permitted:voicePermitted,blocked:voiceBlocked,onState:showVoiceState,
 onOrder:order=>submitConsoleOrder(order,'voice')
} /* browser speech adapter */);
$('voiceSupport').textContent=voiceControl.supported?'Voice recognition is available when the browser grants permission.':'This browser does not provide speech recognition. Use the typed console or system dictation.';
$('voiceEnabled').disabled=!voiceControl.supported;$('voiceMode').disabled=!voiceControl.supported;
try{
 const saved=localStorage.getItem('tactical-mech.voiceEnabled');
 if(saved==='on'||saved==='off')$('voiceEnabled').checked=saved==='on';
 const mode=localStorage.getItem('tactical-mech.voiceMode');
 if(['hold','toggle','passive'].includes(mode))$('voiceMode').value=mode;
}catch{/* session defaults */} // device-local enable and mode; never restore armed microphone state
$('voiceMode').onchange=()=>{
 voiceControl.stop('Voice mode changed. Start listening again.');
 try{localStorage.setItem('tactical-mech.voiceMode',$('voiceMode').value);}catch{/* session only */} // remember preference, not microphone state
}; // voice mode
$('voiceEnabled').onchange=()=>{
 if(!$('voiceEnabled').checked)voiceControl.stop();
 try{localStorage.setItem('tactical-mech.voiceEnabled',$('voiceEnabled').checked?'on':'off');}catch{/* session only */} // device preference, not a listening session
}; // explicit consent or opt-out, persisted locally
function openVoiceSettings(){
 $('accessibilitySettings').open=true;focusControl('voiceEnabled');
} // disclose browser microphone handling before enabling
function toggleVoice(){
 if(voiceControl.isArmed()){voiceControl.stop();return;}
 if(!g||g.done||$('game').hidden||document.querySelector('dialog[open]'))return;
 if(!$('voiceEnabled').checked){openVoiceSettings();return;}
 voiceControl.start($('voiceMode').value==='passive'?'passive':'toggle'); // accessible button works without a held key
} // toggleVoice
$('voiceToggle').onclick=toggleVoice;
let heldVoiceKey=false;
document.addEventListener('keydown',event=>{
 if(event.isComposing||(event.key!=='F8'&&event.code!=='F8')||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!g||$('game').hidden||!voiceControl.supported)return;
 event.preventDefault();
 if(event.repeat)return;
 if(voiceControl.isArmed()){voiceControl.stop();heldVoiceKey=false;return;}
 if(g.done||document.querySelector('dialog[open]'))return;
 if(!$('voiceEnabled').checked){openVoiceSettings();return;}
 if($('voiceMode').value==='hold'){heldVoiceKey=true;voiceControl.start('hold');}
 else toggleVoice();
},true); // explicit function key, independent of single-letter shortcuts and text focus
document.addEventListener('keyup',event=>{
 if((event.key==='F8'||event.code==='F8')&&heldVoiceKey){heldVoiceKey=false;voiceControl.release();}
},true); // finalize only the held-key session
window.addEventListener('blur',()=>{if(heldVoiceKey){heldVoiceKey=false;voiceControl.stop();}}); // lost keyup cannot leave hold mode armed
window.addEventListener('pagehide',()=>voiceControl.stop()); // do not keep listening on navigation
const voiceDialogObserver=new MutationObserver(()=>voiceControl.refresh());
for(const dialog of document.querySelectorAll('dialog'))voiceDialogObserver.observe(dialog,{attributes:true,attributeFilter:['open']} /* native confirmation state */);


// Title screen is the normal launch; legacy saves remain in their original storage key.
const titleSettings=[$('accessibilitySettings'),$('commandHelp'),$('audioSettings')];
function clearForMenu(){
 if(!$('game').hidden){
  pendingClarification=null;voiceControl?.stop();radio.stop('Mission closed');stopPhase();A.cancelVoice();computer.clear();
  if($('squareMenu').open)closeActions(false);
  keyboardLocked=false;$('cursorPad').hidden=true;setTargetingMode(false);clearTimeout(actionTimer);$('actionSpeech').textContent='';
  $('game').hidden=true;document.body.classList.remove('in-mission');document.documentElement.classList.remove('in-mission');
 } // abandon presentation only, not campaign settlement
 $('campaign').hidden=true;$('garage').hidden=true;$('setup').hidden=true;
 campaignBattle=false;g=null;
} // clearForMenu
function showTitle(){
 clearForMenu();
 $('titleSettingsParking').append(...titleSettings);$('titleScreen').hidden=false;
 campaignMenu.title();$('titleHeading').focus();syncMusicScreen();
} // showTitle
function enterCompany(){
 clearForMenu();$('titleScreen').hidden=true;campaign.open({switching:true});syncMusicScreen();
} // enterCompany
function openSandbox(){
 clearForMenu();$('titleScreen').hidden=true;$('setup').before(...titleSettings);G.showSetup();syncMusicScreen();
} // openSandbox
const campaignMenu=initCampaignMenu($,campaignStore,{
 developerMode,enter:enterCompany,title:showTitle,sandbox:openSandbox,
 campaignActive:()=>!$('campaign').hidden||campaignBattle,
 unfinished:()=>!$('game').hidden&&!!g&&!g.done,
 canLeave:()=>!campaignBattle||!g?.done||campaign.finish(g),
}); // browser integration
function openGameMenu(){
 if(document.querySelector('dialog[open]'))return;
 if(phaseCollecting||consoleBusy){$('viewportStatus').textContent='Wait for the current action before opening the game menu.';return;}
 if(phasePlaying)skipPhase(); // enemy actions are already resolved; finish presentation before modal
 if(campaignBattle&&g?.done&&!campaign.finish(g))return; // never discard failed settlement
 voiceControl?.stop();campaignMenu.gameMenu();
} // openGameMenu
$('strategicGameMenu').onclick=openGameMenu;
$('tacticalGameMenu').onclick=openGameMenu;
$('openCampaign').onclick=showTitle;
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||event.defaultPrevented||document.querySelector('dialog[open]')||event.target.closest?.('dialog,input,textarea,select,[contenteditable=true]'))return;
 if(!$('campaign').hidden||(!$('game').hidden&&!keyboardLocked&&!phasePlaying)){event.preventDefault();openGameMenu();}
}); // preserve existing command, battlefield and modal Escape handling
showTitle();
