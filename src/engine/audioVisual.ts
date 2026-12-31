import {mix,hslToRgb,type RGB} from './color'
import {defaultFrequencyColors,ranges,type AudioLevels} from './audio'
export const defaults={
 view:'Barres',gain:130,gate:2,flip:false,rgb:false,rate:24,span:100,offset:0,bass:100,mids:100,treble:100,
 glow:12,tips:25,response:100,spread:100,reverse:false,mono:false,
 attack:45,release:220,softness:65,depth:80,frequency:false,focus:-1,frequencyColors:defaultFrequencyColors
}
export type Opts=typeof defaults
export const views=['Barres','Miroir','Pulsation','Dégradé','Spectre','Tunnel','Onde','Rayons','Diamant','Fader','Égaliseur fluide','Ligne néon','Aurore boréale','Vague de basses','Bloom','Comète','Cascade','Fréquences chromatiques']
export const descriptions:Record<string,string>={
 'Barres':'Barres classiques réactives.','Miroir':'Propagation depuis le centre.','Pulsation':'Tout le clavier respire au rythme du volume.','Dégradé':'Dégradé de couleurs modulé par le son.','Spectre':'24 bandes logarithmiques.','Tunnel':'Anneaux animés.','Onde':'Onde sonore horizontale.','Rayons':'Rayonnement autour du centre.','Diamant':'Expansion géométrique.',
 'Fader':'Dégradé horizontal doux avec fondu progressif.','Égaliseur fluide':'Spectre interpolé, hauteur et bords adoucis.','Ligne néon':'Ligne de fréquence lumineuse et halo.','Aurore boréale':'Voiles de dégradés souples modulés par les fréquences.','Vague de basses':'Onde qui s’étend depuis la basse.','Bloom':'Floraison centrale modulée par l’énergie.','Comète':'Traînée lumineuse en déplacement.','Cascade':'Ondulations descendantes.','Fréquences chromatiques':'Six zones, une couleur par plage de fréquence.'
}
const dark={r:0,g:0,b:0},white={r:255,g:255,b:255}
const unit=(x:number)=>Math.max(0,Math.min(1,x))
const parse=(s:string):RGB=>/^#[0-9a-f]{6}$/i.test(s)?{r:parseInt(s.slice(1,3),16),g:parseInt(s.slice(3,5),16),b:parseInt(s.slice(5,7),16)}:white
const sample=(a:number[],u:number)=>{const i=unit(u)*(a.length-1),lo=Math.floor(i);return a[lo]+(a[Math.min(lo+1,a.length-1)]-a[lo])*(i-lo)}
const hzIndex=(u:number)=>{const i=ranges.findIndex(z=>35*(12000/35)**unit(u)<z.hi);return i<0?5:i}
export function spectrum(audio:AudioLevels,settings:Opts,paint:(x:number)=>RGB,now=0){
 const o={...defaults,...settings}
 const value=(n:number,gain:number)=>unit(Math.max(0,n-o.gate/100)*o.gain*gain/10000)**(100/Math.max(1,o.response))
 const gains=[o.bass,o.mids,o.treble]
 const raw=audio.zones?.length===6?audio.zones:[audio.bass,audio.bass,audio.mids,audio.mids,audio.treble,audio.treble]
 const zones=raw.map((n,i)=>o.focus>=0&&o.focus!==i?0:value(n,gains[i>>1]))
 const levels=o.focus>=0?[(zones[0]+zones[1])/2,(zones[2]+zones[3])/2,(zones[4]+zones[5])/2]:[audio.bass,audio.mids,audio.treble].map((n,i)=>value(n,gains[i]))
 const volume=o.focus>=0?zones[o.focus]??0:levels.reduce((a,b)=>a+b)/3
 const bins=(audio.bands?.length?audio.bands:Array.from({length:24},(_,i)=>raw[hzIndex((i+.5)/24)])).map((n,i,a)=>{const z=hzIndex((i+.5)/a.length);return o.focus>=0&&o.focus!==z?0:value(n,gains[z>>1])})
 const colors=Array.from({length:6},(_,i)=>parse(o.frequencyColors?.[i]??defaultFrequencyColors[i]))
 let weight=0,r=0,g=0,b=0
 zones.forEach((v,i)=>{weight+=v;r+=colors[i].r*v;g+=colors[i].g*v;b+=colors[i].b*v})
 const weighted=weight?{r:r/weight,g:g/weight,b:b/weight}:dark
 const t=now*o.rate/1000*(o.reverse?-1:1),rad=Math.PI/180
 const soft=.08+o.softness/100*.65
 const depth=o.depth/100
 const smoothMode=['Fader','Égaliseur fluide','Ligne néon','Aurore boréale','Vague de basses','Bloom','Comète','Cascade','Fréquences chromatiques'].includes(o.view)
 const global=['Pulsation','Tunnel','Diamant','Bloom','Vague de basses','Comète'].includes(o.view)
 return (x:number,y:number)=>{
  const u=unit(o.flip?1-x/15:x/15),v=(5-y)/5,center=Math.abs(v-.5)*2,d=Math.hypot((u-.5)*2,(v-.5)*1.3)
  const k=Math.min(2,Math.floor(u*3)),z=Math.min(5,Math.floor(u*6))
  const source=o.mono?volume:smoothMode?sample(zones,u):levels[k]
  const spec=o.mono?volume:sample(bins,u)
  let energy=source,level=source*6-v*5,color=k/2,peak=0
  const edge=(height:number,pos:number)=>unit((height-pos)/soft+.5)
  switch(o.view){
   case 'Spectre':energy=spec;level=energy*6-v*5;color=u;break
   case 'Miroir':level=source*3-(center*2.5-.5);break
   case 'Pulsation':energy=volume;level=volume;color=volume;break
   case 'Dégradé':color=u;level=source;break
   case 'Tunnel':color=unit(d);energy=volume;level=volume*(.5+.5*Math.cos((d*640-t*5)*rad));break
   case 'Onde':{const path=.5+.45*source*Math.sin((u*720-t*4)*rad);level=source*unit(1-Math.abs(v-path)*3);color=u;break}
   case 'Rayons':{const a=Math.atan2(v-.5,u-.5);level=source*(.5+.5*Math.cos(6*a-t*Math.PI/45));color=(a+Math.PI)/(2*Math.PI);break}
   case 'Diamant':color=unit(Math.abs(u-.5)+center*.5);energy=volume;level=volume*7-color*6;break
   case 'Fader':color=u;level=source*(1-depth*.55*v);break
   case 'Égaliseur fluide':energy=spec;color=u;level=energy*edge(energy,v);peak=energy*unit(1-Math.abs(energy-v)/soft)*o.tips/100;break
   case 'Ligne néon':energy=spec;color=u;level=energy*Math.exp(-Math.pow((v-energy)/soft,2)*2);break
   case 'Aurore boréale':{const ridge=.5+.34*depth*Math.sin((u*360-t*2)*rad+source*2);color=unit(u*.65+v*.35);level=source*(.22+.78*Math.exp(-Math.pow((v-ridge)/soft,2)));break}
   case 'Vague de basses':energy=o.focus>=0?volume:(zones[0]+zones[1])/2;level=energy*edge(energy*depth+soft*.5,d);color=unit(d);break
   case 'Bloom':energy=volume;level=volume*Math.exp(-Math.pow(d/(soft+volume*depth),2));color=unit(d);break
   case 'Comète':{const head=((t/180)%2+2)%2,at=head<=1?head:2-head;energy=volume;level=volume*Math.exp(-Math.abs(u-at)/(soft*.4+volume*.28))*Math.exp(-center*.35);color=u;break}
   case 'Cascade':{energy=spec;color=u;level=energy*(.35+.65*(.5+.5*Math.cos((v*540+t*5-u*180)*rad))**(1+depth*2));break}
   case 'Fréquences chromatiques':energy=o.mono?volume:zones[z];level=energy*(1-depth*.35*v);color=u;break
  }
  if(!energy)return dark
  if(['Barres','Spectre','Miroir','Diamant'].includes(o.view))peak=unit(1-Math.abs(level-1))*o.tips/100
  const frequency=o.frequency||o.view==='Fréquences chromatiques'
  const freqIndex=['Spectre','Égaliseur fluide','Ligne néon','Cascade'].includes(o.view)?hzIndex(u):z
  const ink=frequency?(o.focus>=0?colors[o.focus]||dark:global||o.mono?weighted:colors[freqIndex]):o.rgb?hslToRgb(o.offset+t+3.6*o.span*(u*.82+v*.18),1,.5):paint(unit(color+(v-.5)*o.spread/200))
  return mix(dark,mix(ink,white,peak),Math.max(level,energy*o.glow/100))
 }
}
