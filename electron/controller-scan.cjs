// Retain SDK controller indices even if one descriptor cannot be parsed.
function m55SafetyHold(d){
 const identity=[d?.name,d?.description,d?.location].join(' ')
 // OpenRGB issue #1951: Corsair VID 1B1C / PID 1B70.
 return /(?:^|[^a-z0-9])m[\s_-]*55(?=$|[^a-z0-9]|rgb)/i.test(identity)||/vid[_: ]?1b1c[^\r\n]*pid[_: ]?1b70(?![a-f0-9])|\b1b1c:1b70(?![a-f0-9])/i.test(identity)
}
function observeDeviceList(client){
 // openrgb-sdk 0.6.0 discards header-only notifications when its
 // resolver queue is empty. A nonmatching sentinel keeps that handler alive.
 if(Array.isArray(client.resolver))client.resolver.push({deviceId:-1,commandId:-1,resolve(){}})
}
async function enumerate(client){
 if(typeof client.getControllerCount!=='function')return client.getAllControllerData()
 const count=await client.getControllerCount()
 if(!Number.isSafeInteger(count)||count<0||count>512)throw Error('Invalid SDK controller count')
 const devices=[]
 for(let i=0;i<count;i++){
  try{
   const d=await client.getControllerData(i)
   if(!d||!Array.isArray(d.leds)||typeof d.name!=='string')throw Error('Invalid descriptor')
   devices.push(d)
  }catch(e){
   // A parser failure must not discard other controllers or shift their IDs.
   devices.push({scanError:'Controller descriptor unreadable',leds:[]})
  }
 }
 if(await client.getControllerCount()!==count)throw Error('Controller list changed during detection')
 return devices
}
function controllerUsbId(d){
 const s=String(d.location||'')
 const m=s.match(/VID[_: ]?([A-F0-9]{4})[^\r\n]*PID[_: ]?([A-F0-9]{4})\b/i)||s.match(/\b([A-F0-9]{4}):([A-F0-9]{4})\b/i)
 return m?m.slice(1).join(':').toUpperCase():undefined
}
// Keep paths and serials in the main process. A change to the physical
// endpoint or zone topology requires explicit reselection in the renderer.
function controllerKey(d){
 const serial=String(d.serial||'').trim()
 const endpoint=serial&&!/^(?:0+|unknown|none|n\/a)$/i.test(serial)?serial:String(d.location||'').trim()
 const topology=(d.zones||[]).map(z=>[z.name,z.type,z.ledsCount,z.matrix?.keys,z.segments])
 return require('node:crypto').createHash('sha256').update(JSON.stringify([d.vendor,d.type,controllerUsbId(d),endpoint,topology])).digest('hex')
}
function describeController(d,i){
 if(d.scanError)return {name:'Controller #'+(i+1),count:0,names:[],layouts:{},zones:[],modeName:'Unknown',keepLive:false,directMode:false,scanError:d.scanError}
 return {controllerKey:controllerKey(d),name:d.name,count:d.leds.length,names:d.leds.map(l=>l.name),vendor:d.vendor||'',usbId:controllerUsbId(d),usbVendor:String(d.location||'').match(/vid[_: ]?[a-f0-9]{4}/i)?.[0]||'',safetyHold:m55SafetyHold(d),zoneInfo:(d.zones||[]).map(z=>({name:z.name, count:z.ledsCount,min:z.ledsMin,max:z.ledsMax}))}
}
function sameController(a,b){
 if(!a||!b||a.scanError||b.scanError||!Array.isArray(a.leds)||!Array.isArray(b.leds))return false
 // Exclude dynamic colours/active mode; include mapping and declared capabilities.
 const zones=d=>JSON.stringify((d.zones||[]).map(z=>[z.name,z.id,z.type,z.ledsCount,z.ledsMin,z.ledsMax,z.matrix?.keys,z.segments]))
 const modes=d=>JSON.stringify((d.modes||[]).map(m=>[m.id,m.name,m.value,m.flags]))
 return a.name===b.name&&a.vendor===b.vendor&&a.type===b.type&&a.location===b.location&&a.serial===b.serial&&
 m55SafetyHold(a)===m55SafetyHold(b)&&a.leds.length===b.leds.length&&a.leds.every((led,i)=>led.name===b.leds[i].name&&led.value===b.leds[i].value)&&zones(a)===zones(b)&&modes(a)===modes(b)
}
// A missed list notification can leave the count unchanged. Read at most one
// usable controller per check, round-robin. Never issue a hardware write.
function inventoryAudit(client,devices){
 let cursor=0
 return async()=>{
  if(await client.getControllerCount()!==devices.length)return false
  for(let n=0;n<devices.length;n++){
   const i=cursor++%devices.length
   if(devices[i].scanError)continue
   return sameController(await client.getControllerData(i),devices[i])
  }
  return true
 }
}
module.exports={enumerate,observeDeviceList,m55SafetyHold,describeController,sameController,inventoryAudit}
