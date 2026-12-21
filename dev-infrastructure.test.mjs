import test from 'node:test';
import assert from 'node:assert/strict';
import {launchBrowser} from './tools/browser-support.mjs';
import {manufacturingReady,campaignStorage} from './tools/campaign-fixtures.mjs';
import * as C from './campaign.js';

function browserDouble(name,successfulPath){
 const calls=[];
 return {calls,type:{name:()=>name,launch:async options=>{
  calls.push(options?.executablePath);
  if(options?.executablePath!==successfulPath)throw new Error('unavailable');
  return 'browser';
 } /* launch */}}; // test double
} // browserDouble

test('browser fallback uses explicit path or tries local candidates in order',async()=>{
 const fallback=browserDouble('chromium','valid');
 assert.equal(await launchBrowser(fallback.type,{env:{},paths:['broken','valid'],log:()=>{}}),'browser');
 assert.deepEqual(fallback.calls,[undefined,'broken','valid']);
 const explicit=browserDouble('chromium','override');
 assert.equal(await launchBrowser(explicit.type,{env:{CHROMIUM_PATH:'override'},paths:['valid'],log:()=>{}}),'browser');
 assert.deepEqual(explicit.calls,['override']);
}); // fallback policy

test('CI and WebKit cannot silently substitute a system Chromium',async()=>{
 for(const [name,env] of [['chromium',{CI:'true',CHROMIUM_PATH:'valid'}],['webkit',{CHROMIUM_PATH:'valid'}]]){
  const fake=browserDouble(name,'valid');
  await assert.rejects(launchBrowser(fake.type,{env,paths:['valid'],log:()=>{}}),/unavailable/);
  assert.deepEqual(fake.calls,[undefined]);
 } // both strict cases
}); // strict browser policy

test('fixture is deterministic and saves independently through real validation',()=>{
 const first=manufacturingReady('Fixture',42),second=manufacturingReady('Fixture',42);
 assert.deepEqual(first,second);
 const storage=campaignStorage(first);
 assert.deepEqual(C.readCampaign(storage).state,second);
 first.name='Changed';
 assert.equal(C.readCampaign(storage).state.name,'Fixture');
 assert.equal(second.name,'Fixture');
}); // fixture isolation
