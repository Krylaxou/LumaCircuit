import {useState,useRef} from 'react'
export type UsbProperties={bus:string,name:string,className:string,product:string,manufacturer:string,tokens:string[]}
export function UsbDetails({id}:{id:string}){
 const api=window.lumaCircuit?.usbDetails
 const [rows,setRows]=useState<UsbProperties[]|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(false),[copied,setCopied]=useState(false)
 async function inspect(){if(!api||busy)return;setBusy(true);setError(false);setCopied(false);try{setRows(await api(id))}catch{setError(true)}finally{setBusy(false)}}
 const report=rows?.map(r=>[r.bus,r.name,r.className,r.product,r.manufacturer,r.tokens.join(', ')].filter(Boolean).join(' | ')).join('\n')||''
 if(!api)return null
 return <div className="usb-properties"><button className="secondary-btn" disabled={busy} onClick={()=>void inspect()}>{busy?'Reading Windows device inventory...':'Read USB properties'}</button>
 {error&&<p role="alert">USB property inspection unavailable</p>}
 {rows&&<div>{rows.length?<><pre>{id+'\n'+report}</pre><button className="secondary-btn" onClick={()=>void navigator.clipboard.writeText(id+'\n'+report).then(()=>setCopied(true)).catch(()=>setCopied(false))}>{copied?'Copied':'Copy USB properties'}</button></>:<p>No matching USB properties found.</p>}</div>}
 </div>
}
export type UsbCandidate={id:string,names:string[],interfaces:number,usbParent:boolean,virtualHint:boolean,classes?:string[]}
export function UsbIdentify(){
 const api=window.lumaCircuit?.usbIdentity
 const [before,setBefore]=useState<UsbCandidate[]|null>(null),[results,setResults]=useState<UsbCandidate[]|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(false),[copied,setCopied]=useState(false)
 const inFlight=useRef(false)
 if(!api)return null
 async function scan(compare:boolean){
  if(!api||inFlight.current)return
  inFlight.current=true;setBusy(true);setError(false);setCopied(false)
  try{
   const now=await api()
   if(compare&&before){
    const map=new Map(before.map(d=>[d.id,d]))
    setResults(now.filter(d=>{const prev=map.get(d.id);return !prev||d.interfaces>prev.interfaces||(!prev.usbParent&&d.usbParent)}))
   }else{setBefore(now);setResults(null)}
  }catch{setError(true)}finally{inFlight.current=false;setBusy(false)}
 }
 async function copy(){
  if(!results)return
  try{await navigator.clipboard.writeText(results.map(d=>d.id+' | '+d.names.join(', ')+' | '+(d.usbParent?'USB parent':'HID/interface only')+' | '+d.interfaces+' interface(s)'+(d.virtualHint?' | virtual keyboard ID':'')).join('\n'));setCopied(true)}catch{setCopied(false)}
 }
 return <details className="device-diagnostics usb-identify">
  <summary>Find a missing USB device</summary>
  <p>Read-only identification. No lighting commands are sent. Unplug only the device you want to identify (keep another input device available).</p>
  <div className="out-buttons">
   <button className="secondary-btn" disabled={busy} onClick={()=>void scan(false)}>1. Scan while unplugged</button>
   <button className="primary-btn" disabled={busy||!before} onClick={()=>void scan(true)}>2. Plug in and compare</button>
  </div>
  {busy&&<p role="status">Reading Windows device inventory...</p>}
  {before&&!results&&!busy&&<p role="status">Baseline saved. Connect the device using its USB cable, then compare.</p>}
  {error&&<p role="alert">Windows USB Inventory unavailable</p>}
  {results&&<div aria-live="polite">
    {!results.length?<p>No new USB identity found. Check cable mode and retry with only one device changed.</p>:<>
    <p>New or changed USB identities (not proof of RGB support):</p>
    <ul>{results.map(d=><li key={d.id}><strong>{d.id}</strong> · {d.names.join(', ')} · {d.interfaces} · {d.usbParent?'Physical USB parent present':'HID or interface only'}{d.virtualHint&&<p>Known virtual Logitech keyboard ID. Check the physical USB parent before choosing a driver.</p>}{d.id==="05AC:0250"&&<p>Shared USB identity. Confirm the controller before choosing a driver.</p>}<UsbDetails id={d.id}/></li>)}</ul>
    <button className="secondary-btn" onClick={()=>void copy()}>{copied?'Copied':'Copy identification'}</button>
    </>}
  </div>}
  <small>USB IDs may be shared or virtual. RGB control requires a verified compatible driver. No serial numbers are included in this report.</small>
 </details>
}
