import {browserTest,launchBrowser} from './tools/browser-support.mjs';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
for(const [type,viewport] of [[chromium,{width:1280,height:800}],[webkit,{width:390,height:844}]]){
 browserTest(type,'Base facilities construction, keyboard staffing, finance and reload — '+type.name(),async()=>{
  const browser=await launchBrowser(type);
  try{
   const page=await browser.newPage({viewport});
   const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://tactical.test/**',async route=>{
    const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
    if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
    await route.fulfill({path});
   }); // actual checkout
   await page.goto('https://tactical.test/');
   await page.locator('#campaignName').fill('Base Tests');
   await page.locator('#campaignNew button').click();
   await page.locator('#campaignAdministrationTab').focus();await page.keyboard.press('ArrowRight');
   assert.equal(await page.locator('#campaignBaseTab').getAttribute('aria-selected'),'true');
   assert.equal(await page.locator('#campaignPageViewport > [role="tabpanel"]:visible').count(),1);
   assert.equal(await page.locator('#facilityHire').isDisabled(),true);
   assert.equal(await page.getByLabel('Manage facility').inputValue(),'commercial');
   assert.match(await page.locator('#facilityStats').textContent(),/New facility with one worker — estimated operating payback26 days/);
   await page.locator('#facilityBuild').focus();await page.keyboard.press('Enter');
   assert.match(await page.locator('#campaignStatus').textContent(),/construction started/i);
   assert.equal(await page.locator('#campaignBalance').textContent(),'7,500 CR');
   assert.equal(await page.locator('#facilityHire').isDisabled(),true);
   await page.locator('#facilityAdvance').click();
   assert.match(await page.locator('#campaignStatus').textContent(),/Construction completed: Commercial Operations/);
   const hire=page.getByRole('button',{name:'Hire and assign worker'});
   await hire.focus();await page.keyboard.press('Enter');
   assert.match(await page.locator('#facilityStats').textContent(),/Workers1 of 4/);
   assert.match(await page.locator('#facilityStats').textContent(),/Total invested \(construction and recruitment\)2,600 CR/);
   assert.match(await page.locator('#facilityStats').textContent(),/Projected cash break-even \(current staffing\)Day 28, 00:00/);
   for(let i=0;i<3;i++)await hire.click();
   assert.equal(await hire.isDisabled(),true);
   assert.match(await page.locator('#facilityStats').textContent(),/Full-staff bonusActive/);
   await page.locator('#campaignAdministrationTab').click();
   assert.match(await page.locator('#companyPayrollPlan').textContent(),/Projected facility income at midnight990 CR/);
   assert.match(await page.locator('#companyDailyExpense').textContent(),/Facility construction2,500 CR/);
   await page.locator('#campaignClockTab').click();await page.locator('#campaignEvent').click();
   await page.locator('#campaignOverviewTab').click();
   assert.match(await page.locator('#companyDailyIncome').textContent(),/Facility income990 CR/);
   assert.match(await page.locator('#companyDailyExpense').textContent(),/Facility worker wages300 CR/);
   await page.reload();await page.locator('#campaignBaseTab').click();
   assert.match(await page.locator('#facilityStats').textContent(),/Workers4 of 4/);
   assert.match(await page.locator('#facilityStats').textContent(),/Lifetime operating profit \/ loss \(posted\)615 CR/);
   assert.match(await page.locator('#facilityStats').textContent(),/Unrecovered investment2,285 CR/);
   await page.locator('#facilityDismiss').click();
   assert.equal(await hire.isDisabled(),false);
   assert.match(await page.locator('#facilityStats').textContent(),/Full-staff bonusInactive/);
   assert.match(await page.locator('#facilityStats').textContent(),/Additional worker — change in daily net320 CR/);
   await page.getByLabel('Manage facility').selectOption('laboratory');
   assert.match(await page.locator('#facilityStats').textContent(),/Full staffing net per day-300 CR/);
   const shellFits=await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight+1&&document.documentElement.scrollWidth<=window.innerWidth+1);
   assert.ok(shellFits,'base page stays in the strategic viewport');
   assert.deepEqual(errors,[]);
  }finally{await browser.close();} // isolated browser
 }); // browser test
} // Chromium and WebKit
