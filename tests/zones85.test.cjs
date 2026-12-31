const {test}=require('node:test'),assert=require('node:assert/strict')
const {zoneLayout,outputPixels}=require('../electron/lighting.cjs')
const d={name:'Hub',type:3,leds:[{},{},{},{}],zones:[{name:'Ring',ledsCount:2},{name:'Logo',ledsCount:2}]}
const grid=Array.from({length:6},()=>Array.from({length:20},(_,i)=>[i*10,10,20]))
const z=zoneLayout(d)
test('zones require exact coverage and valid sizes',()=>{
 assert.equal(z[1].start,2)
 for(const n of [1,3,-1,2.1])assert.deepEqual(zoneLayout({...d,zones:[d.zones[0],{ledsCount:n}]}),[])
})
test('zone intensity and RGB override respect device level and adjacent pixels',()=>{
 const cfg={level:50,zones:{1:{...z[1],level:50,color:'#ff0000'}}}
 const out=outputPixels(d,grid,cfg)
 assert.deepEqual(out.slice(0,2),outputPixels(d,grid,{level:50}).slice(0,2))
 assert.deepEqual(out[2],{red:64,green:0,blue:0})
 assert.equal(outputPixels(d,grid,{...cfg,level:0})[3].red,0)
})
test('identification is temporary and isolated',()=>{
 const out=outputPixels(d,grid,{zoneProbe:1})
 assert.deepEqual(out.map(p=>p.green),[0,0,156,156])
 assert.deepEqual(outputPixels(d,grid,{}).map(p=>p.green),[10,10,10,10])
})
test('reverse only named range and ignore stale zone settings',()=>{
 const a=outputPixels(d,grid,{}),b=outputPixels(d,grid,{zones:{0:{...z[0],reverse:true},1:{...z[1],name:'wrong',level:0}}})
 assert.deepEqual(b,[a[1],a[0],a[2],a[3]])
})
