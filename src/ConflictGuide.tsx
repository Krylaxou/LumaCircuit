import {ShieldAlert} from 'lucide-react'
const families:[RegExp,string,string][]=[
 [/^openrgb/i,'OpenRGB','Leaves the other instance from the notification area. To keep your server, choose the Compatibility mode and its SDK port.'],
 [/^(signalrgb|whirlwind)/i,'SignalRGB','Leave SignalRGB from its icon. If its service remains active, use the Compatibility mode to keep SignalRGB.'],
 [/^(icue|corsair)/i,'Corsair iCUE','Leaves iCUE from its icon. If the Corsair service remains active, keeps iCUE for this hardware and uses the Compatibility mode.'],
 [/^(roccat|swarm)/i,'ROCCAT Swarm','Save your profile and then leave Swarm from its icon. Check that the Swarm module does not recover.'],
 [/^lghub/i,'Logitech G HUB','Keep G HUB for sound. Check the name of this unknown Logitech component before restarting the diagnosis.'],
 [/^razer/i,'Razer Synapse / Chroma','Check Chroma and his RGB synchronization. If you need his services, keep them and switch to Compatibility.'],
 [/^(lightingservice|asusauraservice|aura)/i,'ASUS Aura','Check Armoury Crate and Aura Sync. If the service stays active, keep your ASUS devices under its control.'],
 [/^(ledkeeper|mysticlight)/i,'MSI Mystic Light','Check Mystic Light in MSI Center and leave the software if you can release its lights.'],
 [/^(rgbfusion|rgblightcontrol|gigabyte)/i,'Gigabyte RGB Fusion','Quit RGB Fusion from its notification area before resuming.'],
 [/^(asrgbled|polychromesync)/i,'ASRock Polychrome','Release RGB control in Polychrome before starting the managed engine. Keep cooling and audio services running.'],
 [/.*/,'Other RGB software','Leave the relevant software from its menu if you recognize it.']
]
export default function ConflictGuide({names}:{names:string[]}){
 const grouped=new Map<string,{help:string,files:string[]}>()
 for(const n of names){
  const [,title,help]=families.find(([pattern])=>pattern.test(n))!
  const group=grouped.get(title)||{help,files:[]}
  group.files.push(n);grouped.set(title,group)
 }
 return <section className="conflicts93" aria-label="Possible conflicts">
 <h3><ShieldAlert size={20}/> RGB control to be checked · engine on pause</h3>
 <p role="status">{grouped.size} software{grouped.size>1?'s':''} detected{grouped.size>1?'s':''}. The managed engine waits to avoid a double drive. The presence of a process does not prove that it controls your LEDs.</p>
 {[...grouped].map(([title,g])=><div key={title}><strong>{title}</strong><p>{g.help}</p><small>{g.files.join(' · ')}</small></div>)}
 <p>Do not disable cooling services. In Compatibility mode, reserves each device to a single software.</p>
 </section>
}
