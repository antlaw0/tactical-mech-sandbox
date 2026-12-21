// Shared browser selection: no downloads, global settings, or silent substitutions in tests.
import {test} from 'node:test';
import {accessSync,constants} from 'node:fs';
import {delimiter,join} from 'node:path';

export function browserTest(browserType,name,body){
 const selected=process.env.TACTICAL_TEST_BROWSER||'all';
 if(!['all','chromium','webkit'].includes(selected))throw new Error('Invalid TACTICAL_TEST_BROWSER: '+selected);
 return test(name,{skip:selected!=='all'&&selected!==browserType.name()?'Explicitly excluded by browser selection':false},body);
} // browserTest

export function systemChromiumPaths(env=process.env,platform=process.platform){
 const names=platform==='win32'?['chrome.exe','msedge.exe','chromium.exe']:['chromium','chromium-browser','google-chrome','google-chrome-stable','microsoft-edge'];
 const paths=(env.PATH||'').split(delimiter).filter(Boolean).flatMap(dir=>names.map(name=>join(dir,name)));
 if(platform==='win32'){
  for(const dir of [env.PROGRAMFILES,env['PROGRAMFILES(X86)'],env.LOCALAPPDATA].filter(Boolean)){
   paths.push(join(dir,'Google','Chrome','Application','chrome.exe'),join(dir,'Microsoft','Edge','Application','msedge.exe'));
  } // Windows installation roots
 } // Windows
 if(platform==='darwin')paths.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium');
 return [...new Set(paths)].filter(path=>{
  try{accessSync(path,constants.X_OK);return true;}catch{return false;} // executable candidates
 }); // filter existing paths
} // systemChromiumPaths

export async function launchBrowser(browserType,{env=process.env,paths=systemChromiumPaths(env),log=console.warn}={}){
 const name=browserType.name();
 const strict=Boolean(env.CI&&env.CI!=='false');
 const override=name==='chromium'&&!strict?env.CHROMIUM_PATH:undefined;
 if(override){
  log('Chromium: explicit executable '+override);
  return browserType.launch({executablePath:override});
 } // explicit local override; fail if invalid
 try{return await browserType.launch();}catch(error){
  if(name!=='chromium'||strict)throw error;
  for(const path of paths){
   try{
    const browser=await browserType.launch({executablePath:path});
    log('Chromium: using system fallback '+path+' (not the pinned Playwright browser)');
    return browser;
   }catch(fallbackError){log('Chromium fallback unavailable: '+path+' — '+String(fallbackError.message).split('\n')[0]);} // try next
  } // system browser candidates
  throw new Error('No usable Chromium. Run npm run doctor; install Playwright browsers, set CHROMIUM_PATH, or run the full browser suite in CI. Original launch: '+String(error.message).split('\n')[0],{cause:error});
 } // default launch failure
} // launchBrowser
