const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
function load(path){const mod={exports:{}};new Function('exports',ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mod.exports);return mod.exports}
const old=load('tests/fixtures/tone071.ts'),current=load('src/engine/tone.ts')
const audioOld=load('tests/fixtures/audio071.ts'),audioNew=load('src/engine/audio.ts')
let seed=1234567;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
test('optimized tone is pixel-identical for random frames, all backgrounds and brightness levels',()=>{
 for(let i=0;i<200;i++){
  const raw=Array.from({length:6},()=>Array.from({length:18},()=>i%4===0?{r:0,g:0,b:0}:{r:rnd()*255,g:rnd()*255,b:rnd()*255}))
  const t={...old.defaultTone,background:['fixed','same','complement'][i%3],minimum:rnd()*100,saturation:rnd()*200,contrast:rnd()*100}
  const ref={r:rnd()*255,g:rnd()*255,b:rnd()*255},brightness=i%5?rnd()*100:0
  assert.deepEqual(current.applyTone(raw,t,ref,brightness),old.applyTone(raw,t,ref,brightness))
 }
})
test('optimized FFT boundaries and envelopes are exactly equal',()=>{
 for(let i=0;i<40;i++){
  const fft=i%2?2048:4096,rate=i%3?48000:44100,bins=Uint8Array.from({length:fft/2},()=>rnd()*255)
  const before=audioOld.analyseBins(bins,rate,fft),after=audioNew.analyseBins(bins,rate,fft)
  assert.deepEqual(after,before)
  const prev=audioOld.demoAudio(i*259,i%7-1)
  assert.deepEqual(audioNew.demoAudio(i*259,i%7-1),prev)
  assert.deepEqual(audioNew.envelope(prev,after,33,45,210),audioOld.envelope(prev,before,33,45,210))
 }
})
test('process metrics sum CPU and KiB, report missing private memory as unavailable',()=>{
 const {aggregateMetrics}=require('../electron/performance.cjs')
 const a={cpu:{percentCPUUsage:2.5},memory:{workingSetSize:51200,privateBytes:10240}},b={cpu:{percentCPUUsage:1.75},memory:{workingSetSize:102400,privateBytes:20480}}
 assert.deepEqual(aggregateMetrics([a,b]),{cpu:4.25,workingMiB:150,privateMiB:30,processes:2})
 assert.equal(aggregateMetrics([a,{cpu:{percentCPUUsage:1},memory:{workingSetSize:1024}}]).privateMiB,null)
})
test('identical device previews avoid redundant renders while changes and removals are kept',()=>{
 const {samePreviewFrames}=load('src/engine/previewFrames.ts')
 const a={0:[{red:1,green:2,blue:3}],2:[{red:10,green:20,blue:30}]}
 assert.equal(samePreviewFrames(a,structuredClone(a)),true)
 const b=structuredClone(a);b[2][0].blue=31
 assert.equal(samePreviewFrames(a,b),false)
 assert.equal(samePreviewFrames(a,{0:a[0]}),false)
 assert.equal(samePreviewFrames(a,{0:a[0],3:a[2]}),false)
 assert.equal(samePreviewFrames({},{}),true)
})
