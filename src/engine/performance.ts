export const profiles={
 potato:{label:'Potato PC',hz:15,signalHz:10,openCap:10,fft:2048,screenEvery:200,screenWidth:120,screenHeight:60,glow:false},
 normal:{label:'Normal',hz:30,signalHz:20,openCap:25,fft:4096,screenEvery:100,screenWidth:240,screenHeight:120,glow:true},
 fluid:{label:'Fluid',hz:45,signalHz:30,openCap:25,fft:4096,screenEvery:66,screenWidth:240,screenHeight:120,glow:true}
} as const
export type PerformanceMode=keyof typeof profiles
export function performanceMode(v:unknown):PerformanceMode{return typeof v==='string'&&Object.hasOwn(profiles,v)?v as PerformanceMode:'normal'}
// The video track is not used by a hidden non-screen effect. Keep it alive at
// a lower rate, preserving the audio track and restoring normal capture on return.
export function captureRate(profile:typeof profiles[PerformanceMode],mode:string,visible:boolean){
 return !visible&&mode!=='screen'?{ideal:5,max:5}:{ideal:Math.min(30,profile.hz),max:Math.min(60,profile.hz)}
}
