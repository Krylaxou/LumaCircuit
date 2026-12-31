const {test}=require('node:test'),assert=require('node:assert/strict')
const {check,download,releaseInfo,newer,attach}=require('../electron/updates.cjs')
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path')
const body=Buffer.alloc(2048,7)
const repo={full_name:'Krylaxou/LumaCircuit',private:false,archived:false,owner:{id:113358784}}
const asset={name:'LumaCircuit-Setup-0.10.0.exe',state:'uploaded',size:body.length,
 digest:'sha256:'+require('node:crypto').createHash('sha256').update(body).digest('hex'),
 browser_download_url:'https://github.com/Krylaxou/LumaCircuit/releases/download/v0.10.0/LumaCircuit-Setup-0.10.0.exe'}
const data={tag_name:'v0.10.0',draft:false,prerelease:false,assets:[asset]}
const current='0.9.7'
const info=releaseInfo(data,current)
const response=(obj,status=200)=>new Response(JSON.stringify(obj),{status})
test('numeric versions and no downgrade',()=>{
 assert.ok(newer('0.10.0',current))
 for(const v of ['0.9.6',current,'0.10.0-beta','0.10.0.exe','0.10.00'])assert.ok(!newer(v,current))
 assert.equal(releaseInfo(data,'1.0.0').status,'current')
})
test('empty repository, no release, service down and unexpected owner',async()=>{
 assert.equal((await check(current,async()=>response({},404))).status,'unpublished')
 assert.equal((await check(current,async url=>url.endsWith('latest')?response({},404):response(repo))).status,'unpublished')
 await assert.rejects(check(current,async()=>response({},503)))
 await assert.rejects(check(current,async()=>response({...repo,owner:{id:1}})))
 assert.deepEqual(await check(current,async url=>response(url.endsWith('latest')?data:repo)),info)
})
test('refuse pre-releases, ambiguous and unverifiable downloads',()=>{
 for(const patch of [{draft:true},{prerelease:true},{assets:[asset,asset]},...[
  {digest:null},{name:'other.exe'},{size:1e9},{browser_download_url:'https://example.org/file.exe'}
 ].map(o=>({assets:[{...asset,...o}]}))])assert.throws(()=>releaseInfo({...data,...patch},current))
})
test('failed or corrupted downloads leave no file',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'lc97-'))
 t.after(()=>fs.rm(dir,{recursive:true,force:true}))
 for(const bytes of [body.subarray(0,200),Buffer.alloc(2048),Buffer.alloc(3000)])
  await assert.rejects(download(info,dir,async()=>new Response(bytes)))
 await assert.rejects(download(info,dir,async()=>Response.redirect('https://example.org/')))
 assert.deepEqual(await fs.readdir(dir),[])
})
test('verified file in a new directory after GitHub redirect',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'lc97-'))
 t.after(()=>fs.rm(dir,{recursive:true,force:true}))
 let pct=0
 const file=await download(info,dir,async url=>url===info.url?Response.redirect('https://release-assets.githubusercontent.com/download'):new Response(body),p=>pct=p)
 assert.equal(path.basename(file),asset.name)
 assert.equal(pct,100)
 assert.deepEqual(await fs.readFile(file),body)
})
test('renderer cannot choose download URL or bypass check',async()=>{
 const handlers={}
 attach({ipcMain:{handle:(k,v)=>handlers[k]=v},valid:e=>e===1})
 await assert.rejects(handlers['updates:check'](2))
 await assert.rejects(handlers['updates:download'](1,'https://example.org/file'))
})
