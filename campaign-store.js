import {campaignKey,migrateCampaign,validateCampaign,newCampaign} from './campaign.js?v=3813';
export const registryKey='tactical-mech.campaigns.v1';
const check=(condition,message)=>{if(!condition)throw Error(message);}; // invariant
const parseState=raw=>migrateCampaign(JSON.parse(raw));
const now=()=>new Date().toISOString();
const uid=()=>globalThis.crypto.randomUUID();
const validName=name=>typeof name==='string'&&name.trim().length>0&&name.trim().length<=60;
const snapshot=(raw,name,type,id=uid())=>({id,name,type,raw,savedAt:now()}); // independent immutable payload
const blank=()=>({format:1,lastPlayed:null,campaigns:{}}); // no live legacy key
function validateEntry(entry,id){
 check(entry&&entry.id===id&&validName(entry.name)&&entry.autosave?.type==='autosave'&&Array.isArray(entry.manual),'Invalid campaign record.');
 const snapshots=[entry.autosave,entry.recovery,entry.preMission,...entry.manual].filter(Boolean);
 check(new Set(snapshots.map(s=>s.id)).size===snapshots.length&&snapshots.every(s=>typeof s.id==='string'&&validName(s.name)&&typeof s.raw==='string'&&typeof s.savedAt==='string'),'Invalid save records.');
 check((!entry.recovery||entry.recovery.type==='recovery')&&(!entry.preMission||entry.preMission.type==='pre-mission')&&entry.manual.every(s=>s.type==='manual'),'Invalid save roles.');
} // validateEntry
function decode(raw){
 if(raw===null)return blank();
 const data=JSON.parse(raw);
 check(data?.format===1&&data.campaigns&&typeof data.campaigns==='object'&&!Array.isArray(data.campaigns),'Unsupported campaign registry.');
 for(const [id,entry] of Object.entries(data.campaigns))validateEntry(entry,id);
 return data;
} // decode
export function createCampaignStore(storage,{idFactory=uid}={}){
 let selected=null,observedRaw=null;
 const get=()=>decode(storage.getItem(registryKey));
 function mutate(operation){
  const before=storage.getItem(registryKey),data=decode(before);
  const result=operation(data);
  const after=JSON.stringify(data);
  check(storage.getItem(registryKey)===before,'Campaign library changed in another tab. Try again.');
  storage.setItem(registryKey,after);
  check(storage.getItem(registryKey)===after,'Campaign library could not be verified. Reload before continuing.');
  return result;
 } // validated single-key commit; previous records survive quota failure
 function entry(data,id){
  check(Object.hasOwn(data.campaigns,id),'Campaign no longer exists.');
  return data.campaigns[id];
 } // entry
 function add(data,state,raw=JSON.stringify(state)){
  const id=idFactory();
  check(!Object.hasOwn(data.campaigns,id),'Duplicate campaign ID.');
  data.campaigns[id]={id,name:state.name,lastPlayed:now(),autosave:snapshot(raw,'Autosave','autosave',idFactory()),recovery:null,preMission:null,manual:[]}; // independent company
  return id;
 } // add
 function initialize(){
  if(storage.getItem(registryKey)!==null){get();return;}
  const legacy=storage.getItem(campaignKey);
  if(legacy!==null){
   const state=parseState(legacy); // validated migration in memory; preserve exact legacy raw separately
   mutate(data=>{check(!Object.keys(data.campaigns).length,'Campaign migration already completed.');const id=add(data,state,legacy);data.lastPlayed=id;}); // atomic promotion; readCampaign handles existing schema migration on open
  }else mutate(()=>{}); // a real empty registry
 } // initialize
 function list(){
  const data=get();
  return Object.values(data.campaigns).map(e=>{
   let state=null,error='';
   try{state=parseState(e.autosave.raw);}catch(err){error=err.message;} // recovery remains available
   return {id:e.id,name:e.name,lastPlayed:e.lastPlayed,state,error};
  }).sort((a,b)=>String(b.lastPlayed).localeCompare(String(a.lastPlayed)));
 } // list
 function select(id){
  mutate(data=>{const e=entry(data,id);parseState(e.autosave.raw);e.lastPlayed=now();data.lastPlayed=id;}); // only playable campaigns become current
  selected=id;observedRaw=entry(get(),id).autosave.raw;
 } // select
 function create(name){
  const state=newCampaign(name);
  const id=mutate(data=>{const created=add(data,state);data.lastPlayed=created;return created;});
  selected=id;observedRaw=entry(get(),id).autosave.raw;return id;
 } // create
 function getSelected(){return selected;} // current session ID
 function adapterKey(key){return registryKey+'.'+selected+'.'+key;} // developer undo/history isolated
 const adapter={
  getItem(key){
   if(key===campaignKey){observedRaw=selected?entry(get(),selected).autosave.raw:null;return observedRaw;}
   return selected?storage.getItem(adapterKey(key)):null;
  }, // existing read/write contract
  setItem(key,value){
   check(selected,'No campaign selected.');
   if(key!==campaignKey){storage.setItem(adapterKey(key),value);return;}
   const next=validateCampaign(JSON.parse(value));
   mutate(data=>{
    const e=entry(data,selected);check(e.autosave.raw===observedRaw,'Campaign changed in another tab. Reload before continuing.');let prior=null;
    try{prior=parseState(e.autosave.raw);}catch{} // preserve valid previous only
    if(prior){e.recovery={...e.autosave,id:idFactory(),name:'Previous autosave',type:'recovery'};if(!prior.active&&next.active)e.preMission=snapshot(e.autosave.raw,'Before deployment','pre-mission',idFactory());}
    e.autosave=snapshot(value,'Autosave','autosave',idFactory());e.name=next.name;e.lastPlayed=now();data.lastPlayed=selected;
   }); // commit snapshot before effects
   observedRaw=value;
  } // setItem
 }; // scoped adapter
 function saves(id){
  const e=entry(get(),id);
  return [e.autosave,e.recovery,e.preMission,...e.manual].filter(Boolean).map(s=>{
   try{return {...s,state:parseState(s.raw),error:''};}catch(error){return {...s,state:null,error:error.message};}
  }); // independently validated
 } // saves
 function manual(name,overwrite=null){
  check(selected,'No campaign selected.');check(validName(name),'Enter a save name (1–60 characters).');
  mutate(data=>{const e=entry(data,selected);const raw=e.autosave.raw;check(raw===observedRaw,'Campaign changed in another tab. Reload before saving.');parseState(raw);const s=snapshot(raw,name.trim(),'manual',overwrite??idFactory());if(overwrite){const i=e.manual.findIndex(x=>x.id===overwrite);check(i>=0,'Manual save no longer exists.');e.manual[i]=s;}else e.manual.push(s);}); // never overwrite automatic snapshots
 } // manual
 function restore(id,saveId){
  mutate(data=>{
   const e=entry(data,id),source=[e.autosave,e.recovery,e.preMission,...e.manual].filter(Boolean).find(s=>s.id===saveId);
   check(source,'Save no longer exists.');const state=parseState(source.raw);
   if(source!==e.autosave){
    try{parseState(e.autosave.raw);e.recovery={...e.autosave,id:idFactory(),name:'Previous autosave',type:'recovery'};}catch{} // do not replace good recovery with corrupt data
    e.autosave=snapshot(JSON.stringify({...state,name:e.name}),'Autosave','autosave',idFactory()); // company display name persists across rewind
   } // rewind complete snapshot, never merge
   e.lastPlayed=now();data.lastPlayed=id;
  }); // atomic
  selected=id;observedRaw=entry(get(),id).autosave.raw;
 } // restore
 function rename(id,name){
  check(validName(name),'Enter a company name (1–60 characters).');
  mutate(data=>{const e=entry(data,id),state=parseState(e.autosave.raw);e.name=name.trim();e.autosave={...e.autosave,raw:JSON.stringify(validateCampaign({...state,name:e.name}))};}); // identity remains stable
 } // rename
 function renameSave(id,saveId,name){
  check(validName(name),'Enter a save name (1–60 characters).');
  mutate(data=>{const s=entry(data,id).manual.find(s=>s.id===saveId);check(s,'Manual save no longer exists.');s.name=name.trim();});
 } // renameSave
 function remove(id,saveId=null){
  mutate(data=>{
   const e=entry(data,id);
   if(saveId){check(e.manual.some(s=>s.id===saveId),'Manual save no longer exists.');e.manual=e.manual.filter(s=>s.id!==saveId);}
   else{delete data.campaigns[id];if(data.lastPlayed===id)data.lastPlayed=Object.values(data.campaigns).sort((a,b)=>String(b.lastPlayed).localeCompare(String(a.lastPlayed)))[0]?.id??null;}
  }); // delete only named entry
  if(!saveId){if(selected===id)selected=null;for(const key of ['tactical-mech.campaign.debug.undo.v1','tactical-mech.campaign.debug.history.v1']){try{storage.removeItem?.(registryKey+'.'+id+'.'+key);}catch{ /* campaign deletion remains committed */ }}} // remove scoped developer records
 } // remove
 function exportCampaign(id){return JSON.stringify({format:'echo-protocol-campaign',version:1,campaign:entry(get(),id)},null,2);} // portable copy
 function importCampaign(json){
  const file=JSON.parse(json);
  check(file?.format==='echo-protocol-campaign'&&file.version===1,'Unsupported campaign backup format.');
  const e=file.campaign;validateEntry(e,e?.id);
  const remap=s=>s?snapshot(JSON.stringify(parseState(s.raw)),s.name,s.type,idFactory()):null;
  const copy={id:idFactory(),name:e.name,lastPlayed:now(),autosave:remap(e.autosave),recovery:remap(e.recovery),preMission:remap(e.preMission),manual:e.manual.map(remap)}; // import always as independent copy
  mutate(data=>{check(!Object.hasOwn(data.campaigns,copy.id),'Duplicate campaign ID.');data.campaigns[copy.id]=copy;});return copy.id;
 } // importCampaign
 return {initialize,list,select,create,getSelected,adapter,saves,manual,restore,rename,renameSave,remove,exportCampaign,importCampaign,rawBackup:()=>JSON.stringify({format:'echo-protocol-recovery',registry:storage.getItem(registryKey),legacy:storage.getItem(campaignKey)},null,2),lastPlayed:()=>get().lastPlayed}; // store interface
} // createCampaignStore
