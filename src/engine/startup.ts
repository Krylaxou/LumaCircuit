import type {NamedProfile} from './profiles'
import {signature} from './routing'

export type BootPlan={fallback:string,configs:Record<string,string>}
export const bootKey='lc96-startup'
export const emptyPlan=():BootPlan=>({fallback:'',configs:{}})
export function cleanPlan(plan:BootPlan,profiles:NamedProfile[]):BootPlan{
 const ids=new Set(profiles.map(p=>p.id))
 return {fallback:ids.has(plan.fallback)?plan.fallback:'',configs:Object.fromEntries(Object.entries(plan.configs).filter(([k,v])=>k.startsWith('[')&&ids.has(v)))}
}
export function readPlan(storage:Storage,profiles:NamedProfile[]){
 try{return cleanPlan(JSON.parse(storage.getItem(bootKey)||'null'),profiles)}catch{return emptyPlan()}
}
export function configKeyFor(backend:string,devices:{name:string,count:number,names?:string[]}[]){
 const parts=devices.filter(d=>d.count>0).map(signature).sort()
 return parts.length&&new Set(parts).size===parts.length?JSON.stringify([backend,...parts]):''
}
export function selection(storage:Storage,key:string):string[]{
 try{
  const arr=JSON.parse(storage.getItem(key)||'[]')
  return Array.isArray(arr)?Array.from(new Set(arr.filter((k):k is string=>typeof k==='string'&&k.length>0))):[]
 }catch{return []}
}
