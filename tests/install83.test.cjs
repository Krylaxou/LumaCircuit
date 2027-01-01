const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs/promises'),fss=require('node:fs'),path=require('node:path'),os=require('node:os')
const archiver=require('archiver')
const {ManagedEngine}=require('../electron/managed-engine.cjs')
const {downloadArchive,hashFile,verifyHash,extractFallback,INNER,RELEASE_URL,FALLBACK_URL,EXPECTED_SHA256,trustedUrl}=require('../electron/engine-download.cjs')
async function zip(file,entries){
 await new Promise((resolve,reject)=>{const a=archiver('zip',{zlib:{level:0}}),out=fss.createWriteStream(file);out.on('close',resolve);a.on('error',reject);a.pipe(out);for(const [name,bytes] of entries)a.append(bytes,{name});a.finalize()})
}
async function fixture(t){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'luma83-'));t.after(()=>fs.rm(root,{recursive:true,force:true}))
 const inner=path.join(root,'inner.zip'),pack=path.join(root,'package.nupkg')
 const fake=Buffer.alloc(128);fake.write('MZ');fake.writeUInt32LE(64,60);fake.writeUInt32LE(0x4550,64);fake.writeUInt16LE(0x8664,68)
 await zip(inner,[['OpenRGB/OpenRGB.exe',fake],['OpenRGB/LICENSE.txt','test']])
 const bytes=await fs.readFile(inner)
 await zip(pack,[[INNER,bytes],['tools/chocolateyInstall.ps1','throw "never execute"'],['tools/32.zip','ignore']])
 return {root,inner,pack,bytes,expected:await hashFile(inner)}
}
test('pinned exact version hash, official and fallback HTTPS allowlists',()=>{
 assert.equal(EXPECTED_SHA256,'182a52a3c97c4c4ae52c80286b4260c9666c51c3447dbc416ee8945f66192e90')
 assert.ok(trustedUrl(RELEASE_URL));assert.equal(trustedUrl(FALLBACK_URL),false)
 assert.ok(trustedUrl(FALLBACK_URL,['community.chocolatey.org','packages.chocolatey.org']))
 for(const u of ['http://packages.chocolatey.org/','https://packages.chocolatey.org.evil.invalid/','https://packages.chocolatey.org:444/','https://user@packages.chocolatey.org/'])assert.equal(trustedUrl(u,['packages.chocolatey.org']),false)
})
test('official success avoids fallback; official retry succeeds without retaining partial archive',async t=>{
 const f=await fixture(t),dest=path.join(f.root,'out.zip'),sig=new AbortController().signal
 let calls=0
 const result=await downloadArchive(dest,sig,()=>{},()=>{},{expected:f.expected,delay:async()=>{},fetch:async(url,file)=>{
  assert.equal(url,RELEASE_URL)
  if(++calls===1){await fs.writeFile(file,'partial');throw Error('HTTP 500')}
  assert.equal(await fs.stat(file).catch(()=>null),null);await fs.copyFile(f.inner,file)
 }})
 assert.equal(result,'official-https');assert.equal(calls,2);assert.equal(await verifyHash(dest,f.expected),f.expected)
})
test('both official failures recover exact nested ZIP without extracting or running any Chocolatey scripts',async t=>{
 const f=await fixture(t),dest=path.join(f.root,'out.zip'),stages=[],calls=[]
 const result=await downloadArchive(dest,new AbortController().signal,()=>{},s=>stages.push(s),{expected:f.expected,delay:async()=>{},fetch:async(url,file)=>{
  calls.push(url);if(url===RELEASE_URL)throw Error('HTTP 500')
  assert.equal(url,FALLBACK_URL);await fs.copyFile(f.pack,file)
 }})
 assert.equal(result,'chocolatey-verified');assert.deepEqual(calls,[RELEASE_URL,RELEASE_URL,FALLBACK_URL])
 assert.ok(stages.some(s=>s.includes('Chocolatey')))
 assert.equal(await hashFile(dest),f.expected);assert.equal(await fs.stat(path.join(f.root,'fallback.nupkg')).catch(()=>null),null)
 assert.equal(await fs.stat(path.join(f.root,'tools')).catch(()=>null),null)
})
test('invalid fallback hash and duplicate target are refused; no final archive retained',async t=>{
 const f=await fixture(t),dest=path.join(f.root,'out.zip')
 await assert.rejects(downloadArchive(dest,new AbortController().signal,()=>{},()=>{},{expected:'0'.repeat(64),delay:async()=>{},fetch:async(url,file)=>fs.copyFile(url===RELEASE_URL?f.inner:f.pack,file)}),/SHA-256/)
 assert.equal(await fs.stat(dest).catch(()=>null),null)
 const duplicate=path.join(f.root,'duplicate.nupkg');await zip(duplicate,[[INNER,f.bytes],[INNER.toLowerCase(),f.bytes]])
 await assert.rejects(extractFallback(duplicate,dest,new AbortController().signal),/Ambiguous/)
})
test('cancellation stops retry and fallback',async t=>{
 const f=await fixture(t),dest=path.join(f.root,'out.zip'),a=new AbortController();let calls=0
 await assert.rejects(downloadArchive(dest,a.signal,()=>{},()=>{},{delay:async()=>{},fetch:async()=>{calls++;a.abort();throw Error('cancelled')}}),/Cancelled/)
 assert.equal(calls,1);assert.equal(await fs.stat(dest).catch(()=>null),null)
})
test('new imports reject a mismatching known hash before extraction; verified repair preserves prior engine and config on failure',async t=>{
 const f=await fixture(t),base=path.join(f.root,'hardware')
 const m=new ManagedEngine({base,platform:'win32',spawnProcess(){assert.fail('install never spawns')},expectedHash:f.expected})
 const tampered=path.join(f.root,'tampered.zip');await fs.writeFile(tampered,Buffer.concat([f.bytes,Buffer.from('x')]))
 await assert.rejects(m.install(tampered),/SHA-256/);assert.equal(m.status().installed,false)
 assert.equal((await m.install(f.inner)).verified,true)
 const config=path.join(base,'openrgb-config-1.0');await fs.mkdir(config);await fs.writeFile(path.join(config,'keep'),'ok')
 const exe=await m.verifiedExe();await fs.appendFile(exe,'damage')
 await assert.rejects(m.install(tampered,true),/SHA-256/);assert.ok(m.status().installed);await assert.rejects(m.verifiedExe(),/modified/)
 await m.install(f.inner,true);assert.equal(await fs.readFile(path.join(config,'keep'),'utf8'),'ok');assert.equal(await m.verifiedExe(),exe)
 assert.ok((await fs.readdir(base)).every(n=>!n.startsWith('stage-')))
})
