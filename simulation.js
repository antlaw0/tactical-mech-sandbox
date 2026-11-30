import * as E from './engine.js';
export function assertState(g){
 const occupied=new Set();
 for(const u of g.units){
  for(const [name,value,max] of [['armor',u.hp,u.max],['AP',u.ap,u.maxAP],['MP',u.mp,u.maxMP],['Energy',u.energy,u.maxEnergy]]){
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
export function simulate(seed=1,{maxRounds=30,loadouts={},scenario='scrap-yard',trace=false,planners={},profiles={},swap=false,retreat={friendly:true,enemy:true},tactics={friendly:true,enemy:true}}={}){
 const g=E.newGame(seed,loadouts,scenario),events=[],stats={attacks:0,hits:0,reloads:0,moves:0,aims:0,braces:0,damage:{friendly:0,enemy:0},friendlyFire:0};
 if(swap)for(const u of g.units)u.team=u.team==='friendly'?'enemy':'friendly';
 for(const u of g.units)if(profiles[u.team])u.profile=profiles[u.team];
 assertState(g);
 const perWeapon={},perUnit=Object.fromEntries(g.units.map(u=>[u.id,{attacks:0,hits:0,damage:0,taken:0,reloads:0,moves:0}]));
 function phase(team,reset){
  const units=g.units.filter(u=>u.team===team&&E.alive(u));
  if(reset&&team==='friendly')for(const u of units)E.resetUnit(u);
  for(const u of units){
   if(!E.alive(u)||E.outcome(g))continue;
   if(reset&&team==='enemy')E.resetUnit(u); // match live enemy activation order
   for(let i=0;i<100&&E.alive(u)&&u.ap>0&&!E.outcome(g);i++){
    const plan=(planners[team]??E.choosePlan)(g,u);
    if(!plan)break;
    const execute=action=>{
     const before=new Map(g.units.map(v=>[v.id,v.hp]));
     const result=E.resolveAction(g,u,action);
     if(!result.ok)throw new Error('Seed '+seed+', round '+g.round+', '+u.id+': AI illegal action: '+result.reasons.join('; '));
     assertState(g);
     if(trace)events.push(result.message);
     if(action.type==='move'){stats.moves++;perUnit[u.id].moves++;} // move
     if(action.type==='reload'){stats.reloads++;perUnit[u.id].reloads++;} // reload
     if(action.type==='attack'){
      stats.attacks++;perUnit[u.id].attacks++;const w=perWeapon[action.weapon.definitionId??action.weapon.id]??={attacks:0,hits:0,damage:0,friendlyFire:0};w.attacks++;if(result.hit){stats.hits++;w.hits++;perUnit[u.id].hits++;} // hit
      for(const v of g.units){const damage=before.get(v.id)-v.hp;perUnit[v.id].taken+=damage;if(v.team!==u.team){stats.damage[u.team]+=damage;w.damage+=damage;perUnit[u.id].damage+=damage;}else{stats.friendlyFire+=damage;w.friendlyFire+=damage;} } // damage attribution
     } // attack
    }; // execute
    if(plan.p.cost)execute({type:'move',x:plan.p.x,y:plan.p.y});
    if(plan.reload)execute({type:'reload',weapon:plan.reload});
    else if(plan.weapon){
     if(tactics[team])for(let i=E.aimCount(g,u,plan);i>0;i--){execute({type:'aim'});stats.aims++;} // aim
     execute({type:'attack',target:plan.target,weapon:plan.weapon});
    } // attack
    else break;
   } // actions
   if(retreat[team]){
    const p=E.retreatPlan(g,u);
    if(p){
     const result=E.resolveAction(g,u,{type:'move',x:p.x,y:p.y}); // reposition
     if(!result.ok)throw new Error('AI retreat failed: '+result.reasons.join('; '));
     assertState(g);stats.moves++;perUnit[u.id].moves++;
     if(trace)events.push(result.message);
    } // reposition
   } // retreat
   if(tactics[team]&&E.shouldBrace(g,u)){const result=E.resolveAction(g,u,{type:'brace'});if(!result.ok)throw Error('AI brace failed');stats.braces++;assertState(g);if(trace)events.push(result.message);} // brace
   u.aim=0;
  } // units
 } // phase
 let rounds=0;
 while(rounds<maxRounds&&!E.outcome(g)){
  rounds++;g.round=rounds;phase('friendly',rounds>1);if(!E.outcome(g))phase('enemy',true);
 } // battle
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
 return {perWeapon,perUnit,scenario:options.scenario??'scrap-yard',count,seed,wins,timeouts:results.filter(r=>r.timeout).length,averageRounds:mean('rounds'),averageAttacks:mean('attacks'),averageReloads:mean('reloads'),averageAims:mean('aims'),averageBraces:mean('braces'),averageFriendlyFire:mean('friendlyFire'),hitRate:results.reduce((s,r)=>s+r.hits,0)/Math.max(1,results.reduce((s,r)=>s+r.attacks,0)),results}; // batch
} // batch
