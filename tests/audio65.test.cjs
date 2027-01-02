const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),vm=require('node:vm')
const cache={}
function load(name){
 const file=path.resolve('src/engine',name+'.ts');if(cache[file])return cache[file].exports
 const m={exports:{}};cache[file]=m
 const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 vm.runInThisContext('(function(exports,require){'+js+'\n})',{filename:file})(m.exports,s=>s.startsWith('./')?load(s.slice(2)):require(s))
 return m.exports
}
const {analyseBins,envelope,silence,demoAudio,ranges}=load('audio')
const {spectrum,defaults,views}=load('audioVisual')
const {profiles,performanceMode}=load('performance')
const paint=()=>({r:255,g:100,b:60})
test('real FFT bins isolate each of six frequency ranges',()=>{
 for(const fft of [2048,4096])for(const [i,z] of ranges.entries()){
  const data=new Uint8Array(fft/2),hz=(z.lo+z.hi)/2
  data[Math.round(hz/(48000/fft))]=255
  const out=analyseBins(data,48000,fft)
  assert.ok(out.zones[i]>0,z.name)
  assert.equal(out.zones.filter(v=>v>0).length,1)
  assert.equal(out.bands.length,24)
 }
})
test('audio envelope fades frame-rate independently and releases slower than attack',()=>{
 const next=demoAudio(100,0),zero=silence()
 const a=envelope(zero,next,100,50,400),b=envelope(envelope(zero,next,50,50,400),next,50,50,400)
 assert.ok(Math.abs(a.zones[0]-b.zones[0])<1e-10)
 const release=envelope(a,zero,100,50,400)
 assert.ok(release.zones[0]>a.zones[0]*.7&&release.zones[0]<a.zones[0])
})
test('all 22 modes emit finite valid colors and no energy in silence',()=>{
 assert.equal(views.length,22)
 for(const view of views){
  const grid=(a)=>{const f=spectrum(a,{...defaults,view},paint,1500);return Array.from({length:6},(_,y)=>Array.from({length:23},(_,x)=>f(x*15/22,y))).flat()}
  assert.ok(grid(silence()).every(c=>Object.values(c).every(v=>v===0)),view)
  const lit=grid(demoAudio(1000));assert.ok(lit.some(c=>c.r+c.g+c.b>0),view)
  assert.ok(lit.every(c=>Object.values(c).every(v=>Number.isFinite(v)&&v>=0&&v<=255)),view)
 }
})
test('chromatic frequency mode isolates and colors a selected band',()=>{
 const o={...defaults,view:'Fréquences chromatiques',frequency:true,focus:1,frequencyColors:['#0000ff','#00ff00','#ff0000','#ff0000','#ff0000','#ff0000'],glow:0,depth:0}
 const f=spectrum(demoAudio(200,1),o,paint,0)
 const c=f(4,4);assert.ok(c.g>0&&c.r===0&&c.b===0)
 assert.deepEqual(f(13,4),{r:0,g:0,b:0})
})
test('performance modes trade real cadence and pixel count, preserve default',()=>{
 assert.equal(performanceMode('inconnu'),'normal')
 assert.equal(profiles.potato.hz,15);assert.equal(profiles.normal.hz,30);assert.equal(profiles.fluid.hz,45)
 assert.ok(profiles.potato.fft<profiles.normal.fft)
 assert.ok(profiles.potato.screenWidth*profiles.potato.screenHeight<profiles.normal.screenWidth*profiles.normal.screenHeight)
 assert.ok(profiles.potato.signalHz<profiles.normal.signalHz)
})
test('upgrade copies 0.6.4 local storage once without altering old profile',()=>{
 const os=require('node:os'),root=fs.mkdtempSync(path.join(os.tmpdir(),'lc-migration-'))
 try{
  const old=path.join(root,'LumaCircuit 0.6.4','Local Storage','leveldb');fs.mkdirSync(old,{recursive:true});fs.writeFileSync(path.join(old,'CURRENT'),'old-profile');fs.writeFileSync(path.join(old,'LOCK'),'locked')
  const {migrateProfile}=require('../electron/profile-data.cjs')
  const stable=migrateProfile(root,path.join(root,'LumaCircuit 0.6.5')),dst=path.join(stable,'Local Storage','leveldb')
  assert.equal(fs.readFileSync(path.join(dst,'CURRENT'),'utf8'),'old-profile');assert.ok(!fs.existsSync(path.join(dst,'LOCK')))
  fs.writeFileSync(path.join(dst,'CURRENT'),'new-profile');migrateProfile(root,path.join(root,'LumaCircuit 0.6.5'))
  assert.equal(fs.readFileSync(path.join(dst,'CURRENT'),'utf8'),'new-profile');assert.equal(fs.readFileSync(path.join(old,'CURRENT'),'utf8'),'old-profile')
 }finally{fs.rmSync(root,{recursive:true,force:true})}
})
