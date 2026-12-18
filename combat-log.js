// Display-only categorization. Never read diagnostic actions or hidden units.
const labels=Object.freeze({
 system:'SYSTEM',movement:'MOVE',friendly:'ALLY ATTACK',hostile:'HOSTILE ATTACK',
 attack:'ATTACK',warning:'WARNING',intel:'INTEL',tactics:'TACTICS',mission:'MISSION',console:'COMMAND'
} /* categories */);
export function classifyLog(message,{type,attack,actor,names=[],steps=1,sound} /* public report metadata */={} /* optional metadata */){
 const text=message.trim(),body=text.replace(/^Overwatch[.:]\s*/i,'');
 // Only match names already permitted in the public report context. Ambiguous names stay neutral.
 const candidates=names.filter(unit=>actor?unit.name===actor:body.startsWith(unit.name+' '));
 const longest=Math.max(0,...candidates.map(unit=>unit.name.length));
 const teams=new Set(candidates.filter(unit=>unit.name.length===longest).map(unit=>unit.team));
 const team=teams.size===1?[...teams][0]:null;
 const prefix=longest&&candidates.some(unit=>body.startsWith(unit.name+' '))?body.slice(longest).trimStart():body;
 const firing=type==='attack'||!!attack||(!type&&(/^(?:fires|uses)\b.*\b(?:damage|hit|miss|destroyed)\b/i.test(prefix)||/^Fire from an unidentified attacker\./i.test(body)||/^fires\b/i.test(prefix)));
 let category='system';
 if(type==='console')category='console';
 else if(/^(?:Victory|Defeat)\b/i.test(text)||sound==='victory'||sound==='defeat')category='mission';
 else if(firing)category=team==='friendly'?'friendly':team==='enemy'?'hostile':'attack';
 else if(/^Contact (?:gained|regained|lost):|\bradar (?:jammed|restored)\b/i.test(text)||type==='intel')category='intel';
 else if(/^Movement stopped\b/i.test(text)||/^Cannot\b/i.test(text)||sound==='empty-magazine')category='warning';
 else if(type==='move'||steps>1||/^(?:moves to|movement undone|destroyed at)\b/i.test(prefix))category='movement';
 else if(['aim','brace','evade','reload','overwatch','utility'].includes(type)||/^(?:aims|braces|evades|reloads|reserves|sets overwatch|uses|activates|deactivates|holds fire)\b/i.test(prefix))category='tactics';
 const tags=[labels[category]];
 if(firing){
  if(/^Overwatch[.:]/i.test(text))tags.push('OVERWATCH');
  if(attack?.critical||/\bCritical hit\./i.test(text))tags.push('CRITICAL');
  if(/\bFriendly fire:/i.test(text))tags.push('FRIENDLY FIRE');
  if(attack?.destroyed||/\b(?:Target destroyed|Destroyed)\./i.test(text))tags.push('DESTROYED');
 } // qualifiers are explicit and do not imply a hit or kill on an unidentified contact
 return {category,label:tags.join(' / '),warning:tags.some(tag=>['CRITICAL','FRIENDLY FIRE','DESTROYED','OVERWATCH'].includes(tag))} /* presentation only */;
} // classifyLog

// One list, newest-first on mobile (existing behavior), chronological in the desktop terminal.
export function createCombatLog({list,terminal,mobileHost,viewport,jump,media,onLayout} /* DOM dependencies */){
 let desktop=false;
 const atEnd=()=>viewport.scrollHeight-viewport.clientHeight-viewport.scrollTop<=4;
 function latest(){viewport.scrollTop=viewport.scrollHeight;} // never scroll the page
 function layout(){
  const next=media.matches;
  if(next===desktop&&list.parentElement===(next?viewport:mobileHost))return;
  const previousFocus=document.activeElement;
  const focused=terminal.contains(previousFocus)||list.contains(previousFocus);
  if(next!==desktop)list.replaceChildren(...Array.from(list.children).reverse());
  desktop=next;
  (desktop?viewport:mobileHost).append(list);
  terminal.hidden=!desktop;
  const restored=onLayout?.(desktop,previousFocus);
  if(desktop)latest();
  if(!restored&&focused&&!desktop)document.querySelector('[data-panel="log"]')?.focus({preventScroll:true} /* preserve keyboard access */);
 } // relocate instead of duplicating the list
 function append(message,metadata){
  const follow=desktop&&atEnd();
  const entry=classifyLog(message,metadata),li=document.createElement('li'),tag=document.createElement('span');
  li.dataset.category=entry.category;
  if(entry.warning)li.classList.add('telemetry-warning');
  tag.className='telemetry-tag';tag.textContent='['+entry.label+'] ';
  li.append(tag,document.createTextNode(message));
  if(desktop)list.append(li);else list.prepend(li);
  if(follow)latest();
 } // append only already-disclosed messages; no live region or focus changes
 function clear(){list.replaceChildren();viewport.scrollTop=0;} // new mission
 jump.addEventListener('click',latest);
 media.addEventListener('change',layout);
 layout();
 return {append,clear} /* combat log interface */;
} // createCombatLog
