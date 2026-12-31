const {test}=require('node:test'),assert=require('node:assert/strict')
const ts=require('typescript'),fs=require('node:fs'),vm=require('node:vm')
const exportsObj={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/engine/tone.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:exportsObj})
const {applyTone,defaultTone,defaultTones}=exportsObj
const black={r:0,g:0,b:0},red={r:255,g:0,b:0}
const tone={...defaultTone,minimum:20,saturation:100,contrast:0,color:'#ffffff'}
const plain=v=>JSON.parse(JSON.stringify(v))
test('minimum fixed lights silent keyboard',()=>assert.deepEqual(plain(applyTone([[black]],tone,red,100)),[[[51,51,51]]]))
test('complement red on silence is cyan',()=>assert.deepEqual(plain(applyTone([[black]],{...tone,background:'complement'},red,100)),[[[0,51,51]]]))
test('master brightness zero remains off and minimum zero stays black',()=>{
 assert.deepEqual(plain(applyTone([[red]],tone,red,0)),[[[0,0,0]]])
 assert.deepEqual(plain(applyTone([[black]],{...tone,minimum:0},red,100)),[[[0,0,0]]])
})
test('bright keys keep effect colour; each mode independent',()=>{
 assert.deepEqual(plain(applyTone([[red]],tone,red,100)),[[[255,0,0]]])
 const settings=defaultTones();settings.audio.minimum=33;assert.notEqual(settings.wave.minimum,33)
})
