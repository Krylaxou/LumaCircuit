from ui_wait import wait_until
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
import threading,os
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
mock=r"""
window.events=[];
window.engine={installed:localStorage.getItem('mock-installed')==='true',available:true,running:false,busy:false,phase:'idle',message:'',progress:null,conflicts:[],version:'1.0',port:16742,source:'official-https',sha256:'f'.repeat(64),releasePage:'https://openrgb.org/releases.html'};
window.lumaCircuit={onWindowActive:fn=>{window.vis=fn;return ()=>{}},
 enablePulse:async value=>{window.pulseEnabled=value},onPulse:fn=>{window.pulse=fn;return ()=>{window.pulse=null}},onPulseStatus:fn=>{window.pulseState=fn;return ()=>{}},
 getCaptureSources:async()=>[{id:'screen:1:0',name:'Test screen',thumbnail:'',displayId:'1'}],selectCaptureSource:()=>true,
 getStartup:async()=>true,inventory:async()=>[],onLost:fn=>{window.simulateLoss=fn;return ()=>{}},
 engineStatus:async()=>({...engine}),engineInstall:async source=>{events.push(['install',source]);localStorage.setItem('mock-installed','true');engine.installed=true;engine.verified=true;engine.source='chocolatey-verified';return {...engine}},
 engineDiagnose:async()=>({...engine}),engineOpenRelease:async()=>{},
 scan:async(port,backend)=>{events.push(['scan',port,backend]);if(backend==='managed'){if(engine.conflicts.length)throw Error('Ferme ces logiciels RGB');engine.running=true;engine.phase='running'}return [
 {name:'RTX 3060',count:1,names:['LED'],type:2,keepLive:true,directMode:true,modeName:'Direct'},
 {name:'Corsair Harpoon RGB Pro',count:1,names:['Logo'],type:6,keepLive:true,directMode:true,modeName:'Direct'},
 {name:'ROCCAT Pyro',count:105,names:Array.from({length:105},(_,i)=>'Key '+i),type:5,calibration:{recommended:true,lang:'us',recognized:103,pad:17},zones:[{name:'Principal',start:0,count:88},{name:'Pavé',start:88,count:17}],keepLive:true,directMode:true,modeName:'Static',layouts:{smart:Array.from({length:105},()=>[1,1]),auto:Array.from({length:105},()=>[0,0]),fr:Array.from({length:105},()=>[0,0]),matrix:Array.from({length:105},()=>[0,0])}},
 ...[['AIO',3],['DIMM',1],['Ruban',4],['Tapis',7],['Carte',0]].map(([name,type])=>({name,type,count:12,names:[],keepLive:true,directMode:true,modeName:'Direct'})),
 ...window.extra||[],
 {name:'Test Motherboard',count:0,names:[],type:0,keepLive:false,directMode:false,modeName:'Unknown'}
 ].filter(d=>!(sessionStorage.getItem('late')&&events.filter(e=>e[0]==='scan').length===1&&d.type===5))},
 getRgbStats:async()=>({2:15}),sendFrame:async(...a)=>{window.ledGrid=a[1];window.routed=a[2]?.[0]?.gridOverride;events.push(['frame',a[0],a[2]?.[2]?.pyroHz]);return {0:[{red:80,green:227,blue:210}],2:Array.from({length:105},(_,i)=>({red:100+Math.floor(i*1.4),green:185-i,blue:248}))}},
 once:async(i,g,c)=>{events.push(['once',i,c.directOnce]);return 'Direct'},
 disconnect:async()=>{events.push(['disconnect']);engine.running=false;engine.phase='idle'},
 installEffect:async()=>{}
};
localStorage.setItem('lc70-signal-wanted','false');
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-gpu','--single-process'])
 page=b.new_page(viewport={'width':1440,'height':920});errs=[]
 page.on('pageerror',lambda e:errs.append(str(e)))
 page.set_default_timeout(7000);page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}')

 def click(n):page.get_by_role('button',name=n,exact=True).click()
 click('Fermer le guide')
 page.evaluate("engine.advisories=['lghub_agent.exe','SteelSeriesSonar.exe'];window.extra=[{name:'Logitech G Pro',count:1,names:['Logo'],type:6,keepLive:true,directMode:true,modeName:'Direct'}]")
 click('Périphériques')
 click('Installer et détecter automatiquement')
 page.locator('.deck-card').first.wait_for()
 wait_until(page,"document.body.innerText.includes('Logitech G HUB')")
 assert page.get_by_role('checkbox',name='Logitech G Pro · 1 LED').is_disabled()
 click('Réglages de ROCCAT Pyro')
 click('Utiliser ce mode')
 click('Tous les appareils')
 page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED').check()
 click('Simple')
 page.locator('.scenes button').nth(2).click()
 page.evaluate("""() => {
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360
 const ctx=canvas.getContext('2d');setInterval(()=>ctx.fillRect(0,0,640,360),100)
 const stream=canvas.captureStream(10)
 const src=new AudioContext(), out=src.createMediaStreamDestination()
 stream.addTrack(out.stream.getAudioTracks()[0])
 navigator.mediaDevices.getDisplayMedia=async()=>stream
 window.bins=0;window.level=0
 AnalyserNode.prototype.getByteFrequencyData=function(arr){window.bins++;arr.fill(window.level)}
 }""")
 click('Démarrer la capture')
 page.locator('.capture-source-grid button').first.click()
 wait_until(page,'window.bins>3 && window.ledGrid')
 page.evaluate("vis(false);window.before=JSON.stringify(ledGrid);window.n=bins;window.level=210")
 wait_until(page,'bins>n+4 && JSON.stringify(ledGrid)!==before')
 page.evaluate("vis(true)")
 click('Arrêter la capture')
 page.wait_for_timeout(200)
 n=page.evaluate('bins')
 page.wait_for_timeout(300)
 assert n==page.evaluate('bins') and not errs,errs
 print('Capture audio simulée, niveaux et LED en arrière-plan, arrêt OK')
 b.close()
