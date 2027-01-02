import {memo,useEffect,useRef,useState} from 'react'
import {ArrowDownToLine,RefreshCw,X,ShieldCheck} from 'lucide-react'
const pref='lc97-notify',last='lc97-check-at'
type Result={status:'current'|'available'|'unpublished',version?:string,size?:number}
export const Updates=memo(function Updates(){
 const api=window.lumaCircuit
 const modal=useRef<HTMLDialogElement>(null)
 const [auto,setAuto]=useState(()=>localStorage.getItem(pref)==='yes')
 const [result,report]=useState<Result>()
 const [error,warn]=useState('')
 const [progress,advance]=useState(0)
 const [phase,setPhase]=useState<'idle'|'checking'|'downloading'|'ready'>('idle')
 const busy=phase==='checking'||phase==='downloading'
 async function check(){
  if(!api?.checkUpdates||busy)return
  setPhase('checking');warn('');report(undefined)
  try{
   const data=await api.checkUpdates()
   report(data);localStorage.setItem(last,String(Date.now()))
   if(data.status==='available')localStorage.removeItem(last)
  }catch{warn('Check your connection and try again later.')}
  finally{setPhase('idle')}
 }
 useEffect(()=>api?.onUpdateProgress?.(advance),[api])
 useEffect(()=>{
  if(!auto||!api?.checkUpdates||busy||phase==='ready'||result?.status==='available')return
  const when=Number(localStorage.getItem(last))||0
  const remaining=Math.max(20000,Math.min(86400000,when+86400000-Date.now()))
  const timer=setTimeout(()=>{localStorage.setItem(last,String(Date.now()));void check()},remaining)
  return()=>clearTimeout(timer)
 },[auto,phase,api,result])
 async function download(){
  if(!result?.version||!api?.downloadUpdate||busy)return
  setPhase('downloading');advance(0);warn('')
  try{await api.downloadUpdate(result.version);setPhase('ready')}
  catch{warn('Disrupted download or non-compliant file. Checks the version again.');setPhase('idle')}
 }
 return <>
 <button className="nav-item" onClick={()=>modal.current?.showModal()}><ArrowDownToLine size={19}/>Updates{result?.status==='available'&&<b className="update-dot" aria-label="New version">●</b>}</button>
 <dialog className="update97" ref={modal} aria-labelledby="update-title">
  <div className="update-head"><h2 id="update-title">Updates</h2><button className="icon-btn" onClick={()=>modal.current?.close()} aria-label="Close Updates"><X size={20}/></button></div>
  <div className="update-id"><img src="./lumacircuit.png" width="50" height="50" alt=""/><div><strong>LumaCircuit {api?.appVersion||'0.12.0'}</strong><small>Windows 64 bits · stable versions</small></div></div>
  <div role="status" className="update-result">
   {phase==='checking'?'Search in progress...':phase==='downloading'?<>Downloading · {progress} %<progress max="100" value={progress}/></>:phase==='ready'?<><strong>Checked and ready file</strong><p>Leaves LumaCircuit from its icon near the clock, then opens the selected installer in Downloads. Your profiles and calibration remain on the PC.</p></>:error||(
     result?.status==='current'?'You have the latest stable version or a newer version.':
     result?.status==='unpublished'?'No public version available at the moment. You can continue to use this version.':
     result?.status==='available'?<><strong>Version {result.version} available</strong><p>Installer ({Math.ceil((result.size||0)/1e6)} Mo) will be saved in Downloads.</p></>:
     'Find the latest version published on GitHub. You choose when to download it.')}
  </div>
  <div className="out-buttons">
  {phase==='ready'?<button className="primary-btn" onClick={()=>void api?.showUpdate?.()}>Show File</button>:<>
   <button className={result?.status==='available'?'secondary-btn':'primary-btn'} disabled={busy||!api?.checkUpdates} onClick={check}><RefreshCw size={17}/> Check now</button>
   {result?.status==='available'&&!error&&<button className="primary-btn" disabled={busy} onClick={download}>Download Update</button>}
  </>}
  </div>
  <label><input type="checkbox" checked={auto} onChange={e=>{setAuto(e.target.checked);localStorage.setItem(pref,e.target.checked?'yes':'no')}}/> Automatically check every day</label>
  <small>The check contacts GitHub without sending your profiles or the list of devices. No automatic download.</small>
  <small className="update-security"><ShieldCheck size={18}/> The SHA-256 footprint is compared to GitHub’s. This check does not replace a publisher’s signature.</small>
 </dialog></>
})
