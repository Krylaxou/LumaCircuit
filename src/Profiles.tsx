import {useState,useRef,useEffect} from 'react'
import {normalize,makeProfile,renameProfile,type NamedProfile,type Settings} from './engine/profiles'
import type {BootPlan} from './engine/startup'
type Props={
 items:NamedProfile[],change:(p:NamedProfile[])=>void,settings:Settings,apply:(p:Settings)=>void,
 current:string,chooseId:(id:string)=>void,plan:BootPlan,savePlan:(value:BootPlan)=>void,
 configuration:string,devices:string,bootNote:string, startup:boolean,startupNote:string,changeStartup:(wanted:boolean)=>void
}
export function ProfilePanel({items,change,settings,apply,current:id,chooseId:setId,plan,savePlan,configuration,devices,bootNote,startup,startupNote,changeStartup}:Props){
 const selected=items.find(p=>p.id===id)
 const [name,setName]=useState(selected?.name||''),[note,setNote]=useState(''),[remove,askRemove]=useState(false)
 const file=useRef<HTMLInputElement>(null)
 useEffect(()=>{setName(selected?.name||'');askRemove(false)},[selected?.id,selected?.name])
 function choose(v:string){setId(v);setName(items.find(p=>p.id===v)?.name||'');askRemove(false);setNote('')}
 function save(){const p=makeProfile(name||'Profile '+(items.length+1),settings);change([...items,p]);choose(p.id);setNote('Profile created.')}
 function update(){
  if(!selected)return
  change(items.map(p=>p.id===id?{...p,name:name.trim()||p.name,settings:{...p.settings,...settings}}:p))
  setNote('Current registered name and settings.');askRemove(false)
 }
 function erase(){
  if(!selected)return
  change(items.filter(p=>p.id!==id));choose('')
  setNote('Profile deleted. Current effects remain unchanged.')
 }
 function exportFile(){if(!selected)return;const url=URL.createObjectURL(new Blob([JSON.stringify(selected,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=selected.name.replace(/[^\w-]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
 const choices=items.map(p=><option key={p.id} value={p.id}>{p.name}</option>)
 return <details className="profile-manager" id="profiles"><summary>Profiles · {items.length}</summary>
 <div className="boot96">
  <strong>On startup</strong>
  <label className="boot-login"><input type="checkbox" checked={startup} onChange={e=>changeStartup(e.target.checked)}/> Start with Windows</label>
  {startupNote&&<small role="status">{startupNote}</small>}
  <label>Default profile<select aria-label="Starting profile" value={plan.fallback} onChange={e=>savePlan({...plan,fallback:e.target.value})}><option value="">Resume my last session</option>{choices}</select></label>
  {configuration?<label>With this configuration<small>{devices}</small><select aria-label="Profile for this configuration" value={plan.configs[configuration]||''} onChange={e=>{
    const configs={...plan.configs}
    if(e.target.value)configs[configuration]=e.target.value
    else delete configs[configuration]
    savePlan({...plan,configs})
  }}><option value="">Use default choice</option>{choices}</select></label>:<small>Detect your devices to associate a profile with a duplicate-free configuration.</small>}
  {Object.keys(plan.configs).length>0&&<details><summary>Memorized Configurations · {Object.keys(plan.configs).length}</summary>
   {Object.entries(plan.configs).map(([key,v])=>{
     let label='Previous Configuration'
     try{const [backend,...parts]=JSON.parse(key);label=(backend==='managed'?'Engine managed':'External OpenRGB')+' · '+parts.map((p:string)=>JSON.parse(p)[0]).join(' + ')}catch{}
     return <div key={key}><small>{label} → {items.find(p=>p.id===v)?.name}</small><button className="text-button" onClick={()=>{const configs={...plan.configs};delete configs[key];savePlan({...plan,configs})}}>Remove association</button></div>
   })}
  </details>}
  <small>{bootNote} The choices apply to the next launch. The recovery of the devices is regulated in Engine and Outputs.</small>
 </div>
 <div className="profile-fields">
 <label>Select Profile<select aria-label="Registered profile" value={id} onChange={e=>choose(e.target.value)}><option value="">New profile</option>{choices}</select></label>
 <label>Profile Name<input aria-label="Profile Name" maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Gaming, movies..."/></label>
 </div>
 <small>Load your profile, change your effects and click ”Update” to replace its settings.</small>
 <div className="profile-buttons">
 <button className="primary-btn" onClick={save}>Create Profile</button>
 <button className="secondary-btn" disabled={!selected} onClick={()=>{if(selected){apply(selected.settings);setNote('Profile loaded.');askRemove(false)}}}>Load</button>
 <button className="secondary-btn" disabled={!selected} onClick={update}>Update</button>
 <button className="secondary-btn" disabled={!selected||!name.trim()} onClick={()=>{change(renameProfile(items,id,name));setNote('Well-known profile.')}}>Rename</button>
 <button className="secondary-btn" disabled={!selected} onClick={exportFile}>Export JSON</button>
 <button className="secondary-btn" onClick={()=>file.current?.click()}>Import JSON</button>
 <button className="secondary-btn danger96" disabled={!selected} onClick={()=>askRemove(true)}>Remove</button>
 <input ref={file} type="file" accept=".json,application/json" hidden onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error();const p=normalize(JSON.parse(await f.text()));if(!p)throw Error();const imported={...p,id:crypto.randomUUID()};change([...items,imported]);choose(imported.id);setNote('Imported profile.')}catch{setNote('Invalid profile file.')}finally{e.target.value=''}}}/>
 </div>
 {remove&&selected&&<div className="boot96" role="group" aria-label="Confirmation of deletion">
 <strong>Delete ” {selected.name} » and its start-up associations?</strong>
 {plan.fallback===id&&<small>The last session will be resumed at the start of the session.</small>}
 <div className="profile-buttons"><button autoFocus className="secondary-btn" onClick={()=>askRemove(false)}>Cancel</button><button className="secondary-btn danger96" onClick={erase}>Confirm deletion</button></div></div>}
 <small role="status">{note||'Profiles record effects, colors, performance and screen assignments. Calibration and authorizations remain on this PC.'}</small></details>
}
