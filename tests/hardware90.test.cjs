const {test}=require('node:test'),assert=require('node:assert/strict')
const {equalPixels,outputPixels}=require('../electron/lighting.cjs')
const grid=Array.from({length:6},(_,y)=>Array.from({length:5},(_,x)=>[x*20,y*20,50]))
const device={type:3,leds:Array(8).fill({}),zones:[{name:'A',ledsCount:4},{name:'B',ledsCount:4}]}
const draw=(sample,cfg={})=>outputPixels(device,grid,{sample,...cfg}).map(p=>[p.red,p.green])
test('ring begins at top and repeats on each fan',()=>{
 assert.deepEqual(draw('ring'),Array(2).fill([[40,0],[80,60],[40,100],[0,60]]).flat())
})
test('screen edges begin top left and move clockwise',()=>{
 assert.deepEqual(draw('edge').slice(0,4),[[0,0],[80,0],[80,100],[0,100]])
})
test('memory and strip use distinct axes',()=>{
 assert.deepEqual(draw('vertical').slice(0,4),[[40,0],[40,40],[40,60],[40,100]])
 assert.deepEqual(draw('horizontal').slice(0,4),[[0,60],[20,60],[60,60],[80,60]])
})
test('independent zones preserve dimming and reversal',()=>{
 assert.deepEqual(draw('horizontal',{level:50,zones:{0:{name:'A',start:0,count:4,reverse:true,level:50}}}).slice(0,2),[[20,15],[15,15]])
})
test('different row sizes and incomplete zones remain valid',()=>{
 const d={...device,zones:[{ledsCount:1}]}
 for(const g of [grid,grid.map((r,y)=>r.slice(0,y+1))]){
  const p=outputPixels(d,g,{sample:'ring'})
  assert.equal(p.length,8);assert.ok(p.every(c=>Number.isFinite(c.red)))
 }
})
test('compare every channel and length before skipping a frame',()=>{
 const p=outputPixels(device,grid,{sample:'edge'})
 assert.ok(equalPixels(p,structuredClone(p)))
 for(const k of ['red','green','blue']){
  const q=structuredClone(p);q[7][k]++;assert.ok(!equalPixels(p,q))
 }
 assert.ok(!equalPixels(p,p.slice(1)))
})
