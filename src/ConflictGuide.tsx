import {ShieldAlert} from 'lucide-react'
const families:[RegExp,string,string][]=[
 [/^openrgb/i,'OpenRGB','Quitte l’autre instance depuis la zone de notification. Pour garder ton serveur, choisis le mode Compatibilité et son port SDK.'],
 [/^(signalrgb|whirlwind)/i,'SignalRGB','Quitte SignalRGB depuis son icône. Si son service reste actif, utilise le mode Compatibilité pour garder SignalRGB.'],
 [/^(icue|corsair)/i,'Corsair iCUE','Quitte iCUE depuis son icône. Si le service Corsair reste actif, conserve iCUE pour ce matériel et utilise le mode Compatibilité.'],
 [/^(roccat|swarm)/i,'ROCCAT Swarm','Enregistre ton profil puis quitte Swarm depuis son icône. Vérifie que le module Swarm ne se relance pas.'],
 [/^lghub/i,'Logitech G HUB','Garde G HUB pour le son. Vérifie le nom de ce composant Logitech inconnu avant de relancer le diagnostic.'],
 [/^razer/i,'Razer Synapse / Chroma','Vérifie Chroma et sa synchronisation RGB. Si tu as besoin de ses services, garde-les et passe en Compatibilité.'],
 [/^lightingservice/i,'ASUS Aura','Vérifie Armoury Crate et Aura Sync. Si le service reste actif, garde tes appareils ASUS sous son contrôle.'],
 [/^ledkeeper/i,'MSI Mystic Light','Vérifie Mystic Light dans MSI Center et quitte le logiciel si tu peux libérer ses éclairages.'],
 [/^(rgbfusion|rgblightcontrol)/i,'Gigabyte RGB Fusion','Quitte RGB Fusion depuis sa zone de notification avant de reprendre.'],
 [/.*/,'Autre logiciel RGB','Quitte le logiciel concerné depuis son menu si tu le reconnais.']
]
export default function ConflictGuide({names}:{names:string[]}){
 const grouped=new Map<string,{help:string,files:string[]}>()
 for(const n of names){
  const [,title,help]=families.find(([pattern])=>pattern.test(n))!
  const group=grouped.get(title)||{help,files:[]}
  group.files.push(n);grouped.set(title,group)
 }
 return <section className="conflicts93" aria-label="Conflits possibles">
 <h3><ShieldAlert size={20}/> Contrôle RGB à vérifier · moteur en pause</h3>
 <p role="status">{grouped.size} logiciel{grouped.size>1?'s':''} détecté{grouped.size>1?'s':''}. Le moteur géré attend pour éviter un double pilotage. La présence d’un processus ne prouve pas qu’il contrôle tes LED.</p>
 {[...grouped].map(([title,g])=><div key={title}><strong>{title}</strong><p>{g.help}</p><small>{g.files.join(' · ')}</small></div>)}
 <p>Ne désactive pas les services de refroidissement. En mode Compatibilité, réserve chaque appareil à un seul logiciel.</p>
 </section>
}
