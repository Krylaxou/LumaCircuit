const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript')
function load(name){const file=path.resolve('src/engine',name+'.ts'),m={exports:{}};const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInThisContext('(function(exports,require){'+js+'\n})',{filename:file})(m.exports,require);return m.exports}
const {routedGrid,signature,restoreIndices,mean}=load('routing')
const {normalize,makeProfile,renameProfile,readProfiles,writeProfiles}=load('profiles')
const screens=[{id:'one',displayId:'1',name:'A'},{id:'two',displayId:'2',name:'B'}]
const samples={one:[[{r:255,g:0,b:0}]],two:[[{r:0,g:0,b:255}]]}
test('independent source, cursor monitor, averaged source and fallback',()=>{
 assert.deepEqual(routedGrid(samples,screens,'one','2'),samples.one)
 assert.deepEqual(routedGrid(samples,screens,'cursor','2'),samples.two)
 assert.deepEqual(routedGrid(samples,screens,'all','2'),[[{r:127.5,g:0,b:127.5}]])
 assert.deepEqual(routedGrid(samples,screens,'missing','2'),samples.one)
 assert.equal(routedGrid({},screens,'cursor','2'),undefined)
 assert.deepEqual(mean([[[255,0,0],[0,0,255]]]),[128,0,128])
})
test('restoring selected hardware survives ordering and excludes duplicates',()=>{
 const a={name:'GPU',count:1,names:['LED']},b={name:'Keyboard',count:105}
 assert.deepEqual(restoreIndices([b,a],[signature(a)]),[1])
 assert.deepEqual(restoreIndices([a,a,b],[signature(a)]),[])
})
test('legacy profile migrated, named profile rename preserves unknown settings',()=>{
 const m=new Map([['lumacircuit-profile',JSON.stringify({name:'Old',mode:'wave',brightness:64,extra:{future:true}})]])
 const storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}
 const old=readProfiles(storage);assert.equal(old.length,1);assert.equal(old[0].settings.brightness,64)
 const p=makeProfile('Gaming',{mode:'audio',futureFeature:17},'stable')
 const renamed=renameProfile([...old,p],'stable','Cinema')
 writeProfiles(storage,renamed);const read=readProfiles(storage);assert.equal(read[1].name,'Cinema');assert.equal(read[1].settings.futureFeature,17)
 assert.equal(normalize({mode:'invalid'}),null);assert.equal(normalize({schema:9,id:'future',name:'Future',settings:{mode:'wave',newField:true}}).schema,9)
})
test('split SignalRGB canvas sends independent keyboard and mouse color',()=>{
 const shapes=require('../electron/keys.json')
 const grid=shapes.map((r,y)=>[[...(y===0?[1,100,100]:y===1?[100,100,0]:y===3?[0,0,255]:[0,0,0])],...r.map(()=>[255,0,0])])
 const calls=[];const ctx={fillStyle:'',fillRect(x,y,w,h){calls.push([x,y,w,h,this.fillStyle])},save(){},restore(){},beginPath(){},rect(){},clip(){}}
 const script=fs.readFileSync('electron/LumaCircuit070Split.html','utf8').split('<script>')[1].split('</script>')[0]
 const scope={document:{getElementById:()=>({getContext:()=>ctx})},window:{requestAnimationFrame(){}},Date}
 vm.createContext(scope);vm.runInContext(script,scope)
 calls.length=0;scope.onCanvasApiEvent({sender:'LumaCircuit',event:grid.map(r=>r.map(c=>Buffer.from(c).toString('hex')).join('')).join('_')})
 assert.ok(calls.some(c=>c[0]<320&&c[4]==='#ff0000'));assert.deepEqual(calls.at(-1),[320,0,320,200,'#0000ff'])
})
test('main Windows startup and tray lifecycle with mocked Electron',async()=>{
 const {EventEmitter}=require('node:events')
 const app=new EventEmitter();app.isPackaged=true;app.getPath=()=>'/fake';app.setPath=()=>{};app.requestSingleInstanceLock=()=>true;app.whenReady=()=>Promise.resolve();app.setAppUserModelId=()=>{}
 let login=null;app.setLoginItemSettings=v=>login=v;app.getLoginItemSettings=()=>({openAtLogin:!!login?.openAtLogin});app.quit=()=>app.emit('before-quit')
 let win,tray;class Window extends EventEmitter{constructor(opts){super();this.opts=opts;this.webContents={mainFrame:{},on(){},setWindowOpenHandler(){}};this.hidden=!opts.show;win=this}isDestroyed(){return false}loadFile(){}show(){this.hidden=false}hide(){this.hidden=true}isMinimized(){return false}focus(){}}
 Window.getAllWindows=()=>win?[win]:[]
 class Tray extends EventEmitter{constructor(){super();tray=this}setToolTip(){}setContextMenu(v){this.menu=v}destroy(){this.destroyed=true}}
 const handlers={};const electron={app,BrowserWindow:Window,Tray,Menu:{buildFromTemplate:v=>v},nativeImage:{createFromPath:()=>({})},shell:{},desktopCapturer:{},session:{defaultSession:{setDisplayMediaRequestHandler(){}}},ipcMain:{handle:(k,v)=>handlers[k]=v,on(){}},screen:{}}
 const source=fs.readFileSync('electron/main.cjs','utf8')
 const scope={require:n=>n==='electron'?electron:n==='./playback.cjs'?require('../electron/playback.cjs'):n==='./updates.cjs'?require('../electron/updates.cjs'):n==='./pulse.cjs'?require('../electron/pulse.cjs'):n==='./login-policy.cjs'?require('../electron/login-policy.cjs'):n==='./profile-data.cjs'?{migrateProfile:()=>'/fake'}:n==='./lighting.cjs'?{attach(){}}:n==='./managed-engine.cjs'?require('../electron/managed-engine.cjs'):require(n),process:{platform:'win32',resourcesPath:'/fake',execPath:'C:\\LumaCircuit.exe',argv:['--background','--install']},__dirname:'/fake',console}
 vm.runInNewContext("(function(){"+source+"\n})()",scope);await new Promise(r=>setImmediate(r))
 assert.equal(win.opts.show,false);assert.equal(login.openAtLogin,true);assert.equal(login.args[0],'--background')
 tray.emit('click');assert.equal(win.hidden,false)
 let prevented=false;win.emit('close',{preventDefault(){prevented=true}});assert.equal(prevented,true);assert.equal(win.hidden,true)
 assert.equal(handlers['app:set-startup']({sender:win.webContents,senderFrame:win.webContents.mainFrame},false),false)
 tray.menu.at(-1).click();assert.equal(tray.destroyed,true);prevented=false;win.emit('close',{preventDefault(){prevented=true}});assert.equal(prevented,false)
})
test('binding guard migrates legacy signatures and never selects a changed controller or protected alias',()=>{
 const {boundIndices,readBindings,saveBindings}=load('routing')
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
 const a={name:'Generic RGB',controllerKey:'first',count:2,names:['1','2']},b={...a,controllerKey:'second'}
 const saved=[signature(a)]
 assert.deepEqual(boundIndices([a],saved,{}),[0])
 saveBindings(storage,'managed',[a],saved,[0])
 const keys=readBindings(storage,'managed')
 assert.deepEqual(boundIndices([b],saved,keys),[])
 assert.deepEqual(boundIndices([a,b],saved,keys),[])
 assert.deepEqual(boundIndices([{...a,safetyHold:true}],saved,keys),[])
 assert.deepEqual(boundIndices([{...a,name:'Other'},a],saved,keys),[1])
 assert.deepEqual(readBindings(storage,'external'),{})
 saveBindings(storage,'managed',[],saved,[])
 assert.deepEqual(readBindings(storage,'managed'),keys)
 saveBindings(storage,'managed',[b],saved,[0])
 assert.deepEqual(boundIndices([b],saved,readBindings(storage,'managed')),[0])
 saveBindings(storage,'managed',[],[],[])
 assert.deepEqual(readBindings(storage,'managed'),{})
})
