import type {RGB} from './color'
export type Grid=RGB[][]
export type DisplaySource={id:string;name:string;displayId?:string;kind?:string}
export type Routes={keyboard:string;mouse:string;devices:Record<string,string>}
export const defaultRoutes:Routes={keyboard:'primary',mouse:'primary',devices:{}}
export type Samples=Record<string,Grid>
export const routeChoices=(sources:DisplaySource[])=>[{id:'primary',name:'Main screen captured'},{id:'cursor',name:'Slider screen'},{id:'all',name:'Average screens'},...sources.map(s=>({id:s.id,name:s.name}))]
export function routedGrid(samples:Samples,sources:DisplaySource[],route:string,cursor:string):Grid|undefined{
 const available=sources.filter(s=>samples[s.id])
 if(!available.length)return undefined
 const first=samples[available[0].id]
 if(route==='all'){
  const grids=available.map(s=>samples[s.id])
  return first.map((row,y)=>row.map((_,x)=>{const cs=grids.map(g=>g[y]?.[x]).filter(Boolean);return {r:cs.reduce((v,c)=>v+c.r,0)/cs.length,g:cs.reduce((v,c)=>v+c.g,0)/cs.length,b:cs.reduce((v,c)=>v+c.b,0)/cs.length}}))
 }
 const match=route==='cursor'?available.find(s=>s.displayId===cursor):available.find(s=>s.id===route)
 return match?samples[match.id]:first
}
export function mean(grid:number[][][]):number[]{const sum=[0,0,0];let n=0;for(const row of grid)for(const p of row){n++;p.forEach((v,i)=>sum[i]+=v)}return sum.map(v=>Math.round(v/Math.max(1,n)))}
export function signature(d:{name:string;count:number;names?:string[]}){return JSON.stringify([d.name,d.count,d.names??[]])}
export function restoreIndices(devices:{name:string;count:number;names?:string[]}[],saved:string[]){
 const wanted=new Set(saved),keys=devices.map(signature),counts=new Map<string,number>()
 for(const key of keys)counts.set(key,(counts.get(key)||0)+1)
 return keys.flatMap((key,i)=>wanted.has(key)&&counts.get(key)===1?[i]:[])
}

// Keep legacy selections/profile keys intact. Bind an additional opaque SDK
// identity only after an unambiguous restore or an explicit selection.
type OutputDevice={name:string;count:number;names?:string[];controllerKey?:string;safetyHold?:boolean}
export function readBindings(storage:Storage,key:string):Record<string,string>{
 try{
  const value=JSON.parse(storage.getItem(key+'-bindings')||'{}')
  if(value&&typeof value==='object'&&!Array.isArray(value))return value
 }catch{}
 return {}
}
export function boundIndices(devices:OutputDevice[],saved:string[],bindings:Record<string,string>){
 return restoreIndices(devices,saved).filter(i=>{
  const d=devices[i],bound=bindings[signature(d)]
  return !d.safetyHold&&(!bound||bound===d.controllerKey)
 })
}
export function saveBindings(storage:Storage,key:string,devices:OutputDevice[],saved:string[],indices:number[]){
 const previous=readBindings(storage,key)
 const next:Record<string,string>={}
 for(const sig of saved)if(previous[sig])next[sig]=previous[sig]
 for(const i of indices){
  const device=devices[i]
  if(device?.controllerKey&&saved.includes(signature(device)))next[signature(device)]=device.controllerKey
 }
 if(JSON.stringify(previous)!==JSON.stringify(next))storage.setItem(key+'-bindings',JSON.stringify(next))
}
