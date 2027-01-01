const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs/promises'),fss=require('node:fs'),path=require('node:path'),os=require('node:os'),{EventEmitter}=require('node:events')
const archiver=require('archiver'),{createHash}=require('node:crypto')
const expectedFor=zip=>createHash('sha256').update(fss.readFileSync(zip)).digest('hex')
const {ManagedEngine,safeRelative,classifyProcesses,parseListeners,isOwnedLoopback,PORT,RELEASE_URL,trustedUrl}=require('../electron/managed-engine.cjs')
async function fixture(t,variant='valid'){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'luma80-test-'));t.after(()=>fs.rm(root,{recursive:true,force:true}))
 const zip=path.join(root,'test.zip')
 const fake=Buffer.alloc(128);fake.write('MZ');fake.writeUInt32LE(64,60);fake.writeUInt32LE(0x4550,64);fake.writeUInt16LE(0x8664,68)
 await new Promise((resolve,reject)=>{
  const out=fss.createWriteStream(zip),a=archiver('zip',{zlib:{level:0}})
  out.on('close',resolve);a.on('error',reject);a.pipe(out)
  a.append(fake,{name:'OpenRGB/OpenRGB.exe'})
  if(variant==='symlink')a.symlink('OpenRGB/evil.dll','../host-target')
  if(variant==='duplicate')a.append(fake,{name:'OpenRGB/openrgb.EXE'})
  a.append('fixture',{name:'OpenRGB/LICENSE.txt'});a.finalize()
 })
 return {root,zip}
}
test('official URL and path validation reject redirects, traversal, reserved Windows paths and ADS',()=>{
 assert.ok(trustedUrl(RELEASE_URL))
 for(const url of ['http://codeberg.org/','https://codeberg.org.evil.invalid/','https://evil.invalid/','https://user@codeberg.org/'])assert.equal(trustedUrl(url),false)
 for(const p of ['../../evil.exe','C:/evil.exe','/root','a/../b','a//b','a:evil','a\\b','NUL','dir/COM1.txt','dir/file.','dir/file '])assert.throws(()=>safeRelative(p))
 assert.equal(safeRelative('OpenRGB/platforms/qwindows.dll'),'OpenRGB/platforms/qwindows.dll')
})
test('competing processes detected conservatively without blocking owned child',()=>{
 assert.deepEqual(classifyProcesses([{name:'SignalRgb.exe',pid:11},{name:'OpenRGB.exe',pid:20},{name:'OpenRGB.exe',pid:21},{name:'iCUE.exe',pid:99},{name:'explorer.exe',pid:100}],20),['OpenRGB.exe','SignalRgb.exe'])
})
test('G HUB allows non-Logitech lighting while an unknown agent remains blocked',()=>{
 assert.deepEqual(classifyProcesses([{name:'lghub_updater.exe',pid:99}]),[])
 assert.deepEqual(classifyProcesses([{name:'LGHUB_UPDATER.EXE',pid:99},{name:'lghub_agent.exe',pid:100},{name:'lghub.exe',pid:101},{name:'SignalRgb.exe',pid:102}]),['SignalRgb.exe'])
 assert.deepEqual(classifyProcesses([{name:'lghub_updater_fake.exe',pid:10}]),['lghub_updater_fake.exe'])
})
test('port identity must be owned and loopback; reject wildcard and other PID',()=>{
 const good=parseListeners('  TCP  127.0.0.1:16742  0.0.0.0:0  LISTENING  812\n TCP 127.0.0.1:16742 127.0.0.1:54233 ESTABLISHED 812')
 assert.ok(isOwnedLoopback(good,812))
 assert.equal(isOwnedLoopback(good,813),false)
 assert.equal(isOwnedLoopback([...good,{address:'0.0.0.0',pid:812}],812),false)
 assert.equal(isOwnedLoopback([...good,{address:'[::]',pid:812}],812),false)
})
test('explicit import installs verified portable bundle without executing it; starts only on request, stops owned process',async t=>{
 const {root,zip}=await fixture(t);let launched=0,killed=0,child
 const manager=new ManagedEngine({base:path.join(root,'hardware'),platform:'win32',expectedHash:expectedFor(zip),processList:async()=>[{name:'explorer.exe',pid:12},{name:'lghub_updater.exe',pid:42}],checkPort:async()=>!!child&&!child.killed,checkListener:async(pid,p)=>pid===123&&p===PORT,spawnProcess:(exe,args,opts)=>{
  const cfg=args[args.indexOf('--config')+1];assert.equal(JSON.parse(fss.readFileSync(path.join(cfg,'OpenRGB.json'),'utf8')).Detectors.detectors['Corsair M55 RGB PRO'],false);
  launched++;assert.ok(exe.endsWith('OpenRGB.exe'));assert.ok(args.includes('--noautoconnect'));assert.ok(args.includes('127.0.0.1'));assert.ok(args.includes(String(PORT)));assert.ok(args.includes('--config'));assert.equal(opts.shell,false)
  child=new EventEmitter();child.pid=123;child.kill=()=>{child.killed=true;killed++;child.emit('exit',0)};return child
 },watchMs:60000})
 t.after(()=>manager.shutdown())
 const installed=await manager.install(zip);assert.ok(installed.installed);assert.equal(installed.source,'import');assert.match(installed.sha256,/^[a-f0-9]{64}$/);assert.equal(launched,0)
 assert.equal(await manager.start(),PORT);assert.equal(manager.status().running,true);assert.equal(await manager.start(),PORT);assert.equal(launched,1)
 manager.stop();assert.equal(killed,1);assert.equal(manager.status().running,false)
 assert.ok(manager.status().installed)
})
test('automatic official download path stages archive without executing it, then offline install is reusable',async t=>{
 const {root,zip}=await fixture(t)
 let requests=0
 const m=new ManagedEngine({base:path.join(root,'hardware'),platform:'win32',expectedHash:expectedFor(zip),download:async(file,signal,progress)=>{assert.equal(signal.aborted,false);requests++;await fs.copyFile(zip,file);progress(12,12)},spawnProcess(){assert.fail('install must not spawn')}})
 assert.equal((await m.install()).source,'official-https');assert.equal(requests,1)
 assert.equal((await m.install()).installed,true);assert.equal(requests,1)
})
test('refuse symlinks and duplicate case-insensitive filenames; no partial final directory',async t=>{
 for(const variant of ['symlink','duplicate']){
  const {root,zip}=await fixture(t,variant),m=new ManagedEngine({base:path.join(root,'hardware'),platform:'win32',expectedHash:expectedFor(zip)})
  await assert.rejects(m.install(zip));assert.equal(m.status().installed,false)
 }
})
test('tampered installed binary and conflicts prevent process launch',async t=>{
 const {root,zip}=await fixture(t),base=path.join(root,'hardware');let list=[{name:'SignalRgb.exe',pid:13}],launches=0
 const m=new ManagedEngine({base,platform:'win32',expectedHash:expectedFor(zip),processList:async()=>list,checkPort:async()=>false,spawnProcess:()=>{launches++;throw Error('not expected')}})
 await m.install(zip)
 await assert.rejects(m.start(),/Close these RGB apps/);assert.equal(launches,0)
 list=[];await fs.appendFile(path.join(m.root,'data','OpenRGB','OpenRGB.exe'),'tamper')
 await assert.rejects(m.start(),/modified/);assert.equal(launches,0)
})
test('occupied port will not launch or kill another process',async t=>{
 const {root,zip}=await fixture(t),m=new ManagedEngine({base:path.join(root,'hardware'),platform:'win32',expectedHash:expectedFor(zip),processList:async()=>[],checkPort:async()=>true,spawnProcess(){assert.fail('do not launch')}})
 await m.install(zip);await assert.rejects(m.start(),/already in use/);assert.equal(m.status().running,false)
})
test('startup rejects incorrect listener and terminates only its own child',async t=>{
 const {root,zip}=await fixture(t);let child,kills=0
 const m=new ManagedEngine({base:path.join(root,'hardware'),platform:'win32',expectedHash:expectedFor(zip),processList:async()=>[],checkPort:async()=>!!child,checkListener:async()=>false,spawnProcess(){child=new EventEmitter();child.pid=123;child.kill=()=>{kills++};return child},startAttempts:2})
 await m.install(zip);await assert.rejects(m.start(),/SDK port/);assert.equal(kills,1);assert.equal(m.status().running,false)
})
test('new RGB conflicts stop managed process but never stop the competing software',async t=>{
 const {root,zip}=await fixture(t);let child,kills=0,list=[]
 const m=new ManagedEngine({base:path.join(root,'hardware'),platform:'win32',expectedHash:expectedFor(zip),processList:async()=>list,checkPort:async()=>!!child,checkListener:async()=>true,spawnProcess(){child=new EventEmitter();child.pid=123;child.kill=()=>{kills++};return child},watchMs:60000})
 t.after(()=>m.shutdown());await m.install(zip);await m.start()
 list=[{name:'OpenRGB.exe',pid:123},{name:'LGHUB_UPDATER.EXE',pid:456}];await m.watchConflicts(child)
 assert.equal(kills,0);assert.equal(m.status().running,true)
 list.push({name:'lghub_agent.exe',pid:457});await m.watchConflicts(child)
 assert.equal(kills,0);assert.equal(m.reserved({vendor:'Logitech',name:'G Pro'}),'Logitech G HUB')
 assert.equal(m.reserved({name:'ROCCAT Pyro'}),undefined)
 assert.deepEqual(m.status().advisories,['lghub_agent.exe'])
 list.push({name:'SignalRgb.exe',pid:458});await m.watchConflicts(child)
 assert.equal(kills,1);assert.equal(m.status().running,false);assert.match(m.status().message,/SignalRgb/)
})
test('managed IPC never activates hardware on scan, preserves external mode and gates signals/direct',async()=>{
 const vm=require('node:vm'),source=await fs.readFile('electron/lighting.cjs','utf8'),handlers={},updates=[],custom=[],ports=[]
 let replacement=false,tick,lost=0
 class Client extends EventEmitter{
  constructor(name,port,host){super();ports.push([port,host]);this.isConnected=false}
  async connect(){this.isConnected=true}
  async getAllControllerData(){return [{name:replacement?'Replacement GPU':'Test GPU',type:2,activeMode:0,modes:[{name:'Direct',flags:0}],leds:[{name:'LED'}]},{name:'Test Fan',type:3,activeMode:0,modes:[{name:'Static',flags:0}],leds:[{name:'LED'}]},{name:'CORSAIR M55 RGB PRO Gaming Mouse',type:5,activeMode:0,modes:[{name:'Direct',flags:0}],leds:[{name:'Logo'}]}]}
  async getControllerCount(){return 3}
  async getControllerData(i){return (await this.getAllControllerData())[i]}
  setCustomMode(i){custom.push(i)}
  updateLeds(i,p){updates.push([i,p])}
  disconnect(){this.isConnected=false}
 }
 const win=new EventEmitter();win.isDestroyed=()=>false;win.webContents=new EventEmitter();win.webContents.mainFrame={};win.webContents.send=event=>{if(event==='rgb:lost')lost++}
 const ipc={handle:(k,v)=>handlers[k]=v,removeHandler(){}},e={sender:win.webContents,senderFrame:win.webContents.mainFrame}
 const m={child:null,phase:'idle',async start(){this.child={pid:7};this.phase='running';return PORT},stop(){this.child=null;this.phase='idle'}}
 const fakeRequire=n=>n==='openrgb-sdk'?{Client}:n==='./mapping.cjs'?{layout:()=>[[0,0]],mapPixels:()=>[{red:1,green:2,blue:3}]}:n==='./signal.cjs'?()=>true:n==='./controller-scan.cjs'?require('../electron/controller-scan.cjs'):require(n)
 const mod={exports:{}};vm.runInNewContext('(function(require,module){'+source+'\n})',{setTimeout,clearTimeout,Date,setInterval:fn=>{tick=fn;return {unref(){}}},clearInterval(){}})(fakeRequire,mod)
 mod.exports.attach(win,ipc,m)
 const grid=Array.from({length:6},()=>[[255,0,0]])
 const list=await handlers['rgb:scan'](e,6742,'managed')
 assert.equal(list.length,3);assert.equal(list[0].directMode,true);assert.equal(list[1].directMode,false);assert.equal(updates.length,0);assert.equal(ports[0][0],PORT)
 handlers['rgb:frame'](e,[2],grid,[{},{},{route:'auto'}],null)
 await assert.rejects(handlers['rgb:once'](e,2,grid,{directOnce:true}),/M55/)
 assert.equal(updates.length,0);assert.equal(custom.length,0)
 assert.throws(()=>handlers['rgb:frame'](e,'signal',grid,{},null),/SignalRGB disabled/)
 assert.throws(()=>handlers['rgb:frame'](e,[1],grid,[{route:'auto'},{route:'auto'}],null),/Direct animation not announced/)
 m.reserved=()=> 'Vendor';assert.deepEqual(Object.keys(handlers['rgb:frame'](e,[0],grid,[{route:'auto'}])),[]);assert.equal(updates.length,0);assert.equal(custom.length,0);await assert.rejects(handlers['rgb:once'](e,0,grid,{directOnce:true}),/reserved/);delete m.reserved
 handlers['rgb:frame'](e,[0],grid,[{route:'auto',sample:'vivid'}],null);assert.equal(updates.length,1);assert.equal(custom[0],0)
 assert.equal(handlers['rgb:frame'](e,[0],grid,[{route:'auto'}],null,false),undefined)
 const tracked=handlers['rgb:frame'](e,[0],grid,[{route:'auto'}],null,false,true)
 assert.equal(tracked.settled,true);assert.equal(tracked.frames,undefined)
 // Releasing the last selected output must not send a black frame or leave
 // the single-shot test blocked by stale active-output bookkeeping.
 const sentBeforeRelease=updates.length
 handlers['rgb:release'](e,[])
 assert.equal(updates.length,sentBeforeRelease)
 await handlers['rgb:once'](e,0,grid,{directOnce:true})
 assert.equal(updates.length,sentBeforeRelease+1)
 handlers['rgb:close'](e);assert.equal(m.child,null)
 await handlers['rgb:scan'](e,6742,'external');assert.equal(ports.at(-1)[0],6742);assert.equal(handlers['rgb:frame'](e,'signal',grid,{},null),true)
 // Same controller count, missed notification, replacement at SDK index 0.
 replacement=true
 const writes=updates.length
 const checking=tick()
 assert.equal(handlers['rgb:frame'](e,[0],grid,[{route:'auto'}],null,true,true).settled,false)
 assert.equal(updates.length,writes)
 await checking
 assert.equal(lost,1)
 assert.throws(()=>handlers['rgb:frame'](e,[0],grid,[{route:'auto'}]),/disconnected/)
 assert.equal(updates.length,writes)
 handlers['rgb:close'](e)
})
