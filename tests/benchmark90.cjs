// Pass the path to the previous mapping.cjs, alongside its keys.json.
const old=require(require('node:path').resolve(process.argv[2]))
const current=require('../electron/mapping.cjs')
const {equalPixels}=require('../electron/lighting.cjs')
const keys=require('../electron/keys.json')
const d={name:'Pyro',type:5,leds:keys.flat().map(k=>({name:k.code.replace(/^(Key|Digit)/,'')})),zones:[]}
const grid=keys.map((row,r)=>row.map((_,c)=>[r,c,88]))
function measure(mapping,legacy){
 const start=performance.now()
 let last,total=0
 for(let n=0;n<10000;n++){
  grid[1][1][2]=n%256
  const p=mapping.mapPixels(d,grid,{mode:'auto'})
  if(legacy){
   const key=JSON.stringify(p)
   if(key!==last)last=key
   total+=JSON.parse(last)[17].blue
  }else{
   if(!equalPixels(last,p))last=p
   total+=last[17].blue
  }
 }
 return [Math.round(performance.now()-start),total]
}
for(let i=0;i<3;i++)console.log(measure(old,true),measure(current,false))
