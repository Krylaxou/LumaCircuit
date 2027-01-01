import {mix,type RGB} from './color'
import type {Samples,Grid} from './routing'
// Retain immutable state when smoothing produces exactly the same RGB bytes.
export function smoothColor(old:RGB,next:RGB,amount:number):RGB{
 const result=mix(old,next,amount)
 return result.r===old.r&&result.g===old.g&&result.b===old.b?old:result
}
export function smoothGrid(old:Grid|undefined,next:Grid,amount:number):Grid{
 let changed=!old||old.length!==next.length
 const result=next.map((row,i)=>{
  const prior=old?.[i];let rowChanged=!prior||prior.length!==row.length
  const pixels=row.map((color,j)=>{
   const previous=prior?.[j]
   const value=smoothColor(previous??color,color,amount)
   if(value!==previous)rowChanged=true
   return value
  })
  if(rowChanged)changed=true
  return rowChanged?pixels:prior!
 })
 return changed?result:old!
}
export function smoothSamples(old:Samples,next:Samples,amount:number):Samples{
 const ids=Object.keys(next)
 let changed=ids.length!==Object.keys(old).length
 const entries=ids.map(id=>{
  const grid=smoothGrid(old[id],next[id],amount)
  if(grid!==old[id])changed=true
  return [id,grid] as const
 })
 return changed?Object.fromEntries(entries):old
}
