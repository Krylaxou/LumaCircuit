// Output post-processing shared by every effect; levels are relative to the global brightness.
type RGB={r:number;g:number;b:number}
export type Tone={minimum:number;background:'fixed'|'complement'|'same'|'palette'|'rgb',color:string,saturation:number,contrast:number}
export const defaultTone:Tone={minimum:15,background:'fixed',color:'#b8d9ff',saturation:135,contrast:20}
export const defaultTones=()=>({screen:{...defaultTone},audio:{...defaultTone},reactive:{...defaultTone},wave:{...defaultTone}})
const clamp=(v:number,min=0,max=255)=>Math.max(min,Math.min(max,v))
const peak=(c:RGB)=>Math.max(c.r,c.g,c.b)
const low=(c:RGB)=>Math.min(c.r,c.g,c.b)
const scale=(c:RGB,n:number):RGB=>({r:c.r*n,g:c.g*n,b:c.b*n})
const fromHex=(s:string):RGB=>({r:parseInt(s.slice(1,3),16),g:parseInt(s.slice(3,5),16),b:parseInt(s.slice(5,7),16)})
const invertHue=(c:RGB):RGB=>{const sum=peak(c)+low(c);return {r:sum-c.r,g:sum-c.g,b:sum-c.b}}
function enhancer(t:Tone){
 const factor=1+clamp(t.contrast,0,100)/100
 const sat=clamp(t.saturation,0,200)/100
 return (c:RGB):RGB=>{
  const hi=peak(c),lo=low(c),gray=(hi+lo)/2
  // The exponent is evaluated once per pixel instead of once per channel.
  const amplitude=Math.pow(hi/255,factor-1)
  return {r:clamp((gray+(c.r-gray)*sat)*amplitude),g:clamp((gray+(c.g-gray)*sat)*amplitude),b:clamp((gray+(c.b-gray)*sat)*amplitude)}
 }
}
export function enhance(c:RGB,t:Tone):RGB{return enhancer(t)(c)}
export function applyTone(raw:RGB[][],t:Tone,reference:RGB,brightness:number,base?:(u:number)=>RGB):number[][][]{
 const master=clamp(brightness,0,100)/100
 if(master===0)return raw.map(row=>row.map(()=>[0,0,0]))
 const transform=enhancer(t)
 const grid=raw.map(r=>r.map(transform))
 let r=0,g=0,b=0,w=0
 if(t.background==='same'||t.background==='complement')for(const row of grid)for(const c of row){
  const weight=(peak(c)-low(c))/255
  r+=c.r*weight;g+=c.g*weight;b+=c.b*weight;w+=weight
 }
 let dominant=w?{r:r/w,g:g/w,b:b/w}:reference
 if(peak(dominant)-low(dominant)<12)dominant=reference
 if(peak(dominant)-low(dominant)<12)dominant={r:0,g:100,b:255}
 const fixed=fromHex(/^#[0-9a-f]{6}$/i.test(t.color)?t.color:defaultTone.color)
 const chosen=t.background==='fixed'?fixed:t.background==='complement'?invertHue(dominant):dominant
 const hue=peak(chosen)>0?scale(chosen,1/peak(chosen)):{r:1,g:1,b:1}
 const floor=255*clamp(t.minimum,0,100)/100
 return grid.map(row=>row.map((c,j)=>{
  const ink=base?base(j/Math.max(1,row.length-1)):null
  const fill=ink&&peak(ink)>0?scale(ink,1/peak(ink)):hue
  const hi=peak(c),amount=Math.max(0,floor-hi)
  // Smoothly fill quiet pixels without desaturating bright effects.
  let out={r:clamp(c.r+fill.r*amount),g:clamp(c.g+fill.g*amount),b:clamp(c.b+fill.b*amount)}
  if(peak(out)<floor&&peak(out)>0)out=scale(out,floor/peak(out))
  return [Math.round(clamp(out.r*master)),Math.round(clamp(out.g*master)),Math.round(clamp(out.b*master))]
 }))
}
