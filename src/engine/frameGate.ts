// Do not suppress a new frame or one that the SDK has not yet processed.
// A bounded heartbeat keeps connection/ownership checks active even when idle.
export function createFrameGate(heartbeatMs=500){
 let previous:readonly unknown[]|undefined,at=-Infinity
 return {
  shouldSend(inputs:readonly unknown[],now:number){
   return !previous||now-at>=heartbeatMs||inputs.length!==previous.length||inputs.some((v,i)=>!Object.is(v,previous![i]))
  },
  complete(inputs:readonly unknown[],now:number,settled:boolean){
   previous=settled?inputs:undefined
   at=now
  }
 }
}
