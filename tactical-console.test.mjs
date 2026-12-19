import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseOrder,resolveClarification,orderHelp,createOrderHistory} from './tactical-console.js';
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


test('consistent shorthand and natural variants use public unit, action and target IDs',()=>{
 const heavy={id:'ha',name:'Heavy artillery (Left shoulder and Right shoulder)'}; // one multi-mount weapon
 const armed={...atlas,weapons:[heavy],attacks:[heavy]}; // equipped artillery
 const context={...view,units:[armed,viper],targets:[{id:'reaper',name:'Reaper Scout (Enemy 1)'}]} /* public identified contact */;
 for(const text of ['Atlas heavy artillery Reaper','atlas heavyartillery reaper','Atlas engage Reaper with heavy artillery','Atlas fire heavy artillery at Reaper','Atlas shoot heavy artillery Reaper','fire Atlas heavy artillery at Reaper']){
  assert.deepEqual(parse(text,context),{ok:true,id:'fireWeapon',unitId:'f1',targetId:'reaper',weaponId:'ha'},text);
 } // same engine dispatch
 for(const text of ['atlas moveto f5','Atlas advance to Foxtrot five','send Atlas to F5','reposition Atlas to F5']){
  assert.deepEqual(parse(text,context),{ok:true,id:'moveTo',unitId:'f1',x:4,y:5},text);
 } // coordinate convention
 for(const text of ['Atlas ap','atlas action points','Atlas report AP','AP'])assert.deepEqual(parse(text,context),{ok:true,id:'consoleAP',unitId:'f1'},text);
 assert.equal(parse('Atlas weapons',context).id,'consoleWeapons');
 assert.equal(parse('finish turn',context).id,'endRound');
 assert.equal(parse('Atlas heavy artillery hidden mech',context).ok,false);
 assert.equal(parse('Atlas heavy artillery Reaper then aim',context).ok,false);
 assert.equal(parse('Atlas heavy artillery Reaper',{...context,targets:[{id:'reaper',name:'Radar contact 1'}]}).ok,false);
 assert.equal(parse('Atlas heavy artillery Reaper',{...context,targets:[...context.targets,{id:'r2',name:'Reaper Scout (Enemy 2)'}]}).ok,false);
}); // predictable vocabulary and fog safety
test('ambiguous designation returns only eligible public IDs; reply resolves exactly one mount',()=>{
 const rifle={id:'r',name:'Laser rifle (Right hand)'},shotgun={id:'s',name:'Laser shotgun (Left hand)'};
 const dual={...viper,weapons:[rifle,shotgun],attacks:[rifle,shotgun]} /* hypothetical future catalog names */;
 const context={...view,units:[atlas,dual],targets:[{id:'w',name:'Wraith (Enemy 1)'}]};
 const result=parse('Viper laser Wraith',context);
 assert.equal(result.ok,false);
 assert.match(result.message,/Laser rifle.*Laser shotgun/);
 assert.deepEqual(result.clarification.weaponIds,['r','s']);
 for(const reply of ['laserrifle','laser rifle','weapon one','1','right hand','use the laser rifle']){
  assert.deepEqual(resolveClarification(reply,result.clarification,context),{ok:true,id:'fireWeapon',unitId:'f2',targetId:'w',weaponId:'r'},reply);
 } // short reply retains original actor and target
 assert.equal(resolveClarification('laser shotgun',result.clarification,context).weaponId,'s');
 assert.equal(resolveClarification('laser',result.clarification,context).ok,false);
 assert.equal(resolveClarification('weapon 9',result.clarification,context).ok,false);
 assert.equal(resolveClarification('atlas aim',result.clarification,context),null);
 assert.equal(resolveClarification('laser rifle',result.clarification,{...context,targets:[]}).ok,false);
 assert.equal(resolveClarification('laser rifle',result.clarification,{...context,units:[atlas]}).ok,false);
 assert.equal(parse('Viper laserrifle Wraith',context).weaponId,'r');
 const current={...dual,weapons:[{id:'r',name:'Laser (Right hand)'},{id:'s',name:'Pulse laser (Left hand)'}]};
 current.attacks=current.weapons;
 const actual={...context,units:[atlas,current]};
 const pending=parse('Viper overwatch laser',actual).clarification;
 assert.equal(resolveClarification('pulselaser',pending,actual).id,'reserveWeapon');
 assert.equal(resolveClarification('weapon 2',pending,actual).weaponId,'s');
 assert.equal(parse('Viper reload laser',actual).clarification.id,'reloadWeapon');
}); // clarification remains non-mutating

test('public feedback specifies the addressed friendly and accurate category',()=>{
 for(const [text,feedback,unitId] of [
  ['Viper overwatch','weapon-needed','f2'],
  ['Viper fire sniper rifle','target-choice','f2'],
  ['Viper fire sniper rifle at','target-choice','f2'],
  ['Viper fire Radar contact 1','weapon-needed','f2'],
  ['Viper fire sniper rifle at Phantom','target-unavailable','f2'],
  ['Viper move','destination','f2'],
  ['Viper reload cannon','weapon-unavailable','f2'],
  ['Viper frobnicate','unrecognized','f2'],
  ['Viper','incomplete','f2']
 ]){
  const order=parse(text);
  assert.equal(order.ok,false,text);
  assert.equal(order.feedback,feedback,text);
  assert.equal(order.unitId,unitId,text);
 } // no state, hidden contacts or guessed combat outcomes
 const dual={...atlas,weapons:[atlas.weapons[0],{id:'b',name:'Autocannon (Left arm)'}]};
 const choice=parse('Atlas reload autocannon',{...view,units:[dual,viper]});
 assert.equal(choice.feedback,'mount-choice');
 assert.equal(choice.unitId,'f1');
}); // public feedback metadata

test('contact commands resolve a named or active friendly and an exact report filter',()=>{
 for(const [text,unitId,filter] of [
  ['Atlas targets','f1','all'],['atlas contacts','f1','all'],['show targets for Viper','f2','all'],
  ['targets','f1','all'],['Atlas show visual targets','f1','visual'],['Viper report radar contacts','f2','radar'],
  ['Atlas friendlies','f1','friendly'],['list friendly contacts Viper','f2','friendly'],
  ['Atlas shared contacts','f1','shared'],['Atlas show me enemy contacts','f1','all']
 ]){
  assert.deepEqual(parse(text),{ok:true,id:'consoleContacts',unitId,filter},text);
 } // exact aliases and active-unit syntax
 assert.ok(commands.some(command=>command.id==='consoleContacts'));
 assert.match(orderHelp('targets'),/Atlas targets/);
 assert.match(orderHelp('radar'),/radar-only/);
 assert.equal(parse('Atlas targets and fire').ok,false);
}); // no mutation or compound orders

test('position reports accept both phrases and only current public identities',()=>{
 for(const text of ['Atlas report position','Atlas position','Atlas, report position.','position','report position']){
  assert.deepEqual(parse(text),{ok:true,id:'consolePosition',unitId:'f1'} /* public friendly position */,text);
 } // both typed and spoken forms use the shared grammar
 assert.deepEqual(parse('Viper position',{...view,source:'voice'} /* speech input */),{ok:true,id:'consolePosition',unitId:'f2'} /* named friendly */);
 assert.deepEqual(parse('Radar contact 1 position'),{ok:true,id:'consolePosition',targetId:'contact'} /* public radar location */);
 assert.equal(parse('Ghost report position').ok,false);
 assert.equal(parse('Radar contact 1 position',{...view,targets:[]} /* lost contact */).ok,false);
 assert.equal(parse('Atlas position',{...view,units:[atlas,{...atlas,id:'f3'} /* duplicate */]} /* ambiguous names */).ok,false);
 assert.ok(commands.some(command=>command.id==='consolePosition'));
}); // position grammar

test('hidden developer orders require both the release flag and typed command entry',()=>{
 for(const [phrase,mode] of [['autoresolve','simulate'],['autowin','win'],['autolose','lose']]){
  assert.equal(parse(phrase).ok,false,phrase);
  assert.equal(parse(phrase,{...view,developerMode:false,source:'typed'} /* release mode */).ok,false);
  assert.equal(parse(phrase,{...view,developerMode:true,source:'voice'} /* native voice cannot execute */).ok,false);
  assert.deepEqual(parse(phrase,{...view,developerMode:true,source:'typed'} /* explicit test invocation */),{ok:true,id:'developerBattle',mode} /* hidden order */);
  assert.ok(!orderHelp().includes(phrase));
 } // all three commands
 assert.deepEqual(parse('end turn',{...view,source:'voice'} /* native voice */),{ok:true,id:'endRound'} /* ordinary command */);
}); // developer gate
