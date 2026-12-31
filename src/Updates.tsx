import {memo,useEffect,useRef,useState} from 'react'
import {ArrowDownToLine,RefreshCw,X,ShieldCheck} from 'lucide-react'
const pref='lc97-notify',last='lc97-check-at'
type Result={status:'current'|'available'|'unpublished',version?:string,size?:number}
export const Updates=memo(function Updates(){
 const api=window.lumaCircuit
 const modal=useRef<HTMLDialogElement>(null)
 const [auto,setAuto]=useState(()=>localStorage.getItem(pref)==='yes')
 const [result,report]=useState<Result>()
 const [error,warn]=useState('')
 const [progress,advance]=useState(0)
 const [phase,setPhase]=useState<'idle'|'checking'|'downloading'|'ready'>('idle')
 const busy=phase==='checking'||phase==='downloading'
 async function check(){
  if(!api?.checkUpdates||busy)return
  setPhase('checking');warn('');report(undefined)
  try{
   const data=await api.checkUpdates()
   report(data);localStorage.setItem(last,String(Date.now()))
   if(data.status==='available')localStorage.removeItem(last)
  }catch{warn('Vérification impossible. Vérifie ta connexion et réessaie plus tard.')}
  finally{setPhase('idle')}
 }
 useEffect(()=>api?.onUpdateProgress?.(advance),[api])
 useEffect(()=>{
  if(!auto||!api?.checkUpdates||busy||phase==='ready'||result?.status==='available')return
  const when=Number(localStorage.getItem(last))||0
  const remaining=Math.max(20000,Math.min(86400000,when+86400000-Date.now()))
  const timer=setTimeout(()=>{localStorage.setItem(last,String(Date.now()));void check()},remaining)
  return()=>clearTimeout(timer)
 },[auto,phase,api,result])
 async function download(){
  if(!result?.version||!api?.downloadUpdate||busy)return
  setPhase('downloading');advance(0);warn('')
  try{await api.downloadUpdate(result.version);setPhase('ready')}
  catch{warn('Téléchargement interrompu ou fichier non conforme. Vérifie à nouveau la version.');setPhase('idle')}
 }
 return <>
 <button className="nav-item" onClick={()=>modal.current?.showModal()}><ArrowDownToLine size={19}/>Mises à jour{result?.status==='available'&&<b className="update-dot" aria-label="Nouvelle version">●</b>}</button>
 <dialog className="update97" ref={modal} aria-labelledby="update-title">
  <div className="update-head"><h2 id="update-title">Mises à jour</h2><button className="icon-btn" onClick={()=>modal.current?.close()} aria-label="Fermer les mises à jour"><X size={20}/></button></div>
  <div className="update-id"><img src="./lumacircuit.png" width="50" height="50" alt=""/><div><strong>LumaCircuit {api?.appVersion||'0.9.7'}</strong><small>Windows 64 bits · versions stables</small></div></div>
  <div role="status" className="update-result">
   {phase==='checking'?'Recherche en cours…':phase==='downloading'?<>Téléchargement · {progress} %<progress max="100" value={progress}/></>:phase==='ready'?<><strong>Fichier vérifié et prêt</strong><p>Quitte LumaCircuit depuis son icône près de l’horloge, puis ouvre l’installateur sélectionné dans Téléchargements. Tes profils et le calibrage restent sur le PC.</p></>:error||(
     result?.status==='current'?'Tu disposes de la dernière version stable ou d’une version plus récente.':
     result?.status==='unpublished'?'Aucune version publique disponible pour le moment. Tu peux continuer à utiliser cette version.':
     result?.status==='available'?<><strong>Version {result.version} disponible</strong><p>L’installateur ({Math.ceil((result.size||0)/1e6)} Mo) sera enregistré dans Téléchargements.</p></>:
     'Recherche la dernière version publiée sur GitHub. Tu choisis quand la télécharger.')}
  </div>
  <div className="out-buttons">
  {phase==='ready'?<button className="primary-btn" onClick={()=>void api?.showUpdate?.()}>Afficher le fichier</button>:<>
   <button className={result?.status==='available'?'secondary-btn':'primary-btn'} disabled={busy||!api?.checkUpdates} onClick={check}><RefreshCw size={17}/> Vérifier maintenant</button>
   {result?.status==='available'&&!error&&<button className="primary-btn" disabled={busy} onClick={download}>Télécharger la mise à jour</button>}
  </>}
  </div>
  <label><input type="checkbox" checked={auto} onChange={e=>{setAuto(e.target.checked);localStorage.setItem(pref,e.target.checked?'yes':'no')}}/> Vérifier automatiquement chaque jour</label>
  <small>La vérification contacte GitHub sans envoyer tes profils ni la liste des appareils. Aucun téléchargement automatique.</small>
  <small className="update-security"><ShieldCheck size={18}/> L’empreinte SHA-256 est comparée à celle de GitHub. Cette vérification ne remplace pas une signature de l’éditeur.</small>
 </dialog></>
})
