import {browserTest,launchBrowser} from './tools/browser-support.mjs';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import * as C from './campaign.js';
import * as M from './manufacturing.js';
import {staffedCompany,manufacturingReady,campaignStorage} from './tools/campaign-fixtures.mjs';

const root=fileURLToPath(new URL('.',import.meta.url));
const beforeMidnight=s=>C.advanceMinutes(s,C.nextPayrollMinutes(s)-60);
const facility=C.constructFacility(beforeMidnight(C.newCampaign('Facility dialog',42)),'commercial');
const research=C.assignResearch(beforeMidnight(staffedCompany('Research dialog',42)),'field-maintenance');
const manufacturing=C.startManufacturing(beforeMidnight(manufacturingReady('Manufacturing dialog',42)),M.recipes[0].partId,1);
const company=beforeMidnight(C.newCampaign('Scheduled event dialog',42));
const pending=C.acceptContract(C.newCampaign('Debrief dialog',42),'main-first-contract',['atlas']);

for(const type of [chromium,webkit]){
 browserTest(type,'Named modal confirmations and mission debrief — '+type.name(),async()=>{
  const browser=await launchBrowser(type);
  try{
   async function open(state){
    const page=await browser.newPage({viewport:{width:900,height:720}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('dialog',async dialog=>{errors.push('Unexpected browser '+dialog.type());await dialog.dismiss();});
    const raw=campaignStorage(state).getItem(C.campaignKey);
    await page.addInitScript(raw=>{
     if(!localStorage.getItem('tactical-mech.campaign.v1'))localStorage.setItem('tactical-mech.campaign.v1',raw);
    },raw); // isolated validated save fixture
    await page.route('https://tactical.test/**',async route=>{
     const path=resolve(root,decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'')||'index.html');
     if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!existsSync(path)||!statSync(path).isFile())return route.fulfill({status:404,body:''});
     await route.fulfill({path});
    }); // serve the actual checkout
    await page.goto('https://tactical.test/');
    return {page,errors,raw}; // isolated case
   } // open
   const activeId=page=>page.evaluate(()=>document.activeElement.id);
   const saved=page=>page.evaluate(()=>localStorage.getItem('tactical-mech.campaign.v1'));
   for(const [state,tabs,id,title,details,result] of [
    [facility,['campaignBaseTab'],'facilityAdvance','Advance to facility completion?',/Commercial Operations.*Daily charges/i,/Construction completed: Commercial Operations/],
    [research,['campaignResearchTab','researchProjectsTab'],'researchUntilComplete','Advance toward research completion?',/Field maintenance protocols.*Payroll/i,/Research completed: Field maintenance protocols/],
    [manufacturing,['campaignResearchTab','researchEngineeringTab'],'manufacturingUntilComplete','Advance toward manufacturing completion?',/Ceramic armor plating.*payroll/i,/Manufacturing:.*delivered/],
    [company,['campaignAdministrationTab','campaignClockTab'],'campaignScheduledEvent','Advance to next scheduled event?',/Payroll.*facility income/i,/Advanced to next scheduled event/]
   ]){
    const {page,errors,raw}=await open(state);
    try{
     for(const tab of tabs)await page.locator('#'+tab).click();
     const trigger=page.locator('#'+id);
     await trigger.focus();
     await page.keyboard.press('Enter');
     const modal=page.getByRole('dialog',{name:title,exact:true});
     assert.equal(await modal.evaluate(el=>el.matches(':modal')),true);
     assert.equal(await modal.getAttribute('aria-modal'),'true');
     assert.equal(await modal.getAttribute('aria-describedby'),'actionConfirmDescription');
     assert.match(await modal.locator('#actionConfirmDescription').textContent(),details);
     assert.equal(await activeId(page),'actionConfirmTitle');
     await page.locator('#campaignMissionsTab').evaluate(el=>el.focus());
     assert.equal(await activeId(page),'actionConfirmTitle','native modal blocks background focus');
     await page.keyboard.press('Tab');
     assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Cancel');
     await page.keyboard.press('Shift+Tab');
     assert.equal(await activeId(page),'actionConfirmAccept');
     await page.keyboard.press('Tab');
     assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Cancel');
     await page.keyboard.press('Escape');
     await page.waitForFunction(id=>document.activeElement.id===id,id);
     assert.equal(await saved(page),raw,'Escape does not advance time or spend credits');
     await trigger.click();
     await modal.getByRole('button',{name:'Cancel',exact:true}).click();
     await page.waitForFunction(id=>document.activeElement.id===id,id);
     assert.equal(await saved(page),raw,'Cancel does not mutate the save');
     await trigger.click();
     await modal.getByRole('button',{name:'Advance time',exact:true}).click();
     await page.waitForFunction(raw=>localStorage.getItem('tactical-mech.campaign.v1')!==raw,raw);
     assert.match(await page.locator('#campaignStatus').textContent(),result);
     assert.equal(await modal.isVisible(),false);
     if(await trigger.isDisabled())assert.equal(await activeId(page),'campaignStatus');
     else assert.equal(await activeId(page),id);
     assert.deepEqual(errors,[]);
    }finally{await page.close();} // isolated advance case
   } // payroll-crossing cases
   const {page,errors}=await open(pending);
   try{
    await page.locator('#campaignAbandon').click();
    const confirm=page.getByRole('dialog',{name:'Abandon accepted contract?'});
    await confirm.getByRole('button',{name:'Abandon contract',exact:true}).click();
    const debrief=page.getByRole('dialog',{name:/Mission debrief:/});
    await debrief.waitFor();
    assert.equal(await debrief.evaluate(el=>el.matches(':modal')),true);
    assert.equal(await activeId(page),'campaignDebriefHeading');
    assert.match(await debrief.locator('#campaignDebriefSummary').textContent(),/ABANDONED/);
    assert.equal(await debrief.getByRole('heading',{name:'Mech condition'}).count(),1);
    assert.equal(await page.locator('#campaignReportsTab').count(),0);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await activeId(page),'campaignDebriefClose');
    await page.keyboard.press('Tab');
    assert.equal(await activeId(page),'campaignDebriefClose');
    const settled=await saved(page);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement.id==='campaignMissionsTab');
    await page.locator('#campaignReviewDebrief').click();
    await debrief.getByRole('button',{name:'Close mission debrief'}).click();
    await page.waitForFunction(()=>document.activeElement.id==='campaignReviewDebrief');
    assert.equal(await saved(page),settled,'review cannot settle the contract again');
    await page.reload();
    assert.equal(await debrief.isVisible(),false,'ordinary reload does not replay the modal');
    await page.locator('#campaignReviewDebrief').click();
    assert.match(await debrief.locator('#campaignDebriefSummary').textContent(),/ABANDONED/);
    assert.deepEqual(errors,[]);
   }finally{await page.close();} // debrief case
  }finally{await browser.close();} // isolated browsers
 }); // cross-browser modal regression
} // both required engines
