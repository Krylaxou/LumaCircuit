const {test}=require('node:test'),assert=require('node:assert/strict')
const {EventEmitter}=require('node:events'),vm=require('node:vm'),fs=require('node:fs')
const {minimumInterval,pyroRate}=require('../electron/lighting.cjs')
const Pyro={name:'ROCCAT Pyro',type:5,activeMode:0,modes:[{name:'Direct',flags:0}],leds:[{name:'LED'}]}
const Mouse={...Pyro,name:'Corsair Harpoon RGB Pro',type:6}
const GPU={...Pyro,name:'RTX 3060',type:2}
test('Pyro rate choices are validated, default and unrelated devices remain conservative',()=>{
 for(const n of [undefined,null,0,50,100,-1,NaN,'25',17])assert.equal(pyroRate(n),5)
 for(const n of [5,10,15,20,25])assert.equal(pyroRate(n),n)
 assert.equal(minimumInterval(Pyro,'managed',{}),195)
 assert.equal(minimumInterval(Pyro,'managed',{pyroHz:25}),35)
 assert.equal(minimumInterval(Pyro,'external',{pyroHz:25}),95)
 assert.equal(minimumInterval(Mouse,'managed',{pyroHz:25}),95)
 assert.equal(minimumInterval(GPU,'managed',{pyroHz:25}),0)
})
async function session(){
 const handlers={},packets=[],custom=[],mock={t:1000}
 class Client extends EventEmitter{
  constructor(){super();this.isConnected=false;this.socket={writableNeedDrain:false};mock.client=this}
  async connect(){this.isConnected=true}
  async getAllControllerData(){return [Pyro,Mouse,GPU]}
  setCustomMode(i){custom.push(i)}
  updateLeds(i,p){packets.push({i,t:mock.t,p})}
  disconnect(){this.isConnected=false}
 }
 const win=new EventEmitter();win.isDestroyed=()=>false;win.webContents=new EventEmitter();win.webContents.mainFrame={};win.webContents.send=()=>{}
 const e={sender:win.webContents,senderFrame:win.webContents.mainFrame}
 const m={child:null,phase:'idle',async start(){this.child={pid:7};this.phase='running';return 16742},stop(){this.child=null;this.phase='idle'}}
 const fakeRequire=n=>n==='openrgb-sdk'?{Client}:n==='./mapping.cjs'?{layout:()=>[[0,0]],mapPixels:()=>{throw Error('vivid fixture should not map')}}:n==='./controller-scan.cjs'?require('../electron/controller-scan.cjs'):require(n)
 const mod={exports:{}}
 vm.runInNewContext('(function(require,module){'+fs.readFileSync('electron/lighting.cjs','utf8')+'\n})',{setTimeout,clearTimeout,Date:{now:()=>mock.t}})(fakeRequire,mod)
 mod.exports.attach(win,{handle:(k,v)=>handlers[k]=v,removeHandler(){}},m)
 await handlers['rgb:scan'](e,16742,'managed')
 const frame=(color,rate,ids=[0])=>handlers['rgb:frame'](e,ids,Array.from({length:6},()=>[[color,0,0]]),Array.from({length:3},()=>({route:'auto',sample:'vivid',pyroHz:rate})),null)
 const tick=(hz=25,selected=[0],target=25)=>{for(let i=0;i<hz;i++){mock.t=1000+i*1000/hz;frame(i+1,target,selected)}mock.t=1999}
 return {mock,packets,custom,frame,tick,stats:()=>handlers['rgb:stats'](e),close:()=>handlers['rgb:close'](e)}
}
test('default Pyro sends five varied frames/s, 25 setting sends 25 without retriggering Direct',async()=>{
 for(const [target,expected] of [[undefined,5],[5,5],[25,25]]){
  const s=await session();s.tick(25,[0],target===undefined?5:target)
  assert.equal(s.packets.length,expected);assert.equal(s.custom.length,1);assert.equal(s.stats()[0],expected);s.close()
 }
})
test('selected 5/10/15/20/25 rates deliver matching animation streams at matching IPC cadence',async()=>{
 for(const rate of [5,10,15,20,25]){
  const s=await session();s.tick(rate,[0],rate)
  assert.equal(s.packets.length,rate);assert.equal(s.stats()[0],rate);s.close()
 }
})
test('higher Pyro rate leaves mouse and GPU behaviour unchanged; duplicate/static and congested frames are skipped',async()=>{
 const s=await session();s.tick(25,[0,1,2],25)
 assert.equal(s.packets.filter(p=>p.i===0).length,25)
 assert.equal(s.packets.filter(p=>p.i===1).length,9)
 assert.equal(s.packets.filter(p=>p.i===2).length,25)
 s.mock.t=2100;s.frame(25,25,[0]);assert.equal(s.packets.filter(p=>p.i===0).length,25)
 s.mock.client.socket.writableNeedDrain=true;s.mock.t=2200;s.frame(26,25);assert.equal(s.packets.filter(p=>p.i===0).length,25)
 s.mock.client.socket.writableNeedDrain=false;s.frame(26,25);assert.equal(s.packets.filter(p=>p.i===0).length,26)
 s.mock.t=3400;assert.equal(s.stats()[0],0);s.frame(27,25,[]);assert.equal(s.stats()[0],undefined);s.close()
})
