function validGrid(grid){return !(!Array.isArray(grid)||grid.length!==6||grid.some(row=>!Array.isArray(row)||!row.length||row.length>32||
        row.some(p=>!Array.isArray(p)||p.length!==3||p.some(x=>!Number.isInteger(x)||x<0||x>255))))}
const {Client}=require('openrgb-sdk')
const {layout,mapPixels,analyze}=require('./mapping.cjs')
const {enumerate,observeDeviceList,m55SafetyHold,describeController,sameController,inventoryAudit}=require('./controller-scan.cjs')
function capability(d){
 const m=d.modes?.[d.activeMode], modeName=m?.name||'Unknown'
 const keepLive=!!m&&!(m.flags&512)&&(/^(direct|custom)$/i.test(modeName)||(/^static$/i.test(modeName)&&(m.flags&256)!==0&&(m.flags&32)!==0))
 const directMode=!!d.modes?.some(m=>/^(direct|custom)$/i.test(m.name)&&!(m.flags&512))
 return {modeName,keepLive,directMode,type:d.type,vendor:d.vendor||""}
}
const PYRO_HZ=[5,10,15,20,25]
function pyroRate(v){return PYRO_HZ.includes(v)?v:5}
function minimumInterval(device,backend,settings){
 // Preserve conservative defaults, but permit the explicitly chosen Pyro rate.
 if(backend==='managed'&&/pyro/i.test(device.name))return 1000/pyroRate(settings?.pyroHz)-5
 const peripheral=[5,6].includes(device.type)||/pyro|keyboard|mouse|harpoon/i.test(device.name)
 return peripheral?95:0
}
// A GPU with a single lighting zone needs one colour even when the centre key is dark.
function zoneLayout(d){
 const count=d.leds.length
 if(!count)return []
 const zones=d.zones||[]
 let start=0
 const result=[]
 for(const z of zones){
  if(!Number.isSafeInteger(z.ledsCount)||z.ledsCount<0||start+z.ledsCount>count)return []
  if(!z.ledsCount)continue
  result.push({name:z.name||"Area "+(result.length+1),start,count:z.ledsCount})
  start+=z.ledsCount
 }
 return start===count?result:[]
}
function outputPixels(device,grid,cfg={},probe=-1){
 const pixels=basePixels(device,grid,cfg,probe)
 if(probe>=0||(!cfg.zones&&!Number.isInteger(cfg.zoneProbe)))return pixels
 const zones=zoneLayout(device)
 const identify=Number.isInteger(cfg.zoneProbe)&&zones[cfg.zoneProbe]
 for(const [index,z] of zones.entries()){
  const opt=cfg.zones?.[index]
  const valid=opt&&opt.name===z.name&&opt.count===z.count&&opt.start===z.start
  if(!identify&&!valid)continue
  const factor=valid&&opt.disabled?0:valid&&Number.isFinite(opt.level)?Math.min(100,Math.max(0,opt.level))/100:1
  const fixed=valid&&/^#[a-f0-9]{6}$/i.test(opt.color||'')?parseInt(opt.color.slice(1),16):null
  const master=Number.isFinite(cfg.level)?Math.min(100,Math.max(0,cfg.level))/100:1
  const custom=!identify&&valid&&fixed===null&&patterns.includes(opt.sample)&&opt.sample!==cfg.sample
  const local=custom?projectZone(z,grid,opt.sample):null
  for(let n=0;n<z.count;n++){
   const j=z.start+n
   if(identify){pixels[j]=index===cfg.zoneProbe?{red:0,green:156,blue:146}:{red:0,green:0,blue:0};continue}
   let p=fixed===null?pixels[j]:{red:(fixed>>16)*master,green:((fixed>>8)&255)*master,blue:(fixed&255)*master}
   if(local){
    const [y,x]=local[n],rgb=grid[y][x]
    p={red:Math.round(rgb[0]*master),green:Math.round(rgb[1]*master),blue:Math.round(rgb[2]*master)}
   }
   pixels[j]={red:Math.round(p.red*factor),green:Math.round(p.green*factor),blue:Math.round(p.blue*factor)}
  }
  if(!identify&&valid&&opt.reverse){const rev=pixels.slice(z.start,z.start+z.count).reverse();rev.forEach((v,n)=>pixels[z.start+n]=v)}
 }
 return pixels
}
// Geometry is independent of frame colour. Cache only the latest plan per device.
const plans=new WeakMap()
const patterns=['ring','horizontal','vertical','edge']
// Only retain a bounded set of geometry plans, never live colours or devices.
const zonePlans=new Map()
function projectZone(z,grid,sample){
 const key=sample+'|'+z.count+'|'+grid.map(row=>row.length).join(',')
 if(zonePlans.has(key))return zonePlans.get(key)
 const points=[]
   for(let j=0;j<z.count;j++){
    const t=z.count===1?.5:j/(z.count-1)
    let u=.5,v=.5
    if(z.count>1){
     if(sample==='horizontal')u=t
     if(sample==='vertical')v=t
     if(sample==='ring'){
      const a=2*Math.PI*j/z.count
      u+=.5*Math.sin(a);v-=.5*Math.cos(a)
     }
     if(sample==='edge'){
      const s=4*j/z.count
      ;[u,v]=s<1?[s,0]:s<2?[1,s-1]:s<3?[3-s,1]:[0,4-s]
     }
    }
    const y=Math.round(v*(grid.length-1)+1e-10)
    points.push([y,Math.round(u*(grid[y].length-1)+1e-10)])
   }
 if(z.count<=2048){
  if(zonePlans.size>=48)zonePlans.delete(zonePlans.keys().next().value)
  zonePlans.set(key,points)
 }
 return points
}
function project(device,grid,cfg,scale){
 const shape=grid.map(row=>row.length).join(',')
 let plan=plans.get(device)
 const key=cfg.sample+'|'+shape
 if(plan?.key!==key){
  const zones=zoneLayout(device)
  if(!zones.length)zones.push({start:0,count:device.leds.length})
  const points=[]
  for(const z of zones){
   for(const point of projectZone(z,grid,cfg.sample))points.push(point)
  }
  plan={key,points}
  plans.set(device,plan)
 }
 return plan.points.map(([y,x])=>{
  const [r,g,b]=grid[y][x]
  return {red:scale(r),green:scale(g),blue:scale(b)}
 })
}
function equalPixels(a,b){
 if(!a||a.length!==b.length)return false
 for(let i=0;i<b.length;i++){
  if(a[i].red!==b[i].red||a[i].green!==b[i].green||a[i].blue!==b[i].blue)return false
 }
 return true
}
function basePixels(device,grid,cfg={},probe=-1){
  const level=Number.isFinite(cfg.level)?Math.min(100,Math.max(0,cfg.level))/100:1
  const scale=v=>Math.round(v*level)
  if(probe>=0)return mapPixels(device,grid,cfg,probe)
  if(patterns.includes(cfg.sample))return project(device,grid,cfg,scale)
  if(cfg.sample==='vivid'||cfg.sample==='average'){
    let rgb=[0,0,0],best=-1,count=0
    grid.forEach((row,y)=>row.forEach((color,x)=>{
      count++
      if(cfg.sample==='average'){
        color.forEach((v,k)=>rgb[k]+=v)
      }else{
        const high=Math.max(...color),chroma=high-Math.min(...color)
        const distance=Math.hypot((x+.5)/row.length-.5,(y+.5)/grid.length-.5)
        const score=(high+.25*chroma)*(1-distance*.5)
        if(score>best){best=score;rgb=color}
      }
    }))
    const [red,green,blue]=rgb.map(v=>scale(cfg.sample==='average'?v/count:v))
    return device.leds.map(()=>({red,green,blue}))
  }
  return mapPixels(device,grid,cfg).map(c=>({red:scale(c.red),green:scale(c.green),blue:scale(c.blue)}))
}
function attach(win,ipc,managed){
  const last=new Map(),lastSent=new Map(),sendTimes=new Map()
  let client,devices=[],enabled=new Set(),backend="external",scanning=false,monitor=null,inventoryCheck=null,oneShot=false
  const valid=e=>!win.isDestroyed()&&e.sender===win.webContents&&e.senderFrame===win.webContents.mainFrame
  function close(){
    const old=client
    if(monitor)clearInterval(monitor);monitor=null
    client=null;inventoryCheck=null
    enabled.clear();last.clear();lastSent.clear();sendTimes.clear()
    devices=[]
    try{old?.disconnect();old?.socket?.destroy?.()}catch{/* already closed by SDK */}
  }
  win.on('closed',()=>{close();managed?.stop()})
  win.webContents.on('did-start-loading',()=>{close();managed?.stop()})
  ipc.handle('rgb:install',(e,legacy)=>{if(valid(e))require('./effect.cjs')(legacy==='split'?'split':legacy===true)})
  ipc.handle('rgb:identity-details',(e,id)=>{if(valid(e))return require('./inventory.cjs').inspectIdentity(id);throw Error('Unknown window')})
  ipc.handle('rgb:identity',e=>{if(valid(e))return require('./inventory.cjs').scanIdentity();throw Error('Unknown window')})
  ipc.handle('rgb:inventory',e=>{if(valid(e))return require('./inventory.cjs').scan();throw Error('Unknown window')})
  ipc.handle('rgb:scan',async (e,port=6742,requested="external",refresh=false)=>{
    if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Incorrect port')
    if(!valid(e)||!["external","managed"].includes(requested))throw Error('Invalid request')
    if(scanning)throw Error("Detection already underway")
    scanning=true;close()
    let timer,c
    try{
      if(requested==="managed"){
        if(!managed)throw Error("Not available managed engine")
        port=refresh&&managed.restart?await managed.restart():await managed.start()
      }else if(managed?.child||managed?.phase==="starting")throw Error("Stops the managed engine before connecting an external server.")
      if(!valid(e))throw Error("Unknown window")
      backend=requested
      c=client=new Client('LumaCircuit',port,'127.0.0.1')
      const reset=()=>{if(client===c){close();if(!win.isDestroyed())win.webContents.send('rgb:lost')}}
      for(const ev of ['disconnect','error','deviceListUpdated'])c.on(ev,reset)
      const data=await Promise.race([
        c.connect(2500).then(()=>{observeDeviceList(c);return enumerate(c)}),
        new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('Time limit exceeded')),25000)})
      ])
      if(client!==c) throw Error('Connection interrupted')
      if(requested==="managed"&&!(managed.child&&managed.phase==='running'))throw Error("Engine managed shut down")
      const report=data.map((d,i)=>{
        if(d.scanError)return describeController(d,i)
        try{
          return {...describeController(d,i),...capability(d),...((d.type===5||/keyboard|pyro|clavier/i.test(d.name))&&!m55SafetyHold(d)&&analyze?{calibration:analyze(d).report}:{}),zones:zoneLayout(d),layouts:Object.fromEntries(["auto","fr","matrix","smart"].map(m=>[m,layout(d,m)]))}
        }catch(e){data[i]={scanError:'Mapping unavailable',leds:[]};return describeController(data[i],i)}
      })
      devices=data
      // SDK list-change notifications invalidate controller indices. Count polling
      // and a bounded descriptor audit catch missed notifications and same-count
      // replacements. Wait for the read before issuing a one-time test.
      if(typeof c.getControllerCount==='function'&&typeof c.getControllerData==='function'){
        const audit=inventoryAudit(c,data)
        monitor=setInterval(async()=>{
          if(client!==c||inventoryCheck||oneShot||c.socket?.writableNeedDrain)return
          let deadline
          const check=Promise.race([audit(),new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('SDK inventory timeout')),3000)})])
          inventoryCheck=check
          try{if(!await check)reset()}catch{reset()}
          finally{clearTimeout(deadline);if(inventoryCheck===check)inventoryCheck=null}
        },5000);monitor.unref?.()
      }
      return report
    }catch(err){if(client===c)close();if(requested==="managed")managed?.stop();throw err}
    finally{clearTimeout(timer);scanning=false}
  })
  ipc.handle('rgb:once',async(e,i,grid,cfg)=>{
    if(!valid(e)||!client?.isConnected||!Number.isInteger(i)||!devices[i]?.leds.length||enabled.has(i))throw Error('Stop that device before the test.')
    if(m55SafetyHold(devices[i]))throw Error('M55 RGB writes are paused while input compatibility is investigated.')
    if(!validGrid(grid))throw Error('Improper grid')
    const c=client
    if(oneShot)throw Error('Another RGB test is underway.')
    oneShot=true
    try{
    if(inventoryCheck)await inventoryCheck
    if(c!==client||enabled.has(i))throw Error('Restart the detection.')
    let timer
    const d=await Promise.race([c.getControllerData(i),new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('OpenRGB does not respond')),4000)})]).finally(()=>clearTimeout(timer))
    if(c!==client||enabled.has(i)||!sameController(d,devices[i]))throw Error('Restart the detection.')
    if(m55SafetyHold(d))throw Error('M55 RGB writes are paused while input compatibility is investigated.')
    if(backend==="managed"){
      if(!(managed?.child&&managed?.phase==='running'))throw Error("Engine managed shut down")
      if(managed.reserved?.(d))throw Error('Lighting reserved for '+managed.reserved(d))
      if(cfg?.directOnce){if(!capability(d).directMode)throw Error("Direct mode unavailable");c.setCustomMode(i)}
      else if(!capability(d).keepLive)throw Error("Mode not compatible with a direct test. Choose the Direct test if it is available.")
    }
    c.updateLeds(i,outputPixels(d,grid,cfg))
    last.delete(i)
    return capability(d).modeName
    }finally{oneShot=false}
  })
  function retain(ids){
    for(const i of enabled)if(!ids.includes(i)){
      enabled.delete(i);last.delete(i);lastSent.delete(i);sendTimes.delete(i)
    }
  }
  // Release bookkeeping even when the last output was switched off. Do not
  // send black frames or change the device mode on deselection.
  ipc.handle('rgb:release',(e,ids)=>{
    if(!valid(e)||!Array.isArray(ids)||ids.some(i=>!Number.isInteger(i)||i<0))throw Error('Invalid RGB selection')
    retain(ids)
  })
  ipc.handle('rgb:frame',(e,ids,grid,settings=[],probe=null,preview=true,tracked=false)=>{
    const signal=ids==='signal'
    if(!valid(e)||(!signal&&!client?.isConnected))throw Error('OpenRGB disconnected')
    if((!signal&&(!Array.isArray(ids)||ids.some(i=>!Number.isInteger(i)||!devices[i]?.leds.length)))
      ||!validGrid(grid))throw Error('Invalid RGB data')
    if(signal&&(managed?.child||managed?.phase==="starting"))throw Error("SignalRGB disabled during managed control")
    if(!signal&&backend==="managed"&&!(managed?.child&&managed?.phase==='running'))throw Error("Engine managed shut down")
    if(signal)return require('./signal.cjs')(settings?.legacy===true?require('./legacy.cjs').legacyGrid(grid):grid)
    // Do not backlog USB updates behind a congested SDK socket.
    ids=ids.filter(i=>!m55SafetyHold(devices[i]))
    if(backend==='managed'&&managed?.reserved)ids=ids.filter(i=>!managed.reserved(devices[i]))
    retain(ids)
    const report=(settled)=>{
      const frames=preview===false?undefined:Object.fromEntries(ids.filter(i=>last.has(i)).map(i=>[i,last.get(i)]))
      return tracked===true?{settled,frames}:frames
    }
    if(client.socket?.writableNeedDrain||inventoryCheck||oneShot)return report(false)
    let settled=true
    for(const i of ids){
      const route=settings[i]?.route||'auto'
      if(route==='keep'){
        if(!capability(devices[i]).keepLive)throw Error('Mode reserved for one-time sending')
      }else if(route==='auto'){if(backend==='managed'&&!capability(devices[i]).directMode)throw Error('Direct animation not announced by the device');if(!enabled.has(i))client.setCustomMode(i)}
      else throw Error('One-time shipment only')
      const now=Date.now(),minInterval=minimumInterval(devices[i],backend,settings[i])
      // Skip expensive mapping for frames that cannot be sent yet.
      if(enabled.has(i)&&now-(lastSent.get(i)||0)<minInterval){settled=false;continue}
      const routed=validGrid(settings[i]?.gridOverride)?settings[i].gridOverride:grid
      const pixels=outputPixels(devices[i],routed,settings[i]||{},probe?.device===i?probe.led:-1)
      if(!enabled.has(i)||!equalPixels(last.get(i),pixels)){
        client.updateLeds(i,pixels)
        last.set(i,pixels);lastSent.set(i,now)
        if(backend==='managed'&&/pyro/i.test(devices[i].name)){
          const times=sendTimes.get(i)||[]
          while(times.length&&times[0]<=now-1000)times.shift()
          times.push(now);sendTimes.set(i,times)
        }
      }
    }
    enabled=new Set(ids)
    return report(settled)
  })
  ipc.handle('rgb:stats',e=>{
    if(!valid(e))throw Error('Unknown window')
    const now=Date.now()
    return Object.fromEntries([...sendTimes].filter(([i])=>enabled.has(i)).map(([i,times])=>[i,times.filter(t=>t>now-1000).length]))
  })
  ipc.handle('rgb:close',e=>{if(valid(e)){close();managed?.stop()}})
  win.on('closed',()=>['scan','once','release','frame','close','install','inventory','identity','identity-details','stats'].forEach(k=>ipc.removeHandler('rgb:'+k)))
}
module.exports={equalPixels,zoneLayout,attach,mapPixels,outputPixels,minimumInterval,pyroRate}
