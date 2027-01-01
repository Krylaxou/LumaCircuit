import {configKeyFor,selection} from './engine/startup'
import families95 from '../electron/coexist.json'
import ConflictGuide from './ConflictGuide'
import {signature,boundIndices,readBindings,saveBindings,routeChoices,type Routes,type DisplaySource} from './engine/routing'
import {record} from './Diagnostics'
import {UsbIdentify} from './UsbIdentify'
import {PassiveDevices,refreshUsbInventory} from './PassiveDevices'
import {createFrameGate} from './engine/frameGate'
import {samePreviewFrames} from './engine/previewFrames'
import {Align,type Zone,type Config,type Device,type Probe} from "./Align"
import {useMemo,useEffect,useRef,useState} from 'react'
import {Search,SlidersHorizontal,ArrowLeft,LayoutGrid,Keyboard,Mouse,Cpu,Lightbulb,Radio,ShieldCheck,Download,RefreshCw,Server,MemoryStick,Fan} from 'lucide-react'
import './bridge.css'
import type {profiles} from './engine/performance'
import type {PreviewState,Pixel} from './DevicePreview'

type Grid=number[][][]
type ZoneOption=Zone & {sample?:string,disabled?:boolean,level?:number,color?:string,reverse?:boolean}
type Output=Config & {preferredRoute?:string,zones?:Record<number,ZoneOption>,level:number,sample:string,route:string,pyroHz:number}
const rates=[5,10,15,20,25] as const
const safeRate=(v:unknown,fallback=5)=>typeof v==="number"&&rates.some(x=>x===v)?v:fallback
const isPyro=(d:Device)=>/pyro/i.test(d.name)
const isPeripheral=(d:Device)=>[5,6].includes(d.type??-1)||isPyro(d)||/keyboard|mouse|harpoon|clavier|souris/i.test(d.name)
const isGpu=(d:Device)=>d.type===2||/geforce|radeon|gpu|rtx|gtx|graphics/i.test(d.name)
const storage=(d:Device,i:number)=>"lc6-align-"+JSON.stringify([d.name,d.count,i])
type Backend="external"|"managed"
const selectionKey=(backend:Backend)=>backend==="managed"?"lc80-managed-devices":"lc70-open-devices"
const configKey=(d:Device,backend:Backend)=> (backend==="managed"?"lc80-managed-config-":"lc70-device-")+signature(d)
function kind(d:Device){
 if(d.safetyHold||/\bm[\s_-]*55\b|harpoon|gaming mouse/i.test(d.name))return 'mouse'
 if(isPyro(d)||d.type===5)return 'keyboard'
 if(d.type===6||/harpoon/i.test(d.name))return 'mouse'
 if(isGpu(d))return 'gpu'
 if(d.type===0||/motherboard|mainboard|carte m[eè]re/i.test(d.name))return 'motherboard'
 if(d.type===1||/\b(dimm|ddr[345]|memory|ram)\b/i.test(d.name))return 'ram'
 if(/\b(aio|liquid cooler|kraken|waterblock|water block|pump)\b/i.test(d.name))return 'aio'
 if(/(?:fan hub|lighting node|commander|rgb controller|l-connect|uni hub)/i.test(d.name))return 'controller'
 if(d.type===3||/\b(fans?|cooler|ventirad|ventilateur)\b/i.test(d.name))return 'fan'
 if(d.type===7||/mouse ?(pad|mat)/i.test(d.name))return 'mat'
 if(/monitor|écran|screen ?bar/i.test(d.name))return 'monitor'
 if(d.type===4||/strip|ruban|bandeau/i.test(d.name))return 'strip'
 if(/controller|lighting node|commander/i.test(d.name))return 'controller'
 if(/case lighting|chassis/i.test(d.name))return 'case'
 const more:Record<number,string>={8:'headset',9:'stand',10:'gamepad',12:'speaker',13:'virtual',14:'storage'}
 return more[d.type??-1]||(/mouse/i.test(d.name)?'mouse':'light')
}
const deviceNames:Record<string,string>={keyboard:'Keyboard',mouse:'Mouse',gpu:'Graphics card',motherboard:'Motherboard',aio:'Liquid cooling',fan:'Cooling',ram:'Memory',strip:'LED tape',monitor:'Screen',mat:'Mouse pad',light:'Lighting',headset:'Headset',stand:'Headset stand',gamepad:'Gamepad',speaker:'Speaker',virtual:'Virtual',storage:'Storage',controller:'RGB controller',case:'Case lighting'}
function defaultSample(d:Device){
 const k=kind(d)
 if(k==='gpu'||d.count<=1)return 'vivid'
 if(k==='fan'||k==='aio')return 'ring'
 if(k==='ram')return 'vertical'
 if(k==='mat'||k==='monitor')return 'edge'
 if(k==='strip'||k==='motherboard')return 'horizontal'
 return 'map'
}
function settings(d:Device,i:number,backend:Backend):Output{
 let saved,old
 try{saved=JSON.parse(localStorage.getItem(configKey(d,backend))||'null');old=JSON.parse(localStorage.getItem('lc70-device-'+signature(d))||localStorage.getItem(storage(d,i))||'null')}catch{}
 const raw=saved||old
 const base=raw&&typeof raw==='object'?raw:null
 const mode=['auto','fr','matrix','smart'].includes(base?.mode)?base.mode:(!base&&d.calibration?.recommended?'smart':'auto')
 const level=Number.isFinite(base?.level)?Math.min(100,Math.max(0,base.level)):100
 const sample=['vivid','average','map','edge','vertical','horizontal','ring'].includes(base?.sample)?base.sample:defaultSample(d)
 let route="auto"
 const preferred=saved?.preferredRoute??saved?.route??(backend==="external"?old?.route:undefined)
 if(!d.count||d.safetyHold||/\bm[\s_-]*55\b/i.test(d.name)||preferred==="once")route="once"
 else if(preferred==="keep")route=d.keepLive?"keep":"once"
 else if(isPyro(d))route=preferred==="auto"&&(backend==="external"||d.directMode)?"auto":"once"
 else if(backend==="external")route="auto"
 else if(d.directMode)route='auto'
 else if(d.keepLive)route='keep'
 else route='once'
 return {previousMode:['auto','fr','matrix'].includes(base?.previousMode)?base.previousMode:undefined,preferredRoute:preferred,zones:saved?.zones,mode,patch:base?.patch&&typeof base.patch==='object'?base.patch:{},level,sample,route,pyroHz:backend==='managed'&&isPyro(d)?safeRate(saved?.pyroHz):5}
}
function Level({value,change}:{value:number,change:(v:number)=>void}){
 return <label className="out-level">Brightness · {value} %<input type="range" min="0" max="100" value={value} onChange={e=>change(+e.target.value)}/></label>
}
function Tests({start}:{start:(s:string)=>void}){
 return <div className="out-buttons"><button className="secondary-btn" onClick={()=>start('teal')}>Test LEDs · turquoise 2 s</button>
 <button className="secondary-btn" onClick={()=>start('white')}>White 100% · 2 s</button></div>
}
function Status({msg,detail}:{msg:string,detail:string}){
 return <>{msg&&<p role="status" className={detail?'capture-error':''}>{msg}</p>}
 {detail&&<details><summary>Technical details</summary>{detail}</details>}</>
}
function useTest(){
 const [test,setTest]=useState('')
 useEffect(()=>{if(test){const t=setTimeout(()=>setTest(''),2000);return ()=>clearTimeout(t)}},[test])
 return [test,setTest] as const
}
function colorTest(name:string){return name==='white'?[255,255,255]:[0,65,58]}
function Signal({grid,sending,send,blocked,reportLevel,hz}:{hz:number,grid:Grid,sending:boolean,send:(v:boolean)=>void,blocked:boolean,reportLevel:(v:number)=>void}){
 const api=window.lumaCircuit
 const [test,setTest]=useTest()
 const [msg,say]=useState('')
 const [detail,details]=useState('')
 const [level,setLevel]=useState(100)
 const [protocol,setProtocol]=useState(()=>localStorage.getItem("lc70-signal-protocol")==="split"?"split":localStorage.getItem("lc70-signal-protocol")==="legacy"?"legacy":"precise")
 const legacy=protocol==="legacy"
 useEffect(()=>{localStorage.setItem("lc70-signal-protocol",protocol)},[protocol])
 useEffect(()=>{reportLevel(level)},[level,reportLevel])
 const latest=useRef({grid,level,test})
 latest.current={grid,level,test}
 useEffect(()=>{
   if(!sending||!api)return
   let pending=false,live=true,first=true,lastKey="",lastAt=0,retryAt=0
   const timer=setInterval(async()=>{
     if(pending||Date.now()<retryAt)return
     pending=true
     try{
       const {grid,level,test}=latest.current
       // The first triple of each row carries geometry, never colour.
       const frame=grid.map(row=>row.map((pixel,x)=>x===0?(row===grid[3]?test?colorTest(test):pixel.map(v=>Math.round(v*level/100)):test&&row===grid[1]?[pixel[0],pixel[1],0]:pixel):test?colorTest(test):pixel.map(v=>Math.round(v*level/100))))
       const key=JSON.stringify(frame),now=Date.now();if(key===lastKey&&now-lastAt<500)return
       await api.sendFrame('signal',frame,{legacy},null);lastKey=key;lastAt=now
       if(first&&live){say('Send in progress. Check the canvas in SignalRGB.');details('');first=false}
     }catch(e){if(live){first=true;retryAt=Date.now()+5000;setTest('');say('SignalRGB unavailable. New attempt in 5 seconds. Click Stop to cancel.');details(String(e))}}
     finally{pending=false}
   },1000/hz)
   return ()=>{live=false;clearInterval(timer)}
 },[sending,api,send,legacy,hz])
 return <article className="out-panel">
 <header><Keyboard size={20}/><h3>SignalRGB</h3><span>{sending?'Active shipment':'Stopped'}</span></header>
 <p>Reserve the keyboard and mouse to SignalRGB. Disable their control in OpenRGB, and the GPU in SignalRGB.</p>
 <label>SignalRGB Protocol<select disabled={sending} value={protocol} onChange={e=>{setProtocol(e.target.value);say('Apply the corresponding effect in SignalRGB.')}}><option value="legacy">Compatible 0.5.1 · LumaCircuit</option><option value="precise">Complete calibration 0.6.4 · LumaCircuit 0.6.4</option><option value="split">0.7 Split · keyboard + independent mouse</option></select></label>
 <p>{protocol==="split"?"Install and then apply LumaCircuit 0.7 Split. In the SignalRGB layout, place the keyboard in the left half and mouse on the right. Recalibration in the left half.":legacy?'Applies the old LumaCircuit effect. The digital pad and precise placement are approximate in this mode.':'Keeps the LumaCircuit 0.6.4 effect already installed. The protocol is unchanged.'}</p>
 <Level value={level} change={setLevel}/>
 <div className="out-buttons">
 <button className="secondary-btn" disabled={sending||!api} onClick={async()=>{try{await api!.installEffect(protocol==="split"?"split":legacy);details('');say('Effect installed. Restart SignalRGB.')}catch(e){say('Installation impossible. Check SignalRGB.');details(String(e))}}}>Install SignalRGB effect</button>
 <button className="primary-btn" disabled={!api||(!sending&&blocked)} onClick={()=>{details('');setTest('');say(sending?'Send it off.':'Connection...');send(!sending);localStorage.setItem('lc70-signal-wanted',String(!sending))}}>{sending?'Stop SignalRGB':'Send to SignalRGB'}</button>
 </div>
 {blocked&&!sending&&<p>Uncheck the keyboard and mouse in OpenRGB before launching SignalRGB.</p>}
 {sending&&(test?<p>Test in progress on the canvas...</p>:<Tests start={setTest}/>)}
 <Status msg={msg} detail={detail}/>
 </article>
}

export function Bridge({screenProject,calibrationGrid,resume,setResume,onSetup,previewVisible=true,visible,grid,signalGrid,keys,onPreview,performance,routes,setRoutes,screens,routedOutputs}:{screenProject?:(source:Grid)=>Grid,calibrationGrid:Grid|null,resume:boolean,setResume:(v:boolean)=>void,onSetup:(key:string,automatic:boolean)=>void,previewVisible?:boolean,visible:boolean,routes:Routes,setRoutes:(r:Routes)=>void,screens:DisplaySource[],routedOutputs:Record<string,Grid>,performance:typeof profiles[keyof typeof profiles],grid:Grid,signalGrid:Grid,keys:string[][],onPreview:(v:PreviewState)=>void}){
 const [backend,setBackend]=useState<Backend>(()=>localStorage.getItem("lc80-backend")==="managed"&&!!window.lumaCircuit?.engineStatus?"managed":"external")
 const [engine,setEngine]=useState<EngineStatus|null>(null)
 const [engineBusy,setEngineBusy]=useState(false)
 const [engineNote,setEngineNote]=useState("")
 const managed=backend==="managed"
 const engineLabel=managed?"Engine managed":"External OpenRGB"
 const [list,setList]=useState<Device[]>([])
 const [ids,select]=useState<number[]>([])
 const [busy,wait]=useState(false)
 const [port,setPort]=useState(()=>Number(localStorage.getItem("lc70-port"))||6742)
 const [frames,setFrames]=useState<Record<number,Pixel[]>>({})
 const [signalLevel,setSignalLevel]=useState(100)
 const [sending,send]=useState(false)

 const resumed=useRef(false)
 const desired=useRef<string[]>([])
 const [recovery,recover]=useState(0)
 const [retryNote,noteRetry]=useState('')
 const suspended=useRef(false)
 const reconnectAfterLoss=useRef(()=>{})
 const autoReady=useRef(false)
 const rescanning=useRef(false)
 const [remembered,countSaved]=useState(()=>selection(localStorage,selectionKey(backend)).length)
 useEffect(()=>{
   onSetup(configKeyFor(backend,list),autoReady.current)
   if(list.length)autoReady.current=false
 },[list,backend,onSetup])
 function loadSelection(b:Backend){
   desired.current=selection(localStorage,selectionKey(b));countSaved(desired.current.length)
 }
 function pauseRecovery(){
   suspended.current=true;retry.current=-1;noteRetry('');watchForClear(false)
 }
 function startRecovery(){
   suspended.current=false;resumed.current=false;retry.current=0;recover(n=>n+1)
 }
 reconnectAfterLoss.current=()=>{
   if(!suspended.current&&resume&&desired.current.length&&!rescanning.current)startRecovery()
 }
 const retry=useRef<number>(0)
 const [test,setTest]=useTest()
 const [fps,rate]=useState(()=>safeRate(Number(localStorage.getItem('lc82-output-fps')),10))
 const [sdkRates,setSdkRates]=useState<Record<number,number>>({})
 const [probe,locate]=useState<Probe>(null)
 const [config,configure]=useState<Output[]>([])
 const [msg,say]=useState('')
 const [detail,details]=useState('')
 const deviceKeys=useMemo(()=>list.map(signature),[list])
 const latest=useRef({screenProject,calibrationGrid,grid,config,test,probe,routedOutputs,list,deviceKeys})
 latest.current={screenProject,calibrationGrid,grid,config,test,probe,routedOutputs,list,deviceKeys}
 const api=window.lumaCircuit
 const [zoneIndex,zoneSelect]=useState(0)
 const [zoneProbe,markZone]=useState<number|null>(null)
 useEffect(()=>{if(zoneProbe===null)return;const t=setTimeout(()=>markZone(null),2000);return()=>clearTimeout(t)},[zoneProbe])
 const [view,setView]=useState("devices")
 const [edit,setEdit]=useState(-1)
 const [query,search]=useState('')
 const [filter,filterBy]=useState('all')
 const [category,setCategory]=useState('all')
 const categories=useMemo(()=>Array.from(new Set(list.map(kind))),[list])
 const [watch,watchForClear]=useState(false)
 const blocked=!!engine?.conflicts?.length
 const [lost,setLost]=useState(false)
 const clearFilters=()=>{search('');filterBy('all');setCategory('all')}
 const fold=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const matches=useMemo(()=>list.map((d,i)=>(category==='all'||category===kind(d))&&(filter==='all'||(filter==='on')===ids.includes(i))&&fold(d.name+' '+deviceNames[kind(d)]+' '+(d.vendor||'')).includes(fold(query))),[list,filter,ids,query,category])
 useEffect(()=>{
   if(!visible||view!=='devices'||edit<0)return
   const back=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented&&!(e.target instanceof HTMLSelectElement)){
     if(probe||zoneProbe!==null){locate(null);markZone(null)}else openView('devices')
   }}
   window.addEventListener('keydown',back)
   return()=>window.removeEventListener('keydown',back)
 },[visible,view,edit,probe,zoneProbe])
 const zoneRef=useRef({edit,zoneProbe});zoneRef.current={edit,zoneProbe:visible?zoneProbe:null}
 function openView(name:string,index=-1){zoneSelect(0);markZone(null);setView(name);setEdit(index);locate(null);window.scrollTo(0,0)}
 useEffect(()=>{if(!visible){markZone(null);zoneSelect(0);setView("devices");setEdit(-1);locate(null)}},[visible])
 const previewRef=useRef(previewVisible);previewRef.current=previewVisible
 const shared=useMemo(()=>families95.filter(f=>engine?.advisories?.some(n=>new RegExp(f.process,'i').test(n))),[engine])
 const owners=useMemo(()=>list.map((d:Device&{usbVendor?:string})=>(d.safetyHold||/\bm[\s_-]*55\b/i.test(d.name))?'M55 RGB safety hold':managed?shared.find(f=>f.devices&&new RegExp(f.devices,'i').test([d.vendor,d.name,d.usbVendor].join(' ')))?.title:undefined),[shared,list,managed])
 const previousOwners=useRef<Record<string,string|undefined>>({})
 useEffect(()=>{
   const before=previousOwners.current
   previousOwners.current=Object.fromEntries(list.map((d,i)=>[signature(d),owners[i]]))
   if(!resume||suspended.current||!Object.keys(before).length)return
   const recovered=boundIndices(list,desired.current,readBindings(localStorage,selectionKey(backend))).filter(i=>before[signature(list[i])]&&!owners[i]&&config[i]?.route!=='once'&&!(sending&&isPeripheral(list[i])))
   if(recovered.length)select(current=>Array.from(new Set([...current,...recovered])))
 },[owners,list,config,resume,sending])
 useEffect(()=>{
   if(ids.some(i=>owners[i])){select(ids.filter(i=>!owners[i]));markZone(null);locate(null)}
 },[owners,ids])
 const bindings=useMemo(()=>readBindings(localStorage,selectionKey(backend)),[backend,list,ids,remembered])
 const active=ids.length>0
 useEffect(()=>{void api?.releaseRgb?.(ids).catch(()=>{})},[api,ids])
 useEffect(()=>{if(list.length)refreshUsbInventory()},[list])
 const pyroActive=managed&&ids.some(i=>list[i]&&isPyro(list[i]))
 useEffect(()=>{localStorage.setItem('lc82-output-fps',String(fps))},[fps])
 useEffect(()=>{if(!previewVisible||!pyroActive||!api?.getRgbStats){setSdkRates({});return}let live=true;const poll=async()=>{try{const stats=await api.getRgbStats!();if(live)setSdkRates(stats)}catch{}};void poll();const t=setInterval(poll,1000);return()=>{live=false;clearInterval(t)}},[previewVisible,pyroActive,api])
 const engineRefresh=async()=>{try{const data=await api?.engineStatus?.();if(data)setEngine(prev=>JSON.stringify(prev)===JSON.stringify(data)?prev:data)}catch{}}
 useEffect(()=>{if(!api?.engineStatus)return;void engineRefresh();if(!managed&&!engineBusy&&!engine?.running)return;const t=window.setInterval(engineRefresh,previewVisible||engineBusy?1500:5000);return()=>clearInterval(t)},[api,managed,engineBusy,engine?.running,previewVisible])
 async function setupEngine(source:"download"|"import",guided=false,repair=false){
   setEngineBusy(true);setEngineNote("")
   if(guided&&!active&&!list.length&&!sending){retry.current=-1;resumed.current=true}
   try{
     const data=await api?.engineInstall?.(source,repair)
     if(!data)return
     setEngine(data)
     if(!data.installed||data.verified===false){setEngineNote("Cancelled installation or unverified engine.");return}
     if(guided&&!active&&!list.length&&!sending&&!engine?.running){
       retry.current=-1;resumed.current=true;loadSelection("managed");setLost(false);setBackend("managed");localStorage.setItem("lc80-backend","managed")
       setEngineNote("Engine installed and checked. Detection of peripherals...")
       openView("devices");await scan("managed",resume&&desired.current.length>0);setEngineNote("")
     }else setEngineNote("Engine installed. You can choose the managed mode.")
   }
   catch(e){setEngineNote(String(e));await engineRefresh()}
   finally{setEngineBusy(false)}
 }
 useEffect(()=>{
   if(!watch||!managed||!api?.engineDiagnose||active||sending||busy||engineBusy)return
   let cancelled=false,attempt=0,timer=0
   async function poll(){
     try{
       const data=await api!.engineDiagnose!()
       if(cancelled)return
       setEngine(data)
       if(!data.conflicts.length){
         watchForClear(false);setEngineNote('');openView('devices')
         await scan('managed',desired.current.length>0)
         return
       }
       if(++attempt>=20){watchForClear(false);setEngineNote('Time is up. Check the software that is still open.');return}
       timer=window.setTimeout(poll,3000)
     }catch{if(!cancelled){watchForClear(false);setEngineNote('Check not available. Start the diagnosis again.')}}
   }
   timer=window.setTimeout(poll,3000)
   return()=>{cancelled=true;clearTimeout(timer)}
 },[watch,managed,active,sending,busy,engineBusy,api])
 async function checkConflicts(){
   setEngineBusy(true);setEngineNote("")
   try{const data=await api?.engineDiagnose?.();if(data){setEngine(data);setEngineNote(data.conflicts.length||data.advisories?.length?"":"No blockage known during the last check. Checks unrecognized RGB controllers.")}}
   catch(e){setEngineNote(String(e))}
   finally{setEngineBusy(false)}
 }
 function chooseBackend(next:Backend){
   if(busy||engineBusy||active||list.length||sending||engine?.running)return
   if(next==="managed"&&(!engine?.installed||engine.verified===false))return
   pauseRecovery();resumed.current=true;loadSelection(next);setLost(false);setBackend(next);openView("devices");localStorage.setItem("lc80-backend",next);setEngineNote("");say("");details("")
 }
 async function disconnectEngine(forget:boolean){
   wait(true);pauseRecovery()
   try{if(forget){desired.current=[];remember([])}reset();await api?.disconnect();await engineRefresh()}
   catch(e){setEngineNote(String(e))}
   finally{wait(false)}
 }
 useEffect(()=>{onPreview({signal:sending,level:signalLevel,items:list.map((d,i)=>({id:"openrgb-"+i,name:d.name,count:d.count,usbId:d.usbId,kind:kind(d),status:d.safetyHold?"Protected · OpenRGB disabled":sending&&isPeripheral(d)?"SignalRGB · estimated":ids.includes(i)?(managed?"Managed engine · sent":"External OpenRGB · sent"):(managed?"Managed engine · detected":"External OpenRGB · detected"),pixels:ids.includes(i)?frames[i]||[]:[]}))})},[list,ids,sending,signalLevel,frames,onPreview,engineLabel,managed])
 function reset(){watchForClear(false);clearFilters();setLost(false);markZone(null);zoneSelect(0);setEdit(-1);setFrames({});select([]);setList([]);setTest("");locate(null);say('');details('')}
 function error(e:unknown,requested:Backend=backend){
   record("RGB "+requested+": "+String(e).slice(0,240))
   reset();setLost(desired.current.length>0)
   details(String(e))
   say(requested==="managed"?"Not available. Checks conflicts in ”Engine and Outputs”.":String(e).includes("ECONNREFUSED")?'Connection refused on 127.0.0.1:'+port+'. Starts the SDK server in OpenRGB.':
     'OpenRGB connection interrupted. Checks the SDK server and restarts detection.')
 }
 useEffect(()=>api?.onLost(()=>{reset();setLost(true);say('Disrupted connection or modified hardware.');refreshUsbInventory();reconnectAfterLoss.current()}),[api])
 useEffect(()=>{
   if(!active||!api)return
   let pending=false,live=true,first=true
   const gate=createFrameGate()
   const timer=setInterval(async()=>{
     if(pending||rescanning.current)return
     pending=true
     try{
       const {screenProject,calibrationGrid,grid,config,test,probe,routedOutputs,list,deviceKeys}=latest.current
       const zone=zoneRef.current,preview=previewRef.current
       const inputs=[screenProject,calibrationGrid,grid,config,test,probe,routedOutputs,list,zone.edit,zone.zoneProbe,preview]
       const now=window.performance.now()
       if(api.sendFrameTracked&&!gate.shouldSend(inputs,now))return
       const frame=test?grid.map(row=>row.map(()=>colorTest(test))):grid
       // Reuse a screen projection when multiple keyboards share the same source.
       // Stored device signatures are computed once per discovery, not per frame.
       const projected=new Map<Grid,Grid>()
       const output=config.map((c,i)=>{
         if(test)return {...c,zones:undefined,level:100}
         if(calibrationGrid&&list[i]&&kind(list[i])==='keyboard')return {...c,sample:'map',level:100,zones:undefined,zoneProbe:null,gridOverride:calibrationGrid}
         let source=routedOutputs[deviceKeys[i]]||routedOutputs.__primary
         if(screenProject&&kind(list[i])==='keyboard'&&c.sample==='map'){
           const input=source||grid
           if(!projected.has(input))projected.set(input,screenProject(input))
           source=projected.get(input)!
         }
         return {...c,zoneProbe:i===zone.edit?zone.zoneProbe:null,gridOverride:source}
       })
       const result=api.sendFrameTracked?await api.sendFrameTracked(ids,frame,output,probe,preview):null
       const sent=result?result.frames:await api.sendFrame(ids,frame,output,probe,preview)
       if(result)gate.complete(inputs,window.performance.now(),result.settled)
       if(live&&sent&&previewRef.current)setFrames(old=>samePreviewFrames(old,sent)?old:sent)
       if(first&&live){record('RGB output active · '+ids.length+' devices at up to '+Math.min(fps,performance.openCap)+' FPS');say('Click on a device to adjust its light.');first=false}
     }catch(e){if(live&&!rescanning.current){error(e);reconnectAfterLoss.current()}}
     finally{pending=false}
   },1000/Math.min(fps,performance.openCap))
   return ()=>{live=false;clearInterval(timer)}
 },[ids,api,active,fps,performance.openCap,engineLabel])
 function remember(next:number[]){
  const keep=next.map(i=>signature(list[i]))
  // Toggling one device must not forget a missing or temporarily reserved one.
  const unavailable=desired.current.filter(key=>!list.some((d,i)=>signature(d)===key&&
    (!bindings[key]||bindings[key]===d.controllerKey)&&!owners[i]&&config[i]?.route!=='once'))
  desired.current=Array.from(new Set([...keep,...unavailable]))
  saveBindings(localStorage,selectionKey(backend),list,desired.current,next)
  localStorage.setItem(selectionKey(backend),JSON.stringify(desired.current));countSaved(desired.current.length)
 }
 useEffect(()=>{localStorage.setItem('lc70-resume',String(resume))},[resume])
 useEffect(()=>{localStorage.setItem('lc70-port',String(port))},[port])
 useEffect(()=>{
   if(!resume||!api||resumed.current)return
   let live=true,timer=0,failures=0,late=0,checking=false
   const current=()=>live&&retry.current!==-1&&!suspended.current
   const later=(ms:number,message:string)=>{
     if(!current())return
     noteRetry(message)
     timer=window.setTimeout(connect,ms)
   }
   function start(){
     if(!current()||resumed.current)return
     resumed.current=true
     if(!managed&&localStorage.getItem('lc70-signal-wanted')==='true')send(true)
     loadSelection(backend)
     if(desired.current.length)void connect()
   }
   async function connect(){
     if(!current()||!desired.current.length)return
     try{
       if(checking&&managed&&api!.engineDiagnose){
         const data=await api!.engineDiagnose()
         if(!current())return
         setEngine(data)
         if(data.conflicts.length){
           later(10000,'Automatic recovery as soon as the competing controllers are closed.')
           return
         }
         checking=false
       }
       rescanning.current=true;wait(true);noteRetry('Restoration of appliances...')
       const result=await api!.scan(managed?16742:port,backend,managed&&late>0)
       if(!current())return
       const cfg=result.map((d,i)=>settings(d,i,backend))
       const wantSignal=!managed&&localStorage.getItem('lc70-signal-wanted')==='true'
       const match=boundIndices(result,desired.current,readBindings(localStorage,selectionKey(backend))).filter(i=>result[i].count>0&&cfg[i].route!=='once'&&!(wantSignal&&isPeripheral(result[i])))
       const incomplete=desired.current.some(key=>{
         const found=result.filter(d=>signature(d)===key)
         return !found.length||(found.length===1&&cfg[result.indexOf(found[0])].route==='once'&&cfg[result.indexOf(found[0])].preferredRoute==='keep')
       })
       if(incomplete&&late<2){
         if(match.length){
           saveBindings(localStorage,selectionKey(backend),result,desired.current,match)
           configure(cfg);setList(result);select(match)
         }
         later([1800,3500][late++],'Equipment under start-up · new detection '+late+'/2')
         return
       }
       noteRetry('');setLost(false);details('');autoReady.current=!incomplete||late>=5
       saveBindings(localStorage,selectionKey(backend),result,desired.current,match)
       configure(cfg);setList(result);select(match)
       say(match.length===desired.current.length?'Restored selection.':match.length+' sur '+desired.current.length+' Reactivated devices. Checks devices that are absent or double.')
       if(incomplete&&late<5){
         // Keep the available LEDs active while waiting for late USB devices.
         later([8000,16000,30000][late++-2],'One device is still missing. New automatic check pending.')
       }
     }catch(e){
       if(!current())return
       error(e)
       checking=managed
       const conflict=/conflit RGB|Ferme ces logiciels RGB|Close these RGB apps/i.test(String(e))
       if(conflict||++failures<8){
         const delay=conflict?5000:Math.min(15000,2000*failures)
         later(delay,'New attempt in '+delay/1000+' s. Your settings are kept.')
       }else noteRetry('')
     }finally{rescanning.current=false;if(live){wait(false);void engineRefresh()}}
   }
   timer=window.setTimeout(start,recovery?2500:1000)
   return()=>{live=false;clearTimeout(timer);wait(false)}
 },[api,resume,backend,recovery])
 useEffect(()=>{
  const adopt=(event:Event)=>{
   const devices=(event as CustomEvent<Device[]>).detail
   if(!Array.isArray(devices))return
   const selectedBackend=event.type==='luma-setup-external'?'external':'managed'
   reset();loadSelection(selectedBackend);resumed.current=true;setBackend(selectedBackend)
   localStorage.setItem('lc80-backend',selectedBackend)
   configure(devices.map((device,i)=>settings(device,i,selectedBackend)))
   setList(devices);openView('devices');void engineRefresh()
  }
  window.addEventListener('luma-setup-devices',adopt)
  window.addEventListener('luma-setup-external',adopt)
  return ()=>{window.removeEventListener('luma-setup-devices',adopt);window.removeEventListener('luma-setup-external',adopt)}
 })
 async function scan(requested:Backend=backend,reconnect=false,refresh=false){
   retry.current=-1;noteRetry('');suspended.current=false;resumed.current=true
   if((resume||refresh)&&!reconnect){loadSelection(requested);reconnect=desired.current.length>0}
   rescanning.current=true;wait(true);reset();setEngineNote('');say("Search...")
   try{
     if(!api)throw Error("Opens LumaCircuit with the Windows launcher.")
     record("Device scan: "+requested);const result=await api.scan(requested==="managed"?16742:port,requested,refresh&&requested==="managed")
     const restored=result.map((d,i)=>settings(d,i,requested))
     configure(restored)
     if(reconnect){
       const match=boundIndices(result,desired.current,readBindings(localStorage,selectionKey(requested))).filter(i=>result[i].count>0&&restored[i].route!=='once'&&!(sending&&isPeripheral(result[i])))
       saveBindings(localStorage,selectionKey(requested),result,desired.current,match)
       setList(result);select(match)
       say(match.length+' sur '+desired.current.length+' Reactivated devices. Check other devices before they are activated.')
       return
     }
     setList(result);say(result.length?"Activate the devices of your choice with the switches.":"Connected server, no device detected.")
   }catch(e){error(e,requested)}
   finally{rescanning.current=false;wait(false);void engineRefresh()}
 }
 async function once(i:number,red:boolean,directOnce=false){
   wait(true);details('')
   try{
     const frame=red?grid.map(row=>row.map(()=>[255,0,0])):grid
     const mode=await api!.once(i,frame,red?{...config[i],level:100,zones:undefined,directOnce}:{...config[i],directOnce})
     say(list[i].name+' · '+(directOnce?'Direct Mode Requested':mode)+' · Single shipment made. Checks the color on the device.')
   }catch(e){say('Test impossible. Disconnect and then restart detection.');details(String(e))}
   finally{wait(false)}
 }
 function update(i:number,patch:Partial<Output>){
   const next={...config[i],...patch,preferredRoute:patch.route??config[i].preferredRoute}
   configure(config.map((old,j)=>j===i?next:old))
   try{if(!managed)localStorage.setItem(storage(list[i],i),JSON.stringify(next));localStorage.setItem(configKey(list[i],backend),JSON.stringify(next))}catch{}
 }
 return <section className="bridge-panel panel" id="devices">
 <div className="device-tabs">
 {([["devices","My devices",LayoutGrid],["engine","Engine and outputs",Server],...(!managed?[["signal","SignalRGB",Radio] as const]:[])] as const).map(([id,title,Symbol])=><button key={id} aria-pressed={view===id} onClick={()=>openView(id)}><Symbol size={17}/>{title}</button>)}
 <span>{engineLabel} · {active?ids.length+" Ongoing":sending?"Active signalRGB":list.length?"Connected":"Pending"}</span>
 </div>
 {retryNote&&<div className="notice93" role="status"><span>{retryNote}</span><button className="secondary-btn" disabled={busy} onClick={()=>{pauseRecovery();setLost(!active);say('Resumed suspended for this session.')}}>Suspend recovery</button></div>}
 <div hidden={view!=="engine"} className="engine-layout">
 {api?.engineStatus&&<article className="out-panel engine-panel" aria-label="Engine hardware">
 <header><Server size={21}/><h3>Engine hardware</h3><span>{engine?.running?'Managed · active':managed&&blocked?'Possible conflict':engine?.installed?'Installed':'Not installed'}</span></header>
 <label>Control mode<select aria-label="Mode of physical control" value={backend} disabled={watch||busy||engineBusy||active||!!list.length||sending||!!engine?.running} onChange={e=>chooseBackend(e.target.value as Backend)}>
  <option value="external">Compatibility · SignalRGB / External OpenRGB</option>
  <option value="managed" disabled={!engine?.installed||engine.verified===false}>Autonome · engine managed by LumaCircuit</option>
 </select></label>
 <p>{managed?"LumaCircuit launches its local server during detection (127.0.0.1:16742).":"Your existing configuration is preserved. Installs the engine so you don’t have to run OpenRGB yourself."}</p>
 {!engine?.installed&&<><small>OpenRGB 1.0 portable x64 · GPL v2. Official source then Chocolatey backup if necessary, with SHA-256 footprint known. No driver or third party script installed.</small>
 <div className="out-buttons"><button className="primary-btn" disabled={!engine?.available||engineBusy||busy} onClick={()=>setupEngine("download",true)}><Download size={16}/> {active||list.length||sending?"Download engine":"Install and detect automatically"}</button><button className="secondary-btn" disabled={!engine?.available||engineBusy||busy} onClick={()=>setupEngine("import")}>Import the official IPZ</button><button className="text-button" onClick={()=>void api.engineOpenRelease?.()}>Official website</button></div></>}
 {!!engine?.installed&&engine.verified!==false&&!managed&&<button className="primary-btn" disabled={busy||engineBusy||active||!!list.length||sending||!!engine.running} onClick={()=>chooseBackend("managed")}>Use the managed engine</button>}
 {(active||!!list.length||sending)&&!managed&&!!engine?.installed&&<small>First stop sending SignalRGB and disconnect the external SDK. Then close both software in Windows.</small>}
 {engine?.installed&&engine.verified===false&&<p role="alert" className="capture-error">This archive does not match OpenRGB 1.0 x64. Reinstalls the verified engine before launching it.</p>}
 <div className="out-buttons"><button className="secondary-btn" disabled={watch||engineBusy||busy||!engine?.available} onClick={checkConflicts}><ShieldCheck size={16}/> Checking conflicts</button>
 {engineBusy&&api.engineCancel&&engine?.phase==="installing"&&<button className="secondary-btn" onClick={()=>void api.engineCancel?.().then(setEngine)}>Cancel installation</button>}
 {managed&&engine?.running&&<button className="secondary-btn" disabled={busy||watch} onClick={()=>disconnectEngine(false)}>Stop the managed engine</button>}
 </div>
 {engine?.progress&&<div className="engine-progress"><progress aria-label="Engine download" max={engine.progress.total||undefined} value={engine.progress.total?engine.progress.received:undefined}/><small>{(engine.progress.received/1048576).toFixed(1)} Mio{engine.progress.total?' / '+(engine.progress.total/1048576).toFixed(1)+' Mio':''}</small></div>}
 {!managed&&blocked&&<p>Software detected · {engine!.conflicts.join(', ')}. Avoid flying the same aircraft twice.</p>}
 {managed&&!active&&!list.length&&engine?.installed&&engine.verified!==false&&<div className="out-buttons">
 {watch?<button className="secondary-btn" onClick={()=>watchForClear(false)}>Cancel waiting</button>:blocked?<button className="primary-btn" disabled={busy||engineBusy} onClick={()=>{pauseRecovery();setEngineNote('');watchForClear(true)}}>Repeat after closure</button>:<button className="primary-btn" disabled={busy||engineBusy} onClick={()=>{openView('devices');void scan('managed',desired.current.length>0)}}>Detect my devices</button>}
 </div>}
 {watch&&<p role="status">Check every 3 seconds for one minute. LumaCircuit does not close any software.</p>}
 {shared.length>0&&<section className="conflicts93"><h3>Co-existence of applications</h3>
 {shared.map(f=><div key={f.title}><strong>{f.title} · {managed&&owners.includes(f.title)?'Reserved outputs':engine?.running&&!blocked?'Active engine and software':'Possible cohabitation'}</strong>
 <p>{f.tip}</p>{managed&&owners.includes(f.title)&&<small>Excluded from consignments of LumaCircuit · {list.filter((d,i)=>owners[i]===f.title).map(d=>d.name).join(' · ')}</small>}</div>)}
 <p>Open software and recognized brands guide this diagnosis. Checks generic LEDs and synchronizations between brands. Only one driver by lighting.</p></section>}
 {managed&&blocked&&<ConflictGuide names={engine!.conflicts}/>}
 {!blocked&&engine?.message&&<small role="status">{engine.message}</small>}{engineNote&&<small role="status">{engineNote}</small>}
 {engine?.installed&&<details><summary>Engine Details</summary><p>OpenRGB {engine.version} · {engine.source==="import"?"ZIP selected manually":engine.source==="chocolatey-verified"?"chocolatey rescue checked":"official HTTPS archive"}. SHA-256 print {engine.verified?"conforming to the reference Scoop / Chocolate":"locale"} (not a publisher signature): <code className="engine-hash">{engine.sha256}</code></p><button className="text-button" onClick={()=>void api.engineOpenRelease?.()}>OpenRGB License and Sources</button><div className="out-buttons"><button className="secondary-btn" disabled={engineBusy||busy||engine.running||active||!!list.length} onClick={()=>{if(window.confirm("Reinstalling only the OpenRGB engine? Profiles and calibrations are retained."))void setupEngine("download",false,true)}}>Reinstall the engine</button><button className="secondary-btn" disabled={engineBusy||busy||engine.running||active||!!list.length} onClick={()=>setupEngine("import",false,true)}>Repair with a ZIP</button></div></details>}
 </article>}
 <div className="boot96"><strong>Resumption of aircraft {remembered} memorized{remembered===1?'':'s'}</strong>
 <label className="choice"><input type="checkbox" checked={resume} disabled={busy} onChange={e=>{const on=e.target.checked;setResume(on);if(!on)pauseRecovery();else if(!list.length)startRecovery();else suspended.current=false}}/> Retake previously selected RGB outputs on startup</label>
 <small>Disconnecting interrupts the session without deleting the selection. Unchecks a device to remove it from the resume.</small>
 {remembered>0&&<button className="text-button" disabled={busy||engineBusy} onClick={()=>{if(window.confirm('Forget selection on startup and disconnect current outputs? Profiles and calibration will remain available.'))void disconnectEngine(true)}}>Forget the selection</button>}
 </div>
 <small>Only unambiguously stored and recognized devices are reconnected. {managed?"The managed engine starts automatically if necessary.":"External RGB software must be started."}</small>
 </div>
 <div hidden={view!=="signal"}> {!managed&&<Signal hz={performance.signalHz} grid={signalGrid} sending={sending} send={send} reportLevel={setSignalLevel} blocked={busy||engineBusy||ids.some(i=>isPeripheral(list[i]))}/>}</div>
 <div hidden={view!=="engine"}> <article className="out-panel">
 <header><Radio size={20}/><h3>{engineLabel}</h3><span>{active?ids.length+' Ongoing':list.length?'Connected':managed&&blocked?'Pending':engine?.running?'Active server':'Stopped'}</span></header>
 <p>Maximum output yield: {Math.min(fps,performance.openCap)} i/s (profile {performance.label}).</p>
 <p>{managed?"Consult the diagnostic before changing your settings. Keeps audio and cooling services. Confession each light to a single software.":"Starts the local SDK server in OpenRGB. Check only the devices you want to drive with OpenRGB."}</p>
 <div className="out-buttons">
 {!managed&&<label>Port<input type="number" min="1024" max="65535" value={port||''} disabled={busy||!!list.length} onChange={e=>setPort(+e.target.value)}/></label>}
 <label>General degree<select aria-label="General exit rate" value={fps} onChange={e=>rate(+e.target.value)}>{rates.map(f=><option key={f} value={f}>{f} images/s</option>)}</select></label>
 {!managed&&<button className="primary-btn" disabled={active||busy||engineBusy||port<1024||port>65535} onClick={()=>{openView("devices");void scan()}}>Detect via OpenRGB</button>}
 {(active||list.length>0||engine?.running)&&<button className="secondary-btn" disabled={busy} onClick={()=>disconnectEngine(false)}>Disconnect</button>}
 </div>
 {active&&!probe&&(test?<p>Test on OpenRGB devices checked...</p>:<Tests start={setTest}/>)}
 </article></div>
 <div hidden={view!=="devices"}>
 {shared.length>0&&<button className="secondary-btn" onClick={()=>openView('engine')}>Cohabitation · {shared.map(f=>f.title).join(' · ')} · See advice</button>}
 <div className="deck-head">
 {edit>=0?<button className="secondary-btn" onClick={()=>openView("devices")}><ArrowLeft size={17}/> All devices</button>:<>
 <h3>{list.length?list.length+" appareil"+(list.length>1?"s":"")+" · "+ids.length+" actif"+(ids.length>1?"s":""):"Connecting my devices"}</h3>
 {(!engine?.installed&&api?.engineStatus&&!list.length&&!sending&&!managed&&!engineBusy)?<button className="primary-btn" disabled={busy||engineBusy||!engine?.available} onClick={()=>setupEngine("download",true)}><Download size={17}/> Install and detect automatically</button>:<>
 {!blocked&&list.length>0&&<button className="secondary-btn" disabled={busy||engineBusy} onClick={()=>void scan(backend,false,true)}><RefreshCw size={16}/> Rescan devices</button>}
 {managed&&blocked?null:active?<button className="secondary-btn" onClick={()=>openView("engine")}><SlidersHorizontal size={16}/> Set Outputs</button>:<button className="primary-btn" disabled={watch||busy||engineBusy||active||(!managed&&(port<1024||port>65535))||(managed&&(!engine?.installed||engine.verified===false))} onClick={()=>void scan()}>{busy?'Search...':managed?'Start and detect':'Detect'}</button>}
 </>}</>}
 </div>
 {lost&&!watch&&!blocked&&!busy&&desired.current.length>0&&<button className="primary-btn" disabled={engineBusy} onClick={()=>void scan(backend,true)}><RefreshCw size={17}/> Reconnect my selection</button>}
 {!list.length&&!busy&&!(managed&&blocked)&&<div className="empty-deck"><Keyboard size={46}/><Mouse size={38}/><Cpu size={42}/><p>{managed?"Run the detection to find your equipment.":engine?.installed?"Choose the engine managed or start the external OpenRGB server.":"Installs the engine or uses an existing connection."}</p><button className="secondary-btn" onClick={()=>openView("engine")}>Configure the engine</button></div>}
 {engineBusy&&<p role="status">{engine?.message||"Installation in progress..."} <button className="text-button" onClick={()=>openView("engine")}>See progress</button></p>}
 {!engineBusy&&engineNote&&!list.length&&!blocked&&<p role="status">{engineNote}</p>}
 {managed&&blocked?<div className="notice93" role="status"><strong>{watch?'Waiting for closure':'Engine on pause · checks competing RGB controllers'}</strong><button className="primary-btn" onClick={()=>openView('engine')}>See solutions</button></div>:detail&&<button className="secondary-btn" onClick={()=>openView("engine")}>Check the engine</button>}
 {!(managed&&blocked)&&<Status msg={msg} detail={detail}/>}
 {edit<0&&categories.length>1&&<div className="hardware110">
   <label>Device category<select aria-label="Device category" value={category} onChange={e=>setCategory(e.target.value)}>
    <option value="all">All categories</option>{categories.map(k=><option key={k} value={k}>{deviceNames[k]}</option>)}
   </select></label>
   <span><b>{ids.length}</b> active outputs</span>
   <span><b>{owners.filter(Boolean).length}</b> reserved outputs</span>
   <span><b>{list.filter(d=>!d.count).length}</b> without accessible LEDs</span>
 </div>}
 {edit<0&&list.length>0&&<div className="finder92">
 <label><Search size={17}/><input aria-label="Find a device" type="search" placeholder="Device name, type or brand" value={query} onChange={e=>search(e.target.value)}/></label>
 {([['all','All',list.length],['on','Active',ids.length],['off','Inactive',list.length-ids.length]] as const).map(([v,n,c])=><button key={v} aria-pressed={filter===v} onClick={()=>filterBy(v)}>{n} <b>{c}</b></button>)}
 </div>}
 {edit<0&&<><PassiveDevices known={list} active={visible&&view==="devices"}/><UsbIdentify/></>}
 {list.length>0&&edit<0&&<details className="device-diagnostics"><summary>Detection details</summary><p>{list.length} SDK controllers · {list.filter(d=>d.count>0).length} with accessible LEDs · {list.filter(d=>d.scanError).length} unreadable</p><p>Missing hardware? Rescan devices. Compare with the existing OpenRGB SDK server in Compatibility mode. For unconfigured LED headers, set their LED count in OpenRGB first. Some motherboard and RAM controllers require additional Windows permissions or official drivers.</p><ul>{list.map((d,i)=><li key={i}>{d.name} · {d.count} LED · {d.modeName}{d.scanError?' · '+d.scanError:''}{owners[i]?' · '+owners[i]:''}</li>)}</ul></details>}
 {list.length>0&&edit<0&&!matches.some(Boolean)&&<p role="status">No devices match this filter. <button className="text-button" onClick={clearFilters}>View All</button></p>}
 <div className={"out-list"+(edit>=0?" editing":"")}>
 {list.map((d,i)=>{
   const cfg=config[i],checked=ids.includes(i),locked=!!owners[i]||sending&&isPeripheral(d)
   const k=kind(d),Icon=k==="gpu"?Cpu:k==="keyboard"?Keyboard:k==="mouse"?Mouse:k==="ram"?MemoryStick:(k==="fan"||k==="aio")?Fan:k==="motherboard"?Cpu:Lightbulb
   if(edit>=0?edit!==i:!matches[i])return null
   const zones=d.zones||[],z=zones[zoneIndex],stored=cfg.zones?.[zoneIndex]
   const opt:ZoneOption=stored&&stored.name===z?.name&&stored.start===z.start&&stored.count===z.count?stored:z
   const saveZone=(change:Partial<ZoneOption>)=>update(i,{zones:{...cfg.zones,[zoneIndex]:{...opt,...change}}})
   const pixels=visible&&view==="devices"&&checked?frames[i]||[]:[]
   const colors=pixels.length?Array.from({length:8},(_,j)=>{const p=pixels[Math.round(j*(pixels.length-1)/7)];return "rgb("+p.red+","+p.green+","+p.blue+")"}):[]
   return <article className={'out-panel deck-card'+(checked?' on':'')} key={i}>
    <div className="card-title"><strong>{d.name}</strong><label className="deck-switch"><input type="checkbox" aria-label={d.name+" · "+d.count+" LED"} checked={checked} disabled={busy||!d.count||locked||cfg.route==='once'} onChange={e=>{
      const next=e.target.checked?[...ids,i]:ids.filter(k=>k!==i)
      if(!next.length)void api?.sendFrame([],latest.current.grid,config,null).catch(error)
      retry.current=-1;noteRetry('');suspended.current=false;markZone(null);select(next);remember(next);setTest("");locate(null);say('');details('')
    }}/><span/></label></div>
    <div className="deck-meta">{deviceNames[k]} · {d.count} LED {zones.length>1?"· "+zones.length+" zones ":""}· {locked?"Reserved for "+(owners[i]||"SignalRGB"):d.scanError?d.scanError:!d.count?"No LEDs accessible":checked?"Assets":cfg.route==="once"?"Fixed test only":"Inactive"}</div>
    {!checked&&!locked&&bindings[deviceKeys[i]]&&bindings[deviceKeys[i]]!==d.controllerKey&&<small role="status">Hardware or zones changed. Check this device before enabling it again.</small>}
    {edit<0?<><button className={"art "+k} aria-label={"Configure "+d.name} onClick={()=>openView("devices",i)}>
    <div className="silhouette" aria-hidden="true" style={{color:colors[0]}}>
    {k==="keyboard"?Array.from({length:72},(_,j)=><i key={j} style={{background:colors[j%8]}}/>):k==="gpu"?<><Fan/><Fan/></>:k==="mouse"?<i style={{background:colors[0]}}/>:(k==='fan'||k==='aio')?<div className="fan92" style={{background:colors.length?'conic-gradient('+[...colors,colors[0]].join(',')+')':undefined}}><Fan size={52}/></div>:k==='ram'||k==='strip'?<div className={'bars92 '+(k==='ram'?'ram':'ribbon')}>{Array.from({length:8},(_,j)=><i key={j} style={{background:colors[j]}}/>)}</div>:k==='mat'||k==='monitor'?<div className={'edge92 '+k} style={{background:colors.length?'conic-gradient('+[...colors,colors[0]].join(',')+')':undefined}}><span>{k==='mat'?<Mouse size={32}/>:null}</span></div>:<Icon size={64} strokeWidth={1.4} style={{color:colors[0]}}/>}
    </div><span className="strip" style={{background:colors.length?"linear-gradient(90deg,"+colors.join(",")+")":undefined}}/>
    </button>
    <button className="deck-settings" onClick={()=>openView("devices",i)} aria-label={"Settings for "+d.name}><SlidersHorizontal size={16}/>{cfg.route==="once"?"Test and Configure":"Adjustments"}<span>{cfg.level} %</span></button></>:<>
    
    {locked?<p>This device remains under the control of {owners[i]||'SignalRGB'}. To change, release its LEDs and then restart the detection.</p>:<>
    {checked&&colors.length>0&&<div className="live92" aria-label="Output Overview"><span>Sending colors</span><i style={{background:'linear-gradient(90deg,'+colors.join(',')+')'}}/></div>}
    <p>Detection mode · {d.modeName||'Unknown'}</p>{managed&&<small>{d.count===0?"Detected · no LED exposed":d.directMode?"Direct animation announced by the engine":d.keepLive?"Animation in the current mode":"Detected · animation not announced"}. {isPyro(d)?"On the Pyro, starts at 5 i/s and gradually increases.":""}</small>}
    {cfg.preferredRoute==="keep"&&!d.keepLive&&<p role="status">The current mode no longer allows the preserved animation. Your choice remains stored for the next compatible detection.</p>}
    {d.keepLive&&!checked&&cfg.route!=='keep'&&<div className="notice93"><span>To track the effects without changing the hardware mode, choose ”Keep Mode · Animation”.</span><button className="secondary-btn" disabled={busy} onClick={()=>update(i,{route:'keep'})}>Use this mode</button></div>}
    <label>Output of {d.name}
    <select value={cfg.route} disabled={busy||checked} onChange={e=>{const route=e.target.value;if(managed&&isPyro(d)&&route==="auto"&&!window.confirm("The Pyro can sparkle in animation with OpenRGB. First try a fixed color. Activate the experimental mode?"))return;update(i,{route});say('')}}>
     <option value="once">Keep the mode · single shipment</option>
     {d.keepLive&&<option value="keep">Keep mode · animation</option>}
     {(!managed||d.directMode)&&<option value="auto">{managed&&isPyro(d)?"Direct · experimental animation":"Automatic · animation"}</option>}
    </select></label>
    {managed&&isPyro(d)&&cfg.route!=='once'&&<div className="pyro-rate">
     <label>Pyro Cadence<select aria-label="Pyro Cadence" value={cfg.pyroHz} disabled={busy} onChange={e=>{
       const next=safeRate(Number(e.target.value))
       if(next>cfg.pyroHz&&!window.confirm("A higher rate can bring back the sparkling. Gradually increase? Return to 5 i/s if necessary."))return
       update(i,{pyroHz:next});if(next>fps)rate(next)
     }}>{rates.map(f=><option key={f} value={f}>{f===5?"5 i/s · folding adjustment":f+" i/s · experimental"}</option>)}</select></label>
     <small>Actual: {Math.min(cfg.pyroHz,fps,performance.openCap)} i/s. {performance.openCap<cfg.pyroHz?"Switch to Normal or Fluid profile to lift the Potato PC ceiling.":fps<cfg.pyroHz?"Also increases the overall rate of exits.":"Use continuous animation to test fluidity."}</small>
     {checked&&api?.getRgbStats&&<small>SDK shipments on the last second: {sdkRates[i]??0} (modified tracks only, not the physical speed of the keyboard).</small>}
     <button className="secondary-btn" disabled={busy||cfg.pyroHz===5} onClick={()=>update(i,{pyroHz:5})}>Return to 5 i/s</button>
    </div>}
    <Level value={cfg.level} change={level=>update(i,{level})}/>
    {z&&<section className="zone-studio">
     <header><Lightbulb size={18}/><h3>Light zones</h3><span>{zoneIndex+1} / {zones.length}</span></header>
     <label>Zone to adjust<select aria-label="Zone to adjust" value={zoneIndex} onChange={e=>{markZone(null);zoneSelect(+e.target.value)}}>{zones.map((v,n)=><option key={n} value={n}>{v.name} · {v.count} LED</option>)}</select></label>
     <div className="zone-line">{zones.map((v,n)=><button key={n} aria-label={"Select "+v.name} aria-pressed={zoneIndex===n} style={{flexGrow:v.count}} onClick={()=>{markZone(null);zoneSelect(n)}}>{n+1}</button>)}</div>
     <div className="out-buttons"><button className="secondary-btn" disabled={!checked||!!probe||!!test} onClick={()=>markZone(zoneProbe===null?zoneIndex:null)}>{zoneProbe===null?"Identify in turquoise · 2 s":"Stop the marker"}</button>
     {zones.length>1&&<button className="secondary-btn" onClick={()=>{markZone(null);zoneSelect((zoneIndex+1)%zones.length)}}>Next area</button>}</div>
     {!checked&&<small>Enables the device to identify an area.</small>}
     <label className="choice"><input type="checkbox" checked={!opt.disabled} onChange={e=>saveZone({disabled:!e.target.checked})}/> Enable this zone</label>
     {z.count>1&&k!=='keyboard'&&<label>Zone layout<select aria-label="Zone layout" value={opt.sample||''} disabled={!!opt.color||!!opt.disabled} onChange={e=>saveZone({sample:e.target.value||undefined})}>
       <option value="">Follow device layout</option>
       <option value="ring">Ring · fan</option><option value="horizontal">Horizontal · LED ribbon</option>
       <option value="vertical">Vertical · memory</option><option value="edge">Contour · screen or carpet</option>
     </select></label>}
     <label className="out-level">Intensity of the zone · {opt.level??100} %<input aria-label="Intensity of the area" type="range" min="0" max="100" value={opt.level??100} onChange={e=>saveZone({level:+e.target.value})}/></label>
     <label className="choice"><input type="checkbox" checked={!!opt.color} onChange={e=>saveZone({color:e.target.checked?"#43d6bf":undefined})}/>Fixed color for this zone</label>
     {opt.color&&<input aria-label="Color of the area" type="color" value={opt.color} onChange={e=>saveZone({color:e.target.value})}/>}
     {z.count>1&&!["average","vivid"].includes(opt.sample||cfg.sample)&&!opt.color&&<label className="choice"><input type="checkbox" checked={!!opt.reverse} onChange={e=>saveZone({reverse:e.target.checked})}/>Reverse LED order</label>}
     <button className="text-button" onClick={()=>{markZone(null);update(i,{zones:{...cfg.zones,[zoneIndex]:z}})}}>Reset this area</button>
    </section>}
    {d.count>0&&d.zoneInfo?.some(area=>area.count===0&&!!area.max)&&<div className="notice93"><span>Unconfigured LED headers</span><ul>{d.zoneInfo.filter(area=>area.count===0&&!!area.max).map((area,j)=><li key={j}>{area.name} · {area.min??0}–{area.max} LED</li>)}</ul><small>Check the actual strip length in OpenRGB, then rescan. Do not guess the LED count.</small></div>}
    {!z&&d.count>0&&<small>Unavailable areas are cut · whole device is set.</small>}{!d.count&&d.zoneInfo?.length?<div>{d.zoneInfo.map((area,j)=><p key={j}>{area.name} · {area.count} LED {area.max?(' · '+area.min+'–'+area.max+' supported'):''}</p>)}<p>Configure LED counts in the existing OpenRGB interface, then rescan.</p></div>:null}
    <label>Screen associated with {d.name}<select aria-label={'Screen associated with '+d.name} value={routes.devices[signature(d)]||'primary'} onChange={e=>setRoutes({...routes,devices:{...routes.devices,[signature(d)]:e.target.value}})}>{routeChoices(screens).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}{routes.devices[signature(d)]&&!routeChoices(screens).some(v=>v.id===routes.devices[signature(d)])&&<option value={routes.devices[signature(d)]}>Registered screen (absent)</option>}</select></label>
    <label>Colors<select aria-label={"Colours of "+d.name} value={cfg.sample} onChange={e=>{locate(null);update(i,{sample:e.target.value})}}>
     <option value="vivid">Bright color of preview</option><option value="average">Average of colours</option><option value="map">Distribution by LED</option>
     {d.count>1&&<optgroup label="Provision by area"><option value="ring">Ring · fan</option><option value="horizontal">Horizontal · LED ribbon</option><option value="vertical">Vertical · memory</option><option value="edge">Contour · screen or carpet</option></optgroup>}
    </select></label>
    {(d.safetyHold||/\bm[\s_-]*55\b/i.test(d.name))&&<p role="alert">M55 RGB control is suspended due to an upstream right-click issue (OpenRGB #3810). Use iCUE for this mouse. If input is affected, stop RGB control, close OpenRGB and reconnect the mouse.</p>}
    {cfg.route==='once'&&!locked&&<div><p>{managed?"Starts with a single shipment, without checking the device.":"Leave the box unchecked. For the Pyro, select Static in OpenRGB."}</p>
    <div className="out-buttons">
    <button className="secondary-btn" disabled={busy||!d.count||(managed&&!d.keepLive)} onClick={()=>once(i,true)}>Fixed red · one consignment</button>
    <button className="secondary-btn" disabled={busy||!d.count||(managed&&!d.keepLive)} onClick={()=>once(i,false)}>Apply preview once</button>
    {managed&&d.directMode&&<button className="secondary-btn" disabled={busy||!d.count} onClick={()=>once(i,true,true)}>Direct tester · fixed red</button>}
    </div>
    {!d.keepLive&&<p>Animation in retained mode unavailable. {managed?"Try Direct only if it is announced.":"Relaunch detection after any change of mode."}</p>}</div>}
    {k==='keyboard'&&cfg.sample!=='map'&&<button className="secondary-btn" onClick={()=>update(i,{sample:'map'})}>Set up per-key calibration</button>}
    {k==='keyboard'&&!checked&&<small>Enable this keyboard in My devices to identify its physical LEDs.</small>}
    {checked&&cfg.sample==='map'&&k==='keyboard'&&d.names&&d.count>=20&&!test&&<Align device={d} id={i} keys={keys} cfg={cfg} probe={probe} locate={locate} save={v=>update(i,v)}/>}
    </>}</>}
   </article>
 })}
 </div>
 </div>
 </section>
}
