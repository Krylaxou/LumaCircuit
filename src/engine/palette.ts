import {mix,hslToRgb,type RGB} from './color'
export type Stop={color:string,at:number}
export type Palette={a:string,b:string,c:string,three:boolean,hue:number,stops?:Stop[],steps?:boolean,rainbow?:boolean}
export const initial:Palette={a:'#55d8ff',b:'#ab50ff',c:'#ff4f96',three:false,hue:0}
export function valid(s:unknown):s is string{return typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s)}
export function validStops(a:any):a is Stop[]{
 return Array.isArray(a)&&a.length>0&&a.length<=16&&a.every((s,i)=>valid(s?.color)&&Number.isFinite(s.at)&&s.at>=0&&s.at<=1&&(!i||s.at>a[i-1].at))
}
export function space(colors:string[]){return colors.map((color,i)=>({color,at:i/Math.max(1,colors.length-1)}))}
export function stops(p:Palette){return validStops(p.stops)?p.stops:space(p.three?[p.a,p.b,p.c]:[p.a,p.b])}
export function normalizePalette(value:any,three=false):Palette{
 const p={...initial,three:typeof value?.three==='boolean'?value.three:three,hue:Number.isFinite(value?.hue)?Math.max(-180,Math.min(180,value.hue)):0,steps:value?.steps===true,rainbow:value?.rainbow===true}
 for(const k of ['a','b','c'] as const)if(valid(value?.[k]))p[k]=value[k]
 return validStops(value?.stops)?withStops(p,value.stops):p
}
export function withStops(p:Palette,list:Stop[]):Palette{
 const [a,b=a,c=b]=list.map(s=>s.color)
 return {...p,a,b,c,three:list.length>=3,stops:list.map(({at,color})=>({at,color}))}
}
export function hex(c:RGB){
 return [c.r,c.g,c.b].reduce((s,n)=>s+Math.round(n).toString(16).padStart(2,'0'),'#')
}
export function hsl(hex:string){
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2
 const h=!d?0:max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d
 return {h:h*60,s:d?d/(1-Math.abs(2*l-1)):0,l}
}
export function tint(color:string,degrees:number){
 const {h,s,l}=hsl(color)
 return hslToRgb(h+degrees,s,l)
}
export function gradient(p:Palette){
 if(!validStops(p.stops)&&!p.steps){
  const [a,b,c]=[p.a,p.b,p.c].map(s=>tint(s,p.hue))
  return (x:number)=>!p.three?mix(a,b,x):x<.5?mix(a,b,x*2):mix(b,c,x*2-1)
 }
 const list=stops(p),inks=list.map(k=>tint(k.color,p.hue)),last=list.length-1
 return (x:number)=>{
  if(x<=list[0].at||!last)return inks[0]
  if(x>=list[last].at)return inks[last]
  let lo=0,hi=last
  while(hi-lo>1){const mid=(lo+hi)>>1;if(list[mid].at<=x)lo=mid;else hi=mid}
  const f=(x-list[lo].at)/(list[hi].at-list[lo].at)
  return p.steps?inks[f<.5?lo:hi]:mix(inks[lo],inks[hi],f)
 }
}
export function decodePalette(v:any){
 if(v?.format!=='LumaCircuit.palette'||v.version!==1||!validStops(v.palette?.stops))throw Error('Invalid palette')
 return normalizePalette(v.palette)
}
