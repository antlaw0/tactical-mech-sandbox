// Test-only states built through authoritative campaign operations, never shipped as game features.
import * as C from '../campaign.js';
import * as R from '../research.js';

export function completeResearch(state,id){
 const active=C.assignResearch(state,id);
 return C.advanceMinutes(active,R.researchMinutes(active,R.projectById(id)));
} // completeResearch

export function staffedCompany(name='Fixture Company',seed=42){
 const state=C.newCampaign(name,seed);
 return C.changeWorkforce(C.changeWorkforce(state,'scientists',5),'engineers',2);
} // staffedCompany

export function manufacturingReady(name,seed){
 return completeResearch(completeResearch(staffedCompany(name,seed),'field-maintenance'),'composite-materials');
} // manufacturingReady

export function campaignStorage(state){
 const values=new Map();
 const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}; // isolated adapter
 if(state!==undefined)C.writeCampaign(storage,state,null);
 return storage;
} // campaignStorage
