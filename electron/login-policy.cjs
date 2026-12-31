const fs=require('node:fs'),path=require('node:path')
function wantsStartup(previousProfile,query){
 if(!previousProfile)return true
 try{
  const {command,disabled}=query()
  return !disabled&&/LumaCircuit [0-9.]+\.exe"?\s+"?--background/i.test(command)
 }catch{return false}
}
function installStartup(dir){
 const previous=fs.existsSync(path.join(dir,'Local Storage'))
 return wantsStartup(previous,()=>{
  const reg=path.join(process.env.SystemRoot||'C:\\Windows','System32','reg.exe')
  const read=sub=>require('node:child_process').execFileSync(reg,['query','HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\'+sub,'/v','LumaCircuit'],{windowsHide:true,timeout:2500,encoding:'utf8',stdio:['ignore','pipe','ignore']})
  const command=read('Run')
  let disabled=false
  try{disabled=/REG_BINARY\s+(03|07)/i.test(read('Explorer\\StartupApproved\\Run'))}catch{}
  return {command,disabled}
 })
}
module.exports={installStartup,wantsStartup}
