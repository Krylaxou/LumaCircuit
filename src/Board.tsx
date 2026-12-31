import {memo} from 'react'
import shapes from '../electron/keys.json'
import {Calibration} from './Calibration'
export const boards=[shapes.map(r=>r.filter(k=>k.x<18.25)),shapes]
export const defaultFit={full:true,sx:100,sy:100,dx:0,dy:0,rectangle:false,padX:0,padY:0,swap:{} as Record<string,string>}
export type Fit=typeof defaultFit
export const Board=memo(function Board({fit,set,spot,pick,grid,trigger,signalActive}:{fit:Fit,set:(f:Fit)=>void,spot:string,pick:(s:string)=>void,grid:number[][][],trigger:(i:number,j:number)=>void,signalActive:boolean}){
 const rows=boards[+fit.full]
 const span=fit.full?22.5:18.25
 return <>
 <div className="kbbar"><b>AZERTY</b>
 <select aria-label="Format du clavier" value={+fit.full} onChange={e=>{pick('');set({...fit,full:!!+e.target.value,swap:{}})}}>
 <option value="1">ISO AZERTY · 105 touches</option><option value="0">ISO AZERTY TKL · 88 touches</option></select>
 <button className="secondary-btn" onClick={()=>pick(spot?'':'__frame__')}>{spot?'Terminer le calibrage':'Calibrer SignalRGB'}</button></div>
 {spot&&<Calibration fit={fit} set={set} spot={spot} pick={pick} signalActive={signalActive}/>}
 <div className="keyboard-frame board6" tabIndex={0}>
 {rows.map((row,i)=>row.map((key,j)=>{
   const rgb=grid[i][j],col='rgb('+rgb.join(',')+')'
   return <button type="button" className="keycap" key={key.code} title={key.code} aria-label={key.code} onClick={()=>trigger(i,j)}
   style={{left:key.x*100/span+'%',width:'calc('+key.w*100/span+'% - 3px)',top:i*100/6+'%',height:'calc('+key.h*100/6+'% - 4px)',background:col,boxShadow:'0 0 6px '+col,color:rgb[0]*.299+rgb[1]*.587+rgb[2]*.114<130?'#fff':'#05111a'}}>{key.label}</button>
 }))}
 </div>
 {spot&&<div className="fit6"><b>{spot==="__frame__"?"Cadre surligneur":spot==="__rect__"?"Rectangle turquoise entier":"Repère turquoise · "+spot}</b>
 <label>Projection<select aria-label="Projection du clavier" value={fit.rectangle?"rectangle":"keys"} onChange={e=>set({...fit,rectangle:e.target.value==="rectangle"})}><option value="keys">Disposition 0.6.2 (historique)</option><option value="rectangle">Rectangle continu (expérimental)</option></select></label>
 <p>Active LumaCircuit 0.6.4 dans SignalRGB. Dans la disposition SignalRGB, superpose le cadre lumineux au rectangle du clavier. Ensuite clique sur une touche de l’aperçu pour vérifier sa position. Les réglages sont enregistrés sur ce PC.</p>
 <details><summary>Réglages fins (facultatifs)</summary><div>{([['dx','Décalage X'],['dy','Décalage Y'],['sx','Largeur'],['sy','Hauteur']] as const).map(([field,label])=><label key={field}>{label} · {fit[field]} %
 <input type="range" min={field[0]==='s'?20:-50} max={field[0]==='s'?170:50} value={fit[field]} onChange={e=>set({...fit,[field]:+e.target.value})}/></label>)}</div></details>
 <div><button className="primary-btn" onClick={()=>set({...fit,full:true,sx:85,sy:45,dx:0,dy:0})}>Pyro · 85 × 45 %</button><button className="secondary-btn" onClick={()=>set({...fit,sx:100,sy:46,dx:0,dy:0})}>Clavier centré · hauteur 46 %</button>
 <button className="text-button" onClick={()=>set({...defaultFit,full:fit.full,swap:fit.swap})}>Recentrer à 100 %</button></div>
 {fit.full&&fit.rectangle&&<><label>Décalage X pavé numérique · {fit.padX}%<input type="range" min="-15" max="15" value={fit.padX} onChange={e=>set({...fit,padX:+e.target.value})}/></label><label>Décalage Y pavé numérique · {fit.padY}%<input type="range" min="-20" max="20" value={fit.padY} onChange={e=>set({...fit,padY:+e.target.value})}/></label><button className="text-button" onClick={()=>set({...fit,padX:0,padY:0})}>Recentrer le pavé</button></>}
 {spot!=="__rect__"&&spot!=="__frame__"&&<details><summary>Corriger une touche isolée</summary>
 <p>Choisis la touche physique à éclairer, puis essaie les positions du canevas jusqu’à ce qu’elle s’allume. Les deux positions sont échangées. Changer de format efface ces échanges.</p>
 <label>Position sur le canevas <select value={fit.swap[spot]||spot} onChange={e=>{
 const target=e.target.value,previous=rows.flat().find(k=>(fit.swap[k.code]||k.code)===target)
 if(previous)set({...fit,swap:{...fit.swap,[previous.code]:fit.swap[spot]||spot,[spot]:target}})
 }}>{rows.flat().map(k=><option key={k.code} value={k.code}>{k.label} · {k.code}</option>)}</select></label>
 <button className="text-button" onClick={()=>set({...fit,swap:{}})}>Effacer les échanges</button></details>}</div>}
 </>
})
