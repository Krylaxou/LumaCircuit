import {memo,useEffect,useRef,useState} from 'react'
type Reading={cpu:number;workingMiB:number;privateMiB:number|null;processes:number}
export const PerfMonitor=memo(function PerfMonitor({preset}:{preset:string}){
 const [running,run]=useState(false),[values,setValues]=useState<Reading[]>([]),[note,setNote]=useState('')
 const gen=useRef(0),modeRef=useRef(preset)
 modeRef.current=preset
 useEffect(()=>{
  if(!running)return
  const get=window.lumaCircuit?.getMetrics;if(!get){run(false);setNote('Mesure disponible dans LumaCircuit Windows.');return}
  let live=true,timer=0
  const session=++gen.current,mode=preset
  async function sample(warmup=false){
   try{
    if(!live||session!==gen.current)return
    if(modeRef.current!==mode){run(false);setNote('Profil changé : relance la mesure pour comparer.');return}
    const v=await get!()
    if(!live||session!==gen.current)return
    if(!warmup){
     setValues(old=>[...old,v])
     count++
     if(count===10){setNote('Mesure terminée.');run(false);return}
    }
    timer=window.setTimeout(()=>void sample(),1000)
   }catch{if(live){run(false);setNote('Mesure indisponible. Réessaie dans la version Windows.')}}
  }
  let count=0;void sample(true)
  return()=>{live=false;clearTimeout(timer)}
 },[running,preset])
 useEffect(()=>{if(running){gen.current++;run(false);setNote('Profil changé : relance la mesure pour comparer.')}setValues([])},[preset])
 const average=(k:'cpu'|'workingMiB')=>values.length?values.reduce((n,v)=>n+v[k],0)/values.length:0
 const last=values.at(-1),peak=values.length?Math.max(...values.map(v=>v.cpu)):0
 return <details className="perf-monitor" id="performance-check">
  <summary>Consommation du logiciel</summary>
  <p>Mesure locale de 10 secondes · profil {preset}. L’échantillon initial est ignoré. CPU et mémoire des processus LumaCircuit uniquement, hors OpenRGB et SignalRGB.</p>
  <div className="perf-metrics">
   <div><small>CPU moyen</small><strong>{values.length?average('cpu').toFixed(1)+' %':'—'}</strong></div>
   <div><small>Pic CPU observé</small><strong>{values.length?peak.toFixed(1)+' %':'—'}</strong></div>
   <div><small>RAM résidente cumulée</small><strong>{values.length?Math.round(average('workingMiB'))+' Mio':'—'}</strong></div>
   <div><small>RAM privée (dernier relevé)</small><strong>{last?.privateMiB!=null?Math.round(last.privateMiB)+' Mio':'—'}</strong></div>
  </div>
  <small>La RAM résidente peut compter des pages partagées plusieurs fois. Compare les résultats dans les mêmes conditions.</small>
  <div className="out-buttons"><button className="secondary-btn" disabled={!window.lumaCircuit?.getMetrics||running} onClick={()=>{setValues([]);setNote('Mesure en cours…');run(true)}}>Mesurer pendant 10 s</button>{running&&<button className="text-button" onClick={()=>{run(false);setNote('Mesure interrompue.')}}>Arrêter</button>}</div>
  <small role="status">{note} {values.length?values.length+'/10 relevés':''}{last?' · '+last.processes+' processus':''}</small>
 </details>
})
