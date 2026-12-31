import {useRef} from 'react'
import type {PointerEvent,KeyboardEvent} from 'react'
import type {Fit} from './Board'
import {Move,MousePointer2} from 'lucide-react'

type Rect={x:number,y:number,w:number,h:number}
type Handle='move'|'nw'|'ne'|'sw'|'se'|'n'|'s'|'e'|'w'
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export function getRect(f:Fit):Rect{return {x:(100-f.sx)/2+f.dx,y:(100-f.sy)/2+f.dy,w:f.sx,h:f.sy}}
export function toFit(f:Fit,r:Rect):Fit{
 const sx=Math.round(r.w),sy=Math.round(r.h)
 return {...f,sx,sy,dx:Math.round(r.x-(100-sx)/2),dy:Math.round(r.y-(100-sy)/2)}
}
export function moveRect(src:Rect,handle:Handle,dx:number,dy:number):Rect{
 // Advanced settings can extend off-canvas; on direct manipulation, bring the
 // starting rectangle into the editable area before applying a delta.
 const w=clamp(src.w,20,100),h=clamp(src.h,20,100)
 const x=clamp(src.x,0,100-w),y=clamp(src.y,0,100-h)
 if(handle==='move')return {x:clamp(x+dx,0,100-w),y:clamp(y+dy,0,100-h),w,h}
 let l=x,r=x+w,t=y,b=y+h
 if(handle.includes('w'))l=clamp(l+dx,0,r-20)
 if(handle.includes('e'))r=clamp(r+dx,l+20,100)
 if(handle.includes('n'))t=clamp(t+dy,0,b-20)
 if(handle.includes('s'))b=clamp(b+dy,t+20,100)
 return {x:l,y:t,w:r-l,h:b-t}
}
const handles:Handle[]=['nw','n','ne','e','se','s','sw','w']
const names:Record<Handle,string>={move:'Déplacer le cadre',nw:'Coin haut gauche',n:'Bord haut',ne:'Coin haut droit',e:'Bord droit',se:'Coin bas droit',s:'Bord bas',sw:'Coin bas gauche',w:'Bord gauche'}
export function Calibration({fit,set,spot,pick,signalActive}:{fit:Fit,set:(f:Fit)=>void,spot:string,pick:(v:string)=>void,signalActive:boolean}){
 const stage=useRef<HTMLDivElement>(null)
 const drag=useRef<{id:number,h:Handle,x:number,y:number,rect:Rect,fit:Fit,width:number,height:number}|null>(null)
 const r=getRect(fit)
 function start(e:PointerEvent<HTMLElement>,h:Handle){
  if(e.button!==0||!stage.current)return
  e.preventDefault();e.stopPropagation()
  const b=stage.current.getBoundingClientRect()
  drag.current={id:e.pointerId,h,x:e.clientX,y:e.clientY,rect:r,fit,width:b.width,height:b.height}
  e.currentTarget.setPointerCapture(e.pointerId)
  if(spot!=='__frame__'&&spot!=='__rect__')pick('__frame__')
 }
 function move(e:PointerEvent<HTMLElement>){
  const d=drag.current;if(!d||e.pointerId!==d.id)return
  set(toFit(d.fit,moveRect(d.rect,d.h,(e.clientX-d.x)/d.width*100,(e.clientY-d.y)/d.height*100)))
 }
 function stop(e:PointerEvent<HTMLElement>){if(drag.current?.id===e.pointerId)drag.current=null}
 function keyboard(e:KeyboardEvent<HTMLElement>,h:Handle){
  const d=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Record<string,number[]>)[e.key]
  if(!d)return;e.preventDefault();e.stopPropagation()
  if(spot!=='__frame__'&&spot!=='__rect__')pick('__frame__')
  const k=e.shiftKey?5:1
  set(toFit(fit,moveRect(r,h,d[0]*k,d[1]*k)))
 }
 const handlers=(h:Handle)=>({onPointerDown:(e:PointerEvent<HTMLElement>)=>start(e,h),onPointerMove:move,onPointerUp:stop,onPointerCancel:stop,onLostPointerCapture:stop,onKeyDown:(e:KeyboardEvent<HTMLElement>)=>keyboard(e,h)})
 return <section className="calibration-visual" aria-label="Calibrage visuel du clavier">
  <header><div><h4>Alignement visuel</h4><p>Le même cadre apparaît dans le canevas de SignalRGB.</p></div><span className={signalActive?'cal-live':'cal-off'}>{signalActive?'SignalRGB actif':'Envoi SignalRGB arrêté'}</span></header>
  {!signalActive&&<button className="secondary-btn" onClick={()=>document.getElementById('devices')?.scrollIntoView()}>Activer l’envoi dans Sortie physique</button>}
  <div className="cal-viewtabs">
   <button type="button" aria-pressed={spot==='__frame__'} onClick={()=>pick('__frame__')}>Cadre surligneur</button>
   <button type="button" aria-pressed={spot==='__rect__'} onClick={()=>pick('__rect__')}>Rectangle plein</button>
   <button type="button" aria-pressed={spot!=='__frame__'&&spot!=='__rect__'} onClick={()=>pick('Numpad5')}>Repère par touche</button>
  </div>
  <div ref={stage} className="cal-stage" data-testid="calibration-stage">
   <span className="cal-axis top">HAUT</span><span className="cal-axis bottom">BAS</span>
   <span className="cal-axis left">G</span><span className="cal-axis right">D</span>
   <div className={'cal-rect '+(spot==='__rect__'?'filled':'')} data-testid="calibration-rect" style={{left:r.x+'%',top:r.y+'%',width:r.w+'%',height:r.h+'%'}}>
    <button className="cal-drag" aria-label={names.move} title="Glisser pour déplacer le cadre" {...handlers('move')}><Move size={26}/><span>Déplacer</span></button>
    {handles.map(h=><button type="button" key={h} className={'cal-handle '+h} aria-label={names[h]} title={names[h]} {...handlers(h)}/>)}
   </div>
  </div>
  <div className="cal-dimensions"><strong>{fit.sx} × {fit.sy} %</strong><span>X {fit.dx} % · Y {fit.dy} %</span></div>
  <p className="cal-hint"><MousePointer2 size={16}/> Glisse le centre pour déplacer. Tire les poignées blanches pour redimensionner. Flèches du clavier : 1 %, Maj + flèches : 5 %.</p>
 </section>
}
