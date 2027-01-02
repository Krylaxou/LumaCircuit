const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),vm=require('node:vm')
const cache={}
function load(name){
 const file=path.resolve('src/engine',name+'.ts');if(cache[file])return cache[file].exports
 const m={exports:{}};cache[file]=m
 const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 vm.runInThisContext('(function(exports,require){'+js+'\n})',{filename:file})(m.exports,s=>s.startsWith('./')?load(s.slice(2)):require(s))
 return m.exports
}
const {initial,space,withStops,gradient,decodePalette,normalizePalette,hex,stops}=load('palette')
const {views,defaults,spectrum}=load('audioVisual')
const {applyTone,defaultTone}=load('tone')
const {lights}=load('lights')
const {mix,hslToRgb}=load('color')
const {demoAudio}=load('audio')
test('legacy palette interpolation survives migration',()=>{
 for(const three of [false,true]){
  const paint=gradient(normalizePalette({...initial,three}))
  const [a,b,c]=[initial.a,initial.b,initial.c].map(hex=>{
   const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
   const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2
   const h=!d?0:max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d
   return hslToRgb(h*60,d?d/(1-Math.abs(2*l-1)):0,l)
  })
  for(let i=0;i<=100;i++){const u=i/100;assert.deepEqual(paint(u),!three?mix(a,b,u):u<.5?mix(a,b,u*2):mix(b,c,u*2-1))}
 }
})
test('one to sixteen stops survive exchange and malformed imports are rejected',()=>{
 const read=palette=>decodePalette({format:'LumaCircuit.palette',version:1,palette})
 for(let n=1;n<=16;n++){
  const list=space(Array.from({length:n},(_,i)=>'#'+(i*111111).toString(16).padStart(6,'0')))
  const p=read(withStops(initial,list));assert.deepEqual(stops(p),list)
  for(const s of list)assert.equal(hex(gradient(p)(s.at)),s.color)
 }
 for(const bad of [[],space(Array(17).fill('#ffffff')),space(['rgb(1,2,3)']),[{at:Infinity,color:'#112233'}],space(['#000000','#ffffff']).reverse()])assert.throws(()=>read({stops:bad}))
})
test('all audio views support symmetry and preserve color overrides',()=>{
 for(const view of views){
  const paint=spectrum(demoAudio(1234,-1),{...defaults,view,symmetry:'both'},gradient(initial),500)
  for(let i=0;i<=15;i++)assert.deepEqual(paint(i,1),paint(15-i,4))
 }
 const p=spectrum(demoAudio(250,-1),{...defaults,override:true,view:'Chromatic frequencies'},()=>({r:255,g:0,b:0}))
 assert.equal(p(3,2).b,0)
})
test('creative animations work with continuous and keyboard input',()=>{
 for(const style of ['silk','prism','ember']){
  const frame=(now,hits=null)=>lights(style,gradient(initial),60,45,false,1000,now,hits)(7,2)
  assert.notDeepEqual(frame(0),frame(1000))
  assert.ok(frame(100,[{time:100,x:7,y:2}]).r>0)
  assert.equal(frame(1100,[{time:100,x:7,y:2}]).r,0)
 }
})
test('palette floor respects brightness and hard edges',()=>{
 const p=gradient(withStops({...initial,steps:true},space(['#ff0000','#0000ff'])))
 const dark={r:0,g:0,b:0}
 assert.equal(hex(p(.49)),'#ff0000');assert.equal(hex(p(.5)),'#0000ff')
 const frame=brightness=>applyTone([[dark,dark]],{...defaultTone,minimum:40,background:'palette'},dark,brightness,p)
 assert.deepEqual(frame(50),[[[51,0,0],[0,0,51]]]);assert.deepEqual(frame(0),[[[0,0,0],[0,0,0]]])
})
