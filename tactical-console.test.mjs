import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseOrder,orderHelp,createOrderHistory} from './tactical-console.js';
import {commands} from './tactical-commands.js';
const atlas={id:'f1',name:'Atlas (Friendly 1)',aliases:['Friendly 1'],weapons:[{id:'a',name:'Autocannon (Right arm)'}]}; // public friendly
atlas.attacks=[...atlas.weapons,{id:'slam',name:'Body slam'}]; // intrinsic action
const viper={id:'f2',name:'Viper (Friendly 2)',weapons:[{id:'s',name:'Sniper rifle (Left arm and Right arm)'}]}; // friendly
viper.attacks=viper.weapons;
const view={units:[atlas,viper],targets:[{id:'contact',name:'Radar contact 1'}],activeId:'f1',width:13,height:11}; // public view with no hidden identities
const parse=(text,context=view)=>parseOrder(text,context);
test('named and active-unit movement use the same row-letter, column-number convention',()=>{
 for(const text of ['Atlas move to G3','move Atlas to G3','move to G3','Atlas, move to Golf three.','Friendly 1 move G 3']){
  assert.deepEqual(parse(text),{ok:true,id:'moveTo',unitId:'f1',x:2,y:6});
 } // explicit and active unit grammar
 assert.deepEqual(parse('read square A13'),{ok:true,id:'inspectSquare',x:12,y:0});
 for(const text of ['move A0','move L1','move A14','move G3 and G4','move G3 end turn','move to nowhere'])assert.equal(parse(text).ok,false,text);
}); // movement
test('weapon names, target names and tactical orders resolve to registered dispatch IDs',()=>{
 const cases=[
 ['Viper overwatch with sniper rifle','reserveWeapon','f2','s'],
 ['Atlas reload autocannon','reloadWeapon','f1','a'],
 ['Atlas attack Radar contact 1 with autocannon','fireWeapon','f1','a'],
 ['fire body slam at Radar contact 1','fireWeapon','f1','slam'],
 ['Viper report status','status','f2'],['report status','status','f1'],['Atlas aim','aim','f1'],
 ['Atlas brace','brace','f1'],['Viper evade','evade','f2'],['select Viper','commandMech','f2'],
 ['scan battlefield','scan'],['end turn','endRound'],['undo','undo'],['repeat','repeat'],['skip presentation','skip']
 ];
 for(const [text,id,unitId,weaponId] of cases){
  const order=parse(text);
  assert.equal(order.ok,true,text);
  assert.equal(order.id,id);
  assert.equal(order.unitId,unitId);
  assert.equal(order.weaponId,weaponId);
  assert.ok(commands.some(command=>command.id===id));
  if(id==='fireWeapon')assert.equal(order.targetId,'contact');
 } // all grammar verbs resolve to existing registry
}); // command mapping
test('missing and ambiguous names fail closed using only supplied public descriptors',()=>{
 for(const text of ['Atlas attack Enemy 1 with autocannon','Viper attack Radar contact 1 with cannon','Viper overwatch','Atlas attack','Atlas aim then end turn','Ghost move A1',''])assert.equal(parse(text).ok,false,text);
 const duplicate={...atlas,id:'f3',name:'Atlas (Friendly 3)'}; // duplicate model
 assert.match(parse('Atlas aim',{...view,units:[atlas,duplicate]}).message,/Ambiguous friendly mech/);
 assert.equal(parse('Atlas Friendly 3 aim',{...view,units:[atlas,duplicate]}).unitId,'f3');
 const dual={...atlas,weapons:[...atlas.weapons,{id:'b',name:'Autocannon (Left arm)'}]}; // duplicated mounts
 assert.match(parse('Atlas reload autocannon',{...view,units:[dual]}).message,/Ambiguous weapon/);
 assert.equal(parse('Atlas reload autocannon right arm',{...view,units:[dual]}).weaponId,'a');
 assert.match(parse('Atlas attack Enemy 1 with autocannon').message,/Radar contact 1/);
 assert.equal(parse('Atlas attack Enemy 1 with autocannon',{...view,targets:[]}).message.includes('None available'),true);
}); // ambiguity and fog

test('console discovery commands are deterministic and do not require a live unit',()=>{
 for(const [text,id] of [['help','consoleHelp'],['help move','consoleHelp'],['help end turn','consoleHelp'],['squad','consoleSquad'],['weapons','consoleWeapons']]){
  const order=parse(text,{...view,units:[]});
  assert.equal(order.id,id);
  assert.ok(commands.some(command=>command.id===id));
 } // public command IDs
 assert.equal(parse('help move').topic,'move');
 assert.match(orderHelp('move'),/Atlas move to G3/);
 assert.match(orderHelp(),/weapons/);
 assert.equal(parse('help unknown').ok,false);
 assert.equal(parse('help constructor').ok,false);
 assert.equal(orderHelp('constructor'),null);
}); // help safety
test('history is bounded, deduplicated, restores drafts and remains mission local',()=>{
 const history=createOrderHistory(2);
 history.record('move A1');history.record('squad');history.record('weapons');history.record('weapons');
 assert.equal(history.navigate(-1,'draft'),'weapons');
 assert.equal(history.navigate(-1,'weapons'),'squad');
 assert.equal(history.navigate(-1,'squad'),'squad');
 assert.equal(history.navigate(1,'squad'),'weapons');
 assert.equal(history.navigate(1,'weapons'),'draft');
 assert.equal(history.navigate(1,'new draft'),'new draft');
 history.resetNavigation();
 assert.equal(history.navigate(-1,''),'weapons');
 assert.equal(history.navigate(1,'weapons'),'');
 history.clear();
 assert.equal(history.navigate(-1,'draft'),'draft');
}); // history
