'use strict';
// OpenRGB is an independent GPLv2 program. LumaCircuit downloads its official
// portable release only on request, and talks to it through its loopback SDK.
// No third-party binary is distributed in this package.
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),net=require('node:net')
const {spawn,execFile}=require('node:child_process')
const {pipeline}=require('node:stream/promises')
const yauzl=require('yauzl')
const VERSION='1.0',PORT=16742
const {RELEASE_URL,FALLBACK_URL,EXPECTED_SHA256,MAX_ARCHIVE,hashFile,verifyHash,trustedUrl,limiter,downloadArchive}=require('./engine-download.cjs')
const RELEASE_PAGE='https://openrgb.org/releases.html'
const MAX_EXPANDED=650*1024*1024,MAX_ENTRIES=3000
const pause=ms=>new Promise(r=>setTimeout(r,ms))
function safeRelative(raw){
 // Windows treats trailing dots, spaces, device names, ADS and backslashes
 // specially. Reject them rather than let an archive escape its staging area.
 if(typeof raw!=='string'||raw.length>230||raw.includes('\\')||raw.startsWith('/')||/[:\x00-\x1f<>|"*?]/.test(raw))throw Error('Chemin ZIP invalide')
 const clean=raw.endsWith('/')?raw.slice(0,-1):raw
 const parts=clean.split('/')
 if(parts.some(p=>!p||p==='.'||p==='..'||/[. ]$/.test(p)||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(p)))throw Error('Chemin ZIP interdit')
 return parts.join('/')
}
const within=(root,rel)=>{const base=path.resolve(root),result=path.resolve(base,...safeRelative(rel).split('/'));if(!result.startsWith(base+path.sep))throw Error('Chemin hors dossier');return result}
async function assertPortableExe(file){
 const h=await fsp.open(file,'r')
 try{
  const header=Buffer.alloc(64)
  if((await h.read(header,0,64,0)).bytesRead!==64||header.toString('ascii',0,2)!=='MZ')throw Error('OpenRGB.exe n’est pas un exécutable Windows')
  const offset=header.readUInt32LE(60)
  if(offset<64||offset>1024*1024)throw Error('En-tête PE incorrect')
  const pe=Buffer.alloc(6)
  if((await h.read(pe,0,6,offset)).bytesRead!==6||pe.readUInt32LE(0)!==0x4550||pe.readUInt16LE(4)!==0x8664)throw Error('Archive OpenRGB Windows x64 nécessaire')
 }finally{await h.close()}
}
async function extractPortable(zipFile,root){
 const size=(await fsp.stat(zipFile)).size
 if(size<22||size>MAX_ARCHIVE)throw Error('Archive ZIP vide ou trop volumineuse')
 const zip=await new Promise((resolve,reject)=>yauzl.open(zipFile,{lazyEntries:true,strictFileNames:true,validateEntrySizes:true},(err,z)=>err?reject(err):resolve(z)))
 const files=[],seen=new Set();let total=0,count=0
 await new Promise((resolve,reject)=>{
  let failed=false
  const fail=e=>{if(failed)return;failed=true;try{zip.close()}catch{}reject(e)}
  zip.on('error',fail);zip.on('end',()=>{if(!failed)resolve()})
  zip.on('entry',entry=>{
   ;(async()=>{
    if(++count>MAX_ENTRIES)throw Error('Trop d’entrées ZIP')
    const rel=safeRelative(entry.fileName),key=rel.toLowerCase(),dir=entry.fileName.endsWith('/')
    if(seen.has(key))throw Error('Entrée ZIP dupliquée');seen.add(key)
    const unixType=(entry.externalFileAttributes>>>16)&0xf000
    if(unixType&&unixType!==(dir?0x4000:0x8000))throw Error('Lien ou fichier spécial dans le ZIP')
    if(entry.generalPurposeBitFlag&1)throw Error('ZIP chiffré non accepté')
    const target=within(root,rel)
    if(dir){await fsp.mkdir(target,{recursive:true});return}
    total+=entry.uncompressedSize
    if(total>MAX_EXPANDED)throw Error('Taille décompressée trop élevée')
    await fsp.mkdir(path.dirname(target),{recursive:true})
    const stream=await new Promise((yes,no)=>zip.openReadStream(entry,(err,s)=>err?no(err):yes(s)))
    await pipeline(stream,limiter(entry.uncompressedSize),fs.createWriteStream(target,{flags:'wx'}))
    files.push({path:rel,sha256:await hashFile(target)})
   })().then(()=>{if(!failed)zip.readEntry()},fail)
  })
  zip.readEntry()
 })
 const executables=files.filter(f=>path.posix.basename(f.path).toLowerCase()==='openrgb.exe')
 if(executables.length!==1)throw Error('Le ZIP doit contenir exactement un OpenRGB.exe portable')
 await assertPortableExe(within(root,executables[0].path))
 return {exe:executables[0].path,files}
}
const families=require('./coexist.json').map(f=>({...f,proc:new RegExp(f.process,'i'),led:f.devices?new RegExp(f.devices,'i'):null}))
function advisoryNames(list){
 return [...new Set(list.filter(p=>families.some(f=>f.proc.test(p.name))).map(p=>p.name))].sort()
}
function classifyProcesses(list,ownPid){
 const competing=/^(openrgb(?:[-_].*)?|signalrgb.*|whirlwindfx.*|icue.*|corsair[ ._-]?service.*|roccat.*swarm.*|swarm(?:[ _-]?ii)?(?:_monitor)?|lightingservice|ledkeeper2|rgbfusion|rgblightcontrol|razer[ _-]?(?:synapse|chroma|appengine).*|lghub.*)\.exe$/i

 const passive=new Set(['lghub_updater.exe','lghub_system_tray.exe'])
 return [...new Set(list.filter(p=>p.pid!==ownPid&&!passive.has(p.name.toLowerCase())&&competing.test(p.name)&&!families.some(f=>f.proc.test(p.name))).map(p=>p.name))].sort()
}
function listProcesses(){
 const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','tasklist.exe')
 return new Promise((resolve,reject)=>execFile(exe,['/FO','CSV','/NH'],{windowsHide:true,timeout:10000,maxBuffer:2*1024*1024},(err,out)=>{
  if(err)return reject(Error('Impossible de vérifier les logiciels RGB Windows.'))
  const list=String(out).split(/\r?\n/).flatMap(line=>{const m=line.match(/^"([^"]+)","(\d+)"/);return m?[{name:m[1],pid:Number(m[2])}]:[]})
  if(!list.length)return reject(Error('Liste des processus Windows illisible.'))
  resolve(list)
 }))
}
function portOpen(port=PORT){return new Promise(resolve=>{const s=net.createConnection({host:'127.0.0.1',port});let done=false;const finish=v=>{if(!done){done=true;s.destroy();resolve(v)}};s.setTimeout(350,()=>finish(false));s.once('connect',()=>finish(true));s.once('error',()=>finish(false))})}
function parseListeners(stdout,port=PORT){
 const suffix=':'+port
 return String(stdout).split(/\r?\n/).flatMap(line=>{
  const parts=line.trim().split(/\s+/)
  if(parts.length<5||parts[0]!=='TCP'||!parts[1].endsWith(suffix)||!/(?:^0\.0\.0\.0:0$|^\[::\]:0$)/.test(parts[2]))return []
  const pid=Number(parts.at(-1));if(!Number.isInteger(pid)||pid<=0)return []
  return [{address:parts[1].slice(0,-suffix.length),pid}]
 })
}
function isOwnedLoopback(list,pid){return list.length>0&&list.some(x=>x.address==='127.0.0.1'&&x.pid===pid)&&list.every(x=>x.pid===pid&&['127.0.0.1','[::1]'].includes(x.address))}
function verifyListener(pid,port=PORT){
 const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','netstat.exe')
 return new Promise((resolve,reject)=>execFile(exe,['-ano'],{windowsHide:true,timeout:10000,maxBuffer:4*1024*1024},(err,out)=>{if(err)return reject(Error('Impossible de vérifier le port local du moteur.'));resolve(isOwnedLoopback(parseListeners(out,port),pid))}))
}
class ManagedEngine{
 constructor({base,platform=process.platform,processList=listProcesses,spawnProcess=spawn,checkPort=portOpen,checkListener=verifyListener,wait=pause,download=downloadArchive,expectedHash=EXPECTED_SHA256,watchMs=15000,startAttempts=75}){
  this.base=base;this.root=path.join(base,'openrgb-'+VERSION);this.platform=platform
  this.processList=processList;this.spawnProcess=spawnProcess;this.checkPort=checkPort;this.checkListener=checkListener;this.wait=wait;this.download=download;this.expectedHash=expectedHash;this.watchMs=watchMs;this.startAttempts=startAttempts
  this.child=null;this.phase='idle';this.message='';this.progress=null;this.conflicts=[];this.advisories=[];this.busy=false;this.abort=null;this.watch=null;this.generation=0;this.quitting=false
 }
 manifest(){try{const v=JSON.parse(fs.readFileSync(path.join(this.root,'manifest.json'),'utf8'));return v.version===VERSION&&typeof v.exe==='string'&&Array.isArray(v.files)&&v.files.length>0?v:null}catch{return null}}
 status(){
  const m=this.manifest()
  return {installed:!!m,available:this.platform==='win32',running:!!this.child&&this.phase==='running',busy:this.busy,phase:this.phase,message:this.message,progress:this.progress,conflicts:this.conflicts,advisories:this.advisories,version:VERSION,port:PORT,source:m?.source||null,verified:!!m&&m.archiveSha256===this.expectedHash,expectedSha256:this.expectedHash,sha256:m?.archiveSha256||null,releasePage:RELEASE_PAGE}
 }
 assertWindows(){if(this.platform!=='win32')throw Error('Moteur matériel disponible sous Windows x64.')}
 reserved(device){
  const name=[device.vendor,device.name,device.location].join(' ')
  return families.find(f=>f.led?.test(name)&&this.advisories.some(n=>f.proc.test(n)))?.title
 }
 async diagnose(){
  this.assertWindows()
  const list=await this.processList()
  this.advisories=advisoryNames(list)
  this.conflicts=classifyProcesses(list,this.child?.pid)
  if(this.child&&this.phase==='running'&&this.conflicts.length){
    this.stop();this.phase='error';this.message='Moteur arrêté pour éviter un conflit RGB · '+this.conflicts.join(', ')
  }
  if(!this.conflicts.length&&this.phase==='error'&&/conflit RGB|Ferme ces logiciels RGB/i.test(this.message)){
    this.message='';this.phase='idle'
  }
  return this.status()
 }
 async install(importPath=null,repair=false){
  this.assertWindows()
  if(this.quitting||this.busy||this.child)throw Error('Arrête le moteur avant l’installation.')
  if(this.manifest()&&!repair)return this.status()
  this.busy=true;this.phase='installing';this.message='Préparation du moteur officiel…';this.progress=null
  const abort=this.abort=new AbortController()
  const timer=setTimeout(()=>abort.abort(),180000);let stage,previous
  try{
   await fsp.mkdir(this.base,{recursive:true})
   stage=await fsp.mkdtemp(path.join(this.base,'stage-'))
   const zip=path.join(stage,'release.zip'),data=path.join(stage,'data');let source='import'
   if(importPath){
    const stat=await fsp.stat(importPath);if(!stat.isFile()||stat.size>MAX_ARCHIVE||stat.size<22)throw Error('Archive ZIP non valide')
    await pipeline(fs.createReadStream(importPath),limiter(MAX_ARCHIVE),fs.createWriteStream(zip,{flags:'wx'}),{signal:abort.signal})
   }else source=await this.download(zip,abort.signal,(received,total)=>{this.progress={received,total}},message=>{this.message=message;this.progress=null})||'official-https'
   if(abort.signal.aborted)throw Error('Installation annulée')
   this.message='Vérification SHA-256 avant extraction…';this.progress=null
   const archiveSha256=await verifyHash(zip,this.expectedHash)
   if(abort.signal.aborted)throw Error('Installation annulée')
   this.message='Extraction du moteur vérifié…'
   await fsp.mkdir(data)
   const result=await extractPortable(zip,data)
   if(abort.signal.aborted||this.quitting)throw Error('Installation annulée')
   await fsp.writeFile(path.join(stage,'manifest.json'),JSON.stringify({version:VERSION,source,archiveSha256,...result},null,2))
   await fsp.unlink(zip)
   // Replace only the versioned hardware directory, after validation. If the
   // final rename fails, restore the previous engine; never touch profiles.
   if(repair){
    try{previous=stage+'-previous';await fsp.rename(this.root,previous)}catch(e){previous=null;if(e.code!=='ENOENT')throw e}
   }
   try{await fsp.rename(stage,this.root);stage=null}
   catch(e){if(previous){try{await fsp.rename(previous,this.root);previous=null}catch{throw Error('Réinstallation interrompue ; ancien moteur conservé dans '+previous)}}throw e}
   if(previous){await fsp.rm(previous,{recursive:true,force:true}).catch(()=>{});previous=null}
   this.phase='idle';this.message='Moteur vérifié et prêt. Ferme les autres logiciels RGB avant de détecter.'
  }catch(e){this.phase='error';this.message=e.message;throw e}
  finally{clearTimeout(timer);this.busy=false;this.progress=null;this.abort=null;if(stage)await fsp.rm(stage,{recursive:true,force:true}).catch(()=>{})}
  return this.status()
 }
 cancelInstall(){if(this.phase==="installing"){this.message="Annulation de l’installation…";this.abort?.abort()}return this.status()}
 async verifiedExe(){
  const m=this.manifest(),data=path.join(this.root,'data')
  if(!m)throw Error('Installe d’abord le moteur OpenRGB officiel.')
  if(m.archiveSha256!==this.expectedHash)throw Error('Archive installée non reconnue. Réinstalle le moteur OpenRGB 1.0 x64 vérifié.')
  if(m.files.length>MAX_ENTRIES)throw Error('Manifest incohérent')
  let matched=false,total=0
  for(const entry of m.files){
   const file=within(data,entry.path),st=await fsp.lstat(file)
   if(!st.isFile()||st.isSymbolicLink()||(total+=st.size)>MAX_EXPANDED||await hashFile(file)!==entry.sha256)throw Error('Le moteur a été modifié. Réinstalle l’archive officielle.')
   if(entry.path===m.exe)matched=true
  }
  const exe=within(data,m.exe);if(!matched)throw Error('Exécutable non vérifié')
  await assertPortableExe(exe);return exe
 }
 async start(){
  this.assertWindows()
  if(this.quitting||this.busy)throw Error('Moteur occupé')
  if(this.child&&this.phase==='running')return PORT
  this.busy=true;this.phase='starting';this.message='Vérification des conflits RGB…'
  const token=++this.generation
  try{
   await this.diagnose()
   if(this.conflicts.length)throw Error('Ferme ces logiciels RGB : '+this.conflicts.join(', '))
   if(await this.checkPort(PORT))throw Error('Port local '+PORT+' déjà occupé. Aucun processus externe ne sera arrêté.')
   const exe=await this.verifiedExe()
   const config=path.join(this.base,'openrgb-config-'+VERSION)
   await fsp.mkdir(config,{recursive:true})
   if(this.quitting||token!==this.generation)throw Error('Démarrage annulé')
   const child=this.child=this.spawnProcess(exe,['--config',config,'--noautoconnect','--server','--server-host','127.0.0.1','--server-port',String(PORT)],{cwd:path.dirname(exe),windowsHide:true,stdio:'ignore',shell:false,detached:false})
   let died=false
   const exited=()=>{died=true;if(this.child===child){this.child=null;this.phase='error';this.message='Moteur OpenRGB arrêté ou incompatible.';clearInterval(this.watch);this.watch=null}}
   child.once('error',exited);child.once('exit',exited)
   for(let i=0;i<this.startAttempts;i++){
    if(died||this.child!==child||token!==this.generation)throw Error('Le moteur s’est arrêté avant d’être prêt.')
    if(await this.checkPort(PORT)){
     if(!await this.checkListener(child.pid,PORT))throw Error("Le port SDK n’appartient pas au moteur lancé ou n’est pas limité au PC local.")
     if(died||this.child!==child||token!==this.generation)throw Error('Moteur arrêté')
     this.phase='running';this.message='Moteur géré actif · serveur local uniquement.'
     this.watch=setInterval(()=>void this.watchConflicts(child),this.watchMs);this.watch.unref?.()
     return PORT
    }
    await this.wait(400)
   }
   throw Error('Le moteur n’a pas ouvert son serveur SDK après 30 secondes.')
  }catch(e){this.stop();this.phase='error';this.message=e.message;throw e}
  finally{this.busy=false}
 }
 async watchConflicts(child){
  if(this.watching||this.child!==child)return
  this.watching=true
  try{
   const list=await this.processList()
   if(this.child!==child)return
   this.advisories=advisoryNames(list)
   const conflicts=classifyProcesses(list,child.pid)
   this.conflicts=conflicts
   if(this.child===child&&conflicts.length){this.conflicts=conflicts;this.stop();this.phase='error';this.message='Moteur arrêté pour éviter un conflit RGB : '+conflicts.join(', ')}
  }catch{if(this.child===child){this.stop();this.phase='error';this.message='Vérification des conflits indisponible ; moteur arrêté par précaution.'}}
  finally{this.watching=false}
 }
 stop(){
  ++this.generation;clearInterval(this.watch);this.watch=null
  const child=this.child;this.child=null
  if(child)try{child.kill()}catch{}
  if(this.phase==='running'||this.phase==='starting'){this.phase='idle';this.message='Moteur géré arrêté.'}
  return this.status()
 }
 shutdown(){this.quitting=true;this.abort?.abort();this.stop()}
}
module.exports={advisoryNames,ManagedEngine,extractPortable,assertPortableExe,safeRelative,classifyProcesses,PORT,RELEASE_URL,RELEASE_PAGE,trustedUrl,parseListeners,isOwnedLoopback}
