const {execFile}=require('node:child_process'),path=require('node:path')
function identify(rows){
 const devices=new Map()
 for(const row of Array.isArray(rows)?rows:rows?[rows]:[]){
  const name=String(row.FriendlyName||''),match=String(row.InstanceId||'').match(/VID_([0-9A-F]{4})&PID_([0-9A-F]{4})/i)
  if(!match)continue
  const id=match.slice(1).join(':').toUpperCase()
  let info
  if(id==='1E7D:314C'||/roccat.*pyro/i.test(name))info={name:'ROCCAT Pyro',kind:'keyboard'}
  else if(id==='1B1C:1B75'||/harpoon.*pro/i.test(name))info={name:'Corsair Harpoon RGB Pro',kind:'mouse'}
  else if(id==='1B1C:1B70'||(/\bm[\s_-]*55\b/i.test(name)&&/corsair/i.test(name)))info={name:'Corsair M55 RGB Pro',kind:'mouse'}
  else if(/(RGB|ARGB|lighting|light strip|hue|wled)/i.test(name)&&!/generic|composite|interface|HID-compliant/i.test(name))info={name:name.slice(0,100),kind:/mouse|souris/i.test(name)?'mouse':/keyboard|clavier/i.test(name)?'keyboard':/fan|ventil/i.test(name)?'fan':'light'}
  if(info)devices.set(id,{id,...info})
 }
 return [...devices.values()]
}
function scan(){
 if(process.platform!=='win32')return Promise.resolve([])
 const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
 return new Promise((resolve,reject)=>execFile(exe,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Get-PnpDevice -PresentOnly | Select-Object FriendlyName,InstanceId | ConvertTo-Json -Compress"],{windowsHide:true,timeout:12000,maxBuffer:2*1024*1024,encoding:'utf8'},(err,out)=>{if(err)return reject(Error('Windows USB Inventory unavailable'));try{resolve(identify(JSON.parse(out.replace(/^\uFEFF/,''))))}catch{reject(Error('Unreadable USB inventory'))}}))
}
module.exports={identify,scan}
