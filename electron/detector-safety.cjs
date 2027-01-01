'use strict';
// OpenRGB 1.0: DetectionManager.cpp reads Detectors.detectors[name]
// before invoking the detector. CorsairPeripheralV2ControllerDetect.cpp
// registers the exact name below. Keep the existing SDK write hold too.
const fs=require('node:fs/promises'),path=require('node:path')
const {randomUUID}=require('node:crypto')
const M55='Corsair M55 RGB PRO'
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
async function protectManagedDetectors(config){
 const file=path.join(config,'OpenRGB.json')
 let state={}
 try{
  const st=await fs.lstat(file)
  if(!st.isFile()||st.isSymbolicLink()||st.size>16*1024*1024)throw Error('Unsafe OpenRGB settings file')
  state=JSON.parse((await fs.readFile(file,'utf8')).replace(/^\uFEFF/,''))
 }catch(e){if(e.code!=='ENOENT')throw Error('Cannot safely read managed OpenRGB settings; engine not started. '+e.message)}
 if(!object(state)||('Detectors' in state&&!object(state.Detectors))||
  (state.Detectors&&'detectors' in state.Detectors&&!object(state.Detectors.detectors)))
  throw Error('Invalid managed OpenRGB detector settings; engine not started.')
 state.Detectors??={}
 state.Detectors.detectors??={}
 if(state.Detectors.detectors[M55]===false)return
 state.Detectors.detectors[M55]=false
 const temp=path.join(config,'.luma-detectors-'+randomUUID()+'.tmp')
 try{
  await fs.writeFile(temp,JSON.stringify(state,null,4)+'\n',{flag:'wx'})
  await fs.rename(temp,file)
  const check=JSON.parse(await fs.readFile(file,'utf8'))
  if(check.Detectors?.detectors?.[M55]!==false)throw Error('Verification failed')
 }catch(e){throw Error('Cannot apply M55 safety reservation; engine not started. '+e.message)}
 finally{await fs.rm(temp,{force:true}).catch(()=>{})}
}
module.exports={protectManagedDetectors,M55}
