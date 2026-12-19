import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from './engine.js';
import {composeEncounter} from './scenarios.js';
import {contactReport} from './contact-report.js';

function fixture(fog=true){
 const s=composeEncounter('first-contact',['atlas','viper'],['reaper','titan','wraith','brawler']);
 const positions=[[1,4],[1,7],[2,2],[5,4],[2,7],[12,10]];
 s.units.forEach((u,i)=>Object.assign(u,{x:positions[i][0],y:positions[i][1]}));
 s.terrain=[[3,4,'concrete barrier']];
 s.fog=fog?{...s.fog,sightRange:3,sensorRange:5}:undefined;
 return E.newGame(17,{},s);
} // deterministic contact geometry and public fog labels
test('direct visual, radar-only, and shared observations stay distinct and report public geometry',()=>{
 const g=fixture(),[atlas,viper,reaper,titan,wraith,brawler]=g.units;
 const before=structuredClone(g.fog);
 assert.ok(E.detected(g,'friendly',titan));
 assert.equal(E.intelligenceLevel(g,'friendly',titan),1);
 assert.equal(E.detected(g,'friendly',brawler),false);
 const report=contactReport(g,atlas);
 assert.match(report,/Atlas.*Visual contact: Reaper Scout.*C3, 2 north, 1 east, range 3\. Clear line of sight\./);
 assert.match(report,/Shared visual contact \(no direct visual\): Wraith.*H3, 3 south, 1 east, range 4/);
 assert.match(report,/Radar contact only: Radar contact \d+, E6, 4 east, range 4\. Line of sight blocked by concrete barrier at E4\./);
 assert.doesNotMatch(report,/Titan|Brawler/); // unknown names and hidden units must not leak
 assert.doesNotMatch(contactReport(g,atlas,'visual'),/Radar contact|Wraith/);
 assert.match(contactReport(g,atlas,'radar'),/Radar contact only/);
 assert.doesNotMatch(contactReport(g,atlas,'radar'),/Reaper|Wraith|Titan|Brawler/);
 assert.match(contactReport(g,atlas,'shared'),/Wraith/);
 assert.match(contactReport(g,atlas,'friendly'),/Friendly contact: Viper.*H2, 3 south, range 3/);
 assert.doesNotMatch(contactReport(g,atlas,'friendly'),/Reaper|Titan|Wraith|Brawler/);
 assert.match(contactReport(g,viper,'visual'),/Viper.*Visual contact: Wraith.*H3, 1 east, range 1/);
 assert.deepEqual(g.fog,before,'reports do not alter intelligence or combat state');
}); // perspective and fog privacy
test('lost contacts are excluded and reports do not fabricate radar on open maps',()=>{
 const g=fixture(),[atlas,viper,reaper,titan,wraith]=g.units;
 // The history still knows these units but the current contact set no longer contains them.
 g.fog.contacts.friendly.clear();
 assert.match(contactReport(g,atlas),/No enemy contacts\.$/);
 assert.match(contactReport(g,atlas,'visual'),/No visual enemy contacts\.$/);
 assert.match(contactReport(g,atlas,'radar'),/No radar-only enemy contacts\.$/);
 viper.hp=0;
 assert.match(contactReport(g,atlas,'friendly'),/No other friendly contacts\.$/);
 const open=fixture(false);
 const report=contactReport(open,open.units[0]);
 assert.match(report,/Known contact \(no direct visual\): Titan.*Line of sight blocked by concrete barrier at E4/);
 assert.doesNotMatch(report,/Radar contact only/);
 assert.match(contactReport(open,open.units[0],'radar'),/No radar-only enemy contacts/);
}); // current contacts only
