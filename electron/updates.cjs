// Stable Windows releases only. No renderer-supplied URL, filename or command.
const fs=require('node:fs/promises')
const path=require('node:path')
const {createHash}=require('node:crypto')
const owner='Krylaxou',ownerId=113358784,repo=owner+'/LumaCircuit'
const api='https://api.github.com/repos/'+repo
const site='https://github.com/'+repo+'/releases'
const maxBytes=384*1024*1024
function newer(next,current){
 const valid=/^(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})$/
 if(!valid.test(next)||!valid.test(current))return false
 const a=next.split('.').map(Number),b=current.split('.').map(Number)
 for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i]
 return false
}
function releaseInfo(data,current){
 const tag=data?.tag_name
 if(data?.draft!==false||data?.prerelease!==false||typeof tag!=='string'||!tag.startsWith('v')||!newer(tag.slice(1),'0.0.0'))throw Error('Publication stable non reconnue.')
 const version=tag.slice(1)
 if(!newer(version,current))return {status:'current'}
 const file='LumaCircuit-Setup-'+version+'.exe'
 const found=data.assets?.filter(a=>a.name===file&&a.state==='uploaded')||[]
 if(found.length!==1)throw Error('Installateur de la publication indisponible.')
 const a=found[0],url=site+'/download/'+tag+'/'+file
 if(a.browser_download_url!==url||!Number.isSafeInteger(a.size)||a.size<1024||a.size>maxBytes||!/^sha256:[a-f0-9]{64}$/.test(a.digest))throw Error('Impossible de vérifier le fichier publié.')
 return {status:'available',version,file,url,size:a.size,hash:a.digest.slice(7)}
}
async function requestJson(url,get){
 const res=await get(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:'application/vnd.github+json','User-Agent':'LumaCircuit-Updates'}})
 if(res.status===404)return null
 if(!res.ok)throw Error('Vérification indisponible. Réessaie plus tard.')
 let n=0,parts=[]
 for await(const buf of res.body){
  n+=buf.length
  if(n>1024*1024)throw Error('Réponse trop longue.')
  parts.push(buf)
 }
 return JSON.parse(Buffer.concat(parts).toString('utf8'))
}
async function check(current,get=fetch){
 const project=await requestJson(api,get)
 if(!project)return {status:'unpublished'}
 if(project.full_name!==repo||project.owner?.id!==ownerId||project.private!==false||project.archived!==false)throw Error('Dépôt officiel non reconnu.')
 const data=await requestJson(api+'/releases/latest',get)
 return data?releaseInfo(data,current):{status:'unpublished'}
}
async function download(info,root,get=fetch,progress=()=>{}){
 if(!info||info.status!=='available')throw Error('Vérifie à nouveau les mises à jour.')
 const signal=AbortSignal.timeout(300000)
 let res=await get(info.url,{redirect:'manual',signal})
 if([301,302,303,307,308].includes(res.status)){
  const target=new URL(res.headers.get('location'))
  await res.body?.cancel()
  if(!['https://release-assets.githubusercontent.com','https://objects.githubusercontent.com'].includes(target.origin)||target.username||target.password)throw Error('Redirection refusée.')
  res=await get(target.href,{redirect:'error',signal})
 }
 if(res.status!==200)throw Error('Téléchargement impossible.')
 await fs.mkdir(root,{recursive:true})
 const dir=await fs.mkdtemp(path.join(root,'LumaCircuit-'))
 const dest=path.join(dir,info.file),tmp=dest+'.part'
 try{
  const file=await fs.open(tmp,'wx',0o600)
  const hash=createHash('sha256');let n=0,last=-1
  try{
   for await(const chunk of res.body){
    n+=chunk.length
    if(n>info.size)throw Error('Taille incorrecte.')
    hash.update(chunk)
    await file.writeFile(chunk)
    const pct=Math.floor(n*100/info.size)
    if(pct!==last){last=pct;progress(pct)}
   }
   await file.sync()
  }finally{await file.close()}
  if(n!==info.size||hash.digest('hex')!==info.hash)throw Error('Fichier incomplet ou modifié. Téléchargement annulé.')
  if(process.platform==='win32')await fs.writeFile(tmp+':Zone.Identifier','[ZoneTransfer]\r\nZoneId=3\r\n')
  await fs.rename(tmp,dest)
  return dest
 }catch(e){await fs.rm(dir,{recursive:true,force:true});throw e}
}
function attach({app,ipcMain,shell,valid}){
 let info=null,busy=false,ready=null
 ipcMain.handle('updates:check',async e=>{
  if(!valid(e)||busy)throw Error('Vérification déjà en cours.')
  busy=true;info=null;ready=null
  try{
   info=await check(app.getVersion())
   const {status,version,size}=info
   return {status,version,size}
  }finally{busy=false}
 })
 ipcMain.handle('updates:download',async(e,version)=>{
  if(!valid(e)||busy||!info||info.status!=='available'||version!==info.version)throw Error('Version indisponible.')
  busy=true
  try{
   ready=await download(info,app.getPath('downloads'),fetch,pct=>{
    if(!e.sender.isDestroyed())e.sender.send('updates:progress',pct)
   })
   shell.showItemInFolder(ready)
  }finally{busy=false}
 })
 ipcMain.handle('updates:show',e=>{if(valid(e)&&ready)shell.showItemInFolder(ready)})
}
module.exports={attach,check,newer,releaseInfo,download}
