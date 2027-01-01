const {test}=require('node:test'),assert=require('node:assert/strict')
const {enumerate,observeDeviceList,m55SafetyHold,describeController,sameController}=require('../electron/controller-scan.cjs')
const {outputPixels}=require('../electron/lighting.cjs')
const {classifyProcesses}=require('../electron/managed-engine.cjs')
test('read-only SDK detection preserves indices across descriptor failures and categories',async()=>{
 const rows=Array.from({length:8},(_,type)=>({type,name:'Device '+type,leds:[{name:'LED'}]}))
 const c={getControllerCount:async()=>rows.length,getControllerData:async i=>{if(i===2)throw RangeError('Bad packet');return rows[i]}}
 const list=await enumerate(c)
 assert.equal(list.length,8);assert.equal(list[2].leds.length,0);assert.equal(list[7].type,7)
 assert.equal(describeController(list[2],2).count,0)
 let n=0
 await assert.rejects(enumerate({...c,getControllerCount:async()=>++n===1?8:7}),/changed/)
})
test('M55 alias and controller identity guard including changed LED layout',()=>{
 assert.ok(m55SafetyHold({name:'Legacy Corsair Mouse',description:'Corsair M-55 RGB PRO'}))
 assert.ok(m55SafetyHold({name:'Legacy Corsair Mouse',location:'HID:VID_1B1C&PID_1B70'}))
 assert.ok(!m55SafetyHold({name:'Harpoon'}))
 const d={name:'GPU',vendor:'A',type:2,location:'PCI:1',serial:'one',leds:[{name:'LED'}]}
 assert.ok(sameController(d,structuredClone(d)))
 assert.ok(!sameController(d,{...d,location:'PCI:2'}))
 assert.ok(!sameController(d,{...d,leds:[{name:'Other'}]}))
 assert.ok(describeController({...d,name:'M55'},0).safetyHold)
})
test('notification sentinel preserves existing SDK request matching',()=>{
 const c={resolver:[{commandId:1,deviceId:0}]};observeDeviceList(c)
 assert.equal(c.resolver.length,2);assert.equal(c.resolver[1].commandId,-1)
})
test('zone off isolates one array and invalid zone metadata cannot reverse',()=>{
 const d={leds:[{},{},{},{}],zones:[{name:'A',ledsCount:2},{name:'B',ledsCount:2}]}
 const grid=Array.from({length:6},()=>[[1,2,3],[40,50,60],[70,80,90]])
 const base=outputPixels(d,grid,{sample:'horizontal'})
 const out=outputPixels(d,grid,{sample:'horizontal',zones:{0:{name:'A',start:0,count:2,disabled:true},1:{name:'stale',start:2,count:2,reverse:true}}})
 assert.deepEqual(out.slice(0,2),Array(2).fill({red:0,green:0,blue:0}))
 assert.deepEqual(out.slice(2),base.slice(2))
})
test('global RGB controllers block managed startup while audio and cooling remain alone',()=>{
 assert.deepEqual(classifyProcesses(['ASRRGBLED.exe','ASRGBLED.exe','MysticLight.exe','RGBFusion2.exe','lghub_agent.exe','audiodg.exe','CorsairService.exe'].map((name,pid)=>({name,pid:pid+1}))),['ASRGBLED.exe','MysticLight.exe','RGBFusion2.exe'])
})
test('locked SDK dispatches an idle device-list notification with no request outstanding',{timeout:5000},async t=>{
 const net=require('node:net'),{once}=require('node:events'),{Client}=require('openrgb-sdk')
 let peer
 const packet=(command,value)=>{
  const data=Buffer.alloc(value===undefined?16:20)
  data.write('ORGB');data.writeUInt32LE(command,8)
  if(value!==undefined){data.writeUInt32LE(4,12);data.writeUInt32LE(value,16)}
  return data
 }
 const server=net.createServer(socket=>{
  peer=socket;let bytes=Buffer.alloc(0)
  socket.on('data',data=>{
   bytes=Buffer.concat([bytes,data])
   while(bytes.length>=16&&bytes.length>=16+bytes.readUInt32LE(12)){
    const command=bytes.readUInt32LE(8),length=bytes.readUInt32LE(12)
    bytes=bytes.subarray(16+length)
    if(command===40)socket.write(packet(40,5))
    if(command===0)socket.write(packet(0,3))
   }
  })
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const client=new Client('test',server.address().port,'127.0.0.1')
 t.after(()=>{client.socket?.destroy();peer?.destroy();server.close()})
 await client.connect(1000)
 observeDeviceList(client)
 const changed=once(client,'deviceListUpdated')
 peer.write(packet(100));await changed
 assert.equal(await client.getControllerCount(),3)
})
test('bounded inventory audit catches a same-count replacement and mapping changes without writes',async()=>{
 const {inventoryAudit}=require('../electron/controller-scan.cjs')
 const initial=[{name:'Keyboard',location:'USB:1',leds:[{name:'Esc',value:1}],zones:[{name:'Keys',ledsCount:1,matrix:{keys:[[0]]}}],modes:[{name:'Direct',flags:0}]},{name:'GPU',location:'PCI:2',leds:[{name:'LED',value:0}]}]
 const rows=structuredClone(initial),reads=[]
 const client={getControllerCount:async()=>rows.length,getControllerData:async i=>{reads.push(i);return rows[i]},updateLeds(){assert.fail('read-only audit')}}
 const audit=inventoryAudit(client,initial)
 rows[0].activeMode=1;rows[0].colors=[{red:100,green:0,blue:0}]
 assert.ok(await audit());assert.deepEqual(reads,[0])
 rows[1].location='PCI:3'
 assert.equal(await audit(),false);assert.deepEqual(reads,[0,1])
 rows[0].zones[0].matrix.keys=[[undefined]]
 assert.equal(await audit(),false)
 rows.pop();assert.equal(await audit(),false)
 assert.equal(sameController(null,initial[0]),false)
})
