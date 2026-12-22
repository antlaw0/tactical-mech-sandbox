import {browserTest,launchBrowser} from './tools/browser-support.mjs';
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
for(const type of [chromium,webkit])browserTest(type,'Title, campaign switching and recovery menu — '+type.name(),async()=>{
 const browser=await launchBrowser(type);
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   const NativeAudio=window.Audio;
   window.Audio=function(...args){
    const media=new NativeAudio(...args);
    if(!args.length)window.testMusic=media;
    return media;
   }; // capture the background music element without mocking playback
  }); // browser-only inspection
  const expectMusic=async path=>page.waitForFunction(expected=>window.testMusic?.loop&&window.testMusic.src.endsWith(expected),path); // observe actual screen routing
  await page.route('https://tactical.test/**',async route=>{
   const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
   if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
   return route.fulfill({path});
  }); // exact game checkout
  await page.goto('https://tactical.test/');
  assert.equal(await page.locator('#titleContinue').isDisabled(),true);
  await page.locator('#titleCredits').click();
  await expectMusic('/music/anthem-of-tomorrow.mp3');
  await page.locator('#gameMenuClose').click();
  const create=async name=>{await page.locator('#titleNew').click();await page.locator('#menuNameInput').fill(name);await page.locator('#gameMenuContent button[type=submit]').click();await page.locator('#campaignCompanyName').waitFor();}; // native form
  await create('Alpha');
  await expectMusic('/music/menu.mp3');
  await page.locator('#strategicGameMenu').focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('#gameMenuDialog').evaluate(d=>d.matches(':modal')),true);
  await page.getByRole('button',{name:'Save game',exact:true}).click();
  await page.getByRole('button',{name:'Create new save'}).click();await page.locator('#menuNameInput').fill('Before advancement');await page.locator('#gameMenuContent button[type=submit]').click();
  assert.match(await page.locator('#gameMenuStatus').textContent(),/Campaign saved/);
  await page.locator('#gameMenuClose').click();
  await page.locator('#campaignAdministrationTab').click();await page.locator('#campaignClockTab').click();await page.locator('#campaignHour').click();
  await page.locator('#strategicGameMenu').click();await page.getByRole('button',{name:'Return to main menu'}).click();
  await expectMusic('/music/anthem-of-tomorrow.mp3');
  await create('Beta');
  await expectMusic('/music/menu.mp3');
  assert.equal(await page.locator('#campaignCompanyName').textContent(),'Beta');
  await page.locator('#strategicGameMenu').click();await page.getByRole('button',{name:'Load game',exact:true}).click();
  await page.getByRole('button',{name:'View saves for Alpha'}).click();await page.getByRole('button',{name:'Load Before advancement'}).click();await page.getByRole('button',{name:'Confirm',exact:true}).click();
  assert.equal(await page.locator('#campaignCompanyName').textContent(),'Alpha');
  await page.reload();await page.locator('#titleContinue').click();
  assert.equal(await page.locator('#campaignCompanyName').textContent(),'Alpha');
  await page.locator('#strategicGameMenu').focus();await page.keyboard.press('Enter');await page.keyboard.press('Escape');
  assert.equal(await page.locator('#gameMenuDialog').isVisible(),false);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'strategicGameMenu');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();} // browser cleanup
}); // both browser families
