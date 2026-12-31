const {test}=require('node:test'),assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{contents:"export * from './src/engine/startup';export * from './src/engine/lights'",resolveDir:process.cwd()},bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const m={exports:{}}
new Function('module','exports','require',js)(m,m.exports,require)
const {selection,configKeyFor,readPlan,cleanPlan,lights}=m.exports
const gpu={name:'GPU',count:1},kbd={name:'Pyro',count:105,names:['a','b']}
test('profiles follow identical hardware in any enumeration order, independent of engine',()=>{
 const key=configKeyFor('managed',[gpu,kbd])
 assert.ok(key)
 assert.equal(configKeyFor('managed',[kbd,gpu,{name:'empty',count:0}]),key)
 assert.notEqual(configKeyFor('external',[kbd,gpu]),key)
 assert.notEqual(configKeyFor('managed',[kbd]),key)
 assert.equal(configKeyFor('managed',[gpu,kbd,gpu]),'')
 assert.equal(configKeyFor('managed',[]),'')
})
test('unavailable profiles removed from startup policy',()=>{
 const plan={fallback:'gone',configs:{'[1]':'ok','[2]':'gone'}}
 assert.deepEqual(cleanPlan(plan,[{id:'ok'}]),{fallback:'',configs:{'[1]':'ok'}})
 assert.deepEqual(readPlan({getItem:()=>'{invalid'},[]),{fallback:'',configs:{}})
 assert.deepEqual(selection({getItem:()=>'["a","a",true,null,"b"]'},'k'),['a','b'])
})
for(const style of ['aurora','comets','tide'])test(style+' animated, reactive and fades to idle',()=>{
 const render=(now,hits)=>lights(style,t=>({r:255,g:t*255,b:255}),60,40,false,1000,now,hits)
 assert.notDeepEqual(render(0,null)(4,2),render(530,null)(4,2))
 const hits=[{time:0,x:5,y:2}]
 assert.equal(render(0,hits)(5,2).r,255)
 assert.equal(render(1001,hits)(5,2).r,0)
})
