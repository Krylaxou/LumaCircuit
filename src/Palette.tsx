import './palette.css'
import {mix,hslToRgb,type RGB} from './engine/color'
import {memo,useState} from 'react'
import {ranges,defaultFrequencyColors} from './engine/audio'
import {defaults,views,descriptions,type Opts} from './engine/audioVisual'
export {defaults,spectrum} from './engine/audioVisual'
export const initial={a:'#55d8ff',b:'#ab50ff',c:'#ff4f96',three:false,hue:0}
export type Palette=typeof initial
const presets=[
 ['Cyber','#00e5ff','#ff4b00','#ffffff','Contraste'],['Acide','#adff00','#9200ff','#00e5ff','Néon'],['Incendie','#ff1e00','#005aff','#ffdf00','Contraste'],['Nuit néon','#ff008c','#00ff88','#003cff','Néon'],['Aurore','#39ffd4','#6981ff','#eb5eff','Nature'],['Braise','#ff3025','#ff8a15','#ffe784','Nature'],['Glacier','#2846ff','#13caff','#d6ffff','Nature'],['Lagon','#01b8a5','#55ff98','#d6ff41','Nature'],['Sakura','#ff4a96','#ff949e','#fff1b8','Pastel'],['Crépuscule','#613bff','#ff3562','#ffbd40','Nature'],
 ['Synthwave','#3d00ff','#db00ff','#ff9b37','Néon'],['Vaporwave','#00e5ff','#ff71ce','#b967ff','Néon'],['Miami','#00ffef','#ff299c','#ff7043','Néon'],['Arcade','#08ff00','#00d9ff','#ff00ad','Néon'],['Laser','#ff003d','#1300ff','#00ffcc','Contraste'],['Océan','#002dfd','#00a6ff','#2fffe2','Nature'],['Forêt','#135a34','#23d160','#bdfc61','Nature'],['Tropical','#009fff','#00ff8c','#ffc400','Nature'],['Volcan','#841900','#ff4f00','#ffd200','Nature'],['Coucher de soleil','#ff3838','#ff7b00','#fbe88e','Nature'],['Galaxie','#2721ac','#913bff','#fd72da','Néon'],['Éclipse','#4b00ff','#ff005a','#ffc400','Contraste'],['Poison','#60ff00','#c6ff00','#6800ff','Néon'],['Électrique','#005aff','#00eeff','#dfff00','Contraste'],['Pastèque','#ff296c','#fba2a3','#55f58e','Pastel'],['Menthe','#00c9a7','#a3f7bf','#e3ffff','Pastel'],['Lavande','#8d80ff','#e1b5ff','#fce4ff','Pastel'],['Sorbet','#ffb085','#ff709d','#ffd8bd','Pastel'],['Nuage','#80bfff','#c8d9ff','#ffffff','Pastel'],['Perle','#ffdfbd','#fff6f1','#c7f1ff','Pastel'],['Or et glace','#ffb600','#ffdf72','#00aaff','Contraste'],['Ambre','#ff5500','#ffb000','#ffefae','Classique'],['Rouge / Cyan','#ff0000','#00ffff','#ffffff','Contraste'],['Bleu / Or','#003dff','#ffbf00','#ffffff','Contraste'],['Vert / Magenta','#00ff00','#ff00ff','#ffffff','Contraste'],['N&B','#ffffff','#848484','#ffffff','Classique'],['RGB primaire','#ff0000','#00ff00','#0000ff','Classique'],['CMJ','#00ffff','#ff00ff','#ffff00','Classique'],['Monochrome bleu','#002dff','#267cff','#a5dfff','Classique'],['Monochrome rose','#ae006a','#ff38ad','#ffd4ef','Classique'],['Viridis inspiré','#46266d','#21918c','#f5e725','Classique'],['Plasma inspiré','#4003a1','#cc4778','#f8e620','Classique']
]
function hex(c:RGB){
 return [c.r,c.g,c.b].reduce((s,n)=>s+Math.round(n).toString(16).padStart(2,'0'),'#')
}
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

function tint(hex:string,degrees:number){
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2
 const h=!d?0:max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d
 return hslToRgb(h*60+degrees,d?d/(1-Math.abs(2*l-1)):0,l)
}
export function gradient(p:Palette){
 const [a,b,c]=[p.a,p.b,p.c].map(s=>tint(s,p.hue))
 return (x:number)=>!p.three?mix(a,b,x):x<.5?mix(a,b,x*2):mix(b,c,x*2-1)
}
export const Colors=memo(function Colors({p,change,audio,single}:{p:Palette,change:(p:Palette)=>void,audio:boolean,single:boolean}){
 const set=(v:Partial<Palette>)=>change({...p,...v})
 const [filter,F]=useState('Toutes'),[query,Q]=useState('')
 return <>
 <div className="palette-library"><div className="palette-library-head"><b>Palettes · {presets.length}</b><select aria-label="Famille de palettes" value={filter} onChange={e=>F(e.target.value)}>{['Toutes','Contraste','Néon','Nature','Pastel','Classique'].map(s=><option key={s}>{s}</option>)}</select></div><input aria-label="Chercher une palette" placeholder="Chercher une palette…" value={query} onChange={e=>Q(e.target.value)}/><div className="picks palette-scroll">{presets.filter(([n,,,,g])=>(filter==='Toutes'||filter===g)&&n.toLowerCase().includes(query.toLowerCase())).map(([name,a,b,c])=><button key={name} aria-pressed={p.a===a&&p.b===b&&p.c===c&&p.hue===0} onClick={()=>set({a,b,c,hue:0,three:single?p.three:true})}><i className="palette-sample" style={{background:'linear-gradient(90deg,'+[a,b,c].join(',')+')'}}/>{name}</button>)}</div></div>
 <div className="choice">{(['a','b','c'] as const).slice(0,single?1:p.three?3:2).map((key,i)=><label key={key}>{(audio?(p.three?['Basses','Médiums','Aigus']:['Basses','Aigus']):['Principale','Secondaire','Troisième'])[i]}<input type="color" value={p[key]} onChange={e=>set({[key]:e.target.value})}/>{p[key]}</label>)}</div>
 {!single&&<label><input type="checkbox" checked={p.three} onChange={e=>set({three:e.target.checked})}/> Activer la troisième couleur</label>}
 {!single&&<div className="lc-harmony">
 <span>Créer une harmonie à partir de la première couleur</span>
 <div className="picks">{([['Analogues',30,-30],['Triade',120,240],['Complément',180,0]] as const).map(([label,b,c])=>
 <button key={label} onClick={()=>set({b:hex(tint(p.a,b)),c:hex(tint(p.a,c)),three:!!c})}>{label}</button>)}</div>
 </div>}
 <label>Teinte · {p.hue}°<input type="range" min="-180" max="180" value={p.hue} onChange={e=>set({hue:+e.target.value})}/></label>
 </>
})
export const AudioControls=memo(function AudioControls({opts,options,audioPalette,setAudioPalette}:{
 opts:Opts,options:(o:Opts)=>void,audioPalette:Palette,setAudioPalette:(p:Palette)=>void
}){
 const o={...defaults,...opts}
 const update=(patch:Partial<Opts>)=>options({...o,...patch})
 function slider(k:keyof Opts,label:string,min=0,max=100,suffix='%'){
   return <label>{label} · {o[k]}{suffix}<input type="range" min={min} max={max} value={Number(o[k])} onChange={e=>update({[k]:+e.target.value})}/></label>
 }
 return <>
 <div className="picks">{views.map(view=><button key={view} aria-pressed={o.view===view} onClick={()=>update({view})}>{view}</button>)}</div>
 <small>{descriptions[o.view]}</small>
 <div className="audio-quick"><b>Préréglages audio</b><div className="picks">{[
 ['Clair & fluide',{view:'Égaliseur fluide',attack:35,release:240,softness:85,frequency:false,rgb:false,focus:-1}],
 ['Basses punchy',{view:'Vague de basses',attack:20,release:170,softness:45,frequency:false,rgb:false,focus:-1}],
 ['Ambiance douce',{view:'Aurore boréale',attack:100,release:600,softness:95,frequency:false,rgb:false,focus:-1}],
 ['Analyse colorée',{view:'Fréquences chromatiques',attack:45,release:220,frequency:true,rgb:false,focus:-1}]
 ].map(([label,patch])=><button key={String(label)} onClick={()=>update(patch as Partial<Opts>)}>{String(label)}</button>)}</div></div>
 <div className="picks"><button aria-pressed={!o.rgb&&!o.frequency&&o.view!=='Fréquences chromatiques'} onClick={()=>update({rgb:false,frequency:false,view:o.view==='Fréquences chromatiques'?'Fader':o.view})}>Palette</button><button aria-pressed={o.rgb&&!o.frequency} onClick={()=>update({rgb:true,frequency:false,view:o.view==='Fréquences chromatiques'?'Fader':o.view})}>RGB animé</button><button aria-pressed={o.frequency||o.view==='Fréquences chromatiques'} onClick={()=>update({frequency:true,rgb:false})}>Fréquences</button></div>
 {(o.frequency||o.view==='Fréquences chromatiques')?<div className="frequency-editor"><b>Une couleur par fréquence</b>{ranges.map((z,i)=><label key={z.name}><span>{z.name}<small>{z.lo}–{z.hi} Hz</small></span><input aria-label={'Couleur '+z.name} type="color" value={o.frequencyColors?.[i]??defaultFrequencyColors[i]} onChange={e=>update({frequencyColors:defaultFrequencyColors.map((c,j)=>j===i?e.target.value:o.frequencyColors?.[j]??c)})}/></label>)}<button className="secondary-btn" onClick={()=>update({frequencyColors:defaultFrequencyColors})}>Couleurs par défaut</button></div>:o.rgb?<>{slider('span','Étendue RGB',0,200)}{slider('offset','Teinte de départ',0,360,'°')}</>:<><Colors p={audioPalette} change={setAudioPalette} single={false} audio={true}/>{slider('spread','Dégradé vertical',0,200)}</>}
 <label>Écouter les fréquences<select aria-label="Filtre de fréquence" value={o.focus} onChange={e=>update({focus:+e.target.value})}><option value={-1}>Toutes les fréquences</option>{ranges.map((z,i)=><option key={z.name} value={i}>{z.name} · {z.lo}–{z.hi} Hz</option>)}</select></label>
 <div className="audio-faders">{slider('attack','Attaque',5,300,' ms')}{slider('release','Fondu / relâchement',30,1200,' ms')}{slider('softness','Douceur des transitions')}{slider('depth','Amplitude spatiale')}</div>
 {(o.rgb||['Tunnel','Onde','Rayons','Aurore boréale','Comète','Cascade'].includes(o.view))&&<>
 {slider('rate','Vitesse',0,180,'°/s')}
 <label><input type="checkbox" checked={o.reverse} onChange={e=>update({reverse:e.target.checked})}/> Inverser le mouvement</label></>}
 {slider('gain','Sensibilité',10,400)}
 {slider('gate','Seuil de silence',0,50)}
 <details className="lc-audio">
 <summary>Fréquences et lumière</summary>
 {slider('bass','Basses',0,250)}
 {slider('mids','Médiums',0,250)}
 {slider('treble','Aigus',0,250)}
 {slider('response','Amplification des sons faibles',40,250)}
 {slider('glow','Lueur de fond')}
 {['Barres','Spectre','Miroir','Diamant'].includes(o.view)&&slider('tips','Blanc sur les crêtes')}
 <label><input type="checkbox" checked={o.flip} onChange={e=>update({flip:e.target.checked})}/> Inverser gauche et droite</label>
 {!['Pulsation','Tunnel','Diamant'].includes(o.view)&&<label><input type="checkbox" checked={o.mono} onChange={e=>update({mono:e.target.checked})}/> Volume global sur tout le clavier</label>}
 </details>
 </>
})
