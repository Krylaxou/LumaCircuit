import {useEffect,useState} from 'react'
import {silence,envelope,ranges} from './engine/audio'
export function usePlayback(enabled:boolean,attack:number,release:number){
 const [on,setOn]=useState(false),[ready,mark]=useState(false),[message,note]=useState(''),[levels,update]=useState(silence)
 const set=(v:boolean)=>{setOn(v);if(!v)note('')}
 useEffect(()=>{
  if(!enabled){set(false);return}
  const api=window.lumaCircuit
  if(!on||!api?.onBands||!api.playback)return
  let alive=true,prev=silence(),last=performance.now(),dataAt=last
  const tick=(bytes:number[])=>{
   const bands=bytes.map(v=>v/255),zone=(low:number,high:number)=>Math.max(0,...bands.filter((_,i)=>{const hz=35*Math.pow(12000/35,(i+.5)/24);return hz>=low&&hz<high}))
   const bass=zone(35,250),mids=zone(250,2500),treble=zone(2500,12000),now=performance.now()
   prev=envelope(prev,{bass,mids,treble,overall:(bass+mids+treble)/3,bands,zones:ranges.map(z=>zone(z.lo,z.hi))},now-last,attack,release);last=now;update(prev)
  }
  note('Opening Windows playback…')
  const off=api.onBands(v=>{
   if(typeof v==='string'){if(v==='ready'){mark(true);note('Listening to Windows playback')}else{note(v);setOn(false)}}
   else{dataAt=performance.now();tick(v)}
  })
  api.playback(true).catch(()=>{if(alive){note('Could not open Windows playback.');setOn(false)}})
  const timer=setInterval(()=>{if(performance.now()-dataAt>150)tick(Array(24).fill(0))},100)
  return ()=>{alive=false;off();clearInterval(timer);void api.playback?.(false).catch(()=>{});mark(false);update(silence())}
 },[on,enabled,attack,release])
 return {on,set,ready,message,levels}
}
