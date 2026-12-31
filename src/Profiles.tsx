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
 function save(){const p=makeProfile(name||'Profil '+(items.length+1),settings);change([...items,p]);choose(p.id);setNote('Profil créé.')}
 function update(){
  if(!selected)return
  change(items.map(p=>p.id===id?{...p,name:name.trim()||p.name,settings:{...p.settings,...settings}}:p))
  setNote('Nom et réglages actuels enregistrés.');askRemove(false)
 }
 function erase(){
  if(!selected)return
  change(items.filter(p=>p.id!==id));choose('')
  setNote('Profil supprimé. Les effets en cours restent inchangés.')
 }
 function exportFile(){if(!selected)return;const url=URL.createObjectURL(new Blob([JSON.stringify(selected,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=selected.name.replace(/[^\w-]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
 const choices=items.map(p=><option key={p.id} value={p.id}>{p.name}</option>)
 return <details className="profile-manager" id="profiles"><summary>Profils enregistrés · {items.length}</summary>
 <div className="boot96">
  <strong>Au démarrage</strong>
  <label className="boot-login"><input type="checkbox" checked={startup} onChange={e=>changeStartup(e.target.checked)}/> Lancer LumaCircuit à la connexion Windows</label>
  {startupNote&&<small role="status">{startupNote}</small>}
  <label>Profil par défaut<select aria-label="Profil au démarrage" value={plan.fallback} onChange={e=>savePlan({...plan,fallback:e.target.value})}><option value="">Reprendre ma dernière session</option>{choices}</select></label>
  {configuration?<label>Avec cette configuration<small>{devices}</small><select aria-label="Profil pour cette configuration" value={plan.configs[configuration]||''} onChange={e=>{
    const configs={...plan.configs}
    if(e.target.value)configs[configuration]=e.target.value
    else delete configs[configuration]
    savePlan({...plan,configs})
  }}><option value="">Utiliser le choix par défaut</option>{choices}</select></label>:<small>Détecte tes appareils pour associer un profil à une configuration sans doublons.</small>}
  {Object.keys(plan.configs).length>0&&<details><summary>Configurations mémorisées · {Object.keys(plan.configs).length}</summary>
   {Object.entries(plan.configs).map(([key,v])=>{
     let label='Configuration précédente'
     try{const [backend,...parts]=JSON.parse(key);label=(backend==='managed'?'Moteur géré':'OpenRGB externe')+' · '+parts.map((p:string)=>JSON.parse(p)[0]).join(' + ')}catch{}
     return <div key={key}><small>{label} → {items.find(p=>p.id===v)?.name}</small><button className="text-button" onClick={()=>{const configs={...plan.configs};delete configs[key];savePlan({...plan,configs})}}>Retirer l’association</button></div>
   })}
  </details>}
  <small>{bootNote} Les choix s’appliquent au prochain lancement. La reprise des appareils se règle dans Moteur et sorties.</small>
 </div>
 <div className="profile-fields">
 <label>Choisir un profil<select aria-label="Profil enregistré" value={id} onChange={e=>choose(e.target.value)}><option value="">Nouveau profil</option>{choices}</select></label>
 <label>Nom du profil<input aria-label="Nom du profil" maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Gaming, cinéma…"/></label>
 </div>
 <small>Charge ton profil, modifie tes effets puis clique sur « Mettre à jour » pour remplacer ses réglages.</small>
 <div className="profile-buttons">
 <button className="primary-btn" onClick={save}>Créer un profil</button>
 <button className="secondary-btn" disabled={!selected} onClick={()=>{if(selected){apply(selected.settings);setNote('Profil chargé.');askRemove(false)}}}>Charger</button>
 <button className="secondary-btn" disabled={!selected} onClick={update}>Mettre à jour</button>
 <button className="secondary-btn" disabled={!selected||!name.trim()} onClick={()=>{change(renameProfile(items,id,name));setNote('Profil renommé.')}}>Renommer</button>
 <button className="secondary-btn" disabled={!selected} onClick={exportFile}>Exporter JSON</button>
 <button className="secondary-btn" onClick={()=>file.current?.click()}>Importer JSON</button>
 <button className="secondary-btn danger96" disabled={!selected} onClick={()=>askRemove(true)}>Supprimer</button>
 <input ref={file} type="file" accept=".json,application/json" hidden onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error();const p=normalize(JSON.parse(await f.text()));if(!p)throw Error();const imported={...p,id:crypto.randomUUID()};change([...items,imported]);choose(imported.id);setNote('Profil importé.')}catch{setNote('Fichier de profil invalide.')}finally{e.target.value=''}}}/>
 </div>
 {remove&&selected&&<div className="boot96" role="group" aria-label="Confirmation de suppression">
 <strong>Supprimer « {selected.name} » et ses associations de démarrage ?</strong>
 {plan.fallback===id&&<small>La dernière session sera reprise au démarrage.</small>}
 <div className="profile-buttons"><button autoFocus className="secondary-btn" onClick={()=>askRemove(false)}>Annuler</button><button className="secondary-btn danger96" onClick={erase}>Confirmer la suppression</button></div></div>}
 <small role="status">{note||'Les profils enregistrent les effets, les couleurs, les performances et les affectations d’écran. Le calibrage et les autorisations restent sur ce PC.'}</small></details>
}
