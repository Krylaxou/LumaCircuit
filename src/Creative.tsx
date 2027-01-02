import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Plus,Minus,ArrowLeftRight,Palette as Brush,X,Trash2} from 'lucide-react'
import {hslToRgb} from './engine/color'
import type {Opts} from './engine/audioVisual'
import {type Palette,space,withStops,stops,gradient,hex,hsl,tint,valid,decodePalette,initial} from './engine/palette'
import {presets} from './swatches'
import './creative.css'

type Entry={name:string,palette:Palette}
const extras=[
 ['Borealis','#0b1459','#285aff','#08cdb5','#77ffbf','#e3fff1'],
 ['Solar flare','#420353','#ef1737','#ff7512','#fff28c'],
 ['Dusk','#192a6b','#7044af','#f04e92','#ffa36e','#ffebac'],
 ['Glacier','#081857','#1250ff','#34caff','#d9ffff'],
 ['Orchid','#430581','#ab1fff','#ff3eb3','#ffd0dc'],
 ['Supernova','#180940','#404cff','#00e8ff','#faff87','#ff4784'],
 ['Coral reef','#021963','#04aaac','#83ead9','#ffb18d','#ff4e5e'],
 ['Moonlight','#0c1040','#3d4985','#aebde4','#ffffff']
]
const library=[...extras.map(([name,...colors])=>({name,group:'Studio',palette:withStops(initial,space(colors))})),
 ...presets.map(([name,a,b,c,group])=>({name,group,palette:withStops(initial,space([a,b,c]))}))]
const slot='lc120-palettes'
function saved():Entry[]{
 try{return JSON.parse(localStorage.getItem(slot)||'[]').slice(0,60).map((v:any)=>({name:String(v.name).slice(0,40),palette:decodePalette(v)}))}
 catch{return []}
}
function strip(p:Palette){
 const paint=gradient(p)
 const points=stops(p)
 if(points.length===1)return hex(paint(0))
 const colors=points.map(({at})=>hex(paint(at)))
 const segments=points.map(({at},i)=>p.steps?
  colors[i]+' '+(i?(points[i-1].at+at)*50:0)+'% '+(i+1<points.length?(at+points[i+1].at)*50:100)+'%':
  colors[i]+' '+at*100+'%')
 return 'linear-gradient(90deg,'+segments.join(',')+')'
}
export function Symmetry({opts,options}:{opts:Opts,options:(o:Opts)=>void}){
 return <label>Symmetry<select aria-label="Symmetry" value={opts.symmetry} onChange={e=>options({...opts,symmetry:e.target.value})}>
 {['Off','Left / right','Top / bottom','Both axes'].map((name,i)=><option key={i} value={['off','x','y','both'][i]}>{name}</option>)}</select></label>
}
type Props={p:Palette,change:(p:Palette)=>void,audio:boolean,single:boolean}
export function Colors(props:Props){
 const [open,show]=useState(false)
 return <><button className="cr-open" onClick={()=>show(true)} aria-label="Edit palette"><Brush size={18}/><span>Edit palette</span><i style={{background:strip(props.p)}}/>{stops(props.p).length}</button>
 {open&&createPortal(<Editor {...props} close={()=>show(false)}/>,document.body)}</>
}
function Editor({p,change,close,single}:Props&{close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const dialog=ref.current!;dialog.showModal();return()=>dialog.close()},[])
 const [draft,set]=useState(p),[index,select]=useState(0),[tab,view]=useState(false)
 const [query,search]=useState(''),[group,filter]=useState('All'),[mine,store]=useState(saved),[name,rename]=useState(''),[note,say]=useState('')
 const list=stops(draft),active=list[index],color=active.color,{h,s,l}=hsl(color)
 const [code,type]=useState(color)
 useEffect(()=>type(color),[color,index])
 function useEntry(v:Palette){set(v);select(0);view(false);say('')}
 function edit(value:string){if(valid(value))set(withStops(draft,list.map((a,i)=>i===index?{...a,color:value}:a)))}
 function move(i:number,at:number){
  const min=i?list[i-1].at+.001:0,max=i+1<list.length?list[i+1].at-.001:1
  if(min<=max)set(withStops(draft,list.map((a,n)=>n===i?{...a,at:Math.max(min,Math.min(max,at))}:a)))
 }
 function add(){
  if(list.length>=16)return
  let start=0,end=list[0].at,i=0
  list.forEach((v,n)=>{const next=list[n+1]?.at??1;if(next-v.at>end-start){start=v.at;end=next;i=n+1}})
  const at=list.length===1&&start===0&&list[0].at===0?1:(start+end)/2
  const next=list.slice()
  next.splice(i,0,{at,color:list.length===1?hex(tint(color,150)):hex(gradient({...draft,hue:0,steps:false})(at))})
  set(withStops(draft,next));select(i)
 }
 function wheel(e:React.PointerEvent<HTMLDivElement>){
  const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)*2/r.width-1,y=(e.clientY-r.top)*2/r.height-1
  edit(hex(hslToRgb(Math.atan2(x,-y)*180/Math.PI,Math.min(1,Math.hypot(x,y)),l===0||l===1?.5:l)))
 }
 const pack=(v:Entry)=>({...v,format:'LumaCircuit.palette',version:1,palette:withStops(v.palette,stops(v.palette))})
 function persist(next:Entry[]){
  try{localStorage.setItem(slot,JSON.stringify(next.map(pack)));store(next);say('Saved')}
  catch{say('Could not save palette')}
 }
 function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(pack({name:name.trim()||'Palette',palette:draft}),null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='LumaCircuit-palette.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
 }
 async function read(file?:File){
  if(!file)return
  try{if(file.size>32768)throw Error();const v=JSON.parse(await file.text());useEntry(decodePalette(v));rename(typeof v.name==='string'?v.name.slice(0,40):'')}
  catch{say('Invalid palette file')}
 }
 const entries=[...mine.map(v=>({...v,group:'Saved'})),...library].filter(v=>(group==='All'||group===v.group)&&v.name.toLowerCase().includes(query.trim().toLowerCase()))
 const paint=gradient(draft)
 return <dialog ref={ref} className="cr" aria-labelledby="cr-title" onCancel={close}>
 <header><h2 id="cr-title">Creative Lighting</h2><button aria-label="Close" onClick={close}><X size={18}/></button></header>
 <nav><button aria-pressed={!tab} onClick={()=>view(false)}>Color wheel</button><button aria-pressed={tab} onClick={()=>view(true)}>Palettes</button></nav>
 <section>
 {tab?<><div className="cr-line"><input type="search" aria-label="Find a palette" placeholder="Find a palette" value={query} onChange={e=>search(e.target.value)}/>
 <select aria-label="Pallet family" value={group} onChange={e=>filter(e.target.value)}>{['All','Saved','Studio','Contrast','Neon','Nature','Pastel','Classic'].map(g=><option key={g}>{g}</option>)}</select></div>
 <div className="cr-shelf">{!entries.length&&<p>No palettes found</p>}{entries.map(v=><div key={v.group+v.name}><button onClick={()=>{useEntry(v.palette);rename(v.group==='Saved'?v.name:'')}}><i style={{background:strip(v.palette)}}/>{v.name}</button>
 {v.group==='Saved'&&<button aria-label={'Delete '+v.name} onClick={()=>persist(mine.filter(m=>m.name!==v.name))}><Trash2 size={16}/></button>}</div>)}</div></>:
 <>
 <div className="cr-board" aria-hidden>{Array.from({length:48},(_,i)=><i key={i} style={{background:hex(paint(single?0:i%16/15))}}/>)}</div>
 {single&&<small>This effect uses the first color.</small>}
 <div className="cr-row"><b>Colors</b><span>{list.length} / 16</span><button aria-label="Remove color" disabled={list.length===1} onClick={()=>{set(withStops(draft,list.filter((_,i)=>i!==index)));select(Math.max(0,index-1))}}><Minus size={16}/></button><button aria-label="Add color" disabled={list.length===16} onClick={add}><Plus size={16}/></button></div>
 <div className="cr-track" style={{background:strip(draft)}}>{list.map((a,i)=><button key={i} aria-label={'Color '+(i+1)} aria-pressed={i===index} style={{left:(list.length===1?50:a.at*100)+'%',background:a.color}} onClick={()=>select(i)}
 onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(i,a.at+(e.key==='ArrowRight'?.01:-.01))}}}
 onPointerDown={e=>{select(i);e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)&&list.length>1){const r=e.currentTarget.parentElement!.getBoundingClientRect();move(i,(e.clientX-r.left)/r.width)}}}/>)}</div>
 <div className="cr-tools"><div className="cr-wheel" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);wheel(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))wheel(e)}}>
 {list.map((a,i)=>{const c=hsl(a.color),angle=c.h*Math.PI/180;return <i key={i} className={index===i?'current':''} style={{background:a.color,left:50+49*c.s*Math.sin(angle)+'%',top:50-49*c.s*Math.cos(angle)+'%'}}/>})}</div>
 <div className="cr-fields"><div className="cr-line"><input aria-label="Color picker" type="color" value={color} onChange={e=>edit(e.target.value)}/><input aria-label="HEX" value={code} maxLength={7} onBlur={()=>type(color)} onChange={e=>{type(e.target.value);edit(e.target.value)}}/>
 <select aria-label="Selected color" value={index} onChange={e=>select(+e.target.value)}>{list.map((_,i)=><option key={i} value={i}>#{i+1}</option>)}</select></div>
 <label>Lightness · {Math.round(l*100)}%<input type="range" min="0" max="100" value={Math.round(l*100)} onChange={e=>edit(hex(hslToRgb(h,s,+e.target.value/100)))}/></label>
 <label>Position · {Math.round(active.at*100)}%<input disabled={list.length===1} type="range" min="0" max="100" value={Math.round(active.at*100)} onChange={e=>move(index,+e.target.value/100)}/></label>
 <label>Hue shift · {draft.hue}°<input type="range" min="-180" max="180" value={draft.hue} onChange={e=>set({...draft,hue:+e.target.value})}/></label></div></div>
 <div className="cr-line"><button onClick={()=>set(withStops(draft,space(list.map(v=>v.color))))}>Space evenly</button>
 <button aria-label="Reverse colors" onClick={()=>{set(withStops(draft,list.map((a,i)=>({...a,color:list[list.length-1-i].color}))));select(list.length-1-index)}}><ArrowLeftRight size={16}/></button>
 <button aria-pressed={!!draft.steps} onClick={()=>set({...draft,steps:!draft.steps})}>Hard edges</button>
 <select aria-label="Harmony" value="" onChange={e=>{const angles=e.target.value==='triad'?[0,120,240]:e.target.value==='pair'?[0,180]:[-30,0,30];useEntry(withStops(draft,space(angles.map(a=>hex(tint(color,a))))))}}>
 <option value="" disabled>Harmony</option><option value="pair">Complementary</option><option value="triad">Triad</option><option value="near">Analogues</option></select></div>
 <div className="cr-line"><input aria-label="Palette name" placeholder="Palette name" value={name} maxLength={40} onChange={e=>rename(e.target.value)}/>
 <button disabled={!name.trim()||mine.length>=60||mine.some(v=>v.name===name.trim())} onClick={()=>persist([{name:name.trim(),palette:draft},...mine])}>Save a copy</button></div>
 </>}
 </section>
 <div role="status">{note}</div>
 <footer><label className="cr-file">Import<input type="file" accept=".json" onChange={e=>{void read(e.target.files?.[0]);e.target.value=''}}/></label><button onClick={download}>Export</button><button className="cr-apply" onClick={()=>{change(draft);close()}}>Apply palette</button></footer>
 </dialog>
}
