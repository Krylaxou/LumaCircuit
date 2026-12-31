const shapes=require('./keys.json')
const labels=shapes.map(row=>row.map(k=>k.code.toUpperCase().replace(/^KEY|^DIGIT/,'').replace(/^NUMPAD/,'NUMPAD')))
const aliases={ESC:'ESCAPE',GRAVE:'BACKQUOTE',ISO:'INTLBACKSLASH',LEFTBRACKET:'BRACKETLEFT',RIGHTBRACKET:'BRACKETRIGHT',LEFTSHIFT:'SHIFTLEFT',RIGHTSHIFT:'SHIFTRIGHT',LEFTCTRL:'CONTROLLEFT',RIGHTCTRL:'CONTROLRIGHT',LEFTALT:'ALTLEFT',RIGHTALT:'ALTRIGHT',LEFTWIN:'METALEFT',MENU:'CONTEXTMENU',SPACEBAR:'SPACE',RETURN:'ENTER',LEFTCONTROL:'CONTROLLEFT',RIGHTCONTROL:'CONTROLRIGHT',ALTGR:'ALTRIGHT',LEFTWINDOWS:'METALEFT',EQUALS:'EQUAL',APOSTROPHE:'QUOTE'}
function nearest(r,x){
 const dist=k=>Math.abs(k.x+k.w/2-x)
 return shapes[r].reduce((best,k,i)=>dist(k)<dist(shapes[r][best])?i:best,0)
}
const coordinates=new WeakMap()
function layout(d,mode='auto'){
 if(!['auto','matrix','smart','fr'].includes(mode))mode='auto'
 let modes=coordinates.get(d)
 if(!modes){modes=new Map();coordinates.set(d,modes)}
 if(!modes.has(mode))modes.set(mode,buildLayout(d,mode))
 return modes.get(mode).slice()
}
function buildLayout(d,mode){
 if(mode==='smart')return analyze(d).coords
 const coords=d.leds.map((_,i)=>[3,Math.floor((i+.5)*labels[3].length/d.leds.length)])
 let offset=0
 for(const zone of d.zones||[]){
   const m=zone.matrix?.keys
   m?.forEach((line,y)=>line.forEach((index,x)=>{
     if(Number.isInteger(index)&&index>=0&&index<zone.ledsCount&&offset+index<coords.length){
       const r=Math.floor((y+.5)*6/m.length)
       coords[offset+index]=[r,nearest(r,(x+.5)*(d.leds.length>=100?22.5:18.25)/line.length)]
     }
   }))
   offset+=zone.ledsCount
 }
 if(mode==='matrix'||(d.type!==5&&!/keyboard|pyro/i.test(d.name)&&d.leds.length<45))return coords
 const keys=labels.map(row=>row.slice())
 if(mode==='fr'){
   keys[2].splice(1,2,'A','Z')
   keys[3][1]='Q';keys[3][10]='M';keys[4][2]='W';keys[4][8]='COMMA';keys[4][9]='SEMICOLON'
 }
 const lookup=new Map()
 keys.forEach((row,r)=>row.forEach((name,c)=>lookup.set(name,[r,c])))
 return d.leds.map((led,i)=>{
   const key=(led.name||'').toUpperCase().replace(/^(KEYBOARD |KEY: |KEY )/,'').replace(/[^A-Z0-9]/g,'')
   return lookup.get(aliases[key]||key)||coords[i]
 })
}
function mapPixels(d,grid,config={},probe=-1){
 const coords=layout(d,config.mode)
 for(const [index,point] of Object.entries(config.patch||{})){
   if(!Number.isInteger(+index)||+index<0||+index>=coords.length||!Array.isArray(point))continue
   const [r,c]=point
   if(Number.isInteger(r)&&Number.isInteger(c)&&grid[r]?.[c])coords[+index]=[r,c]
 }
 return coords.map(([r,c],i)=>{
    const [red,green,blue]=probe>=0?(probe===i?[0,210,200]:[0,0,0]):grid[r]?.[c]||grid[r]?.at(-1)||grid[0][0]
    return {red,green,blue}
 })
}
module.exports={layout,mapPixels}

// One immutable OpenRGB descriptor per scan. Never analyse names in the frame loop.
const scans=new WeakMap()
function normalized(name){
 const s=String(name||'').trim().toUpperCase().replace(/^(KEYBOARD[ :]+)?KEY[ :]+|^KEYBOARD[ :]+/,'')
 const pad=s.match(/^(?:NUMPAD|NUMERIC KEYPAD|KEYPAD|NUM PAD|NUM|KP|PAVÉ NUMÉRIQUE)[ _:]*(.+)$/)
 if(pad){
  const k=pad[1].trim()
  const suffix={'+':'ADD','-':'SUBTRACT','*':'MULTIPLY','/':'DIVIDE','.':'DECIMAL',',':'DECIMAL',PLUS:'ADD',MINUS:'SUBTRACT',ASTERISK:'MULTIPLY',SLASH:'DIVIDE',STAR:'MULTIPLY',PERIOD:'DECIMAL',DOT:'DECIMAL',DEL:'DECIMAL',RETURN:'ENTER','ENTRÉE':'ENTER'}[k]||k
  return suffix==='LOCK'?'NUMLOCK':'NUMPAD'+suffix
 }
 const k=s.replace(/[^A-Z0-9]/g,'')
 return aliases[k]||({UP:'ARROWUP',DOWN:'ARROWDOWN',LEFT:'ARROWLEFT',RIGHT:'ARROWRIGHT',PGUP:'PAGEUP',PGDN:'PAGEDOWN',DEL:'DELETE',INS:'INSERT',PRTSC:'PRINTSCREEN'})[k]||k
}
function analyze(d){
 if(scans.has(d))return scans.get(d)
 const matrix=layout(d,'matrix'), names=d.leds.map(l=>normalized(l.name))
 const rows=new Map()
 let start=0
 for(const z of d.zones||[]){
  const lines=z.matrix?.keys
  if(lines?.length===6)lines.forEach((line,y)=>line.forEach(j=>{
   if(Number.isInteger(j)&&j>=0&&j<z.ledsCount)rows.set(start+j,rows.has(start+j)?-1:y)
  }))
  start+=z.ledsCount
 }
 const hits=new Map()
 for(const n of names)hits.set(n,(hits.get(n)||0)+1)
 let fr=0,us=0
 names.forEach((n,i)=>{
  if(hits.get(n)!==1||!['A','Q','Z','W'].includes(n))return
  const y=rows.get(i), low=['A','Q'].includes(n)?3:4
  if(y!==2&&y!==low)return
  if((n==='A'||n==='Z')===(y===2))fr++;else us++
 })
 const lang=fr>=3&&!us?'fr':us>=3&&!fr?'us':null
 const lookup=new Map()
 labels.forEach((row,r)=>row.forEach((n,c)=>lookup.set(n,[r,c])))
 if(lang==='fr')for(const [a,b] of [['Q','A'],['W','Z'],['M','SEMICOLON'],['SEMICOLON','COMMA']]){
  const old=lookup.get(a);lookup.set(a,lookup.get(b));lookup.set(b,old)
 }
 let recognized=0,pad=0
 const coords=names.map((n,i)=>{
  if(!lookup.has(n)||hits.get(n)!==1)return matrix[i]
  recognized++
  if(n.startsWith('NUMPAD')||n==='NUMLOCK')pad++
  return lookup.get(n)
 })
 const report={lang,recognized,pad,recommended:!!lang&&recognized>=d.leds.length*.75}
 const result={coords,report}
 scans.set(d,result)
 return result
}
module.exports.analyze=analyze
