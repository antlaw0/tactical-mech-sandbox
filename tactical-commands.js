// One registry for keyboard, native command buttons, and later text/radio adapters.
// The engine remains authoritative; no parsing or combat rules live here.
export const commands=Object.freeze([
 ['keyboard','Enter keyboard battlefield mode','Alt+Shift+G','keyboardMode'],
 ['console','Open command console','F2 Alt+Shift+C','openConsole'],
 ['consoleHelp','List accepted orders','',''],
 ['consoleSquad','List friendly squad','',''],
 ['consoleWeapons','List active mech weapons','',''],
 ['consoleAP','Read named mech action points','',''],
 ['consoleContacts','Report current contacts relative to named mech','',''],
 ['consolePosition','Report named unit grid position','',''],
 ['commandMech','Command named mech','',''],
 ['inspectSquare','Inspect named square','',''],
 ['returnSquare','Return to last square','','returnSquare'],
 ['north','Explore north','ArrowUp','cursorNorth'],
 ['south','Explore south','ArrowDown','cursorSouth'],
 ['west','Explore west','ArrowLeft','cursorWest'],
 ['east','Explore east','ArrowRight','cursorEast'],
 ['activate','Activate cursor square','Enter','cursorActivate'],
 ['home','Jump to active mech','Home','cursorHome'],
 ['target','Jump to target','','cursorTarget'],
 ['select','Select unit at cursor','','cursorSelect'],
 ['move','Move mech to cursor','','cursorMove'],
 ['friendlyNearest','Nearest friendly','F','nearestFriendly'],
 ['friendlyClear','Next friendly in line of sight','Alt+F','clearFriendly'],
 ['friendlyAll','Next friendly by distance','Ctrl+F','nextFriendly'],
 ['enemyNearest','Nearest enemy','E','nearestEnemy'],
 ['enemyClear','Next enemy in line of sight','Alt+E','clearEnemy'],
 ['enemyAll','Next enemy by distance','Ctrl+E','nextEnemy'],
 ['status','Read mech status','S','statusAction'],
 ['aim','Aim','A','aimAction'],
 ['brace','Brace','B','braceAction'],
 ['evade','Evade','V','evadeAction'],
 ['overwatch','Choose overwatch weapon','O','overwatchAction'],
 ['utility','Use active utility','Q','utilityAction'],
 ['terrain','Scan nearby terrain','N','terrain'],
 ['forecast','Preview attacks from cursor','P','planShot'],
 ['danger','Assess danger at cursor','D','assessThreat'],
 ['undo','Undo last movement','U','undoMove'],
 ['attack','Choose attack at cursor','T','cursorAttack'],
 ['reload','Choose reload weapon','L','cursorReload'],
 ['coordinates','Toggle square coordinates','G','gridLabels'],
 ['repeat','Repeat last action result','R','repeatAction'],
 ['help','Read keyboard controls','F1','showKeyboardHelp'],
 ['readSquare','Read current square','','readSquare'],
 ['endRound','End round','','mobileEnd'],
 ['mechActions','Mech actions and reloads','','mobileActions'],
 ['scan','Scan battlefield','','scan'],
 ['skip','Skip enemy presentation','Escape','skipPhase'],
 ['moveTo','Move to coordinate','',''],
 ['fireWeapon','Fire selected weapon','',''],
 ['reserveWeapon','Reserve overwatch weapon','',''],
 ['reloadWeapon','Reload selected weapon','',''],
 ['useAbility','Use selected ability','','']
].map(([id,label,shortcut,control])=>Object.freeze({id,label,shortcut,control} /* command descriptor */))); // registry

export function resolveShortcut(event,{singleKeys=true,scope='pad'} /* keyboard scope */={} /* default */){
 if(event.isComposing||event.metaKey)return null;
 const key=(event.key??'').toLowerCase(),alt=!!event.altKey,ctrl=!!event.ctrlKey,shift=!!event.shiftKey;
 if(scope==='global'){
  if(!alt&&!ctrl&&!shift&&(key==='f2'||event.code==='F2'))return {id:'console'} /* alternative console entry */;
  if(!alt||!shift||ctrl)return null;
  if(key==='g'||event.code==='KeyG')return {id:'keyboard'} /* battlefield */;
  if(key==='c'||event.code==='KeyC')return {id:'console'} /* console */;
  return null;
 } // global shortcut resolution supports key and code
 if((scope==='square'||scope==='pad')&&key==='g'&&!alt&&!ctrl&&!shift)return singleKeys?{id:'coordinates'} /* grid toggle */:null;
 if(scope!=='pad')return null;
 if(!alt&&!ctrl&&key.length===1&&!singleKeys)return null; // native commands remain operable
 if((key==='e'||key==='f')&&!(alt&&ctrl)){
  const id=(key==='f'?'friendly':'enemy')+(alt?'Clear':ctrl?'All':'Nearest');
  return {id,backward:shift} /* ranked selection */;
 } // preserve reverse cycling and modified shortcuts
 if(alt||ctrl)return null;
 const command=commands.find(item=>item.shortcut.toLowerCase()===key&&item.id!=='coordinates');
 return command?{id:command.id} /* direct shortcut */:null;
} // resolveShortcut

export function createCommandDispatcher(handlers){
 const registered=new Map(commands.map(command=>[command.id,command]));
 return function dispatch(id,context={} /* optional input context */){
  if(!registered.has(id)||typeof handlers[id]!=='function')return false;
  return handlers[id](context); // preserve synchronous or asynchronous outcome
 }; // dispatch
} // createCommandDispatcher

export function keyboardHelpText(singleKeys=true){
 return commands.filter(command=>command.shortcut&&(singleKeys||command.shortcut.length!==1)).map(command=>command.shortcut.replace('F2 Alt+Shift+C','F2 or Alt+Shift+C')+': '+command.label+'.').join(' ')+
 ' Shift with Alt or Ctrl plus F or E cycles backward. The first arrow after E or F explores from the active mech. Escape skips enemy presentation when playing and otherwise stays in battlefield mode. Tab or Shift+Tab exits. F8 controls optional voice recognition after enabling it in settings. In NVDA, use NVDA+Space if browse mode intercepts keys.'; // help generated from the same bindings
} // keyboardHelpText

