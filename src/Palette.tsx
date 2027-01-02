import './palette.css'
import {mix,hslToRgb,type RGB} from './engine/color'
import {memo,useState} from 'react'
import {ranges,defaultFrequencyColors} from './engine/audio'
import {defaults,views,descriptions,type Opts} from './engine/audioVisual'
export {defaults,spectrum} from './engine/audioVisual'
import {Colors,Symmetry} from './Creative'
import type {Palette} from './engine/palette'
export {initial,gradient} from './engine/palette'
// Rotating the hue by 180 degrees preserves saturation and lightness.
// On achromatic keys, use a contrasting flash to keep the impact visible.
export function complement({r,g,b}:RGB):RGB{
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b)
 if(hi-lo<5){
   const v=hi>127?0:255
   return {r:v,g:v,b:v}
 }
 const sum=hi+lo
 return {r:sum-r,g:sum-g,b:sum-b}
}

export const AudioControls=memo(function AudioControls({opts,options,audioPalette,setAudioPalette}:{
 opts:Opts,options:(o:Opts)=>void,audioPalette:Palette,setAudioPalette:(p:Palette)=>void
}){
 const o={...defaults,...opts}
 const update=(patch:Partial<Opts>)=>options({...o,...patch})
 function slider(k:keyof Opts,label:string,min=0,max=100,suffix='%'){
   return <label>{label} · {o[k]}{suffix}<input type="range" min={min} max={max} value={Number(o[k])} onChange={e=>update({[k]:+e.target.value})}/></label>
 }
 return <>
 <div className="picks">{views.map(view=><button key={view} aria-pressed={o.view===view} onClick={()=>update({view,override:false})}>{view}</button>)}</div>
 <small>{descriptions[o.view]}</small><Symmetry opts={o} options={options}/>
 <div className="audio-quick"><b>Audio presets</b><div className="picks">{[
 ['Clair & fluide',{view:'Fluid equalizer',attack:35,release:240,softness:85,frequency:false,rgb:false,focus:-1}],
 ['Punchy bass',{view:'Bass wave',attack:20,release:170,softness:45,frequency:false,rgb:false,focus:-1}],
 ['Sweet atmosphere',{view:'Northern Aurora',attack:100,release:600,softness:95,frequency:false,rgb:false,focus:-1}],
 ['Colour analysis',{view:'Chromatic frequencies',attack:45,release:220,frequency:true,rgb:false,focus:-1}]
 ].map(([label,patch])=><button key={String(label)} onClick={()=>update(patch as Partial<Opts>)}>{String(label)}</button>)}</div></div>
 <div className="picks"><button aria-pressed={!o.rgb&&!o.frequency&&(o.view!=='Chromatic frequencies'||o.override)} onClick={()=>update({rgb:false,frequency:false,override:true})}>Palette</button><button aria-pressed={o.rgb&&!o.frequency&&(o.view!=='Chromatic frequencies'||o.override)} onClick={()=>update({rgb:true,frequency:false,override:true})}>Animated RGB</button><button aria-pressed={o.frequency||(o.view==='Chromatic frequencies'&&!o.override)} onClick={()=>update({frequency:true,rgb:false})}>Frequency</button></div>
 {(o.frequency||(o.view==='Chromatic frequencies'&&!o.override))?<div className="frequency-editor"><b>One color per frequency</b>{ranges.map((z,i)=><label key={z.name}><span>{z.name}<small>{z.lo}–{z.hi} Hz</small></span><input aria-label={'Colour '+z.name} type="color" value={o.frequencyColors?.[i]??defaultFrequencyColors[i]} onChange={e=>update({frequencyColors:defaultFrequencyColors.map((c,j)=>j===i?e.target.value:o.frequencyColors?.[j]??c)})}/></label>)}<button className="secondary-btn" onClick={()=>update({frequencyColors:defaultFrequencyColors})}>Default Colors</button></div>:o.rgb?<>{slider('span','RGB scope',0,200)}{slider('offset','Starting tincture',0,360,'°')}</>:<><Colors p={audioPalette} change={setAudioPalette} single={false} audio={true}/>{slider('spread','Vertical degradation',0,200)}</>}
 <label>Listen to the frequencies<select aria-label="Frequency Filter" value={o.focus} onChange={e=>update({focus:+e.target.value})}><option value={-1}>All frequencies</option>{ranges.map((z,i)=><option key={z.name} value={i}>{z.name} · {z.lo}–{z.hi} Hz</option>)}</select></label>
 <div className="audio-faders">{slider('attack','Attack',5,300,' ms')}{slider('release','Folding / release',30,1200,' ms')}{slider('softness','Soft transitions')}{slider('depth','Space amplitude')}</div>
 {(o.rgb||['Tunnel','Wave','Rays','Northern Aurora','Comet','Cascade','Orbit','Afterglow','Velvet'].includes(o.view))&&<>
 {slider('rate','Speed',0,180,'°/s')}
 <label><input type="checkbox" checked={o.reverse} onChange={e=>update({reverse:e.target.checked})}/> Reverse movement</label></>}
 {slider('gain','Sensitivity',10,400)}
 {slider('gate','Silence threshold',0,50)}
 <details className="lc-audio">
 <summary>Frequency and light</summary>
 {slider('bass','Low',0,250)}
 {slider('mids','Medium',0,250)}
 {slider('treble','Highs',0,250)}
 {slider('response','Amplification of weak sounds',40,250)}
 {slider('glow','Background light')}
 {['Bars','Spectrum','Mirror','Diamond'].includes(o.view)&&slider('tips','White on the ridges')}
 <label><input type="checkbox" checked={o.flip} onChange={e=>update({flip:e.target.checked})}/> Reverse left and right</label>
 {!['Pulsation','Tunnel','Diamond'].includes(o.view)&&<label><input type="checkbox" checked={o.mono} onChange={e=>update({mono:e.target.checked})}/> Overall volume on the entire keyboard</label>}
 </details>
 </>
})
