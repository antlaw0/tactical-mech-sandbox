import {clockText} from './campaign.js?v=3813';
const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;}; // text-only imported labels
export function initCampaignMenu($,store,actions){
 const dialog=$('gameMenuDialog'),heading=$('gameMenuHeading'),content=$('gameMenuContent'),status=$('gameMenuStatus');
 let origin=null,returnPage=null,settingsHome=null,fromGame=false;
 const settings=[$('accessibilitySettings'),$('commandHelp'),$('audioSettings')];
 function button(label,handler,disabled=false){
  const b=el('button',label);b.type='button';b.disabled=disabled;b.onclick=()=>{try{handler();}catch(error){status.textContent=error.message;}};return b;
 } // button
 function page(title,render,back=null){
  returnPage=back;heading.textContent=title;content.replaceChildren();status.textContent='';
  render();if(back)content.append(button('Back',back));
  if(!dialog.open){origin=document.activeElement;dialog.showModal();}
  heading.focus();
 } // one native modal; no stacked focus traps
 function close(){
  if(settingsHome){for(const [node,home] of settingsHome)home.append(node);settingsHome=null;}
  if(dialog.open)dialog.close();
 } // close
 dialog.addEventListener('close',()=>{
  if(settingsHome){for(const [node,home] of settingsHome)home.append(node);settingsHome=null;}
  if(origin?.isConnected&&!origin.closest('[hidden]'))origin.focus();
  origin=null;
 }); // restoration
 dialog.addEventListener('cancel',event=>{event.preventDefault();if(returnPage)returnPage();else close();}); // top page only
 dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const controls=[...dialog.querySelectorAll('button,input,select,summary,a[href],textarea')].filter(n=>!n.disabled&&n.getClientRects().length);
  if(!controls.length){event.preventDefault();heading.focus();return;}
  if(!controls.includes(document.activeElement)||(!event.shiftKey&&document.activeElement===controls.at(-1))||(event.shiftKey&&document.activeElement===controls[0])){event.preventDefault();(event.shiftKey?controls.at(-1):controls[0]).focus();}
 }); // explicit wrap across native modal
 $('gameMenuClose').onclick=close;
 function runLoad(id,saveId=null){
  const go=()=>{if(saveId)store.restore(id,saveId);else store.select(id);close();actions.enter();};
  if(fromGame&&actions.unfinished())confirmPage('Leave current battle?','Current combat turns will be lost. The accepted deployment can be resumed from its starting conditions.',go,()=>campaigns());
  else go();
 } // runLoad
 function confirmPage(title,message,yes,back){
  page(title,()=>{content.append(el('p',message),button('Confirm',yes));},back);
 } // named confirmation
 function form(title,label,value,submit,back){
  page(title,()=>{
   const f=el('form'),input=el('input'),lbl=el('label',label);input.id='menuNameInput';input.required=true;input.maxLength=60;input.value=value;lbl.htmlFor=input.id;
   const b=el('button','Save');b.type='submit';f.append(lbl,input,b);f.onsubmit=event=>{event.preventDefault();try{submit(input.value);}catch(error){status.textContent=error.message;}};content.append(f);
  },back);
  $('menuNameInput').focus();
 } // form
 function table(headers){
  const t=el('table'),head=el('thead'),tr=el('tr'),body=el('tbody'),wrap=el('div');
  t.className='menuTable';for(const h of headers){const th=el('th',h);th.scope='col';tr.append(th);}head.append(tr);t.append(head,body);wrap.className='menuTableWrap';wrap.append(t);content.append(wrap);return body;
 } // semantic table
 function row(body,values,buttons){
  const tr=el('tr');values.forEach((value,index)=>{const td=el(index===0?'th':'td',String(value));if(index===0)td.scope='row';tr.append(td);});const td=el('td');td.append(...buttons);tr.append(td);body.append(tr);
 } // row
 function download(json,name){
  const url=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 } // download
 function exportFile(id,name){
  download(store.exportCampaign(id),'echo-protocol-'+name.replace(/[^a-z0-9_-]+/gi,'-')+'.json');status.textContent='Campaign backup exported.';
 } // exportFile
 function importFile(){
  page('Import campaign',()=>{
   const input=el('input'),label=el('label','Campaign JSON backup');input.id='campaignImportFile';label.htmlFor=input.id;input.type='file';input.accept='.json,application/json';
   content.append(el('p','Imports an independent copy. Existing campaigns are not overwritten.'),label,input,button('Import',async()=>{try{const file=input.files[0];if(!file)throw Error('Choose a backup file.');if(file.size>20*1024*1024)throw Error('Backup exceeds the 20 MB import limit.');store.importCampaign(await file.text());campaigns();status.textContent='Campaign imported successfully.';}catch(error){status.textContent=error.message;}}));
  },campaigns);
 } // importFile
 function campaigns(){
  page('Load campaign',()=>{
   const list=store.list();
   if(!list.length)content.append(el('p','No saved campaigns.'));
   else{
    const body=table(['Company','Game time','Credits','Mechs','Last played','Actions']);
    for(const e of list){
     const s=e.state;row(body,[e.name,s?clockText(s.minute):e.error,s?s.credits:'—',s?Object.keys(s.mechs).length:'—',new Date(e.lastPlayed).toLocaleString()],[
      button('Continue '+e.name,()=>runLoad(e.id),!s),
      button('View saves for '+e.name,()=>viewSaves(e)),
      button('Rename '+e.name,()=>form('Rename campaign','Company name',e.name,name=>{store.rename(e.id,name);if(fromGame&&store.getSelected()===e.id){close();actions.enter();}else{campaigns();status.textContent='Campaign renamed.';}},campaigns),!s||(fromGame&&actions.unfinished()&&store.getSelected()===e.id)),
      button('Export '+e.name,()=>exportFile(e.id,e.name)),
      button('Delete '+e.name,()=>confirmPage('Delete '+e.name+'?','This permanently deletes all saved snapshots for '+e.name+'. Export a backup first if needed.',()=>{store.remove(e.id);campaigns();status.textContent='Campaign deleted.';},campaigns),fromGame&&store.getSelected()===e.id)
     ]);
    } // campaign rows
   } // list
   content.append(button('Import campaign',importFile));
  },fromGame?gameMenu:null);
 } // campaigns
 function viewSaves(e){
  const back=()=>viewSaves(e);
  page('Saved games — '+e.name,()=>{
   const body=table(['Save','Type','Game time','Saved','Actions']);
   for(const s of store.saves(e.id)){
    const load=()=>runLoad(e.id,s.id);
    const buttons=[button('Load '+s.name,()=>s.type==='autosave'?load():confirmPage('Restore '+s.name+'?','Restores the entire campaign to this snapshot. The prior valid autosave is kept as recovery.',load,back),!!s.error)];
    if(s.type==='manual')buttons.push(button('Rename '+s.name,()=>form('Rename manual save','Save name',s.name,name=>{store.renameSave(e.id,s.id,name);back();status.textContent='Save renamed.';},back)),button('Delete '+s.name,()=>confirmPage('Delete '+s.name+'?','Only this manual snapshot will be deleted.',()=>{store.remove(e.id,s.id);back();status.textContent='Manual save deleted.';},back)));
    row(body,[s.name,s.type,s.state?clockText(s.state.minute):s.error,new Date(s.savedAt).toLocaleString()],buttons);
   } // save rows
  },campaigns);
 } // viewSaves
 function savePage(){
  page('Save game',()=>{
   content.append(el('p','Create a named snapshot of the current committed campaign.'));
   content.append(button('Create new save',()=>form('New manual save','Save name','',name=>{store.manual(name);savePage();status.textContent='Campaign saved.';},savePage)));
   const entries=store.saves(store.getSelected()).filter(s=>s.type==='manual');
   for(const s of entries)content.append(button('Overwrite '+s.name,()=>confirmPage('Overwrite '+s.name+'?','Replace this named manual snapshot with the current committed campaign.',()=>{store.manual(s.name,s.id);savePage();status.textContent='Campaign saved.';},savePage)));
  },gameMenu);
 } // savePage
 function showSettings(back){
  page('Settings',()=>{
   settingsHome=settings.map(node=>[node,node.parentElement]);content.append(...settings);
   for(const node of settings)node.open=true;
  },back?()=>{for(const [node,home] of settingsHome)home.append(node);settingsHome=null;back();}:null);
 } // settings
 function gameMenu(){
  fromGame=true;
  const active=actions.campaignActive()?store.getSelected():null,company=active?store.list().find(e=>e.id===active):null;
  page('Game menu',()=>{
   if(company)content.append(el('p','Campaign: '+company.name));
   content.append(button('Resume game',close));
   if(company){
    const unavailable=actions.unfinished();
    content.append(button('Save game',savePage,unavailable));
    if(unavailable)content.append(el('p','Manual saving is unavailable during combat. The accepted deployment is saved; individual turns are not.'));
    content.append(button('Load game',campaigns),button('Export campaign',()=>exportFile(active,company.name)));
   } // campaign-specific controls
   content.append(button('Settings',()=>showSettings(gameMenu)),button('Return to main menu',()=>{
    const go=()=>{close();actions.title();};
    if(actions.unfinished())confirmPage('Return to main menu?','Current combat turns will be lost. The accepted campaign deployment remains saved at its starting conditions.',go,gameMenu);else go();
   }));
  });
 } // gameMenu
 function title(){
  fromGame=false;let message='';$('titleRecovery').hidden=true;
  try{
   store.initialize();const list=store.list(),last=list.find(e=>e.id===store.lastPlayed());
   $('titleContinue').disabled=!last?.state;$('titleContinue').textContent=last?'Continue campaign — '+last.name:'Continue campaign';
   message=last?.state?'Continue resumes the latest autosave.':last?'Latest autosave is unavailable. Use Load campaign to inspect recovery saves.':'No saved campaigns yet.';
   $('titleNew').disabled=false;$('titleLoad').disabled=false;
  }catch(error){message='Campaign storage unavailable: '+error.message+'. Existing data has not been changed. Export raw recovery data for troubleshooting.';$('titleRecovery').hidden=false;$('titleContinue').disabled=true;$('titleNew').disabled=true;$('titleLoad').disabled=true;}
  $('titleStatus').textContent=message;
 } // title
 $('titleRecovery').onclick=()=>{try{download(store.rawBackup(),'echo-protocol-recovery.json');$('titleStatus').textContent='Raw recovery data exported. Existing data is unchanged.';}catch(error){$('titleStatus').textContent=error.message;}}; // fail closed recovery
 $('titleContinue').onclick=()=>{try{store.select(store.lastPlayed());actions.enter();}catch(error){$('titleStatus').textContent=error.message;}};
 $('titleNew').onclick=()=>form('New campaign','Mercenary company name','',name=>{store.create(name);close();actions.enter();},null);
 $('titleLoad').onclick=campaigns;
 $('titleSettings').onclick=()=>showSettings(null);
 $('titleCredits').onclick=()=>page('Credits',()=>content.append(el('p','Echo Protocol: Conflict Reforged — original game by Anthony Lawlor. Title artwork generated with OpenAI image generation. Prototype development with AI assistance.'))); // known attributions only
 $('titleSandbox').onclick=()=>actions.sandbox();
 $('titleSandbox').hidden=!actions.developerMode;
 return {title,gameMenu}; // screen controller
} // initCampaignMenu
