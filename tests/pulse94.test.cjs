const {test}=require('node:test'),assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const {attachPulse}=require('../electron/pulse.cjs')
function fixture(){
 const win=new EventEmitter(),events=[],children=[]
 let enable
 const ipc={handle:(k,v)=>enable=v,removeHandler:()=>{}}
 Object.assign(win,{focus:true,isDestroyed:()=>false,isVisible:()=>true,isMinimized:()=>false,isFocused:()=>win.focus,webContents:Object.assign(new EventEmitter(),{send:(...a)=>events.push(a)})})
 const launch=()=>{
  const child=Object.assign(new EventEmitter(),{stdout:new EventEmitter(),stdin:Object.assign(new EventEmitter(),{destroy(){}}),kill(){this.killed=true}})
  children.push(child);return child
 }
 attachPulse(win,ipc,e=>e==='app','fake',launch)
 return {win,events,children,enable,blur(){win.focus=false;win.emit('blur')}}
}
test('no helper without opt-in or while focused',()=>{
 const f=fixture();f.blur();assert.equal(f.children.length,0)
 f.win.focus=true;f.enable('app',true);assert.equal(f.children.length,0)
 assert.throws(()=>f.enable('other',true));assert.throws(()=>f.enable('app',1))
})
test('only anonymous notifications reach the renderer; stale events are dropped',()=>{
 const f=fixture();f.enable('app',true);f.blur();f.win.emit('hide')
 assert.equal(f.children.length,1)
 const c=f.children[0];c.stdout.emit('data',Buffer.from('+...'))
 assert.deepEqual(f.events.filter(a=>a[0]==='pulse:hit'),[['pulse:hit']])
 f.win.focus=true;f.win.emit('focus');assert.ok(c.killed)
 c.stdout.emit('data',Buffer.from('.'));assert.equal(f.events.filter(a=>a[0]==='pulse:hit').length,1)
})
test('reload, disable, exit and window close stop activity',()=>{
 for(const event of ['did-start-loading','render-process-gone','disable','closed','error']){
  const f=fixture();f.blur();f.enable('app',true);const c=f.children[0]
  if(event==='disable')f.enable('app',false)
  else if(event==='closed')f.win.emit(event)
  else if(event==='error')c.emit('error',Error())
  else f.win.webContents.emit(event)
  assert.ok(c.killed)
 }
})
test('a failed initialization code remains visible on refocus',()=>{
 const f=fixture();f.enable('app',true);f.blur()
 f.children[0].emit('exit',4)
 f.win.focus=true;f.win.emit('focus')
 assert.deepEqual(f.events.at(-1),['pulse:status','error:4'])
 f.enable('app',false);f.enable('app',true)
 assert.deepEqual(f.events.at(-1),['pulse:status','ready'])
})
test('LED mask needs explicit selection and handles partial or merged light frames',()=>{
 const f=fixture()
 f.enable('app','led-mask');f.blur()
 const c=f.children[0]
 const m=Buffer.alloc(18);m[10]=64
 c.stdout.emit('data',Buffer.concat([Buffer.from('+'),m.subarray(0,4)]))
 assert.equal(f.events.at(-1)[1],'running')
 c.stdout.emit('data',Buffer.concat([m.subarray(4),m]))
 assert.deepEqual(f.events.filter(a=>a[0]==='pulse:hit'),[['pulse:hit',[...m]],['pulse:hit',[...m]]])
 f.enable('app',false);assert.ok(c.killed)
 c.stdout.emit('data',m);assert.equal(f.events.at(-1)[1],'off')
})
