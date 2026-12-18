import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {commands,resolveShortcut,createCommandDispatcher,keyboardHelpText} from './tactical-commands.js';
const event=(key,extra={})=>({key,...extra} /* keyboard event */); // event fixture
test('existing keyboard shortcuts, scopes and reverse cycling are preserved',()=>{
 const expected={q:'utility',o:'overwatch',s:'status',a:'aim',b:'brace',v:'evade',n:'terrain',p:'forecast',d:'danger',u:'undo',t:'attack',l:'reload',r:'repeat',g:'coordinates',Home:'home',Enter:'activate',F1:'help',ArrowUp:'north',ArrowDown:'south',ArrowLeft:'west',ArrowRight:'east'}; // all original pad shortcuts
 for(const [key,id] of Object.entries(expected))assert.equal(resolveShortcut(event(key)).id,id);
 assert.deepEqual(resolveShortcut(event('f')),{id:'friendlyNearest',backward:false} /* nearest */);
 assert.deepEqual(resolveShortcut(event('E',{altKey:true,shiftKey:true} /* reverse */)),{id:'enemyClear',backward:true} /* target */);
 assert.deepEqual(resolveShortcut(event('f',{ctrlKey:true} /* distance */)),{id:'friendlyAll',backward:false} /* ally */);
 assert.equal(resolveShortcut(event('f',{ctrlKey:true,altKey:true} /* conflict */)),null);
 assert.equal(resolveShortcut(event('g'),{scope:'square'} /* map square */).id,'coordinates');
 assert.equal(resolveShortcut(event('a'),{scope:'square'} /* map square */),null);
 assert.equal(resolveShortcut(event('G',{code:'KeyG',altKey:true,shiftKey:true} /* chord */),{scope:'global'} /* global */).id,'keyboard');
 assert.equal(resolveShortcut(event('C',{code:'KeyC',altKey:true,shiftKey:true} /* chord */),{scope:'global'} /* global */).id,'console');
 assert.equal(resolveShortcut(event('C',{altKey:true,shiftKey:true} /* key-only event */),{scope:'global'} /* global */).id,'console');
 assert.equal(resolveShortcut(event('F2'),{scope:'global',singleKeys:false} /* global */).id,'console');
 assert.equal(resolveShortcut(event('F2',{ctrlKey:true} /* unrelated chord */),{scope:'global'} /* global */),null);
 assert.equal(resolveShortcut(event('g'),{scope:'global'} /* global */),null);
 assert.equal(resolveShortcut(event('a',{isComposing:true} /* IME */)),null);
}); // shortcut coverage
test('disabling single keys leaves ordinary navigation, modified commands and controls',()=>{
 for(const command of commands.filter(command=>command.shortcut.length===1)){
  assert.equal(resolveShortcut(event(command.shortcut),{singleKeys:false} /* preference */),null);
 } // all single character shortcuts
 assert.equal(resolveShortcut(event('g'),{scope:'square',singleKeys:false} /* map */),null);
 assert.equal(resolveShortcut(event('f',{altKey:true} /* modified */),{singleKeys:false} /* preference */).id,'friendlyClear');
 assert.equal(resolveShortcut(event('ArrowUp'),{singleKeys:false} /* preference */).id,'north');
 assert.equal(resolveShortcut(event('F1'),{singleKeys:false} /* preference */).id,'help');
 assert.ok(!keyboardHelpText(false).includes('A: Aim.'));
 assert.ok(keyboardHelpText(false).includes('Alt+F:'));
}); // accessibility preferences
test('native and keyboard commands share handlers, preserve arguments and return outcomes',async()=>{
 const calls=[];
 const dispatch=createCommandDispatcher({aim:context=>calls.push(context),fireWeapon:async context=>context.weapon} /* test adapters */);
 dispatch('aim',{source:'control'} /* native */);
 dispatch(resolveShortcut(event('a')).id,{source:'keyboard'} /* shortcut */);
 assert.deepEqual(calls,[{source:'control'} /* native */,{source:'keyboard'} /* keyboard */]);
 assert.equal(await dispatch('fireWeapon',{weapon:'laser'} /* validated input */),'laser');
 assert.equal(dispatch('unknown'),false);
}); // unified dispatch
test('registry controls are unique and have native markup; optional panels start collapsed',()=>{
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
 const ids=commands.filter(command=>command.control).map(command=>command.control);
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(new Set(commands.map(command=>command.id)).size,commands.length);
 for(const id of ids)assert.match(html,new RegExp('<button[^>]*id="'+id+'"[^>]*>'),id);
 for(const id of ['typedConsole','cursorCommands','cameraCommands','accessibilitySettings','commandHelp'])assert.match(html,new RegExp('<details id="'+id+'">'),id);
 assert.match(html,/<div id="cursorPad" hidden role="application" tabindex="-1"/);
}); // markup contract
