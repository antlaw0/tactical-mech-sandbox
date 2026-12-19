import * as E from './engine.js';
export function assertState(g){
 const occupied=new Set();
 for(const object of g.objects??[]){
  if(!Number.isFinite(object.hp)||object.hp<0||object.hp>object.max)throw Error(object.id+' invalid armor');
  if(E.alive(object))occupied.add(E.key(object.x,object.y));
 } // living objects reserve their cells but never take an activation
 for(const u of g.units){
  for(const [name,value,max] of [['armor',u.hp,u.max],['AP',u.ap,u.maxAP],['MP',u.mp,u.maxMP],['Energy',u.energy,u.maxEnergy],['RP',u.rp,u.maxRP]]){
   if(!Number.isFinite(value)||value<0||value>max)throw new Error(u.id+' invalid '+name+': '+value);
  } // resources
  for(const [type,n] of Object.entries(u.reserves))if(!Number.isInteger(n)||n<0)throw new Error(u.id+' invalid reserve '+type);
  for(const w of E.weaponsFor(u).filter(w=>w.ammoType)){const n=u.magazines[w.id];if(!Number.isInteger(n)||n<0||n>w.magazine)throw new Error(u.id+' invalid magazine '+w.id);} // magazines
  if(E.reserveStorage(u)>u.build.storage)throw new Error(u.id+' storage exceeded');
  if(Math.abs(u.build.weight-u.dryWeight-E.ammoWeight(u))>.001)throw new Error(u.id+' weight mismatch');
  if(E.alive(u)){
   const k=E.key(u.x,u.y);
   if(!E.inBounds(g,u.x,u.y)||E.wallsOf(g).has(k)||occupied.has(k))throw new Error(u.id+' invalid position '+k);
   occupied.add(k);
  } // living positions
 } // units
} // assertState
export function simulate(seed=1,{maxRounds=30,loadouts={},scenario='scrap-yard',trace=false,planners={},profiles={},swap=false,retreat={friendly:true,enemy:true},tactics={friendly:true,enemy:true},overwatch={friendly:true,enemy:true}}={}){
 const g=E.newGame(seed,loadouts,scenario),events=[],stats={attacks:0,hits:0,criticals:0,reloads:0,moves:0,aims:0,braces:0,evades:0,overwatchSetups:0,reactionAttacks:0,reactionHits:0,reactionDamage:0,guidedAttacks:0,repairs:0,utilityActions:0,damage:{friendly:0,enemy:0},friendlyFire:0};
 if(swap)for(const u of g.units)u.team=u.team==='friendly'?'enemy':'friendly';
 for(const u of g.units)if(profiles[u.team])u.profile=profiles[u.team];
 assertState(g);
 const perWeapon={},perUnit=Object.fromEntries(g.units.map(u=>[u.id,{attacks:0,hits:0,criticals:0,damage:0,taken:0,reloads:0,moves:0}]));
 // Observe each actual attack, including nested reaction attacks. Do not count move damage twice.
 g.onAction=event=>{
  if(!event.result?.ok)return;
  if(event.type==='utility'){stats.utilityActions++;if(event.result.effect==='repair')stats.repairs+=event.result.amount;return;} // utility
  if(event.type!=='attack')return;
  const actor=g.units.find(v=>v.id===event.actor),weapon=E.attacksFor(actor).find(w=>w.id===event.weapon);
  const w=perWeapon[weapon.definitionId??weapon.id]??={attacks:0,hits:0,criticals:0,damage:0,friendlyFire:0};
  stats.attacks++;perUnit[actor.id].attacks++;w.attacks++;
  if(event.result.critical){stats.criticals++;perUnit[actor.id].criticals++;w.criticals++;} // confirmed critical
  if(event.result.hit){stats.hits++;perUnit[actor.id].hits++;w.hits++;} // hit
  if(event.reaction){stats.reactionAttacks++;if(event.result.hit)stats.reactionHits++;} // reaction
  if(event.result.guidedRoute)stats.guidedAttacks++;
  for(const after of event.after){
   const before=event.before.find(v=>v.id===after.id),victim=g.units.find(v=>v.id===after.id);
   const damage=(before?.hp??after.hp)-after.hp;
   perUnit[victim.id].taken+=damage;
   if(victim.team!==actor.team){
    stats.damage[actor.team]+=damage;w.damage+=damage;perUnit[actor.id].damage+=damage;
    if(event.reaction)stats.reactionDamage+=damage;
   }else{stats.friendlyFire+=damage;w.friendlyFire+=damage;} // friendly fire
  } // damage attribution
 }; // observer
 function phase(team,reset){
  const units=g.units.filter(u=>u.team===team&&E.alive(u));
  if(reset&&team==='friendly')for(const u of units)E.resetUnit(u);
  for(const u of units){
   if(!E.alive(u)||E.outcome(g))continue;
   if(reset&&team==='enemy')E.resetUnit(u);
   const execute=action=>{
    const result=E.resolveAction(g,u,action);
    if(!result.ok)throw new Error('Seed '+seed+', round '+g.round+', '+u.id+': AI illegal action: '+result.reasons.join('; '));
    assertState(g);
    if(trace){events.push(result.message);for(const reaction of result.reactions??[])events.push(reaction.message);} // log
    if(action.type==='move'){stats.moves++;perUnit[u.id].moves++;} // movement
    if(action.type==='reload'){stats.reloads++;perUnit[u.id].reloads++;} // reload
    if(action.type==='aim')stats.aims++;
    if(action.type==='brace')stats.braces++;
    if(action.type==='evade')stats.evades++;
    if(action.type==='overwatch')stats.overwatchSetups++;
    return result;
   }; // execute
   const shieldAction=E.shieldChoice(g,u);if(shieldAction)execute(shieldAction); // shield policy
   for(let i=0;i<100&&E.alive(u)&&u.ap>0&&!E.outcome(g);i++){
    const plan=(planners[team]??E.choosePlan)(g,u);
    if(!plan)break;
    if(plan.p.cost)execute({type:'move',x:plan.p.x,y:plan.p.y,path:plan.p.path});
    if(!E.alive(u)||E.outcome(g))break;
    if(plan.target&&!plan.target.square&&(!E.alive(plan.target)||!E.detected(g,team,plan.target)))continue;
    if(plan.reload)execute({type:'reload',weapon:plan.reload});
    else if(plan.weapon){
     if(!E.attackPreview(u,plan.target,plan.weapon,E.knownGame(g,team)).available)continue;
     if(tactics[team])for(let i=E.aimCount(E.knownGame(g,team),u,plan);i>0;i--)execute({type:'aim'});
     execute({type:'attack',target:plan.target,weapon:plan.weapon});
    }else break; // no shot
   } // actions
   if(!E.alive(u)||E.outcome(g))continue;
   if(retreat[team]){
    const p=E.retreatPlan(g,u);
    if(p)execute({type:'move',x:p.x,y:p.y,path:p.path});
   } // retreat
   if(!E.alive(u)||E.outcome(g))continue;
   const utility=E.utilityChoice(g,u);if(utility)execute(utility);
   const watch=overwatch[team]?E.overwatchChoice(g,u):null;
   if(watch)execute({type:'overwatch',weapon:watch});
   const stance=tactics[team]?E.defensiveStanceChoice(g,u):null;
   if(stance)execute(stance);
   E.clearAim(u);
  } // units
 } // phase
 let rounds=0;
 while(rounds<maxRounds&&!E.outcome(g)){
  rounds++;g.round=rounds;phase('friendly',rounds>1);E.endRadarJam(g,'friendly');if(!E.outcome(g))phase('enemy',true);E.endRadarJam(g,'enemy');if(g.objective&&!E.outcome(g))g.completedRounds++;
 } // battle
 const totalLost=g.units.reduce((sum,u)=>sum+u.max-u.hp,0);
 if(totalLost+stats.repairs!==stats.damage.friendly+stats.damage.enemy+stats.friendlyFire)throw Error('Damage accounting mismatch at seed '+seed);
 const outcome=E.outcome(g),winner=outcome.startsWith('Victory')?'friendly':outcome.startsWith('Defeat')?'enemy':'draw';
 return {seed,scenario,winner,timeout:!outcome,rounds,...stats,perWeapon,perUnit,survivors:g.units.map(u=>({id:u.id,team:u.team,hp:u.hp,max:u.max})),...(trace?{events}:{})}; // result
} // simulate
export function batch({count=100,seed=1,...options}={}){
 if(!Number.isInteger(count)||count<1||count>10000)throw new Error('Invalid battle count');
 const results=Array.from({length:count},(_,i)=>simulate(seed+i,options));
 const wins={friendly:0,enemy:0,draw:0};for(const r of results)wins[r.winner]++;
 const mean=key=>results.reduce((sum,r)=>sum+r[key],0)/count;
 const perWeapon={},perUnit={};
 for(const r of results)for(const [dest,source] of [[perWeapon,r.perWeapon],[perUnit,r.perUnit]])for(const [id,values] of Object.entries(source)){const totals=dest[id]??={};for(const [k,v] of Object.entries(values))totals[k]=(totals[k]??0)+v;} // aggregate
 return {perWeapon,perUnit,scenario:options.scenario??'scrap-yard',count,seed,wins,timeouts:results.filter(r=>r.timeout).length,averageRounds:mean('rounds'),averageAttacks:mean('attacks'),averageReloads:mean('reloads'),averageAims:mean('aims'),averageCriticals:mean('criticals'),averageBraces:mean('braces'),averageEvades:mean('evades'),averageOverwatchSetups:mean('overwatchSetups'),averageReactionAttacks:mean('reactionAttacks'),averageReactionDamage:mean('reactionDamage'),averageGuidedAttacks:mean('guidedAttacks'),averageUtilityActions:mean('utilityActions'),averageRepairs:mean('repairs'),averageFriendlyFire:mean('friendlyFire'),hitRate:results.reduce((s,r)=>s+r.hits,0)/Math.max(1,results.reduce((s,r)=>s+r.attacks,0)),results}; // batch
} // batch
