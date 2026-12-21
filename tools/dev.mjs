import {readdirSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {soundSamples} from '../sound-samples.js';
import {launchBrowser,systemChromiumPaths} from './browser-support.mjs';

process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const files=readdirSync('.').sort();
const browserFiles=files.filter(file=>file.endsWith('-browser.test.mjs'));
const unitFiles=files.filter(file=>file.endsWith('.test.mjs')&&!browserFiles.includes(file));
const scenarios=['scrap-yard','duel','skirmish','clustered','fortified','mirror','ambush','siege','first-contact'];
function run(args,env=process.env){
 const result=spawnSync(process.execPath,args,{stdio:'inherit',env});
 if(result.error)console.error(result.error);
 return result.status??1;
} // run
async function doctor(){
 console.log('Node '+process.version+' | '+process.platform+' '+process.arch+' | '+process.cwd());
 let failed=Number(process.versions.node.split('.')[0])<22;
 const missing=Object.values(soundSamples).flat().map(clip=>'sounds/'+clip+'.mp3').filter(path=>!existsSync(path));
 console.log(missing.length?'Missing mapped sound assets: '+missing.join(', '):'All mapped sound assets present.');
 failed||=missing.length>0;
 console.log('Unit files: '+unitFiles.length+'; browser files: '+browserFiles.length);
 console.log('CHROMIUM_PATH: '+(process.env.CHROMIUM_PATH||'(unset)'));
 console.log('System Chromium candidates: '+(systemChromiumPaths().join(', ')||'(none)'));
 try{
  const playwright=await import('playwright');
  for(const name of ['chromium','webkit']){
   const type=playwright[name];
   console.log(name+' expected Playwright executable: '+type.executablePath());
   try{
    const browser=await launchBrowser(type);
    try{console.log(name+' launch OK: '+browser.version());}finally{await browser.close();} // real launch probe
   }catch(error){failed=true;console.error(name+' unavailable: '+error.message.split('\n')[0]);} // report unavailable
  } // browser probes
 }catch(error){failed=true;console.error('Playwright unavailable: '+error.message.split('\n')[0]);} // missing dependency
 if(failed)console.log('Run npm run setup and npm run setup:browsers where downloads are allowed; otherwise use npm test, an explicit Chromium executable, and PR CI for both engines.');
 return failed?1:0;
} // doctor
const [command,selection='all']=process.argv.slice(2);
const checks={
 test:()=>run(['--test',...unitFiles]),
 browser:()=>['all','chromium','webkit'].includes(selection)?run(['--test',...browserFiles],{...process.env,TACTICAL_TEST_BROWSER:selection}):1,
 syntax:()=>[...files.filter(f=>/\.(js|mjs)$/.test(f)),...readdirSync('tools').filter(f=>f.endsWith('.mjs')).map(f=>'tools/'+f)].map(file=>run(['--check',file])).some(Boolean)?1:0,
 simulation:()=>scenarios.map(scenario=>run(['simulate.mjs','20',scenario,'1'])).some(Boolean)?1:0
}; // checks
if(command==='doctor')process.exitCode=await doctor();
else if(command==='all')process.exitCode=['test','syntax','simulation','browser'].map(name=>checks[name]()).some(Boolean)?1:0;
else if(Object.hasOwn(checks,command))process.exitCode=checks[command]();
else{console.error('Use npm run doctor, npm test, or npm run test:all.');process.exitCode=1;} // invalid command
