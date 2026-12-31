import type {RGB} from './color'
export type Grid=RGB[][]
export type DisplaySource={id:string;name:string;displayId?:string;kind?:string}
export type Routes={keyboard:string;mouse:string;devices:Record<string,string>}
export const defaultRoutes:Routes={keyboard:'primary',mouse:'primary',devices:{}}
export type Samples=Record<string,Grid>
export const routeChoices=(sources:DisplaySource[])=>[{id:'primary',name:'Écran principal capturé'},{id:'cursor',name:'Écran du curseur'},{id:'all',name:'Moyenne des écrans'},...sources.map(s=>({id:s.id,name:s.name}))]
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
export function restoreIndices(devices:{name:string;count:number;names?:string[]}[],saved:string[]){return devices.flatMap((d,i)=>saved.includes(signature(d))&&devices.filter(x=>signature(x)===signature(d)).length===1?[i]:[])}
