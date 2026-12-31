import {useState} from 'react'
import {Keyboard,Monitor,AudioLines} from 'lucide-react'
const steps=[
 {icon:Keyboard,title:'Choisis qui pilote tes LED',body:'Le moteur géré lance OpenRGB pour toi. Si tu utilises déjà SignalRGB ou ton propre serveur OpenRGB, choisis Compatibilité dans Moteur et sorties.'},
 {icon:Monitor,title:'Vérifie ton clavier',body:'Dans Périphériques, ouvre les réglages du clavier. Si le mode le permet, choisis « Conserver le mode · animation », puis active l’interrupteur. Avec Pulsar ou Clavier réactif, les frappes dans les autres applications déclenchent aussi un effet, au centre par défaut. Choisis « Touche pressée » pour localiser les effets. Décoche « Réagir en arrière-plan » pour le limiter à cette fenêtre.'},
 {icon:AudioLines,title:'Essaie un premier effet',body:'Dans Audio, essaie la démo silencieuse. Pour synchroniser les couleurs avec tes écrans, ouvre Capture et écrans. Tu peux masquer LumaCircuit sans arrêter les effets.'}
]
export default function Welcome({startup,changeStartup,startupNote,resume,setResume,automatic,close,start}:{startup:boolean,changeStartup:(v:boolean)=>void,startupNote:string,resume:boolean,setResume:(v:boolean)=>void,automatic:boolean,close:()=>void,start:()=>void}){
 const [step,go]=useState(0)
 const {icon:Icon,title,body}=steps[step]
 return <section className="welcome93" aria-label="Guide de démarrage">
 <div className="heading93"><Icon size={24}/><strong>Premiers pas · {step+1} sur 3</strong><button className="text-button" onClick={close}>Fermer le guide</button></div>
 <div aria-live="polite"><h2>{title}</h2><p>{body}</p></div>
 {step===0&&<div className="welcome97">
  <label><input type="checkbox" checked={startup} onChange={e=>changeStartup(e.target.checked)}/> Lancer à la connexion Windows</label>
  <label><input type="checkbox" checked={resume} onChange={e=>setResume(e.target.checked)}/> Reconnecter mes appareils RGB</label>
  <small>{startupNote|| (automatic?'Au lancement, ta dernière session sera reprise.':'Ton profil de démarrage est conservé.')} Tu peux changer ce choix dans Profils.</small>
 </div>}
 <div className="out-buttons">{step>0&&<button className="secondary-btn" onClick={()=>go(step-1)}>Précédent</button>}
 {step<2?<button className="primary-btn" onClick={()=>go(step+1)}>Suivant</button>:<button className="primary-btn" onClick={start}>Ouvrir mes appareils</button>}</div>
 </section>
}
