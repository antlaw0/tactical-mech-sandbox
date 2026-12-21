// Preserve existing radio / voice-rate preference keys; new keys are device-local.
export const audioPreferences=Object.freeze([
 ['musicEnabled','tm.music','check'],['musicVolume','tm.music.volume','range'],
 ['musicDuck','tm.music.duck','check'],['sound','tm.effects','check'],['volume','tm.effects.volume','range'],
 ['pilotEnabled','tm.radio','check'],['pilotResults','tm.radio.results','check'],['pilotVolume','tm.radio.volume','range'],
 ['computerEnabled','tm.computer','check'],['computerVolume','tm.computer.volume','range'],
 ['assistantVoice','tm.voice','check'],['voiceVolume','tm.voice.volume','range'],
 ['voiceRate','tactical-mech-sandbox.voiceRate','select'],
 ['phaseMode','tm.audio.phaseMode','select'],['phaseSpeed','tm.audio.phaseSpeed','select']
]);
export function bindAudioPreferences(get,apply,storage){
 for(const [id,key,type] of audioPreferences){
  const control=get(id);
  try{
   const saved=storage()?.getItem(key);
   if(type==='check'&&(saved==='on'||saved==='off'))control.checked=saved==='on';
   else if(type==='range'&&saved!==null&&saved!==undefined&&saved.trim()!==''&&Number.isFinite(Number(saved)))control.value=String(Math.max(0,Math.min(100,Number(saved))));
   else if(type==='select'&&Array.from(control.options).some(option=>option.value===saved))control.value=saved;
  }catch{ /* Keep markup defaults if storage is blocked. */ } // restore
  control.addEventListener(type==='range'?'input':'change',()=>{
   try{storage()?.setItem(key,type==='check'?(control.checked?'on':'off'):control.value);}catch{ /* session only */ } // save
   apply();
  }); // preference changed
 } // each preference
 apply();
} // bindAudioPreferences
