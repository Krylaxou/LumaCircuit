'strict use'
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),https=require('node:https')
const {createHash}=require('node:crypto'),{pipeline}=require('node:stream/promises'),{Transform}=require('node:stream')
const yauzl=require('yauzl')
const RELEASE_URL='https://codeberg.org/OpenRGB/OpenRGB/releases/download/release_1.0/OpenRGB_1.0_Windows_64_81bbe18.zip'
const FALLBACK_URL='https://community.chocolatey.org/api/v2/package/openrgb.portable/1.0.0'
const EXPECTED_SHA256='182a52a3c97c4c4ae52c80286b4260c9666c51c3447dbc416ee8945f66192e90'
const INNER='tools/OpenRGB_1.0_Windows_64_81bbe18.zip'
const MAX_ARCHIVE=180*1024*1024,MAX_PACKAGE=360*1024*1024
const OFFICIAL_HOSTS=['codeberg.org'],FALLBACK_HOSTS=['community.chocolatey.org','packages.chocolatey.org']
async function hashFile(file){const h=createHash('sha256');for await(const chunk of fs.createReadStream(file))h.update(chunk);return h.digest('hex')}
async function verifyHash(file,expected=EXPECTED_SHA256){const digest=await hashFile(file);if(digest!==expected)throw Error('SHA-256 print different from the expected OpenRGB 1.0 x64 version. Archive refused.');return digest}
function trustedUrl(value,hosts=OFFICIAL_HOSTS){try{const u=new URL(value);return u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.username&&!u.password&&(!u.port||u.port==='443')}catch{return false}}
function limiter(max,onBytes=()=>{}){let count=0;return new Transform({transform(chunk,_,cb){count+=chunk.length;if(count>max)return cb(Error('Limit size exceeded'));onBytes(count);cb(null,chunk)}})}
// One absolute deadline for each attempt, plus the total installation deadline.
async function fetchFile(url,file,{hosts,max,signal,onProgress=()=>{},attemptMs=55000}){
 const controller=new AbortController(),abort=()=>controller.abort()
 if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true})
 const timeout=setTimeout(abort,attemptMs)
 async function get(current,depth=0){
  if(depth>4||!trustedUrl(current,hosts))throw Error('Unauthorised redirection')
  if(controller.signal.aborted)throw Error('Cancelled or expired download')
  const response=await new Promise((resolve,reject)=>{
   const req=https.get(current,{signal:controller.signal,headers:{'User-Agent':'LumaCircuit/0.13.0','Accept':'application/octet-stream'}},resolve)
   req.setTimeout(20000,()=>req.destroy(Error('Network time exceeded')));req.on('error',reject)
  })
  if([301,302,303,307,308].includes(response.statusCode)){
   const loc=response.headers.location;response.resume()
   if(!loc)throw Error('Invalid redirection')
   return get(new URL(loc,current).href,depth+1)
  }
  if(response.statusCode!==200){response.resume();throw Error('HTTP '+response.statusCode)}
  const size=Number(response.headers['content-length'])||0
  if(size>max){response.destroy();throw Error('Archive too large')}
  await pipeline(response,limiter(max,n=>onProgress(n,size)),fs.createWriteStream(file,{flags:'wx'}),{signal:controller.signal})
 }
 try{await get(url)}finally{clearTimeout(timeout);signal.removeEventListener('abort',abort)}
}
// Only the exact inner archive is copied from the package. Ignore all scripts,
// metadata, other architectures and entry paths; never extract them to disk.
async function extractFallback(packageFile,dest,signal){
 const size=(await fsp.stat(packageFile)).size
 if(size<22||size>MAX_PACKAGE)throw Error('Invalid emergency package')
 const zip=await new Promise((yes,no)=>yauzl.open(packageFile,{lazyEntries:true,strictFileNames:true,validateEntrySizes:true},(e,z)=>e?no(e):yes(z)))
 let matched=false,count=0
 await new Promise((resolve,reject)=>{
  let failed=false
  const fail=e=>{if(failed)return;failed=true;try{zip.close()}catch{}reject(e)}
  zip.on('error',fail);zip.on('end',()=>{if(!failed)(matched?resolve():reject(Error('ZIP Windows x64 absent du paquet de secours')))})
  zip.on('entry',entry=>{
   ;(async()=>{
    if(signal.aborted)throw Error('Cancelled download')
    if(++count>3000)throw Error('Too many entries in the package')
    if(entry.fileName.toLowerCase()!==INNER.toLowerCase())return
    if(matched||entry.fileName!==INNER)throw Error('Ambiguous package entry')
    const kind=(entry.externalFileAttributes>>>16)&0xf000
    if((kind&&kind!==0x8000)||(entry.generalPurposeBitFlag&1)||entry.uncompressedSize<22||entry.uncompressedSize>MAX_ARCHIVE)throw Error('Invalid internal archive')
    matched=true
    const stream=await new Promise((yes,no)=>zip.openReadStream(entry,(e,s)=>e?no(e):yes(s)))
    await pipeline(stream,limiter(MAX_ARCHIVE),fs.createWriteStream(dest,{flags:'wx'}),{signal})
   })().then(()=>{if(!failed)zip.readEntry()},fail)
  });zip.readEntry()
 })
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function downloadArchive(file,signal,onProgress=()=>{},onStage=()=>{},{fetch=fetchFile,delay=wait,expected=EXPECTED_SHA256}={}){
 let originalError=''
 const remove=()=>fsp.rm(file,{force:true})
 for(let attempt=1;attempt<=2;attempt++){
  if(signal.aborted)throw Error('Cancelled download')
  try{
   onStage(attempt===1?'Official Source Codeberg':'New attempt Codeberg')
   await fetch(RELEASE_URL,file,{hosts:OFFICIAL_HOSTS,max:MAX_ARCHIVE,signal,onProgress})
   await verifyHash(file,expected)
   return 'official-https'
  }catch(e){originalError=e.message;await remove();if(attempt===1&&!signal.aborted)await delay(1200)}
 }
 if(signal.aborted)throw Error('Cancelled download')
 const pack=path.join(path.dirname(file),'fallback.nupkg')
 try{
  onStage('Source of emergency Chocolatey (Identical verified IPZ)')
  await fetch(FALLBACK_URL,pack,{hosts:FALLBACK_HOSTS,max:MAX_PACKAGE,signal,onProgress})
  onStage('Verification of the emergency PAZ')
  await extractFallback(pack,file,signal)
  await verifyHash(file,expected)
  return 'chocolatey-verified'
 }catch(e){await remove();throw Error('Codeberg : '+originalError+' ; secours Chocolatey : '+e.message+'. Importe le ZIP officiel OpenRGB 1.0 x64.')}
 finally{await fsp.rm(pack,{force:true})}
}
module.exports={RELEASE_URL,FALLBACK_URL,EXPECTED_SHA256,INNER,MAX_ARCHIVE,MAX_PACKAGE,hashFile,verifyHash,trustedUrl,limiter,extractFallback,downloadArchive,fetchFile}
