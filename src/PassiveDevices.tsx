import {useEffect,useState} from 'react'
import {Keyboard,Mouse,Lightbulb,RefreshCw} from 'lucide-react'
import {UsbDetails} from './UsbIdentify'
export type UsbDevice={id:string,name:string,kind:string,usbParent?:boolean,sharedId?:boolean,protected?:boolean}
type Known={name:string,usbId?:string}
export function unmatchedUsb(usb:UsbDevice[],known:Known[]){
 return usb.filter(d=>!known.some(p=>p.usbId?.toUpperCase()===d.id||[/harpoon.*pro/i,/roccat.*pyro/i,/\bm55\b/i].some(r=>r.test(p.name)&&r.test(d.name))))
}
export function isProtected(d:UsbDevice){return !!d.protected||d.id==='1B1C:1B70'}
export function canEstimate(d:UsbDevice){return ['1E7D:314C','1B1C:1B75'].includes(d.id)&&!isProtected(d)}
let last:UsbDevice[]|null=null,lastAt=0,pending:Promise<UsbDevice[]>|null=null
const listeners=new Set<(v:UsbDevice[])=>void>()
function read(force=false){
 if(pending)return pending
 if(!force&&last&&Date.now()-lastAt<3000)return Promise.resolve(last)
 const api=window.lumaCircuit?.inventory
 if(!api)return Promise.resolve([])
 pending=api().then(v=>{last=v;lastAt=Date.now();listeners.forEach(fn=>fn(v));return v}).finally(()=>{pending=null})
 return pending
}
// Only refresh on SDK discovery/loss; coalesce rapid notifications and share
// one Windows read between the inventory panel and preview.
let refreshTimer:number|undefined
export function refreshUsbInventory(){
 if(refreshTimer!==undefined)window.clearTimeout(refreshTimer)
 refreshTimer=window.setTimeout(()=>{refreshTimer=undefined;if(listeners.size)void read(true).catch(()=>{})},350)
}
export function useUsbInventory(active=true){
 const [usb,setUsb]=useState<UsbDevice[]>(last||[]),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 async function scan(force=true){setBusy(true);setError(false);try{setUsb(await read(force))}catch{setError(true)}finally{setBusy(false)}}
 useEffect(()=>{if(!active)return;listeners.add(setUsb);let alive=true;setBusy(true);read().then(v=>{if(alive)setUsb(v)}).catch(()=>{if(alive)setError(true)}).finally(()=>{if(alive)setBusy(false)});return()=>{alive=false;listeners.delete(setUsb)}},[active])
 return {usb,busy,error,scan}
}
export function PassiveDevices({known,active}:{known:Known[],active:boolean}){
 const {usb,busy,error,scan}=useUsbInventory(active)
 const extras=unmatchedUsb(usb,known)
 if(!window.lumaCircuit?.inventory)return null
 return <details className="device-diagnostics passive-devices" open={extras.some(d=>d.sharedId||isProtected(d))||undefined}>
  <summary>USB devices without active SDK output · {extras.length}</summary>
  <div className="out-buttons"><button className="secondary-btn" disabled={busy} onClick={()=>void scan()}><RefreshCw size={15}/> {busy?'Scan...':'Update USB'}</button></div>
  {error&&<p role="alert">Windows USB Inventory unavailable</p>}
  {!extras.length&&!busy&&<p>No additional USB devices found.</p>}
  <p>Windows detection is not RGB compatibility. Input devices remain untouched.</p>
  <div className="passive-grid">{extras.map(d=>{const Icon=d.kind==='keyboard'?Keyboard:d.kind==='mouse'?Mouse:Lightbulb;return <article className="passive-card" key={d.id}><div className="passive-title"><Icon size={28}/><div><strong>{d.name}</strong><small>{d.id} · {d.usbParent?'Physical USB parent present':'HID or interface only'}</small></div></div><strong>{isProtected(d)?'Protected · OpenRGB disabled':'RGB control not verified'}</strong>
  {isProtected(d)?<p>OpenRGB detection is blocked to protect mouse input. Use iCUE for its lighting, or test SignalRGB separately with the managed engine stopped.</p>:d.sharedId?<p>This ID was reported for the TECURS KB510 but is shared by other keyboards. No driver is selected from this ID alone. Try Fn + PgUp for onboard lighting.</p>:<p>No verified RGB output is available. USB input can work independently of lighting.</p>}
  <UsbDetails id={d.id}/></article>})}</div>
 </details>
}
