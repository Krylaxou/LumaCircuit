export type Zone={name:string,start:number,count:number}
export type Device={controllerKey?:string,usbId?:string,safetyHold?:boolean,scanError?:string,zoneInfo?:{name:string,count:number,min?:number,max?:number}[],calibration?:{lang:string|null,recognized:number,pad:number,recommended:boolean},zones?:Zone[],modeName:string,keepLive:boolean,directMode?:boolean,type?:number,vendor?:string,name:string,count:number,names:string[],layouts:Record<string,number[][]>}
export type Config={previousMode?:string,mode:string,patch:Record<string,number[]>}
export type Probe={device:number,led:number}|null
export function Align({device,id,cfg,save,probe,locate,keys}:{
 device:Device,id:number,cfg:Config,save:(v:Config)=>void,probe:Probe,locate:(p:Probe)=>void,keys:string[][]}){
 const report=device.calibration
 const selected=probe?.device===id
 const led=selected?probe.led:0
 const coords=device.layouts?.[cfg.mode]||device.layouts?.auto||[]
 const point=cfg.patch?.[led]||coords[led]
 function move(n:number){locate({device:id,led:(n+device.count)%device.count})}
 function assign(text:string){
   const [r,c]=text.split(',').map(Number)
   const patch={...cfg.patch}
   const previous=coords.findIndex((v,i)=>String(patch[i]||v)===text)
   if(previous>=0&&point)patch[previous]=point
   patch[led]=[r,c]
   save({...cfg,patch})
 }
 return <div className="align">
 {report&&<section className="calibration86">
 <strong>Automatic calibration</strong>
 <span>{report.lang==='fr'?'Names AZERTY':report.lang==='us'?'QWERTY Names':'Layout uncertain'} · {report.recognized} / {device.count} LED recognized by name</span>
 <progress aria-label="LED recognized by name" max={device.count} value={report.recognized}/>
 {report.pad>0&&<span>Numpad · {report.pad} recognized keys</span>}
 {cfg.mode==='smart'?<>
 <strong>Active automatic calibration</strong>
 {cfg.previousMode&&<button className="secondary-btn" onClick={()=>save({mode:cfg.previousMode!,patch:cfg.patch,previousMode:undefined})}>Return to previous setting</button>}
 </>:report.recommended?<button className="secondary-btn" onClick={()=>save({mode:'smart',patch:cfg.patch,previousMode:cfg.mode})}>Apply automatic calibration</button>:<span>Insufficient data to change the layout. Current settings retained.</span>}
 {Object.keys(cfg.patch||{}).length>0&&<span>Priority manual corrections</span>}
 </section>}
 <label>Layout
 <select value={cfg.mode} onChange={e=>save({mode:e.target.value,patch:cfg.patch,previousMode:undefined})}>
 {cfg.mode==="smart"&&<option value="smart">Automatic · names and grid</option>}
 <option value="auto">Physical names US → AZERTY</option>
 <option value="fr">Names already in AZERTY</option>
 <option value="matrix">OpenRGB Grid</option>
 </select></label>
 <button className="secondary-btn" onClick={()=>selected?locate(null):move(0)}>{selected?'End of adjustment':'Identify an LED'}</button>
 {selected&&<>
 <p>Only the chosen LED must be turquoise on this device. Indicates the key that lights up.</p>
 <select aria-label="Physical LED" value={led} onChange={e=>move(+e.target.value)}>{(device.names||[]).map((n,i)=><option key={i} value={i}>{i+1} · {n}</option>)}</select>
 <button className="secondary-btn" onClick={()=>move(led-1)}>← Previous</button> <button className="secondary-btn" onClick={()=>move(led+1)}>Next →</button>
 <label>Illuminated key
 <select value={String(point)} onChange={e=>assign(e.target.value)}>{keys.map((row,r)=>row.map((key,c)=><option key={r+'-'+c} value={[r,c].join(',')}>{key} · line {r+1}, place {c+1}</option>))}</select></label>
 <p>Mapping saved on this PC. Manual mappings take priority when you switch layouts.</p>
 <button className="text-button" onClick={()=>save({mode:cfg.mode,patch:{}})}>Clear corrections</button>
 </>}
 </div>
}
