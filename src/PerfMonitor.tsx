import {memo,useEffect,useRef,useState} from 'react'
type Reading={cpu:number;workingMiB:number;privateMiB:number|null;processes:number}
export const PerfMonitor=memo(function PerfMonitor({preset}:{preset:string}){
 const [running,run]=useState(false),[values,setValues]=useState<Reading[]>([]),[note,setNote]=useState('')
 const gen=useRef(0),modeRef=useRef(preset)
 modeRef.current=preset
 useEffect(()=>{
  if(!running)return
  const get=window.lumaCircuit?.getMetrics;if(!get){run(false);setNote('Measurement available in LumaCircuit Windows.');return}
  let live=true,timer=0
  const session=++gen.current,mode=preset
  async function sample(warmup=false){
   try{
    if(!live||session!==gen.current)return
    if(modeRef.current!==mode){run(false);setNote('Profile changed: restarts the measure to compare.');return}
    const v=await get!()
    if(!live||session!==gen.current)return
    if(!warmup){
     setValues(old=>[...old,v])
     count++
     if(count===10){setNote('Action completed.');run(false);return}
    }
    timer=window.setTimeout(()=>void sample(),1000)
   }catch{if(live){run(false);setNote('Not available. Try again in Windows version.')}}
  }
  let count=0;void sample(true)
  return()=>{live=false;clearTimeout(timer)}
 },[running,preset])
 useEffect(()=>{if(running){gen.current++;run(false);setNote('Profile changed: restarts the measure to compare.')}setValues([])},[preset])
 const average=(k:'cpu'|'workingMiB')=>values.length?values.reduce((n,v)=>n+v[k],0)/values.length:0
 const last=values.at(-1),peak=values.length?Math.max(...values.map(v=>v.cpu)):0
 return <details className="perf-monitor" id="performance-check">
  <summary>Software consumption</summary>
  <p>Local measurement of 10 seconds · profile {preset}. The initial sample is ignored. CPU and memory of LumaCircuit processes only, excluding OpenRGB and SignalRGB.</p>
  <div className="perf-metrics">
   <div><small>Average CPU</small><strong>{values.length?average('cpu').toFixed(1)+' %':'—'}</strong></div>
   <div><small>CPU peak observed</small><strong>{values.length?peak.toFixed(1)+' %':'—'}</strong></div>
   <div><small>Cumulative resident RAM</small><strong>{values.length?Math.round(average('workingMiB'))+' Mio':'—'}</strong></div>
   <div><small>Private RAM (last statement)</small><strong>{last?.privateMiB!=null?Math.round(last.privateMiB)+' Mio':'—'}</strong></div>
  </div>
  <small>The resident RAM can count pages shared several times. Compares results under the same conditions.</small>
  <div className="out-buttons"><button className="secondary-btn" disabled={!window.lumaCircuit?.getMetrics||running} onClick={()=>{setValues([]);setNote('Action in progress...');run(true)}}>Measure for 10 s</button>{running&&<button className="text-button" onClick={()=>{run(false);setNote('Measure interrupted.')}}>Stop</button>}</div>
  <small role="status">{note} {values.length?values.length+'/10 reading':''}{last?' · '+last.processes+' processus':''}</small>
 </details>
})
