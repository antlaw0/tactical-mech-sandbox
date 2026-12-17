// Browser smoke test: npm install --no-save --no-package-lock playwright@1.62.1
// npx playwright install chromium webkit && node --test mission-browser.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync,statSync} from 'node:fs';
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
 test(name,async()=>{
  const browser=await browserType.launch();
  try{
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://tactical.test/**',async route=>{
    const path=resolve(root,decodeURIComponent(new URL(route.request().url).pathname).replace(/^\//,'')||'index.html');
    if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
    await route.fulfill({path});
   }); // serve the exact checkout without relying on external audio or network
   await page.goto('https://tactical.test/');
   await page.locator('#sound').uncheck();
   await page.locator('#assistantVoice').uncheck();
   await page.locator('#pilotEnabled').uncheck();
   await page.locator('#start').click();
   await page.locator('#board [data-square]').first().waitFor();
   const map=await rect(page,'battlefield'),dock=await rect(page,'commandRegion');
   assert.ok(map.width>0&&map.height>0&&dock.width>0&&dock.height>0);
   assert.ok(inside(await rect(page,'board'),map),'fit board within viewport');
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
   await page.locator('#mapCenterMech').click();
   await page.locator('[data-pan="1,0"]').click();
   await page.locator('#mapCenterCursor').click();
   await page.locator('#mapFit').click();
   assert.ok(inside(await rect(page,'board'),map));
   await page.locator('#mapExpand').click();
   assert.equal(await page.locator('#commandRegion').isHidden(),true);
   await page.locator('#mapCommands').click();
   assert.equal(await page.locator('#commandRegion').isVisible(),true);
   await page.locator('[data-panel="tactics"]').click();
   await page.locator('#mobileActions').click();
   await page.locator('#squareMenu').waitFor();
   assert.ok(inside(await rect(page,'squareMenu'),await rect(page,'commandRegion')));
   assert.ok(inside(await rect(page,'cancelSquareMenu'),await rect(page,'squareMenu')));
   await page.locator('#cancelSquareMenu').click();
   assert.equal(await page.locator('#squareMenu').isHidden(),true);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'mobileActions');
   assert.equal(await page.evaluate(()=>window.scrollY),0);
   assert.deepEqual(errors,[]);
  }finally{
   await browser.close();
  } // release browser
 }); // browser layout scenario
} // viewport matrix
