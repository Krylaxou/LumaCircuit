import {defaultFit,type Fit} from '../Board'
export function readCalibration(raw:string|null):Fit{
 let data
 try{data=JSON.parse(raw||'{}')}catch{return {...defaultFit}}
 if(!data||typeof data!=='object')return {...defaultFit}
 const result={...defaultFit,swap:{} as Record<string,string>}
 for(const key of ['full','rectangle'] as const)if(typeof data[key]==='boolean')result[key]=data[key]
 for(const [key,min,max] of [['sx',20,170],['sy',20,170],['dx',-50,50],['dy',-50,50],['padX',-15,15],['padY',-20,20]] as const){
  if(Number.isFinite(data[key]))result[key]=Math.max(min,Math.min(max,data[key]))
 }
 if(data.swap&&typeof data.swap==='object')for(const [key,value] of Object.entries(data.swap)){
  if(typeof value==='string'&&/^[A-Za-z0-9]{1,30}$/.test(key)&&key!=='constructor')result.swap[key]=value
 }
 return result
}
