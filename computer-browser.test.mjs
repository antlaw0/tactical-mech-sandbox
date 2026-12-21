import {browserTest,launchBrowser} from './tools/browser-support.mjs';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync,statSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
const manifest=JSON.parse(readFileSync(new URL('computer/index3814.json',import.meta.url),'utf8'));
for(const type of [chromium,webkit])browserTest(type,'computer voice settings, trusted activation and real packed clip decoding ('+type.name()+')',async()=>{
 const browser=await launchBrowser(type);
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],requests=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   for(const key of ['tm.music','tm.effects','tm.radio','tm.voice','tm.computer'])localStorage.setItem(key,'off');
   localStorage.setItem('tm.computer.volume','37');
   window.decodedComputerBytes=[];
   const proto=(window.AudioContext??window.webkitAudioContext)?.prototype;
   if(proto){
    const original=proto.decodeAudioData;
    proto.decodeAudioData=function(bytes,...args){
     const length=bytes.byteLength;
     return original.call(this,bytes,...args).then(buffer=>{window.decodedComputerBytes.push(length);return buffer;}); // observe successful native decoding
    }; // test-only observer
   } // supported Web Audio
  });
  await page.route('https://tactical.test/**',async route=>{
   const pathname=decodeURIComponent(new URL(route.request().url()).pathname);
   const path=resolve(root,pathname.replace(/^\//,'')||'index.html');
   if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
   if(pathname.startsWith('/computer/'))requests.push(pathname);
   return route.fulfill({path});
  }); // actual game assets
  await page.goto('https://tactical.test/');
  await page.locator('#audioSettings summary').click();
  const enabled=page.getByRole('checkbox',{name:'Computer voice',exact:true}),volume=page.getByRole('slider',{name:'Computer voice volume'});
  assert.equal(await enabled.isChecked(),false);assert.equal(await volume.inputValue(),'37');
  assert.equal(await page.getByRole('button',{name:'Test computer voice'}).isDisabled(),true);
  assert.deepEqual(requests,[],'no clip fetch without a system event or test action');
  await enabled.check();
  const button=page.getByRole('button',{name:'Test computer voice'});
  await button.focus();await page.keyboard.press('Enter');
  await page.waitForFunction(size=>window.decodedComputerBytes.includes(size),manifest[114][2]);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'testComputer','audio never steals focus');
  assert.ok(requests.includes('/computer/'+manifest[114][0].split('/').at(-1)));
  assert.equal(await page.locator('#pilotEnabled').isChecked(),false);
  await volume.focus();await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>localStorage.getItem('tm.computer.volume')),await volume.inputValue());
  await enabled.uncheck();assert.equal(await button.isDisabled(),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('tm.computer')),'off');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();} // actual native browser behavior, not audibility/AT certification
}); // both browser families
