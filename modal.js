// Native modal primitives. Browser inertness isolates background content from keyboard and AT.
export function trapModalTab(dialog){
 dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||event.defaultPrevented)return;
  const items=[...dialog.querySelectorAll('button,input,select,textarea,a[href],summary,[tabindex]')]
   .filter(el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length&&!el.closest('[hidden],[inert]'));
  if(!items.length)return;
  const i=items.indexOf(document.activeElement);
  event.preventDefault();
  items[i<0?(event.shiftKey?items.length-1:0):(i+(event.shiftKey?-1:1)+items.length)%items.length].focus();
 }); // wrap sequential focus, including from a static heading
} // trapModalTab

export function restoreModalFocus(invoker,fallback){
 for(const el of [invoker,fallback]){
  if(!el?.isConnected||el.disabled||!el.getClientRects().length)continue;
  el.focus();
  if(document.activeElement===el)return;
 } // use the sensible fallback when a successful action retires its trigger
} // restoreModalFocus

export function confirmAction(title,description,acceptLabel,invoker=document.activeElement){
 const dialog=document.getElementById('actionConfirmDialog');
 if(dialog.open)return Promise.resolve(false);
 const heading=document.getElementById('actionConfirmTitle');
 heading.textContent=title;
 document.getElementById('actionConfirmDescription').textContent=description;
 document.getElementById('actionConfirmAccept').textContent=acceptLabel;
 dialog.returnValue='cancel';
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>{
   restoreModalFocus(invoker);
   resolve(dialog.returnValue==='accept');
  },{once:true}); // cancellation and confirmation restore before the caller changes state
  dialog.showModal();
  heading.focus();
 }); // await the explicit choice without blocking the browser
} // confirmAction
