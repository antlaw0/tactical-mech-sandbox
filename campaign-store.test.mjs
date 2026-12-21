import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaignStore,registryKey} from './campaign-store.js';
import * as C from './campaign.js';
function memory(){
 const map=new Map();let fail=false;
 return {getItem:k=>map.get(k)??null,setItem(k,v){if(fail)throw Error('quota');map.set(k,v);},fail:()=>{fail=true;}}; // test adapter
} // memory
test('legacy promotion preserves original and campaign mutations are independent',()=>{
 const storage=memory(),legacy=JSON.stringify(C.newCampaign('Original',42));storage.setItem(C.campaignKey,legacy);
 const store=createCampaignStore(storage);store.initialize();const a=store.lastPlayed();store.initialize();assert.equal(store.list().length,1);assert.equal(storage.getItem(C.campaignKey),legacy);
 store.select(a);const old=C.readCampaign(store.adapter);store.manual('Start');
 const shifted=C.advanceClock(old.state,1);C.writeCampaign(store.adapter,shifted,old.raw);
 const b=store.create('Second');assert.notEqual(a,b);assert.equal(C.readCampaign(store.adapter).state.minute,0);
 store.select(a);assert.equal(C.readCampaign(store.adapter).state.minute,60);
 const saved=store.saves(a).find(s=>s.type==='manual');store.restore(a,saved.id);assert.equal(C.readCampaign(store.adapter).state.minute,0);
 assert.equal(store.saves(a).find(s=>s.type==='recovery').state.minute,60);
 assert.equal(storage.getItem(C.campaignKey),legacy);
 const copy=store.importCampaign(store.exportCampaign(a));assert.notEqual(copy,a);assert.deepEqual(store.saves(copy).map(s=>s.state),store.saves(a).map(s=>s.state));store.remove(b);assert.equal(store.list().length,2);
}); // migration and snapshot lifecycle
test('invalid legacy, invalid import and quota failure do not change stored records',()=>{
 const storage=memory();storage.setItem(C.campaignKey,'broken');const store=createCampaignStore(storage);
 assert.throws(()=>store.initialize());assert.equal(storage.getItem(registryKey),null);assert.equal(storage.getItem(C.campaignKey),'broken');assert.equal(JSON.parse(store.rawBackup()).legacy,'broken');
 const next=memory(),safe=createCampaignStore(next);safe.initialize();safe.create('Safe');const raw=next.getItem(registryKey);
 assert.throws(()=>safe.importCampaign('{}'));assert.equal(next.getItem(registryKey),raw);
 next.fail();assert.throws(()=>safe.manual('Quota'));assert.equal(next.getItem(registryKey),raw);
}); // fail closed
test('pre-mission snapshot stays separate and stale concurrent writes are rejected',()=>{
 const storage=memory(),one=createCampaignStore(storage),two=createCampaignStore(storage);one.initialize();const id=one.create('Company');two.select(id);
 const a=C.readCampaign(one.adapter),b=C.readCampaign(two.adapter);
 const contract=C.availableContracts(a.state)[0];const next=C.acceptContract(a.state,contract.id,C.deployable(a.state));
 C.writeCampaign(one.adapter,next,a.raw);
 assert.equal(one.saves(id).find(s=>s.type==='pre-mission').state.active,null);
 assert.throws(()=>C.writeCampaign(two.adapter,C.advanceClock(b.state,1),b.raw),/changed in another tab/);
}); // deployment and concurrent state
