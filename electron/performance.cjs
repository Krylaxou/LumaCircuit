// Aggregate Electron child process metrics; privateBytes is documented on Windows.
// Working sets may include shared pages, so their sum is presented separately.
function aggregateMetrics(metrics){
 let cpu=0,working=0,priv=0,privateComplete=metrics.length>0;
 for(const p of metrics){
  if(Number.isFinite(p.cpu?.percentCPUUsage))cpu+=Math.max(0,p.cpu.percentCPUUsage);
  if(Number.isFinite(p.memory?.workingSetSize))working+=Math.max(0,p.memory.workingSetSize);
  if(Number.isFinite(p.memory?.privateBytes))priv+=Math.max(0,p.memory.privateBytes);else privateComplete=false;
 }
 return {cpu,workingMiB:working/1024,privateMiB:privateComplete?priv/1024:null,processes:metrics.length}
}
module.exports={aggregateMetrics}
