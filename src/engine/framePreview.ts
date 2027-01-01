import type {Fit} from '../Board'
type Key={x:number,w:number,h:number,code:string}
export function framePreview(rows:Key[][],fit:Fit,spot:string){
 const width=fit.full?22.5:18.25
 const left=(100-fit.sx)/2+fit.dx,top=(100-fit.sy)/2+fit.dy
 return rows.map((row,i)=>row.map(key=>{
  if(spot!=='__frame__'&&spot!=='__rect__')return key.code===spot?[0,210,255]:[0,0,0]
  const x=(key.x+key.w/2)*100/width,y=(i+key.h/2)*100/rows.length
  const dx=Math.min(x-left,left+fit.sx-x),dy=Math.min(y-top,top+fit.sy-y)
  if(dx<0||dy<0)return [0,0,0]
  if(spot==='__frame__'&&(dx<100/width||dy<100/rows.length))return [255,225,0]
  return [0,90,225]
 }))
}
export function projectScreen(source:number[][][],rows:Key[][],fit:Fit){
 const span=fit.full?22.5:18.25,left=(100-fit.sx)/2+fit.dx,top=(100-fit.sy)/2+fit.dy
 return rows.map((row,i)=>row.map(key=>{
  const u=((key.x+key.w/2)*100/span-left)/fit.sx,v=((i+key.h/2)*100/rows.length-top)/fit.sy
  if(u<0||u>=1||v<0||v>=1)return [0,0,0]
  const y=Math.min(source.length-1,Math.floor(v*source.length)),line=source[y]
  if(!line?.length)return [0,0,0]
  const geometry=rows[y]
  if(!geometry?.length||geometry.length!==line.length)return line[Math.min(line.length-1,Math.floor(u*line.length))]
  let nearest=0
  for(let n=1;n<geometry.length;n++)if(Math.abs(geometry[n].x+geometry[n].w/2-u*span)<Math.abs(geometry[nearest].x+geometry[nearest].w/2-u*span))nearest=n
  return line[nearest]
 }))
}
