import {mix,hslToRgb,type RGB} from './color'
export const styles={ripple:'Ripple',horizontal:'Horizontal',vertical:'Vertical',diagonal:'Diagonal',rain:'Rain',pulse:'Breathing',fade:'Found',solid:'Solid',rainbow:'Arc-en-ciel',fireworks:'Fireworks',aurora:'Polar veil',comets:'Twin Comets',tide:'Light tide',silk:'Silk ribbons',prism:'Prism spiral',ember:'Ember drift'}
export type Style=keyof typeof styles
export type Hit={x:number,y:number,time:number}
const dark={r:0,g:0,b:0}
const hex=(s:string)=>({r:parseInt(s.slice(1,3),16),g:parseInt(s.slice(3,5),16),b:parseInt(s.slice(5),16)})
const fract=(x:number)=>x-Math.floor(x)
export function lights(style:Style,palette:(x:number)=>RGB,speed:number,width:number,reverse:boolean,duration:number,now:number,hits:Hit[]|null){
 const a=palette(0),v=.16+speed*.011,w=.25+width*.023,sign=reverse?-1:1
 const t=now*.001*v
 // Precompute sparks once per frame. Gravity curves the trails downwards.
 if(style==='fireworks'){
   const sparks:{x:number,y:number,energy:number,c:RGB}[]=[]
   const add=(cx:number,cy:number,age:number,seed:number)=>{
     if(age<0||age>=1)return
     const core=palette(fract(seed))
     if(age<.24)sparks.push({x:cx,y:cy,c:mix(core,{r:255,g:255,b:255},.68),energy:1-age/.24})
     const radius=(1-(1-age)**2)*(2.2+v*3.1)
     for(let i=0;i<12;i++){
       const angle=sign*(seed*5+i*Math.PI/6)
       const length=radius*(.68+.32*fract(seed+i*.618))
       const dx=length*Math.cos(angle),dy=length*Math.sin(angle)
       const c=palette(fract(seed+i*.087+age*.24))
       const energy=(1-age**1.5)*(.86+.14*Math.cos(i*7+age*28))
       sparks.push({x:cx+dx,y:cy+dy+age*age*2,c,energy})
       if(age>.12)sparks.push({x:cx+dx*.74,y:cy+dy*.74+age*age*1.1,c,energy:energy*.38})
     }
   }
   if(hits){
     for(const hit of hits.slice(-12))add(hit.x,hit.y,(now-hit.time)/duration,fract(hit.time*.007))
   }else{
     const phase=t*.96
     for(let j=0;j<3;j++){
       const launch=Math.floor(phase*2)-j
       const seed=fract(Math.sin(launch*47.21+1)*143.15)
       add(1+13*seed,1+3*fract(17*seed),phase-launch/2,seed)
     }
   }
   const size=.39+w*.36
   return (x:number,y:number):RGB=>{
     let best=0,c=dark
     for(const s of sparks){
       const dx=x-s.x,dy=y-s.y
       if(Math.abs(dx)>size||Math.abs(dy)>size)continue
       const f=(1-(dx*dx+dy*dy)/(size*size))*s.energy
       if(f>best){best=f;c=s.c}
     }
     return mix(dark,c,best)
   }
 }
 return (x:number,y:number):RGB=>{
   if(hits){
     let strength=0,colour=dark
     for(const hit of hits){
       const age=Math.max(0,now-hit.time)/duration
       if(age>=1)continue
       const u=(x-hit.x)*sign,h=(y-hit.y)*sign
       const r=Math.hypot(u,h),travel=age*v*18
       const beam=(d:number)=>Math.max(0,1-Math.abs(d)/w)
       let value=0
       switch(style){
         case 'silk': value=beam(h-Math.sin(u*.72+age*7)*age*2)*beam(u/(1+travel));break
         case 'prism': value=beam(r-travel*.55)*(.55+.45*Math.cos(Math.atan2(h,u)*3-age*14));break
         case 'ember': value=beam(h+travel*.35)*beam(u-Math.sin(age*7)*age);break
         case 'aurora': value=beam(h-Math.sin(u*.8+age*6)*age*2)*Math.exp(-Math.abs(u)/(w+age*6));break
         case 'comets': value=beam(Math.abs(u)-travel*.7)*beam(h-Math.sin(age*7)*Math.sign(u)*1.3);break
         case 'tide': value=.5*beam(r-travel*.6)+.5*beam(r-travel*.6+1.6);break
         case 'horizontal': value=beam(u-travel)*beam(h);break
         case 'vertical': value=beam(h-travel)*beam(u);break
         case 'diagonal': value=beam((h+u)*.707-travel)*beam((h-u)*.707);break
         case 'rain': value=beam(h-travel*.55+Math.abs(u)*.6)*Math.exp(-Math.abs(u)/w);break
         case 'pulse': value=beam(r/2)*(.5+.5*Math.cos(age*v*12));break
         case 'fade': value=Math.exp(-r/w);break
         case 'solid': value=+(r<.1);break
         default: value=beam(r-travel)
       }
       value=Math.max(value,r<.1?Math.max(0,1-age*6):0)*(1-age**2)
       if(value>strength){strength=value;colour=style==='rainbow'?hslToRgb(age*360,1,.5):style==='solid'?a:palette(age)}
     }
     return mix(dark,colour,strength)
   }
   if(style==='silk'){
     const phase=x*.48-sign*t*1.6
     const f=Math.abs(y-2.5-1.6*Math.sin(phase))
     const g=Math.abs(y-2.5+1.6*Math.cos(phase*.75))
     return mix(dark,palette(.5+.5*Math.sin(phase*.6+y*.8)),.13+.87*Math.exp(-Math.min(f,g)/w))
   }
   if(style==='prism'){
     const dx=x-7.5,dy=y-2.5
     return palette(.5+.5*Math.cos(Math.atan2(dy,dx)*3+Math.hypot(dx,dy)/w-t*sign*3))
   }
   if(style==='ember'){
     const seed=fract(Math.sin(Math.floor(x)*83.11)*876.4)
     const pos=fract(seed+t*(.15+.3*seed))*(7+w*2)
     const fade=Math.exp(-Math.abs(pos-(reverse?y:5-y)-w)/w)
     return mix(dark,palette(seed*.55+.45*fade),.06+.94*fade)
   }
   if(style==='aurora'){
     const wave=Math.sin(x*.51+t*sign*1.6)+.7*Math.sin(x*.87-t*sign*.85)
     const glow=Math.exp(-Math.abs(y-2.5-wave)/(w+.4))
     return mix(dark,palette(.5+.5*Math.sin(x*.35+y*.45+t*sign)),.13+.87*glow)
   }
   if(style==='comets'){
     const phase=t*sign*2
     const dx=6.9*Math.sin(phase),dy=2.2*Math.sin(phase*2)
     const a=Math.hypot(x-7.5-dx,y-2.5-dy),b=Math.hypot(x-7.5+dx,y-2.5+dy)
     return mix(dark,palette(a<b ? .1 : .9),Math.exp(-Math.min(a,b)/(w+.24)))
   }
   if(style==='tide'){
     const f=.5+.5*Math.cos(Math.hypot(x-7.5,(y-2.5)*1.35)/(w+.25)-t*sign*3)
     return mix(dark,palette(f),.16+.84*f)
   }
   if(style==='solid')return a
   if(style==='rainbow')return hslToRgb((x/(w*10)-t*sign*.4)*360,1,.5)
   if(style==='pulse')return mix(dark,a,.5-.5*Math.cos(t*4))
   if(style==='fade')return palette(.5-.5*Math.cos(t*3))
   if(style==='rain'){
     const seed=fract(Math.sin(Math.floor(x)*47.2)*1421)
     const head=fract(seed+t*(.4+seed))*(7+w*2)
     const tail=head-(reverse?5-y:y)
     return tail<0?dark:mix(dark,palette(seed),Math.exp(-tail/w))
   }
   const d=style==='horizontal'?x:style==='vertical'?y:style==='diagonal'?x+y:Math.hypot(x-7.5,y-2.5)
   return palette(.5+.5*Math.cos(d/w-t*sign*4))
 }
}
