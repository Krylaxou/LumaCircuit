type Pixel={red:number,green:number,blue:number}
type Frames=Record<number,Pixel[]>
// Keep unchanged preview state stable; physical frame cadence stays unchanged.
export function samePreviewFrames(a:Frames,b:Frames){
 const keys=Object.keys(a)
 if(keys.length!==Object.keys(b).length)return false
 return keys.every(k=>{
  const x=a[Number(k)],y=b[Number(k)]
  return !!y&&x.length===y.length&&x.every((p,i)=>p.red===y[i].red&&p.green===y[i].green&&p.blue===y[i].blue)
 })
}
