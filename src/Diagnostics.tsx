import {useEffect,useState} from 'react'
const entries:string[]=[]
let enabled=localStorage.getItem('lc10-log')==='on'
export function record(message:string){
 if(!enabled)return
 entries.push(new Date().toLocaleTimeString()+'  '+message)
 if(entries.length>100)entries.shift()
 window.dispatchEvent(new Event('lc-log'))
}
export function Diagnostics(){
 const [on,set]=useState(enabled),[count,refresh]=useState(0)
 useEffect(()=>{const handle=()=>refresh(i=>i+1);window.addEventListener('lc-log',handle);return ()=>window.removeEventListener('lc-log',handle)},[])
 return <details><summary>Diagnostics</summary><label><input type="checkbox" checked={on} onChange={e=>{enabled=e.target.checked;set(enabled);localStorage.setItem('lc10-log',enabled?'on':'off');if(enabled)record('Diagnostics enabled')}}/> Local session log</label><pre tabIndex={0} data-revision={count}>{entries.join('\n')||'No events recorded.'}</pre><button onClick={()=>{entries.length=0;refresh(i=>i+1)}}>Clear log</button></details>
}
