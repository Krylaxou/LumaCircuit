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
window.lumaCircuit={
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
 getRgbStats:async()=>({2:15}),sendFrame:async(...a)=>{events.push(['frame',a[0],a[2]?.[2]?.pyroHz]);return {0:[{red:80,green:227,blue:210}],2:Array.from({length:105},(_,i)=>({red:100+Math.floor(i*1.4),green:185-i,blue:248}))}},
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
 page.set_default_timeout(20000);page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}')

 def click(n):page.get_by_role('button',name=n,exact=True).click()
 def fits():assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),page.evaluate('document.documentElement.scrollWidth')
 page.set_viewport_size({'width':940,'height':640})
 page.locator('.welcome93').wait_for()
 page.get_by_role('button',name='Suivant',exact=True).focus()
 page.keyboard.press('Enter')
 click('Suivant')
 click('Ouvrir mes appareils')
 page.evaluate("engine.conflicts=['lghub_agent.exe','Razer Synapse.exe','RazerChromaService.exe','Corsair.Service.exe','ROCCAT Swarm.exe','SignalRgbService.exe','OpenRGB.exe']")
 click('Installer et détecter automatiquement')
 click('Voir les solutions')
 page.locator('.conflicts93').wait_for()
 assert page.locator('.conflicts93 strong').count()==6
 assert page.get_by_text('Conflit possible',exact=True).is_visible()
 assert not page.get_by_role('button',name='Déconnecter',exact=True).count()
 for w in [940,1150,1440]:
  page.set_viewport_size({'width':w,'height':740})
  fits()
 page.set_viewport_size({'width':940,'height':640})
 page.locator('.conflicts93').evaluate("e=>e.style.fontSize='200%'")
 fits()
 page.locator('.conflicts93').evaluate("e=>e.style.fontSize=''")
 page.get_by_role('button',name='Reprendre après fermeture').focus()
 page.keyboard.press('Shift+Tab')
 page.keyboard.press('Tab')
 assert page.get_by_role('button',name='Reprendre après fermeture').evaluate('el=>el===document.activeElement')
 page.screenshot(path='/tmp/conflict93.png')
 click('Reprendre après fermeture')
 click('Annuler l’attente')
 page.wait_for_timeout(3200)
 assert page.evaluate("events.filter(e=>e[0]==='scan').length")==1
 click('Reprendre après fermeture')
 page.evaluate('engine.conflicts=[]')
 page.locator('.deck-card').first.wait_for()
 click('Réglages de ROCCAT Pyro')
 click('Utiliser ce mode')
 click('Tous les appareils')
 pyro=page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED')
 pyro.check()
 page.evaluate("sessionStorage.setItem('late','yes')")
 page.reload()
 click('Périphériques')
 pyro.wait_for()
 assert pyro.is_checked()
 assert page.evaluate("events.filter(e=>e[0]==='scan').length")==2
 click('Actualiser ma sélection')
 assert pyro.is_checked()
 click('Moteur et sorties')
 click('Arrêter le moteur géré')
 page.get_by_label('Mode de contrôle matériel').select_option('external')
 click('Détecter')
 page.evaluate("window.simulateLoss()")
 page.wait_for_timeout(200)
 assert page.get_by_role('button',name='Reconnecter ma sélection').count()==0
 assert not errs,errs
 print('Guide, focus, vendor grouping, wait/cancel, delayed Pyro, refresh and isolation OK')
 b.close()
