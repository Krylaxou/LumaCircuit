const fs=require('node:fs'),path=require('node:path')
module.exports=function(legacy=false){
 const root=path.join(process.env.LOCALAPPDATA,'VortxEngine')
 const folders=fs.readdirSync(root).filter(n=>/^app-\d/.test(n)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
 const dir=folders.map(n=>path.join(root,n,'Signal-x64','Effects','Dynamic')).find(d=>fs.existsSync(d))
 if(!dir)throw Error('Dossier Effects/Dynamic introuvable.')
 const name=legacy==='split'?'LumaCircuit070Split.html':legacy===true?'LumaCircuit.html':'LumaCircuit064.html'
 const src=path.join(__dirname,name),dest=path.join(dir,name)
 if(!fs.existsSync(dest))fs.copyFileSync(src,dest,fs.constants.COPYFILE_EXCL)
 else if(!fs.readFileSync(dest).equals(fs.readFileSync(src)))throw Error('Fichier different deja present. Sauvegarde-le avant de le remplacer.')
}
