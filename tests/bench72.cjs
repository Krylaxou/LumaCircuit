const fs=require('node:fs'),ts=require('typescript'),{performance}=require('node:perf_hooks')
function load(path){const mod={exports:{}};new Function('exports',ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mod.exports);return mod.exports}
const old=load('tests/fixtures/tone071.ts'),current=load('src/engine/tone.ts')
const grid=Array.from({length:6},(_,i)=>Array.from({length:18},(_,j)=>({r:(i*17+j*31)%255,g:(i*13+j*19)%255,b:(i*37+j*11)%255})))
const n=4000,ref={r:25,g:140,b:230}
let checksum=0;function trial(lib){const t=performance.now();for(let i=0;i<n;i++){const out=lib.applyTone(grid,{...lib.defaultTone,background:i%3===0?'complement':'fixed'},ref,100);checksum+=out[2][4][0]}return performance.now()-t}
for(let i=0;i<2;i++){trial(old);trial(current)}
let a=[],b=[];for(let i=0;i<5;i++){if(i%2){b.push(trial(current));a.push(trial(old))}else{a.push(trial(old));b.push(trial(current))}}
const med=v=>v.sort((a,b)=>a-b)[2];console.log(JSON.stringify({framesPerTrial:n,oldMs:med(a),newMs:med(b),improvement:1-med(b)/med(a),checksum},null,2))
