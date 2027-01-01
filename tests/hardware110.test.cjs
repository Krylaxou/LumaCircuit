const {test}=require('node:test'),assert=require('node:assert/strict')
const {describeController,m55SafetyHold}=require('../electron/controller-scan.cjs')
const {identify}=require('../electron/inventory.cjs')
const {ManagedEngine}=require('../electron/managed-engine.cjs')
const {zoneLayout,outputPixels}=require('../electron/lighting.cjs')
const device={name:'Hub',type:3,vendor:'Example',serial:'PRIVATE',location:'USB HID:VID_1234&PID_ABCD',leds:Array.from({length:8},(_,i)=>({name:'LED '+i})),zones:[{name:'Ring',ledsCount:4},{name:'Strip',ledsCount:4}]}
const grid=Array.from({length:6},(_,y)=>Array.from({length:8},(_,x)=>[x*20,y*25,100]))
const z=zoneLayout(device)
test('separate zone layouts preserve adjacent LEDs and apply brightness and reversal',()=>{
 const settings={sample:'horizontal',level:80,zones:{0:{...z[0],sample:'ring'},1:{...z[1],sample:'vertical',level:50,reverse:true}}}
 const actual=outputPixels(device,grid,settings)
 assert.deepEqual(actual.slice(0,4),outputPixels(device,grid,{sample:'ring',level:80}).slice(0,4))
 assert.deepEqual(actual.slice(4),outputPixels(device,grid,{sample:'vertical',level:40}).slice(4).reverse())
 assert.deepEqual(outputPixels(device,grid,{...settings,zones:{0:{...z[0],name:'wrong',sample:'ring'}}}),outputPixels(device,grid,{sample:'horizontal',level:80}))
 const black={red:0,green:0,blue:0}
 assert.deepEqual(outputPixels(device,grid,{...settings,zones:{0:{...z[0],sample:'ring',disabled:true}}}).slice(0,4),Array(4).fill(black))
 assert.deepEqual(outputPixels(device,grid,{...settings,zoneProbe:1}).slice(0,4),Array(4).fill(black))
})
test('opaque identity distinguishes physical replacement and zone order, ignores live color and raw path changes with serial',()=>{
 const key=d=>describeController(d,0).controllerKey
 assert.equal(key(device),key({...device,location:device.location+'#CHANGE',colors:[{}]}))
 assert.notEqual(key(device),key({...device,serial:'REPLACED'}))
 assert.notEqual(key(device),key({...device,zones:device.zones.slice().reverse()}))
 assert.ok(!JSON.stringify(describeController(device,0)).includes('PRIVATE'))
})
test('passive cooling detection is advisory, shared IDs and protected aliases stay safe',()=>{
 const rows=identify([{InstanceId:'USB\\VID_1234&PID_1234\\SECRET',FriendlyName:'Liquid Cooler'},{InstanceId:'HID\\VID_05AC&PID_0250&MI_03\\SECRET',FriendlyName:'RGB Keyboard',Class:'Keyboard'}])
 assert.equal(rows.find(d=>d.id==='1234:1234').kind,'fan')
 assert.equal(rows.find(d=>d.id==='05AC:0250').sharedId,true)
 assert.ok(!JSON.stringify(rows).includes('SECRET'))
 for(const name of ['CORSAIR_M55_RGB','M55RGB PRO','Corsair M-55'])assert.equal(m55SafetyHold({name}),true)
 assert.equal(m55SafetyHold({name:'M550'}),false)
})
test('cooling software reserves only the relevant families without stopping other outputs',async()=>{
 const manager=new ManagedEngine({base:'unused',platform:'win32',processList:async()=>['NZXT CAM.exe','L-Connect 3.exe','lghub_agent.exe'].map((name,pid)=>({name,pid:pid+1}))})
 const status=await manager.diagnose()
 assert.deepEqual(status.conflicts,[])
 for(const [name,owner] of [['NZXT Kraken','NZXT CAM'],['UNI FAN','Lian Li L-Connect'],['Logitech headset','Logitech G HUB'],['ROCCAT Pyro',undefined],['RTX 3060',undefined]])assert.equal(manager.reserved({name}),owner)
})
