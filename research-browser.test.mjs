import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
test('Research tabs, keyboard, funding, completion, reload, rename and finance integration',async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}); // CI uses Playwright browser, local override optional
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://tactical.test/**',async route=>{
   const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
   if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
   await route.fulfill({path});
  }); // serve actual static checkout
  await page.goto('https://tactical.test/');
  await page.locator('#campaignName').fill('R&D Tests');
  await page.locator('#campaignNew button').click();
  await page.locator('#campaignPersonnelTab').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#campaignResearchTab').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#researchOverviewPanel').isVisible(),true);
  assert.equal(await page.locator('#campaignPageViewport > [role="tabpanel"]:visible').count(),1);
  await page.locator('#researchOverviewTab').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#researchProjectsPanel').isVisible(),true);
  assert.equal(await page.locator('#researchAssign').isDisabled(),true);
  assert.match(await page.locator('#researchProjectRows').textContent(),/Locked — complete Field maintenance protocols/);
  await page.locator('#researchPersonnelTab').click();
  const hire=page.getByRole('button',{name:'Hire Ion',exact:true});
  await hire.focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('#campaignBalance').textContent(),'8,500 CR');
  await page.getByRole('button',{name:'Rename Ion',exact:true}).click();
  assert.equal(await page.locator('#campaignRenameDialog').isVisible(),true);
  await page.locator('#campaignRenameInput').fill('Spark');
  await page.locator('#campaignRenameSave').click();
  await page.waitForFunction(()=>document.activeElement.id==='rename-scientist-ion');
  assert.match(await page.locator('#researchPersonnelRows').textContent(),/Spark/);
  await page.locator('#researchProjectsTab').click();
  await page.locator('#researchProject').selectOption('field-maintenance');
  assert.match(await page.locator('#researchSelection').textContent(),/5 hours with Spark/);
  await page.locator('#researchAssign').click();
  assert.equal(await page.locator('#campaignBalance').textContent(),'7,900 CR');
  await page.locator('#researchHour').click();
  assert.match(await page.locator('#researchActive').textContent(),/85 of 400 work units; 4 hours remaining/);
  await page.locator('#researchPause').click();
  assert.match(await page.locator('#researchProjectRows').textContent(),/Paused/);
  await page.reload();
  await page.locator('#campaignResearchTab').click();await page.locator('#researchProjectsTab').click();
  assert.match(await page.locator('#researchProjectRows').textContent(),/Paused/);
  await page.locator('#researchProject').selectOption('field-maintenance');
  await page.locator('#researchAssign').click();assert.equal(await page.locator('#campaignBalance').textContent(),'7,900 CR');
  await page.locator('#researchUntilComplete').click();
  assert.match(await page.locator('#campaignStatus').textContent(),/Research completed: Field maintenance protocols/);
  assert.match(await page.locator('#researchProjectRows').textContent(),/Composite armor engineeringAvailable/);
  await page.locator('#researchProject').selectOption('composite-materials');
  await page.locator('#researchAssign').click();await page.locator('#researchUntilComplete').click();
  await page.locator('#researchEngineeringTab').click();
  assert.match(await page.locator('#researchBlueprints').textContent(),/Ceramic armor plating.*owned spare copies: 1/);
  await page.locator('#campaignAdministrationTab').click();
  assert.match(await page.locator('#companyPayrollPlan').textContent(),/Next scientist salaries300 CR/);
  assert.match(await page.locator('#companyDailyExpense').textContent(),/Scientist recruitment1,500 CR/);
  assert.match(await page.locator('#companyDailyExpense').textContent(),/Research1,800 CR/);
  await page.setViewportSize({width:390,height:844});
  await page.locator('#campaignResearchTab').click();await page.locator('#researchPersonnelTab').click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();} // close browser
}); // browser smoke
