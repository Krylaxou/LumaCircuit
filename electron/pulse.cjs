const {spawn}=require('node:child_process')
function attachPulse(win,ipc,valid,executable,launch=spawn){
 let spatial=false,failed=false,enabled=false,child=null,disposed=false,timeout=null
 const background=()=>!win.isFocused()||!win.isVisible()||win.isMinimized()
 function report(state){
  if(!disposed&&!win.isDestroyed())win.webContents.send('pulse:status',state)
 }
 function stop(){
  clearTimeout(timeout)
  const c=child;child=null
  if(c){c.stdin?.destroy();try{c.kill()}catch{}}
 }
 function reconcile(){
  if(disposed||win.isDestroyed())return
  if(!enabled||!background()){
   stop();if(!enabled||!failed)report(enabled?'ready':'off');return
  }
  if(child)return
  let c
  try{c=launch(executable,spatial?['--led-mask']:[],{stdio:['pipe','pipe','ignore'],windowsHide:true,shell:false})}
  catch{failed=true;report('error:launch');return}
  child=c
  const fail=code=>{if(child===c){failed=true;stop();report('error:'+code)}}
  c.once('error',e=>fail(e.code==='ENOENT'?'missing':'launch'));c.once('exit',code=>fail(String(code)));c.stdout.on('error',()=>fail('pipe'));c.stdin.on('error',()=>fail('pipe'))
  timeout=setTimeout(()=>fail('timeout'),4000)
  let ready=false,buffer=Buffer.alloc(0)
  c.stdout.on('data',bytes=>{
   if(child!==c||disposed||win.isDestroyed())return
   if(!ready){
    if(bytes[0]!==43){fail('pipe');return}
    ready=true;bytes=bytes.subarray(1);failed=false;clearTimeout(timeout);report('running')
   }
   if(spatial){
    buffer=Buffer.concat([buffer,bytes])
    while(buffer.length>=18){
     const frame=buffer.subarray(0,18)
     if(enabled&&background()&&frame.some(v=>v))win.webContents.send('pulse:hit',Array.from(frame))
     frame.fill(0);buffer=buffer.subarray(18)
    }
    return
   }
   if(bytes.includes(46)&&enabled&&background())win.webContents.send('pulse:hit')
  })
 }
 function reset(){enabled=false;stop()}
 ipc.handle('pulse:enable',(e,value)=>{
  if(!valid(e)||(typeof value!=='boolean'&&value!=='led-mask'))throw Error('Requête invalide')
  if(spatial!==(value==='led-mask'))stop()
  spatial=value==='led-mask';failed=false;enabled=!!value;reconcile()
 })
 for(const name of ['focus','blur','show','hide','minimize','restore'])win.on(name,reconcile)
 win.webContents.on('did-start-loading',reset)
 win.webContents.on('render-process-gone',reset)
 win.on('closed',()=>{disposed=true;reset();ipc.removeHandler('pulse:enable')})
 return reset
}
module.exports={attachPulse}
