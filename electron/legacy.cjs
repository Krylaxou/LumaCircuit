const shapes=require('./keys.json')
const lengths=[15,14,14,14,13,8]
// Exact 0.5.1 canvas geometry. Convert new calibrated grid by sampling its key positions.
const widths=[[],[1,1,1,1,1,1,1,1,1,1,1,1,1,2],[1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.5],[1.8,1,1,1,1,1,1,1,1,1,1,1,1,1.8],[2.2,1,1,1,1,1,1,1,1,1,1,1,2.2],[1,1,1,1,6,1,1,1]]
function legacyGrid(frame){
 const span=frame[0][0][0]===1?22.5:18.25
 return lengths.map((n,r)=>{
  const keys=shapes[r].filter(k=>k.x<span)
  if(frame[r].length!==keys.length+1)throw Error('Grille SignalRGB incorrecte')
  const w=Array.from({length:n},(_,i)=>widths[r][i]||1),total=w.reduce((a,b)=>a+b,0)
  let x=0
  return w.map(v=>{
   const pos=(x+v/2)/total*span;x+=v
   const i=keys.reduce((b,k,j)=>Math.abs(k.x+k.w/2-pos)<Math.abs(keys[b].x+keys[b].w/2-pos)?j:b,0)
   return frame[r][i+1]
  })
 })
}
module.exports={legacyGrid,lengths}
