const http=require('node:http')
const agent=new http.Agent({keepAlive:true,maxSockets:1})
module.exports=function send(grid){
 const value=grid.map(row=>row.map(rgb=>Buffer.from(rgb).toString('hex')).join('')).join('_')
 return new Promise((resolve,reject)=>{
  const req=http.request({host:'127.0.0.1',port:16034,method:'POST',agent,
    path:'/canvas/event?sender=LumaCircuit&event='+value},res=>{
    res.resume()
    if(res.statusCode>=200&&res.statusCode<300)resolve()
    else reject(Error('HTTP '+res.statusCode))
  })
  req.setTimeout(1800,()=>req.destroy(Error('Time limit exceeded')))
  req.on('error',reject)
  req.end()
 })
}
