import * as E from './engine.js';
export function simulate(seed=1,{maxRounds=30,loadouts={},scenario='scrap-yard',trace=false,planners={}}={}){
 const g=E.newGame(seed,loadouts),events=[],stats={attacks:0,hits:0,reloads:0,moves:0,damage:{friendly:0,enemy:0},friendlyFire:0};
 if(scenario==='duel')g.units=g.units.filter(u=>['atlas','titan'].includes(u.id));
 else if(scenario==='skirmish')g.units=g.units.filter(u=>u.id!=='reaper');
 else if(scenario!=='scrap-yard')throw new Error('Unknown scenario '+scenario);
 function phase(team,reset){
  const units=g.units.filter(u=>u.team===team&&E.alive(u));
  if(reset)for(const u of units){u.ap=u.maxAP;u.mp=u.maxMP;u.rp=u.maxRP;u.energy=Math.min(u.maxEnergy,u.energy+u.energyRegen);} // reset
  for(const u of units){
   for(let i=0;i<100&&E.alive(u)&&u.ap>0&&!E.outcome(g);i++){
    const plan=(planners[team]??E.choosePlan)(g,u);
    if(!plan)break;
    const execute=action=>{
     const before=new Map(g.units.map(v=>[v.id,v.hp]));
     const result=E.resolveAction(g,u,action);
     if(!result.ok)throw new Error('AI illegal action: '+result.reasons.join('; '));
     if(trace)events.push(result.message);
     if(action.type==='move')stats.moves++;
     if(action.type==='reload')stats.reloads++;
     if(action.type==='attack'){
      stats.attacks++;if(result.hit)stats.hits++;
      for(const v of g.units){const damage=before.get(v.id)-v.hp;stats.damage[u.team]+=v.team!==u.team?damage:0;if(v.team===u.team)stats.friendlyFire+=damage;} // damage
     } // attack
    }; // execute
    if(plan.p.cost)execute({type:'move',x:plan.p.x,y:plan.p.y});
    if(plan.reload)execute({type:'reload',weapon:plan.reload});
    else if(plan.weapon)execute({type:'attack',target:plan.target,weapon:plan.weapon});
    else break;
   } // actions
  } // units
 } // phase
 let rounds=0;
 while(rounds<maxRounds&&!E.outcome(g)){
  rounds++;g.round=rounds;phase('friendly',rounds>1);if(!E.outcome(g))phase('enemy',true);
 } // battle
 const outcome=E.outcome(g),winner=outcome.startsWith('Victory')?'friendly':outcome.startsWith('Defeat')?'enemy':'draw';
 return {seed,scenario,winner,timeout:!outcome,rounds,...stats,survivors:g.units.map(u=>({id:u.id,team:u.team,hp:u.hp,max:u.max})),...(trace?{events}:{})}; // result
} // simulate
export function batch({count=100,seed=1,...options}={}){
 const results=Array.from({length:count},(_,i)=>simulate(seed+i,options));
 const wins={friendly:0,enemy:0,draw:0};for(const r of results)wins[r.winner]++;
 const mean=key=>results.reduce((sum,r)=>sum+r[key],0)/count;
 return {scenario:options.scenario??'scrap-yard',count,seed,wins,timeouts:results.filter(r=>r.timeout).length,averageRounds:mean('rounds'),averageAttacks:mean('attacks'),averageReloads:mean('reloads'),averageFriendlyFire:mean('friendlyFire'),hitRate:results.reduce((s,r)=>s+r.hits,0)/Math.max(1,results.reduce((s,r)=>s+r.attacks,0)),results}; // batch
} // batch
