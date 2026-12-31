export type AudioLevels={bass:number;mids:number;treble:number;overall:number;bands?:number[];zones?:number[]}
export const ranges=[{name:'Sub',lo:35,hi:90},{name:'Basses',lo:90,hi:250},{name:'Bas médiums',lo:250,hi:800},{name:'Médiums',lo:800,hi:2500},{name:'Hauts médiums',lo:2500,hi:6000},{name:'Aigus',lo:6000,hi:12000}] as const
export const defaultFrequencyColors=['#ff2954','#ff981d','#f9ed32','#22e9a1','#24a9ff','#ae62ff']
const unit=(x:number)=>Math.max(0,Math.min(1,x))
const boost=(v:number)=>unit(Math.pow(v,.85)*1.24)
const bandEdges=Array.from({length:25},(_,i)=>35*(12000/35)**(i/24))
const demoBandZones=Array.from({length:24},(_,i)=>Math.max(0,ranges.findIndex(z=>35*(12000/35)**((i+.5)/24)<z.hi)))
const buffers=new WeakMap<AnalyserNode,Uint8Array<ArrayBuffer>>()
export function analyseBins(data:ArrayLike<number>,sampleRate:number,fft:number):AudioLevels{
 const step=sampleRate/fft
 const avg=(lo:number,hi:number)=>{
  const l=Math.max(1,Math.ceil(lo/step)),r=Math.min(data.length,Math.ceil(hi/step))
  if(r<=l)return 0
  let sum=0,peak=0
  for(let i=l;i<r;i++){sum+=data[i];peak=Math.max(peak,data[i])}
  return boost((sum/(r-l)*.75+peak*.25)/255)
 }
 const zones=ranges.map(z=>avg(z.lo,z.hi))
 const bass=avg(35,250),mids=avg(250,2500),treble=avg(2500,12000)
 const bands=Array.from({length:24},(_,i)=>avg(bandEdges[i],bandEdges[i+1]))
 return {bass,mids,treble,overall:(bass+mids+treble)/3,bands,zones}
}
export function readAudioLevels(analyser:AnalyserNode):AudioLevels{
 let data=buffers.get(analyser)
 if(!data||data.length!==analyser.frequencyBinCount){data=new Uint8Array(analyser.frequencyBinCount);buffers.set(analyser,data)}
 analyser.getByteFrequencyData(data)
 return analyseBins(data,analyser.context.sampleRate,analyser.fftSize)
}
export const silence=():AudioLevels=>({bass:0,mids:0,treble:0,overall:0,bands:Array(24).fill(0),zones:Array(6).fill(0)})
export function envelope(previous:AudioLevels,next:AudioLevels,dt:number,attack:number,release:number):AudioLevels{
 const rise=1-Math.exp(-Math.max(0,dt)/Math.max(1,attack)),fall=1-Math.exp(-Math.max(0,dt)/Math.max(1,release))
 const smooth=(a:number,b:number)=>a+(b-a)*(b>a?rise:fall)
 const array=(a:number[]|undefined,b:number[]|undefined,n:number)=>Array.from({length:n},(_,i)=>smooth(a?.[i]??0,b?.[i]??0))
 return {bass:smooth(previous.bass,next.bass),mids:smooth(previous.mids,next.mids),treble:smooth(previous.treble,next.treble),overall:smooth(previous.overall,next.overall),bands:array(previous.bands,next.bands,24),zones:array(previous.zones,next.zones,6)}
}
// Silent synthetic analysis data only, no music or sound is generated.
export function demoAudio(ms:number,focus=-1):AudioLevels{
 const t=ms/1000
 const zones=ranges.map((_,i)=>focus>=0?+(focus===i)*(.58+.35*Math.sin(t*5)**2):unit(.12+.72*(.5+.5*Math.sin(t*(3+i*.63)+i*1.6))**2))
 const bands=demoBandZones.map(i=>zones[i])
 const bass=(zones[0]+zones[1])/2,mids=(zones[2]+zones[3])/2,treble=(zones[4]+zones[5])/2
 return {bass,mids,treble,overall:(bass+mids+treble)/3,zones,bands}
}
