// Browser smoke test: npm run setup; npm run setup:browsers; npm run test:browser
import {browserTest,launchBrowser} from './tools/browser-support.mjs';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync,statSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';

const root=fileURLToPath(new URL('.',import.meta.url));
const inside=(a,b)=>a.x>=b.x-1&&a.y>=b.y-1&&a.x+a.width<=b.x+b.width+1&&a.y+a.height<=b.y+b.height+1;
const rect=(page,id)=>page.locator('#'+id).boundingBox();
for(const [name,browserType,viewport,mobile] of [
 ['iPhone portrait WebKit',webkit,{width:390,height:844},true],
 ['iPhone landscape WebKit',webkit,{width:844,height:390},true],
 ['desktop Chromium',chromium,{width:1280,height:800},false]
]){
 browserTest(browserType,name,async()=>{
  const browser=await launchBrowser(browserType);
  try{
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
   const errors=[];
   await page.addInitScript(()=>{
    // Inject a recognition double; no microphone or remote speech provider is used by tests.
    window.voiceTestSessions=[];
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:class{
     constructor(){window.voiceTestSessions.push(this);} // track generations
     start(){this.onstart?.();}
     stop(){this.stopped=true;}
     abort(){this.aborted=true;}
     emit(text,final=true){const result=[{transcript:text} /* fake speech */];result.isFinal=final;this.onresult?.({resultIndex:0,results:[result]} /* final or interim */);}
    } /* mock recognizer */});
    const NativeAudio=window.Audio;
    window.Audio=function(...args){const element=new NativeAudio(...args);window.musicTestElement=element;return element;}; // observe the real music element without claiming audibility
   }); // test-only observer
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://tactical.test/**',async route=>{
    const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
    if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
    await route.fulfill({path});
   }); // serve the exact checkout without relying on external audio or network
   await page.goto('https://tactical.test/');
   await page.locator('#titleSandbox').click();
   await page.locator('#audioSettings summary').click();
   await page.waitForFunction(()=>window.musicTestElement?.src.endsWith('/music/menu.mp3'));
   assert.equal(await page.evaluate(()=>window.musicTestElement.loop),true);
   await page.locator('#enterGarage').click();
   assert.equal(await page.locator('#garage').isVisible(),true);
   assert.ok((await page.evaluate(()=>window.musicTestElement.src)).endsWith('/music/menu.mp3'));
   await page.locator('#garageBack').click();
   await page.locator('#musicEnabled').uncheck();
   await page.locator('#sound').uncheck();
   await page.locator('#assistantVoice').uncheck();
   await page.locator('#pilotEnabled').uncheck();
   await page.locator('#computerEnabled').uncheck(); // isolate existing input/phase assertions from the new independent voice
   await page.reload(); // verify preferences persist through reload
   await page.locator('#titleSandbox').click();
   if(!await page.locator('#musicEnabled').isVisible())await page.locator('#audioSettings summary').click();
   assert.equal(await page.locator('#musicEnabled').isChecked(),false);
   assert.equal(await page.locator('#pilotEnabled').isChecked(),false);
   assert.equal(await page.locator('#sound').isChecked(),false);
   await page.locator('#musicEnabled').check(); // effects and pilot radio stay off
   await page.locator('#start').click();
   await page.locator('#board [data-square]').first().waitFor();
   await page.waitForFunction(()=>window.musicTestElement?.src.endsWith('/music/steel-front-1.mp3'));
   const map=await rect(page,'battlefield'),dock=await rect(page,'commandRegion');
   assert.ok(map.width>0&&map.height>0&&dock.width>0&&dock.height>0);
   assert.ok(inside(await rect(page,'board'),map),'fit board within viewport');
   const terminal=page.locator('#combatTerminal');
   assert.equal(await page.locator('#commandInput').isVisible(),!mobile,'desktop input is always available');
   assert.equal(await terminal.isVisible(),!mobile);
   assert.equal(await page.locator('#log li').count(),1);
   assert.match(await page.locator('#log li').first().textContent(),/^\[SYSTEM\]/);
   assert.equal(await page.locator('#log').evaluate(el=>!!el.closest('[aria-live], [role="alert"], [role="log"]')),false);
   if(!mobile){
    assert.ok(inside(await rect(page,'combatTerminal'),dock));
    assert.ok((await rect(page,'missionControls')).y+(await rect(page,'missionControls')).height<=(await rect(page,'combatTerminal')).y+1);
    await page.locator('[data-panel="intel"]').click();
    for(let i=0;i<20;i++)await page.locator('#terrain').click();
    const feed=page.locator('#telemetryViewport');
    const commandRect=await rect(page,'commandInput');
    assert.ok(commandRect.y>=(await rect(page,'telemetryViewport')).y+(await rect(page,'telemetryViewport')).height-1,'input is beneath history');
    assert.ok(await feed.evaluate(el=>el.scrollHeight>el.clientHeight));
    assert.ok(await feed.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop<=4));
    await feed.evaluate(el=>el.scrollTop=0);
    await page.locator('#terrain').click();
    assert.equal(await feed.evaluate(el=>el.scrollTop),0);
    assert.deepEqual(await rect(page,'commandInput'),commandRect,'input stays pinned while history scrolls');
    await page.locator('#telemetryLatest').click();
    assert.ok(await feed.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop<=4));
    await page.setViewportSize({width:390,height:844} /* narrow desktop */);
    await page.locator('[data-panel="log"]').click();
    assert.equal(await terminal.isVisible(),false);
    assert.equal(await page.locator('#mobileLogHost #log').count(),1);
    assert.match(await page.locator('#log li').first().textContent(),/^\[INTEL\]/);
    await page.setViewportSize(viewport);
    await terminal.waitFor();
    assert.equal(await page.locator('#telemetryViewport #log').count(),1);
    assert.match(await page.locator('#log li').first().textContent(),/^\[SYSTEM\]/);
    await page.waitForFunction(()=>document.getElementById('battlefield').clientWidth>700);
   } // desktop scroll, resize and single public list
   for(const panel of ['weapons','movement','tactics','intel','view','log','mission','unit']){
    await page.locator('[data-panel="'+panel+'"]').click();
    assert.equal(await page.locator('.commandPanel:visible').count(),1);
    assert.equal(await page.locator('#panel-'+panel).isVisible(),true);
    assert.deepEqual(await rect(page,'battlefield'),map);
    assert.equal(await page.evaluate(()=>window.scrollY),0);
   } // panel changes cannot move the battlefield
   await page.locator('#mapZoomIn').click();
   const tile=await page.locator('#board [data-square]').first().boundingBox();
   assert.ok(tile.width>=44-.1&&tile.height>=44-.1,'touch-sized enlarged cell');
   await page.locator('[data-panel="view"]').click();
   await page.locator('#cameraCommands summary').click();
   await page.locator('#mapCenterMech').click();
   await page.locator('[data-pan="1,0"]').click();
   await page.locator('#mapCenterCursor').click();
   await page.locator('#mapFit').click();
   assert.ok(inside(await rect(page,'board'),map));
   await page.locator('#mapExpand').click();
   assert.equal(await page.locator('#commandRegion').isHidden(),true);
   await page.locator('#mapCommands').click();
   assert.equal(await page.locator('#commandRegion').isVisible(),true);
   assert.equal(await page.locator('#panel-view').isVisible(),true);
   assert.equal(await page.locator('#cursorNorth').isVisible(),false);
   await page.locator('#cursorCommands summary').click();
   assert.equal(await page.locator('#cursorNorth').isVisible(),true);
   const statusBefore=await page.locator('#mobileStatus').textContent();
   await page.locator('#cursorNorth').click();
   assert.equal(await page.locator('#mobileStatus').textContent(),statusBefore,'cursor exploration does not move mech');
   await page.locator('#cursorReload').click();
   assert.equal(await page.locator('#squareMenu').isVisible(),true);
   await page.locator('#cancelSquareMenu').click();
   assert.equal(await page.evaluate(()=>document.activeElement.id),'cursorReload','contextual command returns focus to its native control');
   await page.locator('#openSettings').click();
   assert.equal(await page.locator('#singleKeyShortcuts').isVisible(),true);
   await page.locator('#singleKeyShortcuts').uncheck();
   await page.locator('#verbosity').selectOption('brief');
   assert.equal(await page.evaluate(()=>localStorage.getItem('tactical-mech.verbosity')),'brief');
   await page.locator('#mapCommands').click();
   await page.locator('#keyboardMode').click();
   assert.equal(await page.evaluate(()=>document.activeElement.id),'cursorPad');
   const labelsOff=await page.locator('#board').evaluate(el=>el.classList.contains('no-coordinates'));
   await page.keyboard.press('g');
   assert.equal(await page.locator('#board').evaluate(el=>el.classList.contains('no-coordinates')),labelsOff,'G disabled');
   await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'keyboardMode');
   assert.equal(await page.locator('#cursorPad').isHidden(),true);
   await page.locator('#openSettings').click();
   await page.locator('#singleKeyShortcuts').check();
   await page.locator('#mapCommands').click();
   await page.locator('#keyboardMode').click();
   await page.keyboard.press('g');
   assert.equal(await page.locator('#board').evaluate(el=>el.classList.contains('no-coordinates')),!labelsOff,'G enabled');
   await page.keyboard.press('g'); // restore preference
   await page.keyboard.press('Tab');
   await page.locator('#openHelp').click();
   assert.equal(await page.locator('#showKeyboardHelp').isVisible(),true);
   assert.match(await page.locator('#keyboardHelp').textContent(),/Alt\+F:/);
   await page.locator('[data-panel="tactics"]').click();
   await page.locator('#mobileActions').click();
   await page.locator('#squareMenu').waitFor();
   assert.ok(inside(await rect(page,'squareMenu'),await rect(page,'commandRegion')));
   assert.ok(inside(await rect(page,'cancelSquareMenu'),await rect(page,'squareMenu')));
   await page.locator('#cancelSquareMenu').click();
   assert.equal(await page.locator('#squareMenu').isHidden(),true);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'mobileActions');
   assert.equal(await page.evaluate(()=>window.scrollY),0);
   // Typed console shares native command rules and keeps focus in the input.
   await page.locator('[data-panel="unit"]').click();
   await page.locator('#unit').focus(); // shortcut must also work from a native select
   await page.keyboard.press('Alt+Shift+C');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'commandInput');
   assert.equal(await page.locator('#consoleEntry').evaluate(el=>el.parentElement.id),mobile?'mobileConsoleHost':'desktopConsoleHost');
   await page.locator('#mapExpand').click(); // console shortcut restores expanded map
   await page.keyboard.press('F2');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'commandInput');
   assert.equal(await page.locator('#commandRegion').isVisible(),true);
   await page.locator('[data-panel="view"]').click();
   await page.locator('#openConsole').click(); // native route remains equivalent
   const input=page.locator('#commandInput'),receipt=page.locator('#consoleResult');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'commandInput');
   const beforeConsole=await page.locator('#mobileStatus').textContent();
   await input.fill('Atlas attack Hidden enemy with autocannon');
   await input.press('Enter');
   assert.match(await receipt.textContent(),/Unknown current enemy contact/);
   assert.equal(await page.locator('#mobileStatus').textContent(),beforeConsole);
   assert.equal(await input.inputValue(),'','invalid order clears immediately');
   await input.press('ArrowUp');
   assert.equal(await input.inputValue(),'Atlas attack Hidden enemy with autocannon','invalid order remains in history');
   await input.press('ArrowDown');
   assert.equal(await input.inputValue(),'');
   await input.fill('Viper friendlies');
   await input.press('Enter');
   await page.waitForFunction(()=>/Viper.*Friendly contact: Atlas/.test(document.getElementById('consoleResult').textContent));
   assert.equal(await input.inputValue(),'');
   assert.equal(await page.locator('#mobileStatus').textContent(),beforeConsole,'named contact report does not select or spend resources');
   await input.fill('Atlas targets');
   await input.press('Enter');
   await page.waitForFunction(()=>/Atlas.*(?:[Cc]ontact|No enemy contacts)/.test(document.getElementById('consoleResult').textContent));
   assert.equal(await input.inputValue(),'');
   await input.fill('help move');
   await input.press('Enter');
   await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.startsWith('Move:'));
   assert.equal(await input.inputValue(),'');
   assert.ok((await page.locator('#log').textContent()).includes('[COMMAND] Move:'));
   await input.fill('squad');
   await input.press('Enter');
   await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.startsWith('Friendly squad:'));
   await input.fill('weapons');
   await input.press('Enter');
   await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.includes('equipped weapons:'));
   await input.fill('draft');
   await input.press('ArrowUp');
   assert.equal(await input.inputValue(),'weapons');
   await input.press('ArrowUp');
   assert.equal(await input.inputValue(),'squad');
   await input.press('ArrowDown');
   await input.press('ArrowDown');
   assert.equal(await input.inputValue(),'draft');
   if(mobile){
    await page.locator('[data-panel="log"]').click();
    await page.locator('#openLogConsole').click();
    assert.equal(await page.locator('#consoleEntry').evaluate(el=>el.parentElement.id),'mobileLogConsoleHost');
   }else{
    await page.setViewportSize({width:390,height:844} /* narrow desktop */);
    await page.waitForFunction(()=>document.getElementById('consoleEntry').parentElement.id==='mobileConsoleHost');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'commandInput');
    await page.setViewportSize(viewport);
    await page.waitForFunction(()=>document.getElementById('consoleEntry').parentElement.id==='desktopConsoleHost');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'commandInput');
   } // shared input survives panel and breakpoint changes
   assert.equal(await input.inputValue(),'draft');
   await input.press('Escape');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'cursorPad');
   await page.keyboard.press('F2');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'commandInput');
   await input.fill('read square A1');
   await input.press('Enter');
   await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.startsWith('A1'));
   assert.equal(await page.locator('#mobileStatus').textContent(),beforeConsole);
   await input.fill('report status');
   await input.press('Enter');
   await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.includes(' AP.'));
   assert.equal(await page.evaluate(()=>document.activeElement.id),'commandInput');
   await input.fill('aim'); // typing letters alone must not activate shortcuts
   assert.equal(await page.locator('#mobileStatus').textContent(),beforeConsole);
   const destination=await page.locator('#destination option').first().textContent();
   const coordinate=destination.split(',')[0];
   await input.fill('move to '+coordinate);
   await input.press('Enter');
   await page.waitForFunction(old=>document.getElementById('mobileStatus').textContent!==old,beforeConsole);
   assert.ok((await page.locator('#mobileStatus').textContent()).includes(coordinate));
   assert.equal(await page.evaluate(()=>document.activeElement.id),'commandInput');
   // Voice remains opt-in; both active and passive recognized orders use the same console.
   assert.equal(await page.evaluate(()=>window.voiceTestSessions.length),0);
   await page.locator('#voiceToggle').click(); // first activation exposes privacy settings
   assert.equal(await page.evaluate(()=>document.activeElement.id),'voiceEnabled');
   await page.locator('#voiceEnabled').check();
   await page.locator('#voiceMode').selectOption('hold');
   await page.keyboard.down('F8');
   await page.keyboard.up('F8');
   assert.equal(await page.evaluate(()=>window.voiceTestSessions.at(-1).stopped),true);
   await page.evaluate(()=>window.voiceTestSessions.at(-1).emit('squad'));
   await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.startsWith('Friendly squad:'));
   assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'false');
   await page.locator('#voiceMode').selectOption('passive');
   await page.keyboard.press('F2');
   await input.fill('preserve this draft');
   await page.locator('#voiceToggle').click();
   const beforeVoice=await page.locator('#log li').count();
   await page.evaluate(()=>{const session=window.voiceTestSessions.at(-1);session.emit('end turn');session.emit('Tactical command end turn',false);});
   assert.equal(await page.locator('#log li').count(),beforeVoice,'ambient and interim speech do not execute');
   await page.evaluate(()=>window.voiceTestSessions.at(-1).emit('Tactical command weapons'));
   await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.includes('equipped weapons:'));
   assert.equal(await input.inputValue(),'preserve this draft');
   assert.ok((await page.locator('#log').textContent()).includes('Voice order: weapons'));
   await page.waitForFunction(()=>document.getElementById('voiceToggle').textContent==='Voice listening');
   await page.evaluate(()=>window.voiceTestSessions.at(-1).emit('Tactical command Viper report radar contacts'));
   await page.waitForFunction(()=>/Viper.*(?:Radar contact only|No radar-only enemy contacts)/.test(document.getElementById('consoleResult').textContent));
   assert.equal(await input.inputValue(),'preserve this draft','spoken contact query preserves manual draft');
   const apBefore=Number((await page.locator('#mobileStatus').textContent()).match(/AP (\d+)/)[1]);
   await page.waitForFunction(()=>document.getElementById('voiceToggle').textContent==='Voice listening');
   await page.evaluate(()=>window.voiceTestSessions.at(-1).emit('Tactical command aim'));
   await page.waitForFunction(ap=>Number(document.getElementById('mobileStatus').textContent.match(/AP (\d+)/)[1])===ap-1,apBefore);
   assert.equal(await input.inputValue(),'preserve this draft','spoken combat action preserves manual draft');
   await page.locator('#voiceToggle').click(); // stop passive mode, including a pending restart
   assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'false');
   await page.locator('[data-panel="mission"]').click();
   await page.locator('#voiceMode').selectOption('toggle');
   await page.locator('#voiceToggle').click();
   assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'true');
   page.once('dialog',dialog=>dialog.accept()); // confirm leaving combat
   await page.locator('#missionMenu').click();
   assert.equal(await page.locator('#setup').isVisible(),true);
   assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'false');
   await page.waitForFunction(()=>window.musicTestElement?.src.endsWith('/music/menu.mp3'));
   await page.reload();
   await page.locator('#titleSandbox').click();
   assert.equal(await page.locator('#voiceEnabled').isChecked(),true,'voice enable preference persists');
   assert.equal(await page.locator('#voiceMode').inputValue(),'toggle','voice mode persists');
   assert.equal(await page.evaluate(()=>window.voiceTestSessions.length),0,'saved enable is not automatic microphone activation');
   await page.locator('#start').click();
   assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'false');
   assert.equal(await page.evaluate(()=>window.voiceTestSessions.length),0,'new battle remains unarmed');
   assert.deepEqual(errors,[]);
  }finally{
   await browser.close();
  } // release browser
 }); // browser layout scenario
} // viewport matrix



// Real mounted weapons, shared typed/voice dispatch, and a pending order that never commits itself.
browserTest(chromium,'weapon clarification and unit-first orders in Chromium',async()=>{
 const browser=await launchBrowser(chromium);
 try {
  const page=await browser.newPage({viewport:{width:1280,height:800} /* desktop */});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   window.voiceTestSessions=[];
   Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:class{
    constructor(){window.voiceTestSessions.push(this);} // mock native recognition
    start(){this.onstart?.();}
    stop(){this.stopped=true;}
    abort(){this.aborted=true;}
    emit(text){const result=[{transcript:text} /* recognized text */];result.isFinal=true;this.onresult?.({resultIndex:0,results:[result]} /* final result */);}
   } /* recognition double */});
  }); // no actual microphone
  await page.route('https://tactical.test/**',async route=>{
   const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
   if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
   await route.fulfill({path});
  }); // serve checkout
  await page.goto('https://tactical.test/');
  await page.evaluate(async()=>{
   const {defaultLoadout} /* factory loadout */=await import('/engine.js?v=330');
   const {loadoutPresets} /* actual dual laser preset */=await import('/loadout-presets.js?v=330');
   localStorage.setItem('tactical-mech-sandbox.garage.v1',JSON.stringify({version:1,current:{atlas:defaultLoadout('atlas'),viper:loadoutPresets.find(p=>p.id==='viper-hover').makeLoadout()} /* real equipped lasers */,saved:[]} /* fixture */));
  }); // seed existing garage save, no catalog changes
  await page.reload();
  await page.locator('#titleSandbox').click();
  await page.locator('#audioSettings summary').click();
  for(const id of ['musicEnabled','sound','assistantVoice','pilotEnabled','computerEnabled'])if(await page.locator('#'+id).isChecked())await page.locator('#'+id).uncheck();
  await page.locator('#scenario').selectOption('ambush');
  await page.locator('#defaultRoster').click();
  await page.locator('#start').click();
  await page.keyboard.press('F2');
  const input=page.locator('#commandInput'),receipt=page.locator('#consoleResult'),stats=page.locator('#mobileStatus');
  const issue=async text=>{await input.fill(text);await input.press('Enter');}; // native submission
  const initial=await stats.textContent();
  await issue('Viper laser Wraith');
  assert.match(await receipt.textContent(),/Ambiguous weapon.*Laser.*Pulse laser/i);
  assert.equal(await stats.textContent(),initial,'clarification does not select Viper or spend AP');
  assert.equal(await input.inputValue(),'');
  await input.press('ArrowUp');
  assert.equal(await input.inputValue(),'Viper laser Wraith');
  await issue('Viper laser right hand Wraith');
  await page.waitForFunction(()=>document.getElementById('mobileStatus').textContent.includes('Viper'));
  assert.doesNotMatch(await receipt.textContent(),/Ambiguous weapon/);
  await issue('Viper ap');
  await page.waitForFunction(()=>/\d+ of \d+ AP\./.test(document.getElementById('consoleResult').textContent));
  const beforeWatch=await stats.textContent();
  await issue('Viper overwatch laser');
  assert.match(await receipt.textContent(),/Ambiguous weapon/);
  assert.equal(await stats.textContent(),beforeWatch);
  await issue('cancel');
  assert.match(await receipt.textContent(),/Clarification canceled/);
  await issue('pulselaser');
  assert.equal(await stats.textContent(),beforeWatch,'cancel clears original intent');
  await issue('Viper overwatch laser');
  await issue('pulse laser');
  await page.waitForFunction(()=>!document.getElementById('consoleResult').textContent.includes('Ambiguous weapon'));
  assert.match(await receipt.textContent(),/overwatch/i);
  // Both input sources use the same pending state.
  await page.locator('#voiceToggle').click();
  await page.locator('#voiceEnabled').check();
  await page.locator('#voiceMode').selectOption('toggle');
  await page.locator('#voiceToggle').click();
  await page.evaluate(()=>window.voiceTestSessions.at(-1).emit('Viper laser Wraith'));
  await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.includes('Ambiguous weapon'));
  await issue('Atlas status'); // a fresh order replaces the pending one
  await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.includes('Atlas'));
  await page.waitForFunction(()=>document.getElementById('voiceToggle').textContent==='Voice listening');
  const fresh=await stats.textContent();
  await page.evaluate(()=>window.voiceTestSessions.at(-1).emit('pulse laser'));
  await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.includes('Specify an equipped weapon'));
  assert.equal(await stats.textContent(),fresh,'stale voice reply cannot execute the earlier weapon order');
  await issue('Viper move'); // missing destination, addressed pilot but no combat action
  assert.match(await receipt.textContent(),/square/i);
  await issue('Viper reload nonexistent'); // rejected weapon
  assert.match(await receipt.textContent(),/Unknown weapon/i);
  assert.equal(await input.inputValue(),'','rejected order clears');
  await input.press('ArrowUp');
  assert.equal(await input.inputValue(),'Viper reload nonexistent');
  await input.press('ArrowDown');
  assert.equal(await input.inputValue(),'');
  await issue('Viper move A0');
  assert.equal(await input.inputValue(),'','invalid coordinates clear');
  assert.match(await receipt.textContent(),/outside the battlefield/i);
  await issue('Atlas aim'); // validated action, not just parsed
  await page.waitForFunction(()=>/aims/i.test(document.getElementById('consoleResult').textContent));
  await page.locator('[data-panel="log"]').click();
  await page.locator('#showBattleReport').click();
  const report=JSON.parse(await page.locator('#battleReportText').inputValue());
  for(const [pilot,trigger] of [['viper','clarification'],['viper','command-canceled'],['viper','command-rejected'],['atlas','command-confirmation']]){
   assert.ok(report.radio.some(row=>row.pilot===pilot&&row.trigger===trigger&&row.reason==='Muted'),pilot+': '+trigger+'; '+JSON.stringify(report.radio.map(row=>[row.pilot,row.trigger,row.feedback,row.reason])));
  } // same pipeline for typed and voice, even with audio disabled
  const atlasAck=report.radio.findLast(row=>row.pilot==='atlas'&&row.trigger==='command-confirmation');
  const committed=report.actions[atlasAck.actionNumber-1];
  assert.ok(committed.actor===atlasAck.speaker&&committed.type==='aim'&&committed.result.ok,'acknowledgment links to actual committed Aim, not a guessed unit ID');
  await page.reload();await page.locator('#titleSandbox').click();
  assert.equal(await page.locator('#voiceEnabled').isChecked(),true);
  assert.equal(await page.locator('#voiceMode').inputValue(),'toggle');
  if(!await page.locator('#voiceEnabled').isVisible())await page.locator('#accessibilitySettings summary').click();
  await page.locator('#voiceEnabled').uncheck();
  await page.reload();await page.locator('#titleSandbox').click();
  assert.equal(await page.locator('#voiceEnabled').isChecked(),false,'explicit opt-out persists');
  assert.equal(await page.evaluate(()=>window.voiceTestSessions.length),0);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();} // release browser
}); // clarification integration

// Real campaign battle, through the same visible command UI as sandbox combat.
for(const [label,browserType,viewport,mobile] of [
 ['campaign desktop',chromium,{width:1280,height:800},false],
 ['campaign mobile',webkit,{width:390,height:844},true]
]){
 browserTest(browserType,label,async()=>{
  const browser=await launchBrowser(browserType);
  try{
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://tactical.test/**',async route=>{
    const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
    if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
    await route.fulfill({path});
   }); // serve the checkout
   await page.goto('https://tactical.test/');
   await page.locator('#titleSettings').click();
   for(const id of ['musicEnabled','sound','assistantVoice','pilotEnabled','computerEnabled'])await page.locator('#'+id).uncheck();
   await page.locator('#gameMenuClose').click();
   assert.equal(await page.locator('#titleScreen').isVisible(),true);
   assert.equal(await page.locator('#setup').isVisible(),false);
   if(await page.locator('#gameMenuDialog').isVisible())await page.locator('#gameMenuClose').click();await page.locator('#titleNew').click();await page.locator('#menuNameInput').fill('Test Corps');
   // Fix only company creation seed; combat time and browser presentation stay normal.
   await page.evaluate(()=>{window.campaignRealNow=Date.now;Date.now=()=>2;}); // seeded board
   await page.locator('#gameMenuContent button[type=submit]').click();
   await page.evaluate(()=>{Date.now=window.campaignRealNow;delete window.campaignRealNow;}); // restore wall time
   assert.equal(await page.locator('#campaignBalance').textContent(),'10,000 CR');
   const workspace=page.locator('#campaignPageViewport');
   const primary=page.locator('#campaignPrimaryTabs');
   const visiblePrimary=()=>page.locator('#campaignPageViewport > [role="tabpanel"]:visible').count();
   assert.equal(await visiblePrimary(),1);
   assert.equal(await page.locator('#campaignMissionsTab').getAttribute('aria-selected'),'true');
   assert.equal(await page.locator('#campaignGaragePanel').isVisible(),false);
   assert.equal(await page.locator('#campaignNew').isVisible(),false);
   const shellFits=()=>page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight+1&&document.documentElement.scrollWidth<=window.innerWidth+1);
   assert.ok(await shellFits(),'strategic workspace fits the viewport');
   await page.locator('#campaignMissionsTab').focus();
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignGarageTab');
   assert.equal(await visiblePrimary(),1);
   assert.equal(await page.locator('#campaignMaintenancePanel').isVisible(),true);
   assert.equal(await page.locator('#campaignShopPanel').isVisible(),false);
   await page.locator('#campaignMaintenanceTab').focus();
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignShopTab');
   assert.equal(await page.locator('#campaignShopPanel').isVisible(),true);
   await page.locator('#campaignSlot').selectOption('head');
   assert.ok((await page.locator('#campaignPart option').allTextContents()).every(text=>text.includes('Head')));
   const currentWeight=page.locator('#campaignMechStats div').filter({has:page.locator('dt').getByText('Loaded weight',{exact:true})});
   assert.match(await currentWeight.locator('dd').textContent(),/^[\d.]+ of \d+$/);
   assert.equal(await page.locator('#campaignMechStats dt').count()>=20,true,'full statistics are separate labelled lines');
   assert.match(await page.locator('#campaignMechStats').textContent(),/Reserve storage/);
   const compareWeight=page.locator('#campaignPartComparisonRows tr').filter({has:page.getByRole('rowheader',{name:'Loaded weight',exact:true})});
   assert.equal(await compareWeight.locator('td').first().textContent(),await currentWeight.locator('dd').textContent());
   assert.match(await compareWeight.locator('td').last().textContent(),/^[\d.]+ of \d+$/);
   const beforePreview=await page.evaluate(()=>(()=>{const r=JSON.parse(localStorage.getItem('tactical-mech.campaigns.v1'));return r.campaigns[r.lastPlayed].autosave.raw;})());
   await page.locator('#campaignPart').selectOption('head-tactical:0');
   assert.match(await page.locator('#campaignPartReplaces').textContent(),/Standard head/i);
   assert.equal(await page.evaluate(()=>(()=>{const r=JSON.parse(localStorage.getItem('tactical-mech.campaigns.v1'));return r.campaigns[r.lastPlayed].autosave.raw;})()),beforePreview,'part preview does not modify the company save');
   await page.locator('#campaignPartPreview summary').click();
   assert.match(await page.locator('#campaignPartSpecs').textContent(),/weight/i);
   await page.locator('#campaignPartPreview summary').click();

   await page.locator('#campaignSlot').selectOption('all');
   await page.locator('#campaignSlot').focus();await page.keyboard.press('Escape'); // native select dismissal, not the game menu
   assert.equal(await page.locator('#gameMenuDialog').isVisible(),false);
   await page.locator('#campaignInventoryTab').click();
   assert.match(await page.locator('#campaignInventoryPanel').textContent(),/No spare parts/);
   await page.locator('#campaignAdministrationTab').click();
   assert.equal(await page.locator('#campaignOverviewPanel').isVisible(),true);
   assert.match(await page.locator('#companyOverviewFinances').textContent(),/10,000 CR/);
   assert.match(await page.locator('#companyOverviewFinances').textContent(),/Today's profit \/ loss0 CR — Break even/);
   assert.doesNotMatch(await page.locator('#companyOverviewFinances').textContent(),/Capital received today|Developer adjustments today/);
   assert.match(await page.locator('#companyPayrollPlan').textContent(),/Projected cash after next payroll\+9,150 CR/);
   assert.match(await page.locator('#companyDay').textContent(),/24 hours remaining/);
   assert.match(await page.locator('#companyAveragePeriod').textContent(),/No completed strategic days yet/);
   assert.match(await page.locator('#companyDailyIncome').textContent(),/Job board contracts0 CR/);
   assert.match(await page.locator('#companyDailyExpense').textContent(),/Pilot salaries0 CR/);
   await page.locator('#campaignOverviewTab').focus();
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignFinancesTab');
   assert.match(await page.locator('#financeSummary').textContent(),/Closing balance10,000 CR/);
   await page.locator('#financePeriod').selectOption('today');
   assert.equal(await page.locator('#financePeriod').inputValue(),'today');
   await page.locator('#financePeriod').selectOption('7');
   assert.match(await page.locator('#financeStatus').textContent(),/Income 0 CR/);
   await page.locator('#campaignClockTab').click();
   assert.equal(await page.locator('#campaignClockPanel').isVisible(),true);
   await page.locator('#campaignTransactionsTab').click();
   assert.match(await page.locator('#campaignLedger').textContent(),/Starting capital/);
   await page.locator('#historyType').selectOption('expense');
   assert.match(await page.locator('#historyStatus').textContent(),/No matching transactions/);
   await page.locator('#historyType').selectOption('all');
   await page.locator('#historySort').selectOption('oldest');
   assert.equal(await page.locator('#historyDateHeader').getAttribute('aria-sort'),'ascending');
   assert.ok(await shellFits());
   await page.locator('#campaignSettingsTab').click();
   assert.equal(await page.locator('#campaignSettingsHost #audioSettings').count(),1);
   assert.equal(await page.locator('#campaignSettingsHost #accessibilitySettings').count(),1);
   await workspace.evaluate(el=>{el.scrollTop=el.scrollHeight;}); // selected panel may scroll
   const tabsBounds=await primary.boundingBox();
   assert.ok(tabsBounds.y>=0&&tabsBounds.y+tabsBounds.height<=page.viewportSize().height,'primary navigation stays on-screen');
   assert.ok(await shellFits());
   await page.locator('#campaignMissionsTab').click();
   assert.equal(await visiblePrimary(),1);

   await page.locator('#missionTabJobs').click();
   const jobs=page.locator('#missionPanelJobs');
   const firstRow=jobs.locator('tbody tr').first();
   if(!mobile)assert.ok(await workspace.evaluate(el=>el.scrollHeight<=el.clientHeight+1),'three desktop jobs fit without scrolling');
   assert.equal(await page.locator('#missionTabJobs').getAttribute('aria-selected'),'true');
   assert.equal(await jobs.locator('tbody tr').count(),3);
   assert.match(await firstRow.locator('th[scope="row"]').textContent(),/Duel/);
   assert.equal(await jobs.locator('th[scope="col"]').count(),7);
   assert.match(await firstRow.textContent(),/1,333/);
   assert.match(await firstRow.locator('[data-payroll-mission]').textContent(),/21 hours before payroll/);
   assert.match(await page.locator('#campaignMissionFinanceHint').textContent(),/850 CR in 24 hours/);
   await page.locator('#missionTabJobs').focus();
   await page.keyboard.press('Home');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'missionTabMain');
   assert.equal(await page.locator('#missionPanelMain').isVisible(),true);
   assert.match(await page.locator('#missionPanelMain').textContent(),/First Contract.*Locked/s);
   assert.equal(await page.locator('#missionRowsMain [data-accept-mission]').count(),3);
   assert.equal(await page.locator('#missionRowsMain [data-accept-mission]:disabled').count(),2);
   assert.equal(await jobs.isVisible(),false);
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'missionTabSpecial');
   assert.match(await page.locator('#missionPanelSpecial').textContent(),/Operation Blackout/);
   await page.keyboard.press('End');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'missionTabJobs');
   assert.equal(await jobs.isVisible(),true);
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'missionTabMain');
   await page.keyboard.press('ArrowLeft');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'missionTabJobs');
   const saved=()=>page.evaluate(()=>JSON.parse((()=>{const r=JSON.parse(localStorage.getItem('tactical-mech.campaigns.v1'));return r.campaigns[r.lastPlayed].autosave.raw;})())); // inspect campaign only
   const beforeDetails=await saved();
   const info=firstRow.getByRole('button',{name:/More info:/});
   const accept=firstRow.getByRole('button',{name:/Accept:/});
   const modal=page.locator('#campaignMissionDialog');
   await info.click();
   assert.equal(await modal.evaluate(el=>el.matches(':modal')),true);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignMissionTitle');
   assert.match(await modal.textContent(),/4,000 CR/);
   assert.match(await modal.textContent(),/Gross victory reward per strategic hour: 1,333 CR\/hour/);
   assert.match(await modal.textContent(),/Bonus objectives/);
   assert.match(await modal.textContent(),/Exact types, equipment and positions have not been disclosed/);
   await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignMissionClose');
   await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignMissionClose');
   await page.keyboard.press('Shift+Tab');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignMissionClose');
   await page.keyboard.press('Escape');
   await modal.waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.activeElement?.textContent==='More info');
   assert.equal(await info.evaluate(el=>el===document.activeElement),true);
   await info.click();
   await page.locator('#campaignMissionClose').click();
   await page.waitForFunction(()=>document.activeElement?.textContent==='More info');
   assert.deepEqual(await saved(),beforeDetails,'briefing and tab navigation do not mutate the campaign');
   await page.locator('#campaign-atlas').uncheck();
   await page.locator('#campaign-viper').uncheck();
   assert.equal(await accept.isDisabled(),true);
   assert.equal(await info.isEnabled(),true);
   await page.locator('#campaign-atlas').check();
   await page.locator('#campaign-viper').check();
   assert.equal(await accept.isEnabled(),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true,'table does not widen page');
   await page.locator('#missionTabJobs').click();
   await jobs.locator('[data-accept-mission]').first().click();
   await page.locator('#board [data-square]').first().waitFor();
   assert.ok((await saved()).active);
   await page.locator('[data-panel="view"]').click();
   await page.locator('#openConsole').click();
   const input=page.locator('#commandInput');
   const issue=async command=>{await input.fill(command);await input.press('Enter');}; // actual UI orders
   await issue('Atlas moveto F3');
   await page.waitForFunction(()=>document.getElementById('mobileStatus').textContent.includes('Atlas F3'));
   await issue('Atlas attack Enemy 1 with missile launcher');
   await page.waitForFunction(()=>document.getElementById('mobileStatus').textContent.includes('AP 3'));
   await issue('Atlas attack Enemy 1 with missile launcher');
   await page.waitForFunction(()=>document.getElementById('round').textContent.startsWith('Victory'));
   assert.equal((await saved()).credits,13860,'two missiles charged at 70, victory reward 4000');
   assert.equal((await saved()).active,null,'result committed before leaving combat');
   await page.locator('[data-panel="mission"]').click();
   await page.locator('#restart').click();
   assert.equal(await page.locator('#campaignDebrief').isVisible(),true);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignDebriefHeading');
   assert.equal(await page.locator('#campaignBalance').textContent(),'13,860 CR');
   assert.equal(await page.locator('#campaignReportsTab').getAttribute('aria-selected'),'true');
   await page.locator('#campaignGarageTab').click();
   await page.locator('#campaignShopTab').click();
   await page.locator('#campaignSlot').selectOption('head');
   await page.locator('#campaignPart').selectOption('head-tactical:0');
   const projectedWeight=await compareWeight.locator('td').last().textContent();
   await page.locator('#campaignBuy').click();
   assert.equal(await currentWeight.locator('dd').textContent(),projectedWeight,'purchased loaded weight matches preview');
   const purchased=await saved();
   assert.ok(purchased.credits<13860&&purchased.spares.includes('head-standard'));
   await page.locator('#campaignInventoryTab').click();
   assert.match(await page.locator('#campaignSpares').textContent(),/Standard/);
   await page.locator('#campaignAdministrationTab').click();
   await page.locator('#campaignClockTab').click();
   await page.locator('#campaignEvent').click();
   await page.locator('#campaignFinancesTab').click();
   assert.match(await page.locator('#financeDailyStatus').textContent(),/Based on 1 completed strategic day/);
   assert.match(await page.locator('#financeDailyRows').textContent(),/Day 1/);
   await page.locator('#financeDailyPeriod').selectOption('30');
   assert.equal(await page.locator('#financeDailyRows tr').count(),1);
   await page.locator('#campaignClockTab').click();
   await page.reload();await page.locator('#titleContinue').click();
   assert.match(await page.locator('#campaignTime').textContent(),/Day 2/);
   assert.equal(await page.locator('#campaignCompanyName').textContent(),'Test Corps');
   assert.deepEqual((await saved()).mechs,purchased.mechs);
   await page.locator('#missionTabJobs').click();
   await jobs.locator('[data-accept-mission]').first().click();
   await page.locator('#board [data-square]').first().waitFor();
   await page.reload();await page.locator('#titleContinue').click();
   assert.equal(await page.locator('#campaignPending').isVisible(),true);
   const pending=await saved();
   await page.locator('#campaignGarageTab').click();
   assert.equal(await page.locator('#campaignGarageLocked').isVisible(),true);
   assert.equal(await page.locator('#campaignShopPanel').isVisible(),false);
   await page.locator('#campaignAdministrationTab').click();
   await page.locator('#campaignClockTab').click(); // reload restores Company Overview, not Strategic time
   assert.equal(await page.locator('#campaignClockLocked').isVisible(),true);
   assert.equal(await page.locator('#campaignQuarterHour').isVisible(),false);
   assert.equal(await page.locator('#campaignScheduledEvent').isVisible(),false);
   assert.equal(await page.locator('#campaignEvent').isVisible(),false);
   await page.locator('#campaignMissionsTab').click();
   await page.locator('#campaignResume').click();
   await page.locator('#board [data-square]').first().waitFor();
   await page.locator('[data-panel="mission"]').click();
   page.once('dialog',dialog=>dialog.accept());
   await page.locator('#restart').click();
   assert.match(await page.locator('#campaignDebriefSummary').textContent(),/ABANDONED/);
   assert.equal((await saved()).credits,pending.credits,'no payment on abandonment with no shots fired');
   // Reopen a saved, wounded Viper fixture, then exercise the real shop controls.
   await page.locator('#campaignBack').click();
   await page.evaluate(()=>{const key='tactical-mech.campaigns.v1',r=JSON.parse(localStorage.getItem(key)),e=r.campaigns[r.lastPlayed],s=JSON.parse(e.autosave.raw);s.mechs.viper.hp=34;e.autosave.raw=JSON.stringify(s);localStorage.setItem(key,JSON.stringify(r));}); // test-only persistent injury fixture
   await page.locator('#openCampaign').click();await page.locator('#titleContinue').click();
   await page.locator('#campaignGarageTab').click();
   await page.locator('#campaignMech').selectOption('viper');
   await page.locator('#campaignShopTab').click();
   await page.locator('#campaignSlot').selectOption('head');
   await page.locator('#campaignPart').selectOption('head-standard:0');
   const armorRow=page.locator('#campaignPartComparisonRows tr').filter({has:page.getByRole('rowheader',{name:'Armor',exact:true})});
   assert.match(await armorRow.locator('td').first().textContent(),/^34 of /);
   assert.match(await armorRow.locator('td').last().textContent(),/^38 of /);
   assert.match(await page.locator('#campaignMechSummary').textContent(),/Damaged/);
   const wounded=await saved();
   await page.locator('#campaignBuyOnly').click();
   const stock=await saved();
   assert.deepEqual(stock.mechs,wounded.mechs);
   assert.equal(stock.spares.length,wounded.spares.length+1);
   assert.ok(stock.credits<wounded.credits);
   await page.locator('#campaignFitSpare').click();
   const fitted=await saved();
   assert.equal(fitted.mechs.viper.hp,38);
   assert.equal(fitted.credits,stock.credits,'owned spare installation has no cash charge');
   assert.ok(await page.locator('#campaignBuyOnly').isVisible());
   // Remove an essential part directly using only the keyboard, keeping the damaged hull and pilot.
   await page.locator('#campaignSlot').selectOption('head');
   const remove=page.getByRole('button',{name:/Remove part: .*head/i});
   assert.ok(await remove.isEnabled());
   await remove.focus();await page.keyboard.press('Enter');
   const stripped=await saved();
   assert.equal(stripped.credits,fitted.credits);
   assert.equal(stripped.spares.at(-1),'head-standard');
   assert.ok(!stripped.mechs.viper.loadout.items.some(item=>item.slots.includes('head')));
   assert.equal(await page.locator('#campaignSlot').evaluate(el=>document.activeElement===el),true);
   assert.equal(await page.locator('#campaignSlot').inputValue(),'head');
   assert.match(await page.locator('#campaignStatus').textContent(),/removed.*Head now empty.*Cannot deploy/i);
   assert.equal(await page.locator('#campaignRemovePart').isDisabled(),true);
   await page.locator('#campaignMissionsTab').click();
   assert.equal(await page.locator('#campaign-viper').isDisabled(),true);
   await page.reload();await page.locator('#titleContinue').click();
   assert.equal(await page.locator('#campaign-viper').isDisabled(),true);
   await page.locator('#campaignGarageTab').click();
   await page.locator('#campaignMech').selectOption('viper');
   await page.locator('#campaignShopTab').click();
   await page.locator('#campaignSlot').selectOption('head');
   await page.locator('#campaignPart').selectOption('head-standard:0');
   await page.locator('#campaignFitSpare').click();
   assert.equal((await saved()).mechs.viper.hp,fitted.mechs.viper.hp);
   await page.locator('#campaignMissionsTab').click();
   assert.equal(await page.locator('#campaign-viper').isEnabled(),true);
   await page.locator('#campaignBack').click();
   assert.equal(await page.locator('main > #audioSettings').count(),1);
   assert.equal(await page.locator('#campaignSettingsHost #audioSettings').count(),0);
   await page.locator('#start').click();
   await page.locator('[data-panel="mission"]').click();
   assert.equal(await page.locator('#restart').textContent(),'Restart mission with same loadouts');
   assert.equal(await page.locator('#missionGarage').isVisible(),true);
   assert.deepEqual(errors,[]);
  }finally{await browser.close();} // always release browser
 }); // actual campaign round trip
} // desktop and mobile

browserTest(chromium,'position and end-turn voice orders, typed developer outcomes, and disabled release gate',async()=>{
 const browser=await launchBrowser(chromium);
 try{
  for(const enabled of [true,false]){
   const page=await browser.newPage({viewport:{width:1280,height:800}});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.addInitScript(()=>{
    window.voiceTestSessions=[];
    window.spokenTest=[];
    if(window.speechSynthesis)window.speechSynthesis.speak=utterance=>window.spokenTest.push(utterance.text);
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:class{
     constructor(){window.voiceTestSessions.push(this);} // mock recognition
     start(){this.onstart?.();}
     abort(){}
     stop(){}
     emit(text){const result=[{transcript:text} /* speech */];result.isFinal=true;this.onresult?.({resultIndex:0,results:[result]} /* confirmed speech */);}
    } /* browser double */});
   }); // no microphone or actual TTS
   await page.route('https://tactical.test/**',async route=>{
    const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
    if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
    if(!enabled&&path===resolve(root,'main.js'))return route.fulfill({contentType:'application/javascript',body:readFileSync(path,'utf8').replace('const developerMode=true;','const developerMode=false;')});
    return route.fulfill({path});
   }); // exercise an otherwise identical release build
   await page.goto('https://tactical.test/');
   await page.locator('#titleSettings').click();
   for(const id of ['musicEnabled','sound','pilotEnabled','computerEnabled'])await page.locator('#'+id).uncheck();
   await page.locator('#assistantVoice').check();await page.locator('#gameMenuClose').click();
   if(enabled){
    await page.locator('#titleSandbox').click();await page.locator('#start').click();
   }else{
    assert.equal(await page.locator('#campaignBack').isVisible(),false);
    if(await page.locator('#gameMenuDialog').isVisible())await page.locator('#gameMenuClose').click();await page.locator('#titleNew').click();await page.locator('#menuNameInput').fill('Release test');
    await page.locator('#gameMenuContent button[type=submit]').click();
    await page.locator('[data-accept-mission="main-first-contract"]').click();
   } // release mode exposes campaign only
   const input=page.locator('#commandInput'),result=page.locator('#consoleResult'),round=page.locator('#round');
   const issue=async text=>{await input.fill(text);await input.press('Enter');}; // real typed form
   if(enabled){
    const initial=await page.locator('#mobileStatus').textContent();
    await issue('Viper report position');
    await page.waitForFunction(()=>/^Viper.*: [A-Z]\d+\.$/.test(document.getElementById('consoleResult').textContent));
    assert.equal(await page.locator('#mobileStatus').textContent(),initial,'position report never changes selected mech');
    await page.locator('#voiceToggle').click();
    await page.locator('#voiceEnabled').check();
    await page.locator('#voiceMode').selectOption('toggle');
    await page.locator('#voiceToggle').click();
    const emit=async text=>{
     await page.waitForFunction(()=>document.getElementById('voiceToggle').textContent==='Voice listening');
     await page.evaluate(value=>window.voiceTestSessions.at(-1).emit(value),text);
    }; // recognition adapter
    await emit('Atlas position');
    await page.waitForFunction(()=>/^Atlas.*: [A-Z]\d+\.$/.test(document.getElementById('consoleResult').textContent));
    assert.deepEqual(await page.evaluate(()=>window.spokenTest),[],'position never calls game TTS');
    await emit('autowin');
    await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.startsWith('Unknown order'));
    assert.match(await round.textContent(),/Round 1/);
    await emit('end turn');
    await page.waitForFunction(()=>/Round 2/.test(document.getElementById('round').textContent));
    await issue('autowin');
    await page.waitForFunction(()=>document.getElementById('round').textContent.startsWith('Victory'));
    assert.match(await result.textContent(),/Victory/);
    await page.locator('#restart').click();
    await issue('autolose');
    await page.waitForFunction(()=>document.getElementById('round').textContent.startsWith('Defeat'));
    await page.locator('#restart').click();
    await issue('autoresolve');
    await page.waitForFunction(()=>/^(Victory|Defeat|Draw)/.test(document.getElementById('round').textContent));
   }else{
    for(const order of ['autowin','autolose','autoresolve']){
     await issue(order);
     await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.startsWith('Unknown order'));
     assert.match(await round.textContent(),/Round 1/);
    } // typed release gate for all commands
   } // enabled versus release build
   assert.deepEqual(errors,[]);
   await page.close();
  } // flag states
 }finally{await browser.close();} // release browser
}); // actual typed and native voice flow

browserTest(chromium,'authored mission progression and public demolition objects through strategic launch',async()=>{
 const browser=await launchBrowser(chromium);
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://tactical.test/**',async route=>{
   const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
   if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
   await route.fulfill({path});
  }); // exact checkout
  await page.goto('https://tactical.test/');
  await page.locator('#titleSettings').click();
  for(const id of ['musicEnabled','sound','assistantVoice','pilotEnabled','computerEnabled'])await page.locator('#'+id).uncheck();
  if(await page.locator('#gameMenuDialog').isVisible())await page.locator('#gameMenuClose').click();await page.locator('#titleNew').click();await page.locator('#menuNameInput').fill('Story test');
  await page.locator('#gameMenuContent button[type=submit]').click();
  assert.equal(await page.locator('#missionTabMain').getAttribute('aria-selected'),'true');
  const first=page.locator('[data-accept-mission="main-first-contract"]');
  const second=page.locator('[data-accept-mission="main-broken-signal"]');
  assert.equal(await second.isDisabled(),true);
  await first.click();
  const input=page.locator('#commandInput');
  const issue=async text=>{await input.fill(text);await input.press('Enter');};
  await issue('autowin');
  await page.waitForFunction(()=>document.getElementById('round').textContent.startsWith('Victory'));
  await page.locator('[data-panel="mission"]').click();
  await page.locator('#restart').click();
  assert.match(await page.locator('#campaignDebriefSummary').textContent(),/First Contract.*VICTORY/);
  await page.locator('#campaignMissionsTab').click();
  assert.equal(await first.isDisabled(),true);assert.equal(await second.isDisabled(),false);
  await page.locator('#missionTabSpecial').click();
  const info=page.locator('#missionRowsSpecial').getByRole('button',{name:/More info/});
  await info.click();
  assert.match(await page.locator('#campaignMissionDialog').textContent(),/Destroy 3 communications arrays.*Five defending mechs|Five defending mechs.*Destroy 3 communications arrays/s);
  await page.keyboard.press('Escape');
  await page.locator('[data-accept-mission="special-blackout"]').click();
  const object=page.locator('[data-square="4,1"]');
  assert.match(await object.getAttribute('aria-label'),/mission object Array One, 35 of 35 armor/);
  await object.click();
  assert.match(await page.locator('#squareMenuTitle').textContent(),/Array One, 35 of 35 armor/);
  assert.ok(await page.locator('#squareActions button').count()>0);
  await page.locator('#cancelSquareMenu').click();
  await issue('Atlas laser Array One');
  await page.waitForFunction(()=>/Array One/.test(document.getElementById('consoleResult').textContent));
  assert.doesNotMatch(await page.locator('#consoleResult').textContent(),/Unknown order|Unknown target|No matching target/);
  await issue('autowin');
  await page.waitForFunction(()=>/Victory.*3 of 3 destroyed/.test(document.getElementById('round').textContent));
  await page.locator('[data-panel="mission"]').click();await page.locator('#restart').click();
  assert.match(await page.locator('#campaignDebriefSummary').textContent(),/Operation Blackout.*VICTORY/);
  assert.match(await page.locator('#campaignDebriefRows').textContent(),/Bonus: all deployed mechs survived/);
  await page.reload();await page.locator('#titleContinue').click();
  await page.locator('#missionTabSpecial').click();
  assert.equal(await page.locator('[data-accept-mission="special-blackout"]').isDisabled(),true);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();} // release browser
}); // story and special mission UI

browserTest(chromium,'recruit, purchase, assign and deploy third mech through accessible campaign controls',async()=>{
 const browser=await launchBrowser(chromium);
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));page.on('dialog',dialog=>dialog.accept());
  await page.route('https://tactical.test/**',async route=>{
   const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
   if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
   await route.fulfill({path});
  }); // exact checkout
  await page.goto('https://tactical.test/');
  await page.locator('#titleSettings').click();
  for(const id of ['musicEnabled','sound','assistantVoice','pilotEnabled','computerEnabled'])await page.locator('#'+id).uncheck();
  await page.evaluate(()=>{window.realNow=Date.now;Date.now=()=>2;}); // fixed recruitment seed
  if(await page.locator('#gameMenuDialog').isVisible())await page.locator('#gameMenuClose').click();await page.locator('#titleNew').click();await page.locator('#menuNameInput').fill('Expansion test');await page.locator('#gameMenuContent button[type=submit]').click();
  await page.evaluate(()=>{Date.now=window.realNow;}); // normal presentation time
  const saved=()=>page.evaluate(()=>JSON.parse((()=>{const r=JSON.parse(localStorage.getItem('tactical-mech.campaigns.v1'));return r.campaigns[r.lastPlayed].autosave.raw;})()));
  await page.locator('#campaignPersonnelTab').click();await page.locator('#campaignRecruitmentTab').click();
  assert.equal(await page.locator('#campaignRecruitRows tr').count(),6);
  const candidate=(await saved()).recruitment.candidates.find(p=>p.fee<=1500);
  const details=page.getByRole('button',{name:'Details / hire: '+candidate.callsign});
  await details.click();assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignPilotHeading');
  assert.equal(await page.locator('#campaignPilotSkills dt').count(),9);
  await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement?.textContent==='Details / hire');
  await details.click();await page.locator('#campaignPilotAction').click();
  assert.equal((await saved()).pilots[candidate.id].mechId,null);
  await page.locator('#campaignGarageTab').click();await page.locator('#campaignProcurementTab').click();
  await page.locator('#campaignMechOffer').selectOption('viper-factory');
  assert.match(await page.locator('#campaignOfferCost').textContent(),/7,700 CR/);
  await page.locator('#campaignPurchaseMech').click();
  assert.ok((await saved()).mechs['mech-1']);
  await page.locator('#campaignPersonnelTab').click();await page.locator('#campaignAssignmentsTab').click();
  await page.locator('#campaignAssignPilot').selectOption(candidate.id);
  await page.locator('#campaignAssignMech').selectOption('mech-1');
  await page.locator('#campaignAssignButton').click();
  assert.equal((await saved()).pilots[candidate.id].mechId,'mech-1');
  await page.reload();await page.locator('#titleContinue').click();
  await page.locator('#campaign-mech-1').check(); // reload selects all initial deployable hulls
  await page.locator('#missionTabJobs').click();
  await page.locator('#missionRowsJobs [data-accept-mission]').first().click();
  assert.equal((await saved()).active.pairs.length,3);
  await page.locator('#commandInput').fill(candidate.callsign+' position');
  await page.locator('#commandInput').press('Enter');
  assert.doesNotMatch(await page.locator('#consoleResult').textContent(),/Unknown order|Unknown unit|No matching/);
  await page.locator('#commandInput').fill('autoresolve');await page.locator('#commandInput').press('Enter');
  await page.waitForFunction(()=>/^(Victory|Defeat|Draw)/.test(document.getElementById('round').textContent));
  const settled=await saved();assert.equal(settled.active,null);assert.equal(settled.lastReport.condition.length,3);
  assert.equal(settled.pilots[candidate.id].missions,1);
  await page.locator('[data-panel="mission"]').click();await page.locator('#restart').click();
  assert.ok(await page.locator('#campaignDebrief').isVisible());
  assert.deepEqual(errors,[]);
 }finally{await browser.close();} // release browser
}); // real browser expansion

browserTest(chromium,'strategic developer terminal: backtick, spoken output, history, mission edits, durable undo and release gate',async()=>{
 const browser=await launchBrowser(chromium);
 try{
  for(const enabled of [true,false]){
   const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('dialog',dialog=>dialog.accept()); // approve explicit developer confirmations
   await page.route('https://tactical.test/**',async route=>{
    const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
    if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
    if(!enabled&&path===resolve(root,'main.js'))return route.fulfill({contentType:'application/javascript',body:readFileSync(path,'utf8').replace('const developerMode=true;','const developerMode=false;')});
    await route.fulfill({path});
   }); // test both release flag states with exact checkout
   await page.goto('https://tactical.test/');
   await page.locator('#titleSettings').click();
   for(const id of ['musicEnabled','sound','assistantVoice','pilotEnabled','computerEnabled'])await page.locator('#'+id).uncheck();
   if(await page.locator('#gameMenuDialog').isVisible())await page.locator('#gameMenuClose').click();await page.locator('#titleNew').click();await page.locator('#menuNameInput').fill('Developer terminal test');
   await page.locator('#gameMenuContent button[type=submit]').click();
   await page.locator('#campaignMissionsTab').focus();
   await page.keyboard.press('`');
   const modal=page.locator('#campaignDeveloperDialog'),input=page.locator('#campaignDeveloperInput');
   if(!enabled){
    assert.equal(await modal.isVisible(),false);assert.equal(await page.locator('#campaignDeveloperOpen').isVisible(),false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('tactical-mech.campaign.debug.history.v1')),null);
    await page.close();continue;
   } // disabled release has no console or persisted history
   assert.equal(await modal.evaluate(el=>el.matches(':modal')),true);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignDeveloperInput');
   const live=page.locator('#campaignDeveloperAnnouncement');
   assert.equal(await live.getAttribute('role'),'status');
   assert.equal(await live.getAttribute('aria-live'),'polite');
   const issue=async command=>{await input.fill(command);await input.press('Enter');};
   await issue('lookup missions blackout');
   assert.match(await live.textContent(),/Operation Blackout.*special-blackout/);
   await issue('add credits 4500');
   assert.equal(await page.locator('#campaignBalance').textContent(),'14,500 CR');assert.match(await live.textContent(),/Added 4,500 CR/);
   assert.equal(await input.inputValue(),'');
   await input.fill('unfinished');await input.press('ArrowUp');assert.equal(await input.inputValue(),'add credits 4500');
   await input.press('ArrowUp');assert.equal(await input.inputValue(),'lookup missions blackout');
   await input.press('ArrowDown');await input.press('ArrowDown');assert.equal(await input.inputValue(),'unfinished');
   await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignMissionsTab');
   await page.reload();await page.locator('#titleContinue').click();await page.locator('#campaignDeveloperOpen').click();
   await input.press('ArrowUp');assert.equal(await input.inputValue(),'add credits 4500');
   await issue('undo');assert.equal(await page.locator('#campaignBalance').textContent(),'10,000 CR');
   await issue('complete mission special-blackout');assert.match(await live.textContent(),/marked complete without payment/);
   await issue('reopen mission blackout');assert.match(await live.textContent(),/made available/);
   await issue('add part railgun 2');assert.match(await live.textContent(),/Added 2 spare Railgun/);
   await issue('remove part railgun 1');assert.match(await live.textContent(),/Removed 1 spare Railgun/);
   await issue('remove mission blackout');assert.match(await live.textContent(),/hidden from board/);
   await page.keyboard.press('`');await modal.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignDeveloperOpen');
   await page.locator('#missionTabSpecial').click();assert.equal(await page.locator('[data-accept-mission="special-blackout"]').count(),0);
   await page.locator('#campaignDeveloperOpen').click();await issue('add mission special-blackout');
   await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
   assert.equal(await page.locator('[data-accept-mission="special-blackout"]').isEnabled(),true);
   await page.locator('#missionTabJobs').click();await page.locator('#missionRowsJobs [data-accept-mission]').first().click();
   await page.keyboard.press('`');assert.equal(await modal.isVisible(),false); // separate tactical screen
   await page.reload();await page.locator('#titleContinue').click();await page.locator('#campaignDeveloperOpen').click();await issue('add credits 1');
   assert.match(await live.textContent(),/Complete or abandon/);
   assert.deepEqual(errors,[]);
   await page.close();
  } // enabled / disabled scenarios
 }finally{await browser.close();} // release browser
}); // strategic developer console integration

browserTest(chromium,'player rename dialogs: keyboard focus, spoken validation and success, cancellation, reload and tactical callsign',async()=>{
 const browser=await launchBrowser(chromium);
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://tactical.test/**',async route=>{
   const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
   if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
   await route.fulfill({path});
  }); // exact checkout
  await page.goto('https://tactical.test/');
  await page.locator('#titleSettings').click();
  for(const id of ['musicEnabled','sound','assistantVoice','pilotEnabled','computerEnabled'])await page.locator('#'+id).uncheck();
  if(await page.locator('#gameMenuDialog').isVisible())await page.locator('#gameMenuClose').click();await page.locator('#titleNew').click();await page.locator('#menuNameInput').fill('Renaming test');await page.locator('#gameMenuContent button[type=submit]').click();
  const saved=()=>page.evaluate(()=>JSON.parse((()=>{const r=JSON.parse(localStorage.getItem('tactical-mech.campaigns.v1'));return r.campaigns[r.lastPlayed].autosave.raw;})()));
  const old=await saved();
  await page.locator('#campaignPersonnelTab').click();
  const pilot=page.getByRole('button',{name:'Rename callsign: Atlas'}),modal=page.locator('#campaignRenameDialog'),input=page.locator('#campaignRenameInput');
  await pilot.focus();await pilot.press('Enter');
  assert.equal(await modal.isVisible(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignRenameInput');
  assert.equal(await input.inputValue(),'Atlas');
  assert.equal(await input.evaluate(e=>e.selectionEnd-e.selectionStart),5);
  await page.keyboard.press('Shift+Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignRenameCancel');
  await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'campaignRenameInput');
  await input.fill('Viper');await input.press('Enter');
  assert.equal(await modal.isVisible(),true);assert.match(await page.locator('#campaignRenameError').textContent(),/conflicts/);
  assert.equal(await page.locator('#campaignRenameError').getAttribute('role'),'alert');
  assert.deepEqual(await saved(),old);
  await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.id==='campaignRenamePilot-pilot-atlas');
  assert.equal(await modal.isVisible(),false);assert.deepEqual(await saved(),old);
  await pilot.click();await input.fill('Night Hawk');await input.press('Enter');
  await page.waitForFunction(()=>document.activeElement.id==='campaignRenamePilot-pilot-atlas'&&!document.getElementById('campaignRenameDialog').open);
  assert.equal(await page.getByRole('button',{name:'Rename callsign: Night Hawk'}).count(),1);
  assert.match(await page.locator('#campaignStatus').textContent(),/Callsign changed to Night Hawk/);
  assert.equal(await page.locator('#campaignStatus').getAttribute('role'),'status');
  await page.locator('#campaignGarageTab').click();await page.locator('#campaignMech').selectOption('viper');
  const mech=page.getByRole('button',{name:'Rename mech: Viper'});
  await mech.click();assert.equal(await input.inputValue(),'Viper');
  await input.fill('Atlas');await input.press('Enter');
  assert.match(await page.locator('#campaignRenameError').textContent(),/already has that name/);
  await input.fill('Iron Vanguard');await page.locator('#campaignRenameSave').click();
  await page.waitForFunction(()=>document.activeElement.id==='campaignRenameMech'&&!document.getElementById('campaignRenameDialog').open);
  assert.equal(await page.locator('#campaignMech').inputValue(),'viper');
  assert.match(await page.locator('#campaignMechSummary').textContent(),/Iron Vanguard/);
  assert.match(await page.locator('#campaignStatus').textContent(),/Mech renamed to Iron Vanguard/);
  const expected=structuredClone(old);expected.pilots['pilot-atlas'].callsign='Night Hawk';expected.mechs.viper.name='Iron Vanguard';
  assert.deepEqual(await saved(),expected);
  await page.reload();await page.locator('#titleContinue').click();assert.deepEqual(await saved(),expected);
  assert.match(await page.locator('#campaignSquad').textContent(),/Night Hawk — Atlas/);
  assert.match(await page.locator('#campaignSquad').textContent(),/Viper — Iron Vanguard/);
  await page.locator('#campaignPersonnelTab').click();await page.locator('#campaignAssignmentsTab').click();
  assert.match(await page.locator('#campaignAssignPilot').textContent(),/Night Hawk/);
  assert.match(await page.locator('#campaignAssignMech').textContent(),/Iron Vanguard/);
  await page.locator('#campaignMissionsTab').click();await page.locator('#missionTabJobs').click();
  await page.locator('#missionRowsJobs [data-accept-mission]').first().click();
  const command=page.locator('#commandInput');await command.fill('Night Hawk position');await command.press('Enter');
  await page.waitForFunction(()=>document.getElementById('consoleResult').textContent.includes('Night Hawk'));
  assert.match(await page.locator('#consoleResult').textContent(),/Night Hawk/);
  assert.doesNotMatch(await page.locator('#consoleResult').textContent(),/Unknown order|Unknown unit|Ambiguous/);
  assert.equal((await saved()).active.pairs.find(p=>p.mechId==='atlas').callsign,'Night Hawk');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();} // release browser
}); // normal player rename flow
