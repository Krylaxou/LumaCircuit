export type Settings=Record<string,unknown>
export type NamedProfile={id:string;name:string;schema:number;settings:Settings}
const key='lc70-profiles'
const legacy='lumacircuit-profile'
export function normalize(raw:unknown):NamedProfile|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const v=raw as Record<string,unknown>
 const settings=v.settings&&typeof v.settings==='object'&&!Array.isArray(v.settings)?v.settings as Settings:v
 if(!['screen','audio','reactive','wave'].includes(String(settings.mode)))return null
 return {id:typeof v.id==='string'&&v.id.length<100?v.id:crypto.randomUUID(),name:typeof v.name==='string'?v.name.trim().slice(0,80)||'Imported profile':'Imported profile',schema:typeof v.schema==='number'?v.schema:1,settings}
}
export function readProfiles(storage:Storage):NamedProfile[]{
 try{const data=JSON.parse(storage.getItem(key)||'null');if(Array.isArray(data))return data.map(normalize).filter((p):p is NamedProfile=>!!p)
 const old=normalize(JSON.parse(storage.getItem(legacy)||storage.getItem('alex-rgb-profile')||'null'));return old?[{...old,name:'Previous Profile'}]:[]}catch{return []}
}
export function writeProfiles(storage:Storage,items:NamedProfile[]){storage.setItem(key,JSON.stringify(items))}
export function renameProfile(items:NamedProfile[],id:string,name:string){const clean=name.trim().slice(0,80);return clean?items.map(p=>p.id===id?{...p,name:clean}:p):items}
export function makeProfile(name:string,settings:Settings,id=crypto.randomUUID()):NamedProfile{return {id,name:name.trim().slice(0,80)||'New profile',schema:1,settings}}
