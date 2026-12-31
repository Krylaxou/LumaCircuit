const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const shapes=require('../electron/keys.json')
const {legacyGrid,lengths}=require('../electron/legacy.cjs')
const {outputPixels}=require('../electron/lighting.cjs')
const rgb=[10,20,30]
function frame(full,color=rgb){
 return shapes.map((r,y)=>[[...(y===0?[+full,100,100]:y===1?[100,100,0]:[0,0,0])],...r.filter(k=>full||k.x<18.25).map(()=>color.slice())])
}
function receiver(file,grid){
 const drawn=[]
 const ctx={fillStyle:'',fillRect(){drawn.push(this.fillStyle)}}
 const scope={document:{getElementById:()=>({getContext:()=>ctx})},window:{requestAnimationFrame(){}},Date}
 vm.createContext(scope)
 vm.runInContext(fs.readFileSync('electron/'+file,'utf8').split('<script>')[1].split('</script>')[0],scope)
 drawn.length=0
 scope.onCanvasApiEvent({sender:'LumaCircuit',event:grid.map(r=>r.map(c=>Buffer.from(c).toString('hex')).join('')).join('_')})
 return drawn
}
for(const full of [true,false]){
 test('0.5.1 compatibility '+full,()=>{
  const g=legacyGrid(frame(full))
  assert.deepEqual(g.map(r=>r.length),lengths)
  assert.ok(g.flat().every(c=>c.join()===rgb.join()))
  assert.equal(receiver('LumaCircuit.html',g).filter(x=>x==='#0a141e').length,lengths.reduce((a,b)=>a+b,0))
 })
 test('0.6 receiver '+full,()=>{
  const g=frame(full)
  assert.equal(receiver('LumaCircuit06.html',g).filter(x=>x==='#0a141e').length,g.flat().length-6)
 })
}
test('legacy does not send metadata as colour',()=>assert.ok(!legacyGrid(frame(true,[0,0,0])).flat().some(c=>c.some(Boolean))))
test('single-zone GPU vivid and average preserved',()=>{
 const device={leds:[{}]}
 assert.deepEqual(outputPixels(device,[[[10,20,30],[10,20,30]]],{sample:'vivid',level:50}),[{red:5,green:10,blue:15}])
 assert.deepEqual(outputPixels(device,[[[0,0,0],[100,50,20]]],{sample:'average'}),[{red:50,green:25,blue:10}])
})
function raster(grid,file="LumaCircuit062.html"){
 const data=Array.from({length:200},()=>Array(320).fill('unset'))
 const ctx={fillStyle:'',fillRect(x,y,w,h){for(let j=Math.max(0,y);j<Math.min(200,y+h);j++)for(let i=Math.max(0,x);i<Math.min(320,x+w);i++)data[j][i]=this.fillStyle}}
 const scope={document:{getElementById:()=>({getContext:()=>ctx})},window:{requestAnimationFrame(){}},Date}
 vm.createContext(scope)
 vm.runInContext(fs.readFileSync('electron/'+file,'utf8').split('<script>')[1].split('</script>')[0],scope)
 scope.onCanvasApiEvent({sender:'LumaCircuit',event:grid.map(r=>r.map(c=>Buffer.from(c).toString('hex')).join('')).join('_')})
 return data
}
for(const full of [true,false]){
 test('0.6.2 entire canvas white with fitted geometry '+full,()=>{
  const g=frame(full,[255,255,255]);g[0][0]=[+full,85,45]
  assert.ok(raster(g).every(row=>row.every(c=>c==='#ffffff')))
 })
 test('0.6.2 probe stays isolated '+full,()=>{
  const g=frame(full,[0,0,0]);g[0][0]=[+full,85,45];g[1][0]=[100,100,1];g[4][1]=[0,240,220]
  const pixels=raster(g).flat();assert.ok(pixels.includes('#00f0dc'));assert.ok(pixels.filter(c=>c==='#00f0dc').length<1000)
  assert.ok(pixels.every(c=>['#000000','#00f0dc'].includes(c)))
 })
}
test('0.6.2 keypad row colours cover fitted positions',()=>{
 const g=frame(true,[0,0,0]);g[0][0]=[1,85,45]
 for(let r=1;r<6;r++)for(let j=0;j<shapes[r].length;j++)if(shapes[r][j].x>=18.5)g[r][j+1]=[255,0,0]
 const data=raster(g)
 for(let r=3;r<6;r++)assert.equal(data[Math.round(55+(r+.5)*15)][270],'#ff0000')
})

const {identify}=require('../electron/inventory.cjs')
test('0.6.3 USB discovery is deduplicated and ignores generic devices',()=>{
 const rows=[{FriendlyName:'USB Input Device',InstanceId:'USB\\VID_1B1C&PID_1B75&MI_00'},{FriendlyName:'HID',InstanceId:'HID\\VID_1B1C&PID_1B75&MI_01'},{FriendlyName:'ROCCAT Pyro',InstanceId:'USB\\VID_1E7D&PID_314C'},{FriendlyName:'Generic RGB interface',InstanceId:'USB\\VID_1234&PID_4321'}]
 assert.deepEqual(identify(rows).map(d=>d.name),['Corsair Harpoon RGB Pro','ROCCAT Pyro'])
})
for(const full of [true,false]){
 test('0.6.3 previous projection still works '+full,()=>{
  const g=frame(full,[255,255,255]);g[0][0]=[+full,85,45]
  assert.deepEqual(raster(g,'LumaCircuit063.html'),raster(g))
 })
 test('0.6.3 rectangular projection covers canvas '+full,()=>{
  const g=frame(full,[255,255,255]);g[0][0]=[+full,85,45];g[2][0]=[1,100,100]
  assert.ok(raster(g,'LumaCircuit063.html').every(row=>row.every(c=>c==='#ffffff')))
 })
}
test('0.6.3 calibration rectangle precise footprint',()=>{
 const g=frame(true,[0,0,0]);g[0][0]=[1,85,45];g[1][0]=[100,100,2]
 const d=raster(g,'LumaCircuit063.html');assert.equal(d[55][24],'#00f0dc');assert.equal(d[144][295],'#00f0dc')
 assert.equal(d[54][24],'#000000');assert.equal(d[145][295],'#000000')
 assert.equal(d.flat().filter(c=>c==='#00f0dc').length,272*90)
})
test('0.6.3 separate keypad offset shifts probe',()=>{
 const g=frame(true,[0,0,0]);g[0][0]=[1,100,100];g[1][0]=[100,100,1];g[2][0]=[1,100,100]
 const j=shapes[3].findIndex(k=>k.x===19.5);g[3][j+1]=[0,240,220]
 function center(data){let sx=0,sy=0,n=0;data.forEach((row,y)=>row.forEach((c,x)=>{if(c==='#00f0dc'){sx+=x;sy+=y;n++}}));assert.ok(n>0);return [sx/n,sy/n]}
 const before=center(raster(g,'LumaCircuit063.html'));g[2][0]=[1,103,105];const after=center(raster(g,'LumaCircuit063.html'))
 assert.ok(after[0]>before[0]+5);assert.ok(after[1]>before[1]+5)
})
test('0.6.4 highlight outline, fill, corner and center',()=>{
 const g=frame(true,[0,0,0]);g[0][0]=[1,85,45];g[1][0]=[100,100,3]
 const d=raster(g,'LumaCircuit064.html')
 assert.equal(d[54][24],'#000000');assert.equal(d[55][24],'#ffffff')
 assert.equal(d[55][100],'#ffed00');assert.equal(d[99][100],'#003d39')
 assert.equal(d[100][160],'#00f0dc');assert.equal(d[144][295],'#ffffff')
})
test('0.6.4 outline follows moved rectangle',()=>{
 const g=frame(true);g[0][0]=[1,80,40];g[1][0]=[105,110,3]
 const d=raster(g,'LumaCircuit064.html')
 assert.equal(d[80][48],'#ffffff');assert.equal(d[79][48],'#000000')
 assert.equal(d[80][120],'#ffed00');assert.equal(d[159][303],'#ffffff')
})
test('0.6.4 normal receiver unchanged',()=>{
 const g=frame(true,[10,20,30]);g[0][0]=[1,85,45];g[2][0]=[1,100,100]
 assert.deepEqual(raster(g,'LumaCircuit064.html'),raster(g,'LumaCircuit063.html'))
})
const ts=require('typescript')
const calibrationModule={exports:{}}
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/Calibration.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports:calibrationModule.exports,require})
const {getRect,toFit,moveRect}=calibrationModule.exports
const asPlain=o=>JSON.parse(JSON.stringify(o))
test('visual move encodes exact offset and keeps other options',()=>{
 const f={sx:80,sy:40,dx:0,dy:0,rectangle:true,padX:3,padY:-2}
 assert.deepEqual(asPlain(getRect(f)),{x:10,y:30,w:80,h:40})
 assert.deepEqual(asPlain(toFit(f,moveRect(getRect(f),'move',5,10))),{...f,dx:5,dy:10})
})
test('visual resize anchored and clamped',()=>{
 const r={x:10,y:30,w:80,h:40}
 assert.deepEqual(asPlain(moveRect(r,'nw',10,10)),{x:20,y:40,w:70,h:30})
 assert.deepEqual(asPlain(moveRect(r,'se',100,100)),{x:10,y:30,w:90,h:70})
 assert.deepEqual(asPlain(moveRect(r,'nw',100,100)),{x:70,y:50,w:20,h:20})
})
