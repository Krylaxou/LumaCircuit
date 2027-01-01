// Retain SDK controller indices even if one descriptor cannot be parsed.
function m55SafetyHold(d){
 const identity=[d?.name,d?.description,d?.location].join(' ')
 // OpenRGB issue #1951: Corsair VID 1B1C / PID 1B70.
 return /\bm[\s_-]*55\b/i.test(identity)||/vid[_: ]?1b1c[^\r\n]*pid[_: ]?1b70\b|\b1b1c:1b70\b/i.test(identity)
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
function describeController(d,i){
 if(d.scanError)return {name:'Controller #'+(i+1),count:0,names:[],layouts:{},zones:[],modeName:'Unknown',keepLive:false,directMode:false,scanError:d.scanError}
 return {name:d.name,count:d.leds.length,names:d.leds.map(l=>l.name),vendor:d.vendor||'',usbId:controllerUsbId(d),usbVendor:String(d.location||'').match(/vid[_: ]?[a-f0-9]{4}/i)?.[0]||'',safetyHold:m55SafetyHold(d),zoneInfo:(d.zones||[]).map(z=>({name:z.name, count:z.ledsCount,min:z.ledsMin,max:z.ledsMax}))}
}
function sameController(a,b){
 return a.name===b.name&&a.vendor===b.vendor&&a.type===b.type&&a.location===b.location&&a.serial===b.serial&&
 a.leds.length===b.leds.length&&a.leds.every((led,i)=>led.name===b.leds[i].name)
}
module.exports={enumerate,observeDeviceList,m55SafetyHold,describeController,sameController}
