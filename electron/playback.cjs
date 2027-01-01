const {spawn}=require('node:child_process')
const path=require('node:path')
const {createInterface}=require('node:readline')
function attachPlayback({app,ipcMain,valid}){
 let child=null
 function stop(){const proc=child;child=null;proc?.kill()}
 app.on('before-quit',stop)
 ipcMain.handle('audio:playback',(e,wanted)=>{
  if(!valid(e)||typeof wanted!=='boolean')throw Error('Invalid playback request.')
  stop()
  if(!wanted)return
  const sender=e.sender
  const file=path.join(app.isPackaged?process.resourcesPath:path.join(__dirname,'../assets'),'LumaAudio.exe')
  const proc=spawn(file,[],{windowsHide:true,stdio:['ignore','pipe','pipe']});child=proc
  const close=()=>{if(child===proc)stop()}
  sender.once('destroyed',close)
  sender.once('render-process-gone',close)
  let detail=''
  proc.stderr.on('data',data=>{detail=String(data).trim().slice(-96)})
  function send(value){if(child===proc&&!sender.isDestroyed())sender.send('audio:bands',value)}
  createInterface({input:proc.stdout}).on('line',line=>{
   if(line==='ready'){send('ready');return}
   const levels=line.split(',').map(Number)
   if(levels.length===24&&levels.every(n=>Number.isInteger(n)&&n>=0&&n<=255))send(levels)
  })
  proc.on('error',e=>{detail=e.message})
  proc.on('close',code=>{
   sender.removeListener('destroyed',close);sender.removeListener('render-process-gone',close)
   send('Playback stopped. Check your default Windows output and retry. '+(detail||('Code '+code)))
   if(child===proc)child=null
  })
 })
}
module.exports={attachPlayback}
