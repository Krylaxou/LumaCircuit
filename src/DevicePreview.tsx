import {useEffect,useState} from 'react'
import {Mouse,Cpu,Keyboard,Fan,Lightbulb,MemoryStick,Monitor,RefreshCw} from 'lucide-react'
export type Pixel={red:number,green:number,blue:number}
export type Preview={id:string,name:string,count:number,status:string,pixels:Pixel[],kind?:string}
type Usb={id:string,name:string,kind:string}
export type PreviewState={items:Preview[],signal:boolean,level:number}
export const emptyPreview:PreviewState={items:[],signal:false,level:100}
const rgb=(p:Pixel)=>'rgb('+[p.red,p.green,p.blue].join(',')+')'
const off={red:0,green:0,blue:0}
function category(name:string,kind=''){
 if(['ram','strip','fan','monitor','motherboard','mat'].includes(kind))return kind
 if(kind==='mouse'||/mouse|harpoon|souris/i.test(name))return 'mouse'
 if(kind==='keyboard'||/keyboard|pyro|clavier/i.test(name))return 'keyboard'
 if(kind==='gpu'||/geforce|radeon|rtx|gtx|graphics|gpu/i.test(name))return 'gpu'
 if(kind==='fan'||/fan|ventil|cooler|aio/i.test(name))return 'fan'
 if(/dram|memory|\bram\b|dimm/i.test(name))return 'ram'
 if(/monitor|écran/i.test(name))return 'monitor'
 return 'light'
}
function Visual({name,pixels,kind}:{name:string,pixels:Pixel[],kind?:string}){
 const c=category(name,kind),color=rgb(pixels[0]||off),dots=pixels.length<=128?pixels:Array.from({length:128},(_,i)=>pixels[Math.round(i*(pixels.length-1)/127)])
 const Icon=c==='mouse'?Mouse:c==='gpu'||c==='motherboard'?Cpu:c==='keyboard'?Keyboard:c==='fan'?Fan:c==='ram'?MemoryStick:c==='monitor'?Monitor:Lightbulb
 return <div className={'device-visual '+c} style={{color}}><Icon size={34} strokeWidth={1.6}/>{c==='mouse'&&<i className="mouse-logo" style={{background:color,boxShadow:'0 0 12px '+color}}/>}
 {c==='fan'&&dots.length>1?<svg width="66" height="66" viewBox="0 0 64 64" aria-label="Anneau de LED">{dots.map((p,i)=>{const a=i*2*Math.PI/dots.length;return <circle key={i} cx={32+26*Math.sin(a)} cy={32-26*Math.cos(a)} r={Math.min(5,75/dots.length)} fill={rgb(p)}/>})}</svg>:<div className="device-leds">{dots.length?dots.map((p,i)=><i key={i} style={{background:rgb(p),boxShadow:'0 0 5px '+rgb(p)}}/>):<i className="empty-led"/>}</div>}</div>
}
export function DevicePreview({state,grid,mouseColor}:{state:PreviewState,grid:number[][][],mouseColor?:number[]}){
 const [usb,setUsb]=useState<Usb[]>([]),[busy,setBusy]=useState(false),[note,setNote]=useState('')
 async function scan(){
  if(!window.lumaCircuit?.inventory)return
  setBusy(true);setNote('')
  try{setUsb(await window.lumaCircuit.inventory())}catch{setNote('Inventaire USB indisponible. Les sorties OpenRGB restent visibles.')}finally{setBusy(false)}
 }
 useEffect(()=>{void scan()},[])
 const center=grid[3]?.[Math.floor((grid[3]?.length||1)/2)]||[0,0,0]
 const sample={red:Math.round(center[0]*state.level/100),green:Math.round(center[1]*state.level/100),blue:Math.round(center[2]*state.level/100)}
 const mouseSample=localStorage.getItem("lc70-signal-protocol")==="split"&&mouseColor?{red:Math.round(mouseColor[0]*state.level/100),green:Math.round(mouseColor[1]*state.level/100),blue:Math.round(mouseColor[2]*state.level/100)}:sample
 const extras=usb.filter(d=>!state.items.some(p=>p.name.toLowerCase()===d.name.toLowerCase()||(/harpoon/i.test(p.name)&&/harpoon/i.test(d.name))||(/pyro/i.test(p.name)&&/pyro/i.test(d.name))))
 return <div className="device-previews">
 <div className="panel-header"><div><h3>Aperçu des périphériques</h3><p>Trames OpenRGB envoyées · aperçu estimé pour SignalRGB</p></div><button className="secondary-btn" disabled={busy||!window.lumaCircuit?.inventory} onClick={scan} title="Actualiser les appareils USB"><RefreshCw size={15}/> {busy?'Scan…':'Actualiser USB'}</button></div>
 {note&&<p>{note}</p>}
 <div className="device-preview-grid">
 {state.items.map(d=><article key={d.id} className="device-preview-card"><strong>{d.name}</strong><small>{d.status} · {d.count} LED</small><Visual name={d.name} kind={d.kind} pixels={d.status==='SignalRGB · estimé'?[category(d.name)==='mouse'?mouseSample:sample]:d.pixels}/></article>)}
 {extras.map(d=><article key={d.id} className="device-preview-card"><strong>{d.name}</strong><small>{state.signal?'USB détecté · SignalRGB estimé':'USB détecté · non piloté'}</small><Visual name={d.name} kind={d.kind} pixels={state.signal?[d.kind==='mouse'?mouseSample:sample]:[]}/></article>)}
 </div>
 {!state.items.length&&!extras.length&&<p>Détecte les sorties OpenRGB ou actualise l’inventaire USB.</p>}
 <small>Les modèles USB connus sont identifiés sans ouvrir leur interface RGB. Un aperçu ne confirme pas la couleur réellement reçue par le matériel.</small>
 </div>
}
