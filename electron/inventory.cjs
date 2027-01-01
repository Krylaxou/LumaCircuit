const {execFile}=require('node:child_process'),path=require('node:path')
function identify(rows){
 const devices=new Map()
 for(const row of Array.isArray(rows)?rows:rows?[rows]:[]){
  const name=String(row.FriendlyName||''),match=String(row.InstanceId||'').match(/^(?:USB|HID)\\VID_([0-9A-F]{4})&PID_([0-9A-F]{4})(?:[&\\]|$)/i)
  if(!match)continue
  const id=match.slice(1).join(':').toUpperCase()
  if(id==='046D:C232')continue
  let info
  if(id==='1E7D:314C'||/roccat.*pyro/i.test(name))info={name:'ROCCAT Pyro',kind:'keyboard'}
  else if(id==='1B1C:1B75'||/harpoon.*pro/i.test(name))info={name:'Corsair Harpoon RGB Pro',kind:'mouse'}
  else if(id==='1B1C:1B70'||(/\bm[\s_-]*55\b/i.test(name)&&/corsair/i.test(name)))info={name:'Corsair M55 RGB Pro',kind:'mouse'}
  else if(/(RGB|ARGB|lighting|light strip|hue|wled)/i.test(name)&&!/generic|composite|interface|HID-compliant/i.test(name))info={name:name.slice(0,100),kind:/mouse|souris/i.test(name)?'mouse':/keyboard|clavier/i.test(name)?'keyboard':/fan|ventil/i.test(name)?'fan':'light'}
  if(id==='05AC:0250')continue
  if(!info&&/\b(?:aio|liquid cooler|fan (?:hub|controller)|rgb hub|led controller|kraken|uni fan|lightstrip|light bar)\b/i.test(name))
    info={name:name.slice(0,100),kind:/fan|kraken|cooler|aio/i.test(name)?'fan':'light'}
  if(info&&!devices.get(id)?.protected){
   if(id==='1B1C:1B70'||/corsair.*m55/i.test(info.name))info.protected=true
   devices.set(id,{id,...info})
  }
 }
 for(const g of identifyCandidates(rows)){
  const current=devices.get(g.id)
  const keyboard=g.classes?.includes('Keyboard')||g.names.some(n=>/keyboard|clavier/i.test(n))
  const mouse=g.classes?.includes('Mouse')||g.names.some(n=>/mouse|souris/i.test(n))
  if(current){current.usbParent=g.usbParent;current.protected=g.id==='1B1C:1B70'||/corsair.*m55/i.test(current.name);continue}
  if(g.virtualHint||!(keyboard||mouse))continue
  if(g.id==='05AC:0250'){
   devices.set(g.id,{id:g.id,name:'USB keyboard (shared ID)',kind:'keyboard',usbParent:g.usbParent,sharedId:true})
   continue
  }
  // Prefer existing meaningful names; never pretend a generic HID interface has RGB.
  const name=g.names.find(n=>!/generic|composite|interface|HID|périphérique|device/i.test(n))|| (keyboard?'USB keyboard':'USB mouse')
  devices.set(g.id,{id:g.id,name,kind:keyboard?'keyboard':'mouse',usbParent:g.usbParent})
 }
 return [...devices.values()]
}
// On-demand inventory only: no open device handles or HID output reports.
function identifyCandidates(rows){
 const groups=new Map()
 for(const row of Array.isArray(rows)?rows:rows?[rows]:[]){
  const instance=typeof row.InstanceId==='string'?row.InstanceId:''
  const match=instance.match(/^(USB|HID)\\VID_([0-9A-F]{4})&PID_([0-9A-F]{4})(?:[&\\]|$)/i)
  if(!match)continue
  const id=match.slice(2).join(':').toUpperCase()
  const g=groups.get(id)||{id,names:[],interfaces:0,usbParent:false,virtualHint:id==='046D:C232'}
  const name=typeof row.FriendlyName==='string'?row.FriendlyName.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,100):''
  if(name&&!g.names.includes(name)&&g.names.length<5)g.names.push(name)
  const cls=String(row.Class||'').trim()
  if(['Keyboard','Mouse','HIDClass','USB'].includes(cls)){g.classes??=[];if(!g.classes.includes(cls))g.classes.push(cls)}
  g.interfaces++
  if(match[1].toUpperCase()==='USB'&&!/&MI_[0-9A-F]{2}/i.test(instance.split('\\')[1]||''))g.usbParent=true
  groups.set(id,g)
 }
 return [...groups.values()].sort((a,b)=>a.id.localeCompare(b.id))
}
let pendingPnp
function readPnp(){
 if(pendingPnp)return pendingPnp
 if(process.platform!=='win32')return Promise.resolve([])
 const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
 pendingPnp=new Promise((resolve,reject)=>execFile(exe,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Get-PnpDevice -PresentOnly | Select-Object FriendlyName,InstanceId,Class | ConvertTo-Json -Compress"],{windowsHide:true,timeout:12000,maxBuffer:2*1024*1024,encoding:'utf8'},(err,out)=>{if(err)return reject(Error('Windows USB Inventory unavailable'));try{resolve(JSON.parse(out.replace(/^\uFEFF/,'')))}catch{reject(Error('Unreadable USB inventory'))}})).finally(()=>{pendingPnp=null})
 return pendingPnp
}
function scan(){return readPnp().then(identify)}
let pendingIdentity
function scanIdentity(){
 if(!pendingIdentity)pendingIdentity=readPnp().then(identifyCandidates).finally(()=>{pendingIdentity=null})
 return pendingIdentity
}

const SAFE_ID=/^[0-9A-F]{4}:[0-9A-F]{4}$/
function summarizeProperties(rows){
 const clean=v=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,100):''
 const results=[]
 for(const row of Array.isArray(rows)?rows:rows?[rows]:[]){
  const text=String(row.InstanceId||'')
  const m=text.match(/^(USB|HID)\\VID_([0-9A-F]{4})&PID_([0-9A-F]{4})(?:[&\\]|$)/i)
  if(!m)continue
  const head=text.split('\\')[1]||''
  const tokens=new Set((head.match(/(?:REV_[0-9A-F]{4}|MI_[0-9A-F]{2}|COL[0-9A-F]{2})\b/gi)||[]).map(t=>t.toUpperCase()))
  for(const hw of [].concat(row.HardwareIds||[],row.CompatibleIds||[])){
   if(typeof hw!=='string')continue
   for(const token of hw.match(/(?:REV_[0-9A-F]{4}|MI_[0-9A-F]{2}|COL[0-9A-F]{2}|HID_DEVICE_UP:[0-9A-F]{4}_U:[0-9A-F]{4}|USB\\CLASS_[0-9A-F]{2}(?:&SUBCLASS_[0-9A-F]{2})?(?:&PROT_[0-9A-F]{2})?)/gi)||[])tokens.add(token.toUpperCase())
  }
  const r={bus:m[1].toUpperCase(),name:clean(row.FriendlyName),className:clean(row.Class),product:clean(row.BusDescription),manufacturer:clean(row.Manufacturer),tokens:[...tokens].sort()}
  if(!results.some(x=>JSON.stringify(x)===JSON.stringify(r)))results.push(r)
 }
 return results
}
function inspectIdentity(id){
 if(typeof id!=='string'||!SAFE_ID.test(id))return Promise.reject(Error('Invalid USB identity'))
 if(process.platform!=='win32')return Promise.resolve([])
 const [vid,pid]=id.split(':')
 // Only validated hex IDs are interpolated; the instance path stays inside PowerShell.
 const code="$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $rows=@(Get-PnpDevice -PresentOnly | Where-Object { $_.InstanceId -match '^(USB|HID)\\\\VID_"+vid+"&PID_"+pid+"(?:[&\\\\]|$)' } | Select-Object -First 48); function ReadProp($device,$key){try{(Get-PnpDeviceProperty -InstanceId $device.InstanceId -KeyName $key -ErrorAction Stop).Data}catch{}}; @($rows | ForEach-Object { $d=$_; [pscustomobject]@{FriendlyName=$d.FriendlyName; InstanceId=$d.InstanceId; Class=$d.Class; BusDescription=(ReadProp $d 'DEVPKEY_Device_BusReportedDeviceDesc'); Manufacturer=(ReadProp $d 'DEVPKEY_Device_Manufacturer'); HardwareIds=@(ReadProp $d 'DEVPKEY_Device_HardwareIds'); CompatibleIds=@(ReadProp $d 'DEVPKEY_Device_CompatibleIds')} }) | ConvertTo-Json -Compress -Depth 4"
 const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
 return new Promise((resolve,reject)=>execFile(exe,['-NoProfile','-NonInteractive','-Command',code],{windowsHide:true,timeout:25000,maxBuffer:2*1024*1024,encoding:'utf8'},(err,out)=>{if(err)return reject(Error('USB property inspection unavailable'));try{resolve(summarizeProperties(out.trim()?JSON.parse(out.replace(/^\uFEFF/,'')):[]))}catch{reject(Error('Unreadable USB inventory'))}}))
}
module.exports={identify,scan,identifyCandidates,scanIdentity,inspectIdentity,summarizeProperties}

