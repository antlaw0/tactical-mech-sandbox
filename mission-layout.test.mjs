import {test} from 'node:test';
import './tactical-commands.test.mjs'; // command registry regressions
import './voice-commands.test.mjs'; // optional recognition lifecycle regressions
import './tactical-console.test.mjs'; // typed order regressions
import './contact-report.test.mjs'; // public contact report and fog regressions
import './combat-log.test.mjs'; // telemetry regressions run with the existing layout suite
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gridSize,revealOffset,panOffset,maxZoom} from './mission-layout.js';

test('Fit grid stays inside actual available portrait, landscape and desktop viewport',()=>{
 for(const [w,h] of [[390,300],[320,200],[530,350],[768,750]]){
  for(const [cols,rows] of [[17,13],[11,11],[21,21],[9,9]]){
   const size=gridSize(w,h,cols,rows);
   assert.ok(size.width<=w&&size.height<=h);
   assert.equal(size.width,cols*size.tile+cols+1);
   assert.equal(size.height,rows*size.tile+rows+1);
  } // map sizes
 } // viewport sizes
}); // fit grid
test('Zoom levels provide touch-sized square targets and monotonically increase',()=>{
 for(const [w,h] of [[320,180],[390,300],[768,750]]){
  let previous=gridSize(w,h,17,13,0).tile;
  for(let zoom=1;zoom<=maxZoom;zoom++){
   const size=gridSize(w,h,17,13,zoom);
   assert.ok(size.tile>=44&&size.tile>previous);
   previous=size.tile;
  } // enlargement levels
 } // viewport sizes
 assert.deepEqual(gridSize(390,300,17,13,-5),gridSize(390,300,17,13,0));
 assert.deepEqual(gridSize(390,300,17,13,10),gridSize(390,300,17,13,maxZoom));
}); // zoom geometry
test('Cursor reveal follows the selected square and clamps at viewport bounds',()=>{
 assert.equal(revealOffset(0,320,800,30,74),0);
 assert.equal(revealOffset(0,320,800,350,394),74);
 assert.equal(revealOffset(200,320,800,30,74),30);
 assert.equal(revealOffset(0,320,800,400,444,true),262);
 assert.equal(revealOffset(400,320,800,770,814,true),480);
 assert.equal(revealOffset(100,320,300,60,104),0);
}); // cursor camera
test('Pan changes only bounded viewport offsets',()=>{
 assert.equal(panOffset(0,320,800,1,44),160);
 assert.equal(panOffset(450,320,800,1,44),480);
 assert.equal(panOffset(10,320,800,-1,44),0);
 assert.equal(panOffset(200,320,800,0,44),200);
 assert.equal(panOffset(0,320,300,1,44),0);
}); // explicit pan
test('Every command panel has one native control and exactly one panel is initially exposed',()=>{
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 const tabs=[...html.matchAll(/data-panel="([^"]+)" aria-controls="panel-([^"]+)" aria-pressed="(true|false)"/g)];
 assert.equal(tabs.length,8);
 assert.equal(tabs.filter(m=>m[3]==='true').length,1);
 for(const [,name,controlled,selected] of tabs){
  assert.equal(name,controlled);
  const panel=html.match(new RegExp('<section id="panel-'+name+'"[^>]*>'))?.[0];
  assert.ok(panel);
  assert.equal(panel.includes(' hidden'),selected==='false');
 } // match navigation to hidden panels
 for(const id of ['mapFit','mapZoomOut','mapZoomIn','mapCenterCursor','mapCommands','mapCenterMech','cursorActivate','mobileEnd','cursorSpeech'])assert.ok(ids.includes(id),id);
}); // panel markup contract


test('one native order input is shared by three responsive hosts',()=>{
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
 assert.equal([...html.matchAll(/id="commandInput"/g)].length,1);
 for(const host of ['desktopConsoleHost','mobileConsoleHost','mobileLogConsoleHost'])assert.match(html,new RegExp('id="'+host+'"'));
 assert.match(html,/<form id="commandForm"><label for="commandInput">/);
}); // no duplicate controls or IDs

