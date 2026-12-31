import {configKeyFor,selection} from './engine/startup'
import families95 from '../electron/coexist.json'
import ConflictGuide from './ConflictGuide'
import {signature,restoreIndices,routeChoices,type Routes,type DisplaySource} from './engine/routing'
import {Align,type Zone,type Config,type Device,type Probe} from "./Align"
import {useMemo,useEffect,useRef,useState} from 'react'
import {Search,SlidersHorizontal,ArrowLeft,LayoutGrid,Keyboard,Mouse,Cpu,Lightbulb,Radio,ShieldCheck,Download,RefreshCw,Server,MemoryStick,Fan} from 'lucide-react'
import './bridge.css'
import type {profiles} from './engine/performance'
import type {PreviewState,Pixel} from './DevicePreview'

type Grid=number[][][]
type ZoneOption=Zone & {level?:number,color?:string,reverse?:boolean}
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
 if(isPyro(d)||d.type===5)return 'keyboard'
 if(d.type===6||/harpoon/i.test(d.name))return 'mouse'
 if(isGpu(d))return 'gpu'
 if(d.type===0)return 'motherboard'
 if(d.type===1)return 'ram'
 if(d.type===3||/\b(fan|aio|cooler|ventirad|ventilateur)\b/i.test(d.name))return 'fan'
 if(d.type===7||/mouse ?(pad|mat)/i.test(d.name))return 'mat'
 if(/monitor|écran|screen ?bar/i.test(d.name))return 'monitor'
 if(d.type===4||/strip|ruban|bandeau/i.test(d.name))return 'strip'
 return /mouse/i.test(d.name)?'mouse':'light'
}
const deviceNames:Record<string,string>={keyboard:'Clavier',mouse:'Souris',gpu:'Carte graphique',motherboard:'Carte mère',fan:'Refroidissement',ram:'Mémoire',strip:'Ruban LED',monitor:'Écran',mat:'Tapis',light:'Éclairage'}
function defaultSample(d:Device){
 const k=kind(d)
 if(k==='gpu'||d.count<=1)return 'vivid'
 if(k==='fan')return 'ring'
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
 if(!d.count||preferred==="once")route="once"
 else if(preferred==="keep")route=d.keepLive?"keep":"once"
 else if(isPyro(d))route=preferred==="auto"&&(backend==="external"||d.directMode)?"auto":"once"
 else if(backend==="external")route="auto"
 else if(d.directMode)route='auto'
 else if(d.keepLive)route='keep'
 else route='once'
 return {previousMode:['auto','fr','matrix'].includes(base?.previousMode)?base.previousMode:undefined,preferredRoute:preferred,zones:saved?.zones,mode,patch:base?.patch&&typeof base.patch==='object'?base.patch:{},level,sample,route,pyroHz:backend==='managed'&&isPyro(d)?safeRate(saved?.pyroHz):5}
}
function Level({value,change}:{value:number,change:(v:number)=>void}){
 return <label className="out-level">Luminosité · {value} %<input type="range" min="0" max="100" value={value} onChange={e=>change(+e.target.value)}/></label>
}
function Tests({start}:{start:(s:string)=>void}){
 return <div className="out-buttons"><button className="secondary-btn" onClick={()=>start('teal')}>Tester les LED · turquoise 2 s</button>
 <button className="secondary-btn" onClick={()=>start('white')}>Blanc 100 % · 2 s</button></div>
}
function Status({msg,detail}:{msg:string,detail:string}){
 return <>{msg&&<p role="status" className={detail?'capture-error':''}>{msg}</p>}
 {detail&&<details><summary>Détails techniques</summary>{detail}</details>}</>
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
       if(first&&live){say('Envoi en cours. Vérifie le canevas dans SignalRGB.');details('');first=false}
     }catch(e){if(live){first=true;retryAt=Date.now()+5000;setTest('');say('SignalRGB indisponible. Nouvelle tentative dans 5 secondes. Clique sur Arrêter pour annuler.');details(String(e))}}
     finally{pending=false}
   },1000/hz)
   return ()=>{live=false;clearInterval(timer)}
 },[sending,api,send,legacy,hz])
 return <article className="out-panel">
 <header><Keyboard size={20}/><h3>SignalRGB</h3><span>{sending?'Envoi actif':'Arrêt'}</span></header>
 <p>Réserve le clavier et la souris à SignalRGB. Désactive leur contrôle dans OpenRGB, et celui du GPU dans SignalRGB.</p>
 <label>Protocole SignalRGB<select disabled={sending} value={protocol} onChange={e=>{setProtocol(e.target.value);say('Applique l’effet correspondant dans SignalRGB.')}}><option value="legacy">Compatible 0.5.1 · LumaCircuit</option><option value="precise">Calibrage complet 0.6.4 · LumaCircuit 0.6.4</option><option value="split">0.7 Split · clavier + souris indépendants</option></select></label>
 <p>{protocol==="split"?"Installe puis applique LumaCircuit 0.7 Split. Dans la disposition SignalRGB, place le clavier dans la moitié gauche et la souris à droite. Recalibre dans la moitié gauche.":legacy?'Applique l’ancien effet LumaCircuit. Le pavé numérique et le placement précis sont approximatifs dans ce mode.':'Conserve l’effet LumaCircuit 0.6.4 déjà installé. Le protocole est inchangé.'}</p>
 <Level value={level} change={setLevel}/>
 <div className="out-buttons">
 <button className="secondary-btn" disabled={sending||!api} onClick={async()=>{try{await api!.installEffect(protocol==="split"?"split":legacy);details('');say('Effet installé. Redémarre SignalRGB.')}catch(e){say('Installation impossible. Vérifie SignalRGB.');details(String(e))}}}>Installer l’effet SignalRGB</button>
 <button className="primary-btn" disabled={!api||(!sending&&blocked)} onClick={()=>{details('');setTest('');say(sending?'Envoi arrêté.':'Connexion…');send(!sending);localStorage.setItem('lc70-signal-wanted',String(!sending))}}>{sending?'Arrêter SignalRGB':'Envoyer à SignalRGB'}</button>
 </div>
 {blocked&&!sending&&<p>Décoche le clavier et la souris dans OpenRGB avant de lancer SignalRGB.</p>}
 {sending&&(test?<p>Test en cours sur le canevas…</p>:<Tests start={setTest}/>)}
 <Status msg={msg} detail={detail}/>
 </article>
}

export function Bridge({resume,setResume,onSetup,previewVisible=true,visible,grid,signalGrid,keys,onPreview,performance,routes,setRoutes,screens,routedOutputs}:{resume:boolean,setResume:(v:boolean)=>void,onSetup:(key:string,automatic:boolean)=>void,previewVisible?:boolean,visible:boolean,routes:Routes,setRoutes:(r:Routes)=>void,screens:DisplaySource[],routedOutputs:Record<string,Grid>,performance:typeof profiles[keyof typeof profiles],grid:Grid,signalGrid:Grid,keys:string[][],onPreview:(v:PreviewState)=>void}){
 const [backend,setBackend]=useState<Backend>(()=>localStorage.getItem("lc80-backend")==="managed"&&!!window.lumaCircuit?.engineStatus?"managed":"external")
 const [engine,setEngine]=useState<EngineStatus|null>(null)
 const [engineBusy,setEngineBusy]=useState(false)
 const [engineNote,setEngineNote]=useState("")
 const managed=backend==="managed"
 const engineLabel=managed?"Moteur géré":"OpenRGB externe"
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
   if(!suspended.current&&resume&&desired.current.length&&!busy&&!engineBusy)startRecovery()
 }
 const retry=useRef<number>(0)
 const [test,setTest]=useTest()
 const [fps,rate]=useState(()=>safeRate(Number(localStorage.getItem('lc82-output-fps')),10))
 const [sdkRates,setSdkRates]=useState<Record<number,number>>({})
 const [probe,locate]=useState<Probe>(null)
 const [config,configure]=useState<Output[]>([])
 const [msg,say]=useState('')
 const [detail,details]=useState('')
 const latest=useRef({grid,config,test,probe,routedOutputs,list})
 latest.current={grid,config,test,probe,routedOutputs,list}
 const api=window.lumaCircuit
 const [zoneIndex,zoneSelect]=useState(0)
 const [zoneProbe,markZone]=useState<number|null>(null)
 useEffect(()=>{if(zoneProbe===null)return;const t=setTimeout(()=>markZone(null),2000);return()=>clearTimeout(t)},[zoneProbe])
 const [view,setView]=useState("devices")
 const [edit,setEdit]=useState(-1)
 const [query,search]=useState('')
 const [filter,filterBy]=useState('all')
 const [watch,watchForClear]=useState(false)
 const blocked=!!engine?.conflicts?.length
 const [lost,setLost]=useState(false)
 const clearFilters=()=>{search('');filterBy('all')}
 const fold=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const matches=useMemo(()=>list.map((d,i)=>(filter==='all'||(filter==='on')===ids.includes(i))&&fold(d.name+' '+deviceNames[kind(d)]+' '+(d.vendor||'')).includes(fold(query))),[list,filter,ids,query])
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
 const owners=useMemo(()=>list.map((d:Device&{usbVendor?:string})=>managed?shared.find(f=>f.devices&&new RegExp(f.devices,'i').test([d.vendor,d.name,d.usbVendor].join(' ')))?.title:undefined),[shared,list,managed])
 useEffect(()=>{
   if(ids.some(i=>owners[i])){select(ids.filter(i=>!owners[i]));markZone(null);locate(null)}
 },[owners,ids])
 const active=ids.length>0
 const pyroActive=managed&&ids.some(i=>list[i]&&isPyro(list[i]))
 useEffect(()=>{localStorage.setItem('lc82-output-fps',String(fps))},[fps])
 useEffect(()=>{if(!previewVisible||!pyroActive||!api?.getRgbStats){setSdkRates({});return}let live=true;const poll=async()=>{try{const stats=await api.getRgbStats!();if(live)setSdkRates(stats)}catch{}};void poll();const t=setInterval(poll,1000);return()=>{live=false;clearInterval(t)}},[previewVisible,pyroActive,api])
 const engineRefresh=async()=>{try{const data=await api?.engineStatus?.();if(data)setEngine(prev=>JSON.stringify(prev)===JSON.stringify(data)?prev:data)}catch{}}
 useEffect(()=>{if(!api?.engineStatus)return;void engineRefresh();if(!managed&&!engineBusy&&!engine?.running)return;const t=window.setInterval(engineRefresh,1500);return()=>clearInterval(t)},[api,managed,engineBusy,engine?.running])
 async function setupEngine(source:"download"|"import",guided=false,repair=false){
   setEngineBusy(true);setEngineNote("")
   if(guided&&!active&&!list.length&&!sending){retry.current=-1;resumed.current=true}
   try{
     const data=await api?.engineInstall?.(source,repair)
     if(!data)return
     setEngine(data)
     if(!data.installed||data.verified===false){setEngineNote("Installation annulée ou moteur non vérifié.");return}
     if(guided&&!active&&!list.length&&!sending&&!engine?.running){
       retry.current=-1;resumed.current=true;loadSelection("managed");setLost(false);setBackend("managed");localStorage.setItem("lc80-backend","managed")
       setEngineNote("Moteur installé et vérifié. Détection des périphériques…")
       openView("devices");await scan("managed",resume&&desired.current.length>0);setEngineNote("")
     }else setEngineNote("Moteur installé. Tu peux choisir le mode géré.")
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
       if(++attempt>=20){watchForClear(false);setEngineNote('Délai écoulé. Vérifie les logiciels encore ouverts.');return}
       timer=window.setTimeout(poll,3000)
     }catch{if(!cancelled){watchForClear(false);setEngineNote('Vérification indisponible. Relance le diagnostic.')}}
   }
   timer=window.setTimeout(poll,3000)
   return()=>{cancelled=true;clearTimeout(timer)}
 },[watch,managed,active,sending,busy,engineBusy,api])
 async function checkConflicts(){
   setEngineBusy(true);setEngineNote("")
   try{const data=await api?.engineDiagnose?.();if(data){setEngine(data);setEngineNote(data.conflicts.length||data.advisories?.length?"":"Aucun blocage connu lors de la dernière vérification. Vérifie les contrôleurs RGB non reconnus.")}}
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
 useEffect(()=>{onPreview({signal:sending,level:signalLevel,items:list.map((d,i)=>({id:"openrgb-"+i,name:d.name,count:d.count,kind:kind(d),status:sending&&isPeripheral(d)?"SignalRGB · estimé":ids.includes(i)?engineLabel+" · envoi":engineLabel+" · détecté",pixels:ids.includes(i)?frames[i]||[]:[]}))})},[list,ids,sending,signalLevel,frames,onPreview,engineLabel])
 function reset(){watchForClear(false);clearFilters();setLost(false);markZone(null);zoneSelect(0);setEdit(-1);setFrames({});select([]);setList([]);setTest("");locate(null);say('');details('')}
 function error(e:unknown,requested:Backend=backend){
   reset();setLost(desired.current.length>0)
   details(String(e))
   say(requested==="managed"?"Moteur géré indisponible. Vérifie les conflits dans « Moteur et sorties ».":String(e).includes("ECONNREFUSED")?'Connexion refusée sur 127.0.0.1:'+port+'. Démarre le serveur SDK dans OpenRGB.':
     'Connexion OpenRGB interrompue. Vérifie le serveur SDK et relance la détection.')
 }
 useEffect(()=>api?.onLost(()=>{reset();setLost(true);say('Connexion interrompue ou matériel modifié.');reconnectAfterLoss.current()}),[api])
 useEffect(()=>{
   if(!active||!api)return
   let pending=false,live=true,first=true
   const timer=setInterval(async()=>{
     if(pending||rescanning.current)return
     pending=true
     try{
       const {grid,config,test,probe,routedOutputs,list}=latest.current
       const frame=test?grid.map(row=>row.map(()=>colorTest(test))):grid
       const sent=await api.sendFrame(ids,frame,test?config.map(c=>({...c,zones:undefined,level:100})):config.map((c,i)=>({...c,zoneProbe:i===zoneRef.current.edit?zoneRef.current.zoneProbe:null,gridOverride:routedOutputs[signature(list[i])]||routedOutputs.__primary})),probe,previewRef.current)
       if(live&&sent&&previewRef.current)setFrames(sent)
       if(first&&live){say('Clique sur un appareil pour ajuster sa lumière.');first=false}
     }catch(e){if(live&&!rescanning.current){error(e);reconnectAfterLoss.current()}}
     finally{pending=false}
   },1000/Math.min(fps,performance.openCap))
   return ()=>{live=false;clearInterval(timer)}
 },[ids,api,active,fps,performance.openCap,engineLabel])
 function remember(next:number[]){
  const keep=next.map(i=>signature(list[i]))
  // Toggling one device must not forget a missing or temporarily reserved one.
  const unavailable=desired.current.filter(key=>!list.some((d,i)=>signature(d)===key&&!owners[i]&&config[i]?.route!=='once'))
  desired.current=Array.from(new Set([...keep,...unavailable]))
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
           later(10000,'Reprise automatique dès que les contrôleurs concurrents sont fermés.')
           return
         }
         checking=false
       }
       rescanning.current=true;wait(true);noteRetry('Restauration des appareils…')
       const result=await api!.scan(managed?16742:port,backend)
       if(!current())return
       const cfg=result.map((d,i)=>settings(d,i,backend))
       const wantSignal=!managed&&localStorage.getItem('lc70-signal-wanted')==='true'
       const match=restoreIndices(result,desired.current).filter(i=>result[i].count>0&&cfg[i].route!=='once'&&!(wantSignal&&isPeripheral(result[i])))
       const incomplete=desired.current.some(key=>{
         const found=result.filter(d=>signature(d)===key)
         return !found.length||(found.length===1&&cfg[result.indexOf(found[0])].route==='once'&&cfg[result.indexOf(found[0])].preferredRoute==='keep')
       })
       if(incomplete&&late<2){
         later([1800,3500][late++],'Matériel en cours de démarrage · nouvelle détection '+late+'/2')
         return
       }
       noteRetry('');setLost(false);details('');autoReady.current=!incomplete||late>=5
       configure(cfg);setList(result);select(match)
       say(match.length===desired.current.length?'Sélection restaurée.':match.length+' sur '+desired.current.length+' appareils réactivés. Vérifie les appareils absents ou en double.')
       if(incomplete&&late<5){
         // Keep the available LEDs active while waiting for late USB devices.
         later([8000,16000,30000][late++-2],'Un appareil manque encore. Nouvelle vérification automatique en attente.')
       }
     }catch(e){
       if(!current())return
       error(e)
       checking=managed
       const conflict=/conflit RGB|Ferme ces logiciels RGB/i.test(String(e))
       if(conflict||++failures<8){
         const delay=conflict?5000:Math.min(15000,2000*failures)
         later(delay,'Nouvelle tentative dans '+delay/1000+' s. Tes réglages sont conservés.')
       }else noteRetry('')
     }finally{rescanning.current=false;if(live){wait(false);void engineRefresh()}}
   }
   timer=window.setTimeout(start,recovery?2500:1000)
   return()=>{live=false;clearTimeout(timer);wait(false)}
 },[api,resume,backend,recovery])
 async function scan(requested:Backend=backend,reconnect=false){
   retry.current=-1;noteRetry('');suspended.current=false;resumed.current=true
   if(resume&&!reconnect){loadSelection(requested);reconnect=desired.current.length>0}
   wait(true);reset();setEngineNote('');say("Recherche…")
   try{
     if(!api)throw Error("Ouvre LumaCircuit avec le lanceur Windows.")
     const result=await api.scan(requested==="managed"?16742:port,requested)
     const restored=result.map((d,i)=>settings(d,i,requested))
     configure(restored)
     if(reconnect){
       const match=restoreIndices(result,desired.current).filter(i=>result[i].count>0&&restored[i].route!=='once'&&!(sending&&isPeripheral(result[i])))
       setList(result);select(match)
       say(match.length+' sur '+desired.current.length+' appareils réactivés. Vérifie les autres appareils avant de les activer.')
       return
     }
     setList(result);say(result.length?"Active les appareils de ton choix avec les interrupteurs.":"Serveur connecté, aucun appareil détecté.")
   }catch(e){error(e,requested)}
   finally{wait(false);void engineRefresh()}
 }
 async function once(i:number,red:boolean,directOnce=false){
   wait(true);details('')
   try{
     const frame=red?grid.map(row=>row.map(()=>[255,0,0])):grid
     const mode=await api!.once(i,frame,red?{...config[i],level:100,zones:undefined,directOnce}:{...config[i],directOnce})
     say(list[i].name+' · '+(directOnce?'Mode Direct demandé':mode)+' · Envoi unique effectué. Vérifie la couleur sur l’appareil.')
   }catch(e){say('Test impossible. Déconnecte puis relance la détection.');details(String(e))}
   finally{wait(false)}
 }
 function update(i:number,patch:Partial<Output>){
   const next={...config[i],...patch,preferredRoute:patch.route??config[i].preferredRoute}
   configure(config.map((old,j)=>j===i?next:old))
   try{if(!managed)localStorage.setItem(storage(list[i],i),JSON.stringify(next));localStorage.setItem(configKey(list[i],backend),JSON.stringify(next))}catch{}
 }
 return <section className="panel bridge-panel" id="devices">
 <div className="device-tabs">
 {([["devices","Mes appareils",LayoutGrid],["engine","Moteur et sorties",Server],...(!managed?[["signal","SignalRGB",Radio] as const]:[])] as const).map(([id,title,Symbol])=><button key={id} aria-pressed={view===id} onClick={()=>openView(id)}><Symbol size={17}/>{title}</button>)}
 <span>{engineLabel} · {active?ids.length+" en cours":sending?"SignalRGB actif":list.length?"Connecté":"En attente"}</span>
 </div>
 {retryNote&&<div className="notice93" role="status"><span>{retryNote}</span><button className="secondary-btn" disabled={busy} onClick={()=>{pauseRecovery();setLost(!active);say('Reprise suspendue pour cette session.')}}>Suspendre la reprise</button></div>}
 <div hidden={view!=="engine"} className="engine-layout">
 {api?.engineStatus&&<article className="out-panel engine-panel" aria-label="Moteur matériel">
 <header><Server size={21}/><h3>Moteur matériel</h3><span>{engine?.running?'Géré · actif':managed&&blocked?'Conflit possible':engine?.installed?'Installé':'Non installé'}</span></header>
 <label>Mode de contrôle<select aria-label="Mode de contrôle matériel" value={backend} disabled={watch||busy||engineBusy||active||!!list.length||sending||!!engine?.running} onChange={e=>chooseBackend(e.target.value as Backend)}>
  <option value="external">Compatibilité · SignalRGB / OpenRGB externe</option>
  <option value="managed" disabled={!engine?.installed||engine.verified===false}>Autonome · moteur géré par LumaCircuit</option>
 </select></label>
 <p>{managed?"LumaCircuit lance son serveur local lors de la détection (127.0.0.1:16742).":"Ta configuration existante est conservée. Installe le moteur pour ne plus avoir à lancer OpenRGB toi-même."}</p>
 {!engine?.installed&&<><small>OpenRGB 1.0 portable x64 · GPL v2. Source officielle puis secours Chocolatey si nécessaire, avec empreinte SHA-256 connue. Aucun pilote ni script tiers installé.</small>
 <div className="out-buttons"><button className="primary-btn" disabled={!engine?.available||engineBusy||busy} onClick={()=>setupEngine("download",true)}><Download size={16}/> {active||list.length||sending?"Télécharger le moteur":"Installer et détecter automatiquement"}</button><button className="secondary-btn" disabled={!engine?.available||engineBusy||busy} onClick={()=>setupEngine("import")}>Importer le ZIP officiel</button><button className="text-button" onClick={()=>void api.engineOpenRelease?.()}>Site officiel</button></div></>}
 {!!engine?.installed&&engine.verified!==false&&!managed&&<button className="primary-btn" disabled={busy||engineBusy||active||!!list.length||sending||!!engine.running} onClick={()=>chooseBackend("managed")}>Utiliser le moteur géré</button>}
 {(active||!!list.length||sending)&&!managed&&!!engine?.installed&&<small>Arrête d’abord l’envoi SignalRGB et déconnecte le SDK externe. Ferme ensuite les deux logiciels dans Windows.</small>}
 {engine?.installed&&engine.verified===false&&<p role="alert" className="capture-error">Cette archive ne correspond pas à OpenRGB 1.0 x64. Réinstalle le moteur vérifié avant de le lancer.</p>}
 <div className="out-buttons"><button className="secondary-btn" disabled={watch||engineBusy||busy||!engine?.available} onClick={checkConflicts}><ShieldCheck size={16}/> Vérifier les conflits</button>
 {engineBusy&&api.engineCancel&&engine?.phase==="installing"&&<button className="secondary-btn" onClick={()=>void api.engineCancel?.().then(setEngine)}>Annuler l’installation</button>}
 {managed&&engine?.running&&<button className="secondary-btn" disabled={busy||watch} onClick={()=>disconnectEngine(false)}>Arrêter le moteur géré</button>}
 </div>
 {engine?.progress&&<div className="engine-progress"><progress aria-label="Téléchargement moteur" max={engine.progress.total||undefined} value={engine.progress.total?engine.progress.received:undefined}/><small>{(engine.progress.received/1048576).toFixed(1)} Mio{engine.progress.total?' / '+(engine.progress.total/1048576).toFixed(1)+' Mio':''}</small></div>}
 {!managed&&blocked&&<p>Logiciels détectés · {engine!.conflicts.join(', ')}. Évite de piloter le même appareil deux fois.</p>}
 {managed&&!active&&!list.length&&engine?.installed&&engine.verified!==false&&<div className="out-buttons">
 {watch?<button className="secondary-btn" onClick={()=>watchForClear(false)}>Annuler l’attente</button>:blocked?<button className="primary-btn" disabled={busy||engineBusy} onClick={()=>{pauseRecovery();setEngineNote('');watchForClear(true)}}>Reprendre après fermeture</button>:<button className="primary-btn" disabled={busy||engineBusy} onClick={()=>{openView('devices');void scan('managed',desired.current.length>0)}}>Détecter mes appareils</button>}
 </div>}
 {watch&&<p role="status">Vérification toutes les 3 secondes pendant une minute. LumaCircuit ne ferme aucun logiciel.</p>}
 {shared.length>0&&<section className="conflicts93"><h3>Cohabitation des applications</h3>
 {shared.map(f=><div key={f.title}><strong>{f.title} · {managed&&owners.includes(f.title)?'Sorties réservées':engine?.running&&!blocked?'Moteur et logiciel actifs':'Cohabitation possible'}</strong>
 <p>{f.tip}</p>{managed&&owners.includes(f.title)&&<small>Sorties exclues des envois de LumaCircuit · {list.filter((d,i)=>owners[i]===f.title).map(d=>d.name).join(' · ')}</small>}</div>)}
 <p>Les logiciels ouverts et les marques reconnues guident ce diagnostic. Vérifie les LED génériques et les synchronisations entre marques. Un seul pilote par éclairage.</p></section>}
 {managed&&blocked&&<ConflictGuide names={engine!.conflicts}/>}
 {!blocked&&engine?.message&&<small role="status">{engine.message}</small>}{engineNote&&<small role="status">{engineNote}</small>}
 {engine?.installed&&<details><summary>Détails du moteur</summary><p>OpenRGB {engine.version} · {engine.source==="import"?"ZIP sélectionné manuellement":engine.source==="chocolatey-verified"?"secours Chocolatey vérifié":"archive officielle HTTPS"}. Empreinte SHA-256 {engine.verified?"conforme à la référence Scoop / Chocolatey":"locale"} (pas une signature éditeur) : <code className="engine-hash">{engine.sha256}</code></p><button className="text-button" onClick={()=>void api.engineOpenRelease?.()}>Licence et sources OpenRGB</button><div className="out-buttons"><button className="secondary-btn" disabled={engineBusy||busy||engine.running||active||!!list.length} onClick={()=>{if(window.confirm("Réinstaller uniquement le moteur OpenRGB ? Les profils et calibrages sont conservés."))void setupEngine("download",false,true)}}>Réinstaller le moteur</button><button className="secondary-btn" disabled={engineBusy||busy||engine.running||active||!!list.length} onClick={()=>setupEngine("import",false,true)}>Réparer avec un ZIP</button></div></details>}
 </article>}
 <div className="boot96"><strong>Reprise des appareils · {remembered} mémorisé{remembered===1?'':'s'}</strong>
 <label className="choice"><input type="checkbox" checked={resume} disabled={busy} onChange={e=>{const on=e.target.checked;setResume(on);if(!on)pauseRecovery();else if(!list.length)startRecovery();else suspended.current=false}}/> Reprendre les sorties RGB précédemment sélectionnées au démarrage</label>
 <small>Déconnecter interrompt la session sans effacer la sélection. Décoche un appareil pour le retirer de la reprise.</small>
 {remembered>0&&<button className="text-button" disabled={busy||engineBusy} onClick={()=>{if(window.confirm('Oublier la sélection au démarrage et déconnecter les sorties actuelles ? Les profils et le calibrage resteront disponibles.'))void disconnectEngine(true)}}>Oublier la sélection</button>}
 </div>
 <small>Seuls les appareils mémorisés et reconnus sans ambiguïté sont reconnectés. {managed?"Le moteur géré démarre automatiquement si nécessaire.":"Les logiciels RGB externes doivent être démarrés."}</small>
 </div>
 <div hidden={view!=="signal"}> {!managed&&<Signal hz={performance.signalHz} grid={signalGrid} sending={sending} send={send} reportLevel={setSignalLevel} blocked={busy||engineBusy||ids.some(i=>isPeripheral(list[i]))}/>}</div>
 <div hidden={view!=="engine"}> <article className="out-panel">
 <header><Radio size={20}/><h3>{engineLabel}</h3><span>{active?ids.length+' en cours':list.length?'Connecté':managed&&blocked?'En attente':engine?.running?'Serveur actif':'Arrêt'}</span></header>
 <p>Cadence maximale des sorties : {Math.min(fps,performance.openCap)} i/s (profil {performance.label}).</p>
 <p>{managed?"Consulte le diagnostic avant de changer tes réglages. Conserve les services audio et de refroidissement. Confie chaque éclairage à un seul logiciel.":"Démarre le serveur SDK local dans OpenRGB. Coche uniquement les appareils que tu souhaites piloter avec OpenRGB."}</p>
 <div className="out-buttons">
 {!managed&&<label>Port<input type="number" min="1024" max="65535" value={port||''} disabled={busy||!!list.length} onChange={e=>setPort(+e.target.value)}/></label>}
 <label>Cadence générale<select aria-label="Cadence générale des sorties" value={fps} onChange={e=>rate(+e.target.value)}>{rates.map(f=><option key={f} value={f}>{f} images/s</option>)}</select></label>
 {!managed&&<button className="primary-btn" disabled={active||busy||engineBusy||port<1024||port>65535} onClick={()=>{openView("devices");void scan()}}>Détecter via OpenRGB</button>}
 {(active||list.length>0||engine?.running)&&<button className="secondary-btn" disabled={busy} onClick={()=>disconnectEngine(false)}>Déconnecter</button>}
 </div>
 {active&&!probe&&(test?<p>Test sur les appareils OpenRGB cochés…</p>:<Tests start={setTest}/>)}
 </article></div>
 <div hidden={view!=="devices"}>
 {shared.length>0&&<button className="secondary-btn" onClick={()=>openView('engine')}>Cohabitation · {shared.map(f=>f.title).join(' · ')} · Voir les conseils</button>}
 <div className="deck-head">
 {edit>=0?<button className="secondary-btn" onClick={()=>openView("devices")}><ArrowLeft size={17}/> Tous les appareils</button>:<>
 <h3>{list.length?list.length+" appareil"+(list.length>1?"s":"")+" · "+ids.length+" actif"+(ids.length>1?"s":""):"Connecter mes appareils"}</h3>
 {(!engine?.installed&&api?.engineStatus&&!list.length&&!sending&&!managed&&!engineBusy)?<button className="primary-btn" disabled={busy||engineBusy||!engine?.available} onClick={()=>setupEngine("download",true)}><Download size={17}/> Installer et détecter automatiquement</button>:<>
 {managed&&!blocked&&desired.current.length>0&&(list.length>0||(!lost&&engine?.running))&&<button className="secondary-btn" disabled={busy||engineBusy} onClick={()=>void scan('managed',true)}><RefreshCw size={16}/> Actualiser ma sélection</button>}
 {managed&&blocked?null:active?<button className="secondary-btn" onClick={()=>openView("engine")}><SlidersHorizontal size={16}/> Régler les sorties</button>:<button className="primary-btn" disabled={watch||busy||engineBusy||active||(!managed&&(port<1024||port>65535))||(managed&&(!engine?.installed||engine.verified===false))} onClick={()=>void scan()}>{busy?'Recherche…':managed?'Démarrer et détecter':'Détecter'}</button>}
 </>}</>}
 </div>
 {lost&&!watch&&!blocked&&!busy&&desired.current.length>0&&<button className="primary-btn" disabled={engineBusy} onClick={()=>void scan(backend,true)}><RefreshCw size={17}/> Reconnecter ma sélection</button>}
 {!list.length&&!busy&&!(managed&&blocked)&&<div className="empty-deck"><Keyboard size={46}/><Mouse size={38}/><Cpu size={42}/><p>{managed?"Lance la détection pour retrouver ton matériel.":engine?.installed?"Choisis le moteur géré ou démarre le serveur OpenRGB externe.":"Installe le moteur ou utilise une connexion existante."}</p><button className="secondary-btn" onClick={()=>openView("engine")}>Configurer le moteur</button></div>}
 {engineBusy&&<p role="status">{engine?.message||"Installation en cours…"} <button className="text-button" onClick={()=>openView("engine")}>Voir la progression</button></p>}
 {!engineBusy&&engineNote&&!list.length&&!blocked&&<p role="status">{engineNote}</p>}
 {managed&&blocked?<div className="notice93" role="status"><strong>{watch?'En attente de fermeture':'Moteur en pause · vérifie les contrôleurs RGB concurrents'}</strong><button className="primary-btn" onClick={()=>openView('engine')}>Voir les solutions</button></div>:detail&&<button className="secondary-btn" onClick={()=>openView("engine")}>Vérifier le moteur</button>}
 {!(managed&&blocked)&&<Status msg={msg} detail={detail}/>}
 {edit<0&&list.length>0&&<div className="finder92">
 <label><Search size={17}/><input aria-label="Rechercher un appareil" type="search" placeholder="Nom, type ou marque" value={query} onChange={e=>search(e.target.value)}/></label>
 {([['all','Tous',list.length],['on','Actifs',ids.length],['off','Inactifs',list.length-ids.length]] as const).map(([v,n,c])=><button key={v} aria-pressed={filter===v} onClick={()=>filterBy(v)}>{n} <b>{c}</b></button>)}
 </div>}
 {list.length>0&&edit<0&&!matches.some(Boolean)&&<p role="status">Aucun appareil dans cette vue. <button className="text-button" onClick={clearFilters}>Tout afficher</button></p>}
 <div className={"out-list"+(edit>=0?" editing":"")}>
 {list.map((d,i)=>{
   const cfg=config[i],checked=ids.includes(i),locked=!!owners[i]||sending&&isPeripheral(d)
   const k=kind(d),Icon=k==="gpu"?Cpu:k==="keyboard"?Keyboard:k==="mouse"?Mouse:k==="ram"?MemoryStick:k==="fan"?Fan:k==="motherboard"?Cpu:Lightbulb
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
    <div className="deck-meta">{deviceNames[k]} · {d.count} LED {zones.length>1?"· "+zones.length+" zones ":""}· {locked?"Réservé à "+(owners[i]||"SignalRGB"):!d.count?"Aucune LED accessible":checked?"Actif":cfg.route==="once"?"Test fixe uniquement":"Inactif"}</div>
    {edit<0?<><button className={"art "+k} aria-label={"Configurer "+d.name} onClick={()=>openView("devices",i)}>
    <div className="silhouette" aria-hidden="true" style={{color:colors[0]}}>
    {k==="keyboard"?Array.from({length:72},(_,j)=><i key={j} style={{background:colors[j%8]}}/>):k==="gpu"?<><Fan/><Fan/></>:k==="mouse"?<i style={{background:colors[0]}}/>:k==='fan'?<div className="fan92" style={{background:colors.length?'conic-gradient('+[...colors,colors[0]].join(',')+')':undefined}}><Fan size={52}/></div>:k==='ram'||k==='strip'?<div className={'bars92 '+(k==='ram'?'ram':'ribbon')}>{Array.from({length:8},(_,j)=><i key={j} style={{background:colors[j]}}/>)}</div>:k==='mat'||k==='monitor'?<div className={'edge92 '+k} style={{background:colors.length?'conic-gradient('+[...colors,colors[0]].join(',')+')':undefined}}><span>{k==='mat'?<Mouse size={32}/>:null}</span></div>:<Icon size={64} strokeWidth={1.4} style={{color:colors[0]}}/>}
    </div><span className="strip" style={{background:colors.length?"linear-gradient(90deg,"+colors.join(",")+")":undefined}}/>
    </button>
    <button className="deck-settings" onClick={()=>openView("devices",i)} aria-label={"Réglages de "+d.name}><SlidersHorizontal size={16}/>{cfg.route==="once"?"Tester et configurer":"Réglages"}<span>{cfg.level} %</span></button></>:<>
    
    {locked?<p>Ce périphérique reste sous le contrôle de {owners[i]||'SignalRGB'}. Pour changer, libère ses LED puis relance la détection.</p>:<>
    {checked&&colors.length>0&&<div className="live92" aria-label="Aperçu de la sortie"><span>Sortie en cours</span><i style={{background:'linear-gradient(90deg,'+colors.join(',')+')'}}/></div>}
    <p>Mode à la détection · {d.modeName||'Inconnu'}</p>{managed&&<small>{d.count===0?"Détecté · aucune LED exposée":d.directMode?"Animation Direct annoncée par le moteur":d.keepLive?"Animation dans le mode actuel":"Détecté · animation non annoncée"}. {isPyro(d)?"Sur le Pyro, commence à 5 i/s puis augmente progressivement.":""}</small>}
    {cfg.preferredRoute==="keep"&&!d.keepLive&&<p role="status">Le mode actuel ne permet plus l’animation conservée. Ton choix reste mémorisé pour la prochaine détection compatible.</p>}
    {d.keepLive&&!checked&&cfg.route!=='keep'&&<div className="notice93"><span>Pour suivre les effets sans changer le mode matériel, choisis « Conserver le mode · animation ».</span><button className="secondary-btn" disabled={busy} onClick={()=>update(i,{route:'keep'})}>Utiliser ce mode</button></div>}
    <label>Sortie de {d.name}
    <select value={cfg.route} disabled={busy||checked} onChange={e=>{const route=e.target.value;if(managed&&isPyro(d)&&route==="auto"&&!window.confirm("Le Pyro peut scintiller en animation avec OpenRGB. Essaie d’abord une couleur fixe. Activer le mode expérimental ?"))return;update(i,{route});say('')}}>
     <option value="once">Conserver le mode · envoi unique</option>
     {d.keepLive&&<option value="keep">Conserver le mode · animation</option>}
     {(!managed||d.directMode)&&<option value="auto">{managed&&isPyro(d)?"Direct · animation expérimentale":"Automatique · animation"}</option>}
    </select></label>
    {managed&&isPyro(d)&&cfg.route!=='once'&&<div className="pyro-rate">
     <label>Cadence du Pyro<select aria-label="Cadence du Pyro" value={cfg.pyroHz} disabled={busy} onChange={e=>{
       const next=safeRate(Number(e.target.value))
       if(next>cfg.pyroHz&&!window.confirm("Une cadence plus élevée peut faire revenir le scintillement. Augmenter progressivement ? Reviens à 5 i/s si nécessaire."))return
       update(i,{pyroHz:next});if(next>fps)rate(next)
     }}>{rates.map(f=><option key={f} value={f}>{f===5?"5 i/s · réglage de repli":f+" i/s · expérimental"}</option>)}</select></label>
     <small>Cap effectif : {Math.min(cfg.pyroHz,fps,performance.openCap)} i/s. {performance.openCap<cfg.pyroHz?"Passe au profil Normal ou Fluide pour lever le plafond Potato PC.":fps<cfg.pyroHz?"Augmente aussi la cadence générale des sorties.":"Utilise une animation continue pour tester la fluidité."}</small>
     {checked&&api?.getRgbStats&&<small>Envois SDK sur la dernière seconde : {sdkRates[i]??0} (trames modifiées uniquement, pas la cadence physique du clavier).</small>}
     <button className="secondary-btn" disabled={busy||cfg.pyroHz===5} onClick={()=>update(i,{pyroHz:5})}>Revenir à 5 i/s</button>
    </div>}
    <Level value={cfg.level} change={level=>update(i,{level})}/>
    {z&&<section className="zone-studio">
     <header><Lightbulb size={18}/><h3>Zones lumineuses</h3><span>{zoneIndex+1} / {zones.length}</span></header>
     <label>Zone à régler<select aria-label="Zone à régler" value={zoneIndex} onChange={e=>{markZone(null);zoneSelect(+e.target.value)}}>{zones.map((v,n)=><option key={n} value={n}>{v.name} · {v.count} LED</option>)}</select></label>
     <div className="zone-line">{zones.map((v,n)=><button key={n} aria-label={"Sélectionner "+v.name} aria-pressed={zoneIndex===n} style={{flexGrow:v.count}} onClick={()=>{markZone(null);zoneSelect(n)}}>{n+1}</button>)}</div>
     <div className="out-buttons"><button className="secondary-btn" disabled={!checked||!!probe||!!test} onClick={()=>markZone(zoneProbe===null?zoneIndex:null)}>{zoneProbe===null?"Identifier en turquoise · 2 s":"Arrêter le repère"}</button>
     {zones.length>1&&<button className="secondary-btn" onClick={()=>{markZone(null);zoneSelect((zoneIndex+1)%zones.length)}}>Zone suivante</button>}</div>
     {!checked&&<small>Active l’appareil pour identifier une zone.</small>}
     <label className="out-level">Intensité de la zone · {opt.level??100} %<input aria-label="Intensité de la zone" type="range" min="0" max="100" value={opt.level??100} onChange={e=>saveZone({level:+e.target.value})}/></label>
     <label className="choice"><input type="checkbox" checked={!!opt.color} onChange={e=>saveZone({color:e.target.checked?"#43d6bf":undefined})}/>Couleur fixe pour cette zone</label>
     {opt.color&&<input aria-label="Couleur de la zone" type="color" value={opt.color} onChange={e=>saveZone({color:e.target.value})}/>}
     {z.count>1&&!["average","vivid"].includes(cfg.sample)&&!opt.color&&<label className="choice"><input type="checkbox" checked={!!opt.reverse} onChange={e=>saveZone({reverse:e.target.checked})}/>Inverser le sens des LED</label>}
     <button className="text-button" onClick={()=>{markZone(null);update(i,{zones:{...cfg.zones,[zoneIndex]:z}})}}>Réinitialiser cette zone</button>
    </section>}
    {!z&&d.count>0&&<small>Découpage des zones indisponible · réglage de l’appareil entier.</small>}
    <label>Écran associé à {d.name}<select aria-label={'Écran associé à '+d.name} value={routes.devices[signature(d)]||'primary'} onChange={e=>setRoutes({...routes,devices:{...routes.devices,[signature(d)]:e.target.value}})}>{routeChoices(screens).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}{routes.devices[signature(d)]&&!routeChoices(screens).some(v=>v.id===routes.devices[signature(d)])&&<option value={routes.devices[signature(d)]}>Écran enregistré (absent)</option>}</select></label>
    <label>Couleurs<select aria-label={"Couleurs de "+d.name} value={cfg.sample} onChange={e=>{locate(null);update(i,{sample:e.target.value})}}>
     <option value="vivid">Couleur vive de l’aperçu</option><option value="average">Moyenne des couleurs</option><option value="map">Répartition par LED</option>
     {d.count>1&&<optgroup label="Disposition par zone"><option value="ring">Anneau · ventilateur</option><option value="horizontal">Horizontal · ruban LED</option><option value="vertical">Vertical · mémoire</option><option value="edge">Contour · écran ou tapis</option></optgroup>}
    </select></label>
    {cfg.route==='once'&&<div><p>{managed?"Commence par un seul envoi, sans cocher l’appareil.":"Laisse la case décochée. Pour le Pyro, sélectionne Static dans OpenRGB."}</p>
    <div className="out-buttons">
    <button className="secondary-btn" disabled={busy||!d.count||(managed&&!d.keepLive)} onClick={()=>once(i,true)}>Rouge fixe · un envoi</button>
    <button className="secondary-btn" disabled={busy||!d.count||(managed&&!d.keepLive)} onClick={()=>once(i,false)}>Appliquer l’aperçu une fois</button>
    {managed&&d.directMode&&<button className="secondary-btn" disabled={busy||!d.count} onClick={()=>once(i,true,true)}>Tester Direct · rouge fixe</button>}
    </div>
    {!d.keepLive&&<p>Animation en mode conservé indisponible. {managed?"Essaie Direct uniquement s’il est annoncé.":"Relance la détection après tout changement de mode."}</p>}</div>}
    {checked&&cfg.sample==='map'&&k==='keyboard'&&d.names&&d.count>=20&&!test&&<Align device={d} id={i} keys={keys} cfg={cfg} probe={probe} locate={locate} save={v=>update(i,v)}/>}
    </>}</>}
   </article>
 })}
 </div>
 </div>
 </section>
}
