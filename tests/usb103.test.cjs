const {test}=require('node:test'),assert=require('node:assert/strict')
const {identify,summarizeProperties,inspectIdentity}=require('../electron/inventory.cjs')
const {describeController}=require('../electron/controller-scan.cjs')
test('generic keyboard and mouse are passive, shared ID is not a driver, M55 stays protected',()=>{
 const rows=[
  {InstanceId:'USB\\VID_05AC&PID_0250\\SECRET',Class:'USB',FriendlyName:'Périphérique USB composite'},
  {InstanceId:'HID\\VID_05AC&PID_0250&MI_03\\SECRET',Class:'Keyboard',FriendlyName:'Périphérique clavier PIH'},
  {InstanceId:'HID\\VID_05AC&PID_0250&MI_04\\SECRET',Class:'Mouse'},
  {InstanceId:'HID\\VID_1234&PID_5678\\SECRET',Class:'Mouse'},
  {InstanceId:'USB\\VID_1B1C&PID_1B70\\SECRET',Class:'USB'},
  {InstanceId:'HID\\VID_046D&PID_C232\\SECRET',Class:'Keyboard'},
  {InstanceId:'ROOT\\VID_1B1C&PID_1B75\\SECRET',Class:'Keyboard'}
 ]
 const devices=identify(rows)
 assert.equal(devices.length,3)
 assert.deepEqual(devices.find(d=>d.id==='05AC:0250'),{id:'05AC:0250',name:'USB keyboard (shared ID)',kind:'keyboard',usbParent:true,sharedId:true})
 assert.equal(devices.find(d=>d.id==='1B1C:1B70').protected,true)
 assert.equal(devices.find(d=>d.id==='1234:5678').kind,'mouse')
 assert.ok(!JSON.stringify(devices).includes('SECRET'))
})
test('property report strips paths, IDs and other arbitrary compatible identifiers',()=>{
 const r=summarizeProperties([{InstanceId:'HID\\VID_05AC&PID_0250&REV_0100&MI_03&Col01\\SERIAL123',FriendlyName:'Keyboard',Class:'Keyboard',BusDescription:'USB Keyboard',Manufacturer:'Example',HardwareIds:['HID\\VID_05AC&PID_0250&REV_0100&MI_03'],CompatibleIds:['HID_DEVICE_UP:0001_U:0006','PRIVATE'],Other:'SECRET'}])
 assert.deepEqual(r,[{bus:'HID',name:'Keyboard',className:'Keyboard',product:'USB Keyboard',manufacturer:'Example',tokens:['COL01','HID_DEVICE_UP:0001_U:0006','MI_03','REV_0100']}])
 assert.ok(!JSON.stringify(r).match(/SERIAL123|PRIVATE|SECRET/))
})
test('invalid USB identities are rejected before invoking Windows commands',async()=>{
 for(const id of ['05AC:0250; exit','05AC:0250\\','',null,'05AC:0250\n'])await assert.rejects(inspectIdentity(id),/Invalid USB identity/)
})
test('SDK descriptor exports only stable USB VID/PID for display matching',()=>{
 const d=describeController({name:'Keyboard',location:'HID\\VID_05AC&PID_0250&MI_01\\SERIAL',leds:[{name:'a'}]},0)
 assert.equal(d.usbId,'05AC:0250');assert.ok(!JSON.stringify(d).includes('SERIAL'))
})
