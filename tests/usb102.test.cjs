const {test}=require('node:test'),assert=require('node:assert/strict')
const {identifyCandidates}=require('../electron/inventory.cjs')
test('generic USB identification groups interfaces without exposing instance path or serial',()=>{
 const found=identifyCandidates([{FriendlyName:'Generic keyboard',InstanceId:'USB\\VID_1234&PID_5678\\SECRET_SERIAL'},{FriendlyName:'HID Keyboard',InstanceId:'HID\\VID_1234&PID_5678&MI_00\\SECRET_SERIAL'},{FriendlyName:'Unrelated',InstanceId:'ROOT\\VID_9999&PID_0000'}])
 assert.deepEqual(found,[{id:'1234:5678',names:['Generic keyboard','HID Keyboard'],interfaces:2,usbParent:true,virtualHint:false}])
 assert.ok(!JSON.stringify(found).includes('SECRET_SERIAL'))
})
test('Logitech virtual keyboard is flagged without assigning TECURS or RGB capabilities',()=>{
 const [v]=identifyCandidates({FriendlyName:'HID keyboard',InstanceId:'HID\\VID_046D&PID_C232\\1'})
 assert.equal(v.id,'046D:C232');assert.equal(v.virtualHint,true);assert.equal(v.usbParent,false)
 assert.ok(!Object.hasOwn(v,'rgb'))
})
test('USB interface is not mistaken for physical USB parent',()=>{
 assert.equal(identifyCandidates({InstanceId:'USB\\VID_1234&PID_5678&MI_03\\5'})[0].usbParent,false)
})
