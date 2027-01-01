import {useState} from 'react'

type Props = {
 startup:boolean; changeStartup:(value:boolean)=>void; startupNote:string;
 resume:boolean; setResume:(value:boolean)=>void; automatic:boolean;
 close:()=>void; start:()=>void; demo:()=>void;
}
const checkpoint='lc98-setup-step'
const titles=['Make your setup shine.','Check your system','Prepare OpenRGB','Find your devices','Choose startup settings','Try your first effect']
export default function Welcome({startup,changeStartup,startupNote,resume,setResume,automatic,close,start,demo}:Props){
 const [step,setStep]=useState(()=>Math.max(0,Math.min(5,Number(localStorage.getItem(checkpoint))||0)))
 const [busy,working]=useState(false),[error,fail]=useState(''),[devices,found]=useState<string[]>([])
 const [ready,setReady]=useState(false),[preview,setPreview]=useState(false)
 const api=window.lumaCircuit
 function go(n:number){setStep(n);localStorage.setItem(checkpoint,String(n));fail('')}
 function finish(){localStorage.removeItem(checkpoint);close()}
 async function checkExisting(){
  if(!api||busy)return
  working(true);fail('')
  try{
   const port=Number(localStorage.getItem('lc70-port'))||6742
   const list=await api.scan(port,'external')
   const names=list.filter(d=>d.count>0).map(d=>d.name)
   if(!names.length)throw Error('The SDK server responded but reported no lighting devices. Check its device list and retry.')
   window.dispatchEvent(new CustomEvent('luma-setup-external',{detail:list}))
   found(names);go(4)
  }catch{fail('Could not find usable lights on your existing OpenRGB SDK server. Start the server in OpenRGB, check its device list and try again.')}
  finally{working(false)}
 }
 async function next(){
  if(busy)return
  working(true);fail('')
  try{
   if(step===1||step===2||step===3){
    if(!api?.engineDiagnose||!api.engineInstall)throw Error('Open the installed Windows desktop app to detect hardware.')
    const state=await api.engineDiagnose()
    if(!state.available)throw Error('The managed engine requires Windows x64.')
    if(state.conflicts.length)throw Error('Another RGB controller may be using these devices: '+state.conflicts.join(', ')+'. Quit its lighting control and retry, or skip setup to use Compatibility mode. Keep headset audio and cooling services running.')
    setReady(state.installed&&state.verified!==false)
    if(step===2&&(!state.installed||state.verified===false)){
      const installed=await api.engineInstall('download',state.installed)
      if(!installed?.installed||installed.verified===false)throw Error('OpenRGB setup did not finish. Check your connection and retry.')
      setReady(true)
    }
    if(step===3){
     const result=await api.scan(16742,'managed')
     const names=result.filter(d=>d.count>0).map(d=>d.name)
     if(!names.length)throw Error('No lighting devices found. Check the USB connection, wake the device, then retry. You can also finish setup later.')
     found(names);window.dispatchEvent(new CustomEvent("luma-setup-devices",{detail:result}))
    }
   }
   if(step<5)go(step+1)
  }catch(e){fail(e instanceof Error?e.message:String(e))}
  finally{working(false)}
 }
 return <section className="welcome93 setup98" aria-label="First-time setup" aria-busy={busy}>
 <header><span>First-time setup</span><strong>Step {step+1} of 6</strong></header>
 <progress value={step+1} max={6} aria-label="Setup progress"/>
 <h2>{titles[step]}</h2>
 {step===0&&<p>Connect your RGB devices. LumaCircuit can install OpenRGB and find their lighting controls for you.</p>}
 {step===1&&<p>Check Windows support, the managed engine and potential conflicts with other lighting apps.</p>}
 {(step===1||step===2)&&<button className="secondary-btn" disabled={busy} onClick={()=>void checkExisting()}>Check existing OpenRGB SDK server</button>}
 {step===2&&<p>{ready?'A compatible managed engine is already installed.':'Download and verify the OpenRGB engine for this Windows account. If you already run your own OpenRGB SDK server, skip setup and select Compatibility in Devices.'}</p>}
 {step===3&&<p>Start the managed engine and scan for supported lighting devices.</p>}
 {step===4&&<>{devices.length>0&&<p>Detected: {devices.join(', ')}</p>}<label><input type="checkbox" checked={startup} onChange={e=>changeStartup(e.target.checked)}/> Launch at Windows sign-in</label><label><input type="checkbox" checked={resume} onChange={e=>setResume(e.target.checked)}/> Reconnect my selected devices</label><small>{startupNote||(automatic?'Your last session will resume.':'Your saved startup profile will load.')}</small></>}
 {step===5&&<><p>Preview a rainbow wave. It also plays on any outputs you have already enabled.</p><button className="secondary-btn" onClick={()=>{demo();setPreview(true)}}>Preview rainbow</button>{preview&&<p role="status">Rainbow wave is running.</p>}</>}
 {error&&<p role="alert">{error}</p>}
 <div className="out-buttons"><button className="secondary-btn" disabled={busy||step===0} onClick={()=>go(step-1)}>Back</button>
 <button className="primary-btn" disabled={busy} onClick={()=>{if(step===5){finish();start()}else void next()}}>{busy?'Working…':error?'Retry':['Get started','Check system',ready?'Use installed engine':'Install OpenRGB','Detect devices','Continue','Select my devices'][step]}</button>
 <button className="text-button" disabled={busy} onClick={finish}>Skip setup</button></div></section>
}
