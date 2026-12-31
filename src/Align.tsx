export type Zone={name:string,start:number,count:number}
export type Device={calibration?:{lang:string|null,recognized:number,pad:number,recommended:boolean},zones?:Zone[],modeName:string,keepLive:boolean,directMode?:boolean,type?:number,vendor?:string,name:string,count:number,names:string[],layouts:Record<string,number[][]>}
export type Config={previousMode?:string,mode:string,patch:Record<string,number[]>}
export type Probe={device:number,led:number}|null
export function Align({device,id,cfg,save,probe,locate,keys}:{
 device:Device,id:number,cfg:Config,save:(v:Config)=>void,probe:Probe,locate:(p:Probe)=>void,keys:string[][]}){
 const report=device.calibration
 const selected=probe?.device===id
 const led=selected?probe.led:0
 const coords=device.layouts[cfg.mode]||device.layouts.auto
 const point=cfg.patch[led]||coords[led]
 function move(n:number){locate({device:id,led:(n+device.count)%device.count})}
 function assign(text:string){
   const [r,c]=text.split(',').map(Number)
   const patch={...cfg.patch}
   const previous=coords.findIndex((v,i)=>String(patch[i]||v)===text)
   if(previous>=0)patch[previous]=point
   patch[led]=[r,c]
   save({...cfg,patch})
 }
 return <div className="align">
 {report&&<section className="calibration86">
 <strong>Calibrage automatique</strong>
 <span>{report.lang==='fr'?'Noms AZERTY':report.lang==='us'?'Noms QWERTY':'Disposition incertaine'} · {report.recognized} / {device.count} LED reconnues par nom</span>
 <progress aria-label="LED reconnues par nom" max={device.count} value={report.recognized}/>
 {report.pad>0&&<span>Pavé numérique · {report.pad} touches reconnues</span>}
 {cfg.mode==='smart'?<>
 <strong>Calibrage automatique actif</strong>
 {cfg.previousMode&&<button className="secondary-btn" onClick={()=>save({mode:cfg.previousMode!,patch:cfg.patch,previousMode:undefined})}>Revenir au réglage précédent</button>}
 </>:report.recommended?<button className="secondary-btn" onClick={()=>save({mode:'smart',patch:cfg.patch,previousMode:cfg.mode})}>Appliquer le calibrage automatique</button>:<span>Données insuffisantes pour changer la disposition. Réglage actuel conservé.</span>}
 {Object.keys(cfg.patch).length>0&&<span>Corrections manuelles prioritaires</span>}
 </section>}
 <label>Disposition
 <select value={cfg.mode} onChange={e=>save({mode:e.target.value,patch:cfg.patch,previousMode:undefined})}>
 {cfg.mode==="smart"&&<option value="smart">Automatique · noms et grille</option>}
 <option value="auto">Noms physiques US → AZERTY</option>
 <option value="fr">Noms déjà en AZERTY</option>
 <option value="matrix">Grille OpenRGB</option>
 </select></label>
 <button className="secondary-btn" onClick={()=>selected?locate(null):move(0)}>{selected?'Fin du réglage':'Identifier une LED'}</button>
 {selected&&<>
 <p>Seule la LED choisie doit être turquoise sur cet appareil. Indique la touche qui s’allume.</p>
 <select aria-label="LED physique" value={led} onChange={e=>move(+e.target.value)}>{device.names.map((n,i)=><option key={i} value={i}>{i+1} · {n}</option>)}</select>
 <button className="secondary-btn" onClick={()=>move(led-1)}>← Précédente</button> <button className="secondary-btn" onClick={()=>move(led+1)}>Suivante →</button>
 <label>Touche éclairée
 <select value={String(point)} onChange={e=>assign(e.target.value)}>{keys.map((row,r)=>row.map((key,c)=><option key={r+'-'+c} value={[r,c].join(',')}>{key} · ligne {r+1}, place {c+1}</option>))}</select></label>
 <p>Correction enregistrée sur ce PC. Les corrections restent prioritaires après un changement de disposition.</p>
 <button className="text-button" onClick={()=>save({mode:cfg.mode,patch:{}})}>Effacer les corrections</button>
 </>}
 </div>
}
