const fs=require('node:fs'),path=require('node:path')
function migrateProfile(root,current){
 const stable=path.join(root,'LumaCircuit')
 const target=path.join(stable,'Local Storage')
 fs.mkdirSync(stable,{recursive:true})
 if(fs.existsSync(target))return stable
 // Copy only local preferences; never modify the original version's data.
 const candidates=[current,...['LumaCircuit 0.6.4','LumaCircuit 0.6.3','LumaCircuit 0.6.2','lumacircuit-preview6'].map(n=>path.join(root,n))]
 const from=candidates.map(p=>path.join(p,'Local Storage')).find(p=>p!==target&&fs.existsSync(path.join(p,'leveldb')))
 if(!from)return stable
 const tmp=fs.mkdtempSync(path.join(stable,'.migration-'))
 try{
  const dest=path.join(tmp,'Local Storage')
  fs.cpSync(from,dest,{recursive:true,filter:f=>path.basename(f)!=='LOCK'})
  if(!fs.existsSync(target))fs.renameSync(dest,target)
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
 return stable
}
module.exports={migrateProfile}
