import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './campaign.js';
import * as E from './engine.js';
import * as P from './personnel.js';
import {catalog} from './equipment.js';
import {assignPilots} from './pilot-radio.js';

const fresh=()=>C.newCampaign('Squad expansion',2);
const win=s=>{
 const g=C.createBattle(s);E.forceBattleOutcome(g,'win');return C.settleContract(s,C.battleResult(s,g));
}; // deterministic settlement fixture
const funds=s=>({...s,credits:s.credits+100000,ledger:[...s.ledger,{hour:s.hour,label:'Test capital',amount:100000,reference:'test'}]}); // fixture only
function legacy(s){
 const old=JSON.parse(JSON.stringify(s));
 old.version=1;delete old.pilots;delete old.recruitment;delete old.nextMech;
 for(const m of Object.values(old.mechs)){delete m.name;delete m.chassis;} // original hull schema
 if(old.active){delete old.active.pairs;if(!C.contractById(old,old.active.id).category){delete old.active.attempt;delete old.nextAttempt;}} // original job handoff
 return old;
} // legacy fixture
test('recruit identity, grade tiers, stable offers and 72-hour refresh with payroll',()=>{
 let s=fresh();assert.deepEqual(s,fresh());assert.equal(s.recruitment.candidates.length,6);
 assert.equal(C.payroll(s),850);
 const p=s.recruitment.candidates.find(p=>p.fee===500)??s.recruitment.candidates[0],other=s.recruitment.candidates.filter(q=>q.id!==p.id);
 s=C.hirePilot(s,p.id);assert.deepEqual(s.recruitment.candidates,other);
 assert.equal(s.pilots[p.id].mechId,null);assert.equal(s.credits,10000-p.fee);
 assert.equal(C.payroll(s),850+p.salary);
 assert.throws(()=>C.hirePilot(s,p.id),/no longer available/);
 const start=s;for(let i=0;i<3;i++)s=C.advanceClock(s,24);
 assert.equal(s.hour,72);assert.equal(s.recruitment.candidates.length,6);
 assert.equal(s.recruitment.nextRefresh,144);assert.deepEqual(s.pilots[p.id],start.pilots[p.id]);
 assert.equal(s.credits,start.credits-3*C.payroll(start));
 let stepped=start;for(let i=0;i<72;i++)stepped=C.advanceClock(stepped,1);
 assert.deepEqual(stepped,s);
 assert.equal(C.payroll(C.dismissPilot(s,p.id)),850);assert.ok(!C.dismissPilot(s,p.id).pilots[p.id]);
 assert.deepEqual([1,19,20,34,35,49,50,64,65,79,80,94,95,100].map(P.grade),['F','F','E','E','D','D','C','C','B','B','A','A','S','S']);
 for(const [score,fee,salary] of [[49,500,100],[50,1500,200],[65,3000,350],[80,6000,600],[95,12000,1000]]){
  const r=Object.fromEntries(P.skills.map(([key])=>[key,score]));assert.equal(P.compensation(r).fee,fee);assert.equal(P.compensation(r).salary,salary);
 } // compensation boundaries
}); // recruitment
test('buy, hire, assign, deploy and settle five independent pairs; wreck releases pilot',()=>{
 let s=funds(fresh());const offer=C.mechOffers()[0];
 const newPilots=s.recruitment.candidates.slice(0,4).map(p=>p.id);
 for(const [i,id] of newPilots.entries()){
  s=C.hirePilot(s,id);s=C.purchaseMech(s,offer.id);s=C.assignPilot(s,id,'mech-'+(i+1));
 } // expand company to six
 assert.equal(Object.keys(s.mechs).length,6);assert.equal(C.deployable(s).length,6);
 const instances=Object.values(s.mechs).flatMap(m=>m.loadout.items.map(i=>i.instanceId));
 assert.equal(new Set(instances).size,instances.length);
 assert.throws(()=>C.acceptContract(s,s.board[0].id,C.deployable(s)),/one to 5/);
 assert.throws(()=>C.assignPilot(s,newPilots[0],'atlas'),/Confirm reassignment/);
 const shifted=C.assignPilot(s,newPilots[0],'atlas',true);assert.equal(shifted.pilots['pilot-atlas'].mechId,null);
 const ids=C.deployable(s).slice(0,5),accepted=C.acceptContract(s,s.board[0].id,ids);
 const game=C.createBattle(accepted);assert.equal(game.units.filter(u=>u.team==='friendly').length,5);
 for(const pair of accepted.active.pairs){
  const u=game.units.find(q=>q.id===pair.unitId);assert.equal(u.name,pair.callsign);assert.equal(assignPilots(game.units).get(u.id),pair.voice);
  assert.deepEqual(u.pilotRatings,pair.ratings);
 } // identity independent of chassis
 assert.throws(()=>C.hirePilot(accepted,accepted.recruitment.candidates[0].id),/current contract/);
 assert.throws(()=>C.assignPilot(accepted,newPilots[0],null),/current contract/);
 game.units.find(u=>u.mechId==='mech-1').hp=0;
 E.forceBattleOutcome(game,'win');
 const result=C.battleResult(accepted,game),settled=C.settleContract(accepted,result);
 assert.equal(settled.mechs['mech-1'].hp,0);assert.equal(settled.pilots[newPilots[0]].mechId,null);
 assert.equal(settled.pilots[newPilots[0]].missions,1);assert.equal(settled.pilots[newPilots[0]].victories,1);
 assert.equal(settled.pilots[newPilots[3]].missions,0);
 assert.throws(()=>C.settleContract(settled,result),/No matching/);
 let repaired=C.repairMech(settled,'mech-1');repaired=C.assignPilot(repaired,newPilots[0],'mech-1');
 assert.ok(C.deployable(repaired).includes('mech-1'));
 const change=C.shopChoices(repaired,'mech-1').find(c=>c.id==='head-standard');
 if(change)assert.ok(C.equipPart(repaired,'mech-1',change.id,change.mount).mechs['mech-1'].hp>0);
}); // expanded deployments
test('complete entry-level acquisition is affordable after ordinary victory and has no automatic hire',()=>{
 let s=fresh();s=win(C.acceptContract(s,s.board[0].id,['atlas','viper']));
 const offer=C.mechOffers().sort((a,b)=>a.price-b.price)[0],pilot=s.recruitment.candidates.find(p=>p.fee<=1500);
 s=C.purchaseMech(s,offer.id);assert.equal(C.deployable(s).length,2);
 s=C.hirePilot(s,pilot.id);s=C.assignPilot(s,pilot.id,'mech-1');
 assert.equal(C.deployable(s).length,3);
 assert.ok(s.credits>=0);
}); // basic economy
test('legacy saves migrate atomically and accepted legacy jobs/story attempts retain neutral combat',()=>{
 for(const id of [fresh().board[0].id,'main-first-contract']){
  const original=C.acceptContract(fresh(),id,['atlas','viper']),old=legacy(original);
  old.mechs.atlas.hp-=5;
  const disk=new Map([[C.campaignKey,JSON.stringify(old)]]),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
  const migrated=C.readCampaign(storage).state;
  assert.equal(migrated.version,2);assert.equal(migrated.credits,old.credits);assert.deepEqual(migrated.ledger,old.ledger);
  assert.equal(migrated.mechs.atlas.hp,old.mechs.atlas.hp);assert.deepEqual(migrated.mechs.atlas.loadout,old.mechs.atlas.loadout);
  assert.equal(C.createBattle(migrated).units[0].pilotRatings,undefined);
  assert.deepEqual(C.readCampaign(storage).state,migrated);
  const next=win(migrated);
  assert.equal(next.pilots['pilot-atlas'].missions,1);
  assert.ok(C.createBattle(C.acceptContract(next,next.board[0].id,['atlas'])).units[0].pilotRatings);
 } // both handoff shapes
}); // migrate
test('pilot modifiers use exact neutral and endpoints; every attack classified',()=>{
 assert.equal(P.modifier(1,.15),-.15);assert.equal(P.modifier(50,.15),0);assert.equal(P.modifier(100,.15),.15);
 assert.equal(P.supportAmount(20,{technical:1}),16);assert.equal(P.supportAmount(20,{technical:100}),24);
 assert.equal(P.ewRange(8,{ew:1}),7);assert.equal(P.ewRange(8,{ew:100}),9);
 assert.equal(P.effectiveEvasion(.09,{piloting:100}),.10);assert.equal(P.effectiveEvasion(.02,{piloting:1}),0);
 assert.ok(catalog.filter(p=>p.weapon).every(p=>P.weaponSkill(p)));
 assert.equal(P.weaponSkill({melee:true,kind:'laser'}),'melee');assert.equal(P.weaponSkill({kind:'missile'}),'ordnance');
 const s=C.acceptContract(fresh(),fresh().board[0].id,['atlas']),g=C.createBattle(s),a=g.units[0],b=g.units.find(u=>u.team==='enemy');
 a.x=0;a.y=0;b.x=1;b.y=0;const w=E.weaponsFor(a).find(w=>P.weaponSkill(w)==='ballistics');
 a.pilotRatings={ballistics:1};const low=E.attackPreview(a,b,w,g);
 a.pilotRatings={ballistics:100};const high=E.attackPreview(a,b,w,g);
 assert.ok(high.chance>low.chance);assert.equal(high.damage,low.damage);assert.equal(high.cost,low.cost);
 const result=E.resolveAction(g,a,{type:'attack',weapon:w,target:b},()=>0);assert.equal(result.chance,high.chance);
}); // skills and shared forecast
test('invalid candidate, duplicate assignment and altered snapshot rejected without mutations',()=>{
 let s=fresh();s.pilots['pilot-viper'].mechId='atlas';assert.throws(()=>C.validateCampaign(s),/Duplicate/);
 s=fresh();s.recruitment.candidates[0].ratings.ballistics=101;assert.throws(()=>C.validateCampaign(s),/candidate/);
 s=C.acceptContract(fresh(),fresh().board[0].id,['atlas']);s.active.pairs[0].hp--;
 assert.throws(()=>C.validateCampaign(s),/snapshot/);
}); // validator
test('reaction forecast and actual overwatch share weapon and awareness skill adjustments',()=>{
 const g=E.newGame(7,{},'duel'),a=g.units.find(u=>u.team==='friendly'),b=g.units.find(u=>u.team==='enemy');
 a.x=0;a.y=0;b.x=2;b.y=0;
 const w=E.weaponsFor(a).find(w=>w.kind==='laser');assert.ok(w);
 a.pilotRatings={energy:100,awareness:100};a.overwatch=w.id;a.rp=1;
 const shooter={...a,ap:w.apCost,aim:0,accuracy:a.accuracy-.15+P.reactionBonus(a.pilotRatings)}; // expected reaction context
 const preview=E.attackPreview(shooter,b,w,g);
 const result=E.resolveAction(g,a,{type:'attack',weapon:w,target:b,reaction:true},()=>0);
 assert.ok(result.ok);assert.equal(result.chance,preview.chance);assert.equal(a.rp,0);
}); // reaction
test('active repair and recharge use skilled amounts without changing equipment or costs',()=>{
 const g=E.newGame(8,{},'duel'),a=g.units[0];
 a.pilotRatings={technical:100};a.hp=a.max-30;a.energy=a.maxEnergy-30;
 a.abilities=[{id:'repair-test',name:'Repair',effect:'repair',target:'ally',range:1,ap:1,energy:5,amount:20,uses:2},{id:'recharge-test',name:'Recharge',effect:'recharge',target:'self',range:0,ap:1,energy:0,amount:20,uses:2}]; // fixture abilities
 a.utilityUses={'repair-test':2,'recharge-test':2};a.ap=4;
 const repair=E.utilityPreview(g,a,a,a.abilities[0]);assert.equal(repair.amount,24);assert.equal(repair.cost,1);assert.equal(repair.energy,5);
 const result=E.resolveAction(g,a,{type:'utility',ability:a.abilities[0],target:a});assert.equal(result.amount,24);assert.equal(a.utilityUses['repair-test'],1);
 a.pilotRatings={technical:1};const recharge=E.utilityPreview(g,a,a,a.abilities[1]);assert.equal(recharge.amount,16);
 assert.equal(E.resolveAction(g,a,{type:'utility',ability:a.abilities[1],target:a}).amount,16);
}); // active support
