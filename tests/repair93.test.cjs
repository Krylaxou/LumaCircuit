const {test}=require('node:test'),assert=require('node:assert/strict')
const {wantsStartup}=require('../electron/login-policy.cjs')
const {classifyProcesses,advisoryNames}=require('../electron/managed-engine.cjs')
test('new install and user opt out',()=>{
 assert.equal(wantsStartup(false),true)
 assert.equal(wantsStartup(true,()=>{throw Error('missing')}),false)
 assert.equal(wantsStartup(true,()=>({command:''})),false)
})
test('upgrade an enabled previous startup registration only',()=>{
 const command='"C:\\Programs\\LumaCircuit 0.9.2.exe" --background'
 assert.equal(wantsStartup(true,()=>({command})),true)
 assert.equal(wantsStartup(true,()=>({command,disabled:true})),false)
})
test('G HUB agent advises, tray and updater ignored',()=>{
 const names=['lghub_system_tray.exe','lghub_updater.exe','LGHUB_AGENT.exe','OpenRGB.exe']
 assert.deepEqual(classifyProcesses(names.map((name,pid)=>({name,pid})),3),[])
 assert.deepEqual(advisoryNames(names.map((name,pid)=>({name,pid}))),['LGHUB_AGENT.exe'])
})
test('common vendor and service process names',()=>{
 for(const name of ['Corsair.Service.exe','CorsairService.exe','Razer Synapse.exe','RazerChromaService.exe','ROCCAT Swarm.exe','Swarm II.exe','SignalRgbService.exe','OpenRGB.exe','iCUE.exe'])
 assert.deepEqual(/Chroma|SignalRgb|OpenRGB/i.test(name)?classifyProcesses([{name,pid:3}],5):advisoryNames([{name,pid:3}]),[name])
})
