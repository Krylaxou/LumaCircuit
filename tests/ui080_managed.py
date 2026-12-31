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
 getStartup:async()=>true,inventory:async()=>[],onLost:()=>()=>{},
 engineStatus:async()=>({...engine}),engineInstall:async source=>{events.push(['install',source]);localStorage.setItem('mock-installed','true');engine.installed=true;return {...engine}},
 engineDiagnose:async()=>({...engine}),engineOpenRelease:async()=>{},
 scan:async(port,backend)=>{events.push(['scan',port,backend]);if(backend==='managed'){if(engine.conflicts.length)throw Error('Ferme ces logiciels RGB');engine.running=true;engine.phase='running'}return [
 {name:'RTX 3060',count:1,names:['LED'],type:2,keepLive:true,directMode:true,modeName:'Direct'},
 {name:'Corsair Harpoon RGB Pro',count:1,names:['Logo'],type:6,keepLive:true,directMode:true,modeName:'Direct'},
 {name:'ROCCAT Pyro',count:105,names:Array.from({length:105},(_,i)=>'Key '+i),type:5,keepLive:false,directMode:true,modeName:'Static'},
 {name:'Test Motherboard',count:0,names:[],type:0,keepLive:false,directMode:false,modeName:'Unknown'}
 ]},
 sendFrame:async(...a)=>{events.push(['frame',a[0]]);return {}},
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
 page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}')
 page.get_by_role('button',name='Périphériques',exact=True).click()
 mode=page.get_by_label('Mode de contrôle matériel')
 assert mode.input_value()=='external'
 page.get_by_role('button',name='Télécharger le moteur officiel').click()
 page.get_by_role('button',name='Utiliser le moteur géré').click()
 assert mode.input_value()=='managed'
 assert page.get_by_role('button',name='Envoyer à SignalRGB').count()==0
 page.evaluate("engine.conflicts=['SignalRgb.exe']")
 page.get_by_role('button',name='Vérifier les conflits').click()
 assert page.get_by_text('Logiciels détectés : SignalRgb.exe').is_visible()
 page.get_by_role('button',name='Démarrer et détecter').click()
 page.get_by_text('Moteur géré indisponible.',exact=False).wait_for()
 assert page.evaluate("!events.some(e=>e[0]==='frame')")
 page.evaluate("engine.conflicts=[]")
 page.get_by_role('button',name='Vérifier les conflits').click()
 page.get_by_role('button',name='Démarrer et détecter').click()
 gpu=page.get_by_role('checkbox',name='RTX 3060 · 1 LED',exact=True)
 mouse=page.get_by_role('checkbox',name='Corsair Harpoon RGB Pro · 1 LED',exact=True)
 pyro=page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED',exact=True)
 gpu.wait_for()
 assert not gpu.is_checked() and not mouse.is_checked()
 assert pyro.is_disabled()
 assert page.get_by_role('checkbox',name='Test Motherboard · 0 LED',exact=True).is_disabled()
 assert page.evaluate("!events.some(e=>e[0]==='frame')")
 gpu.check();page.wait_for_timeout(350)
 assert page.evaluate("events.some(e=>e[0]==='frame'&&JSON.stringify(e[1])==='[0]')")
 mouse.check();page.wait_for_timeout(350)
 assert page.evaluate("events.some(e=>e[0]==='frame'&&JSON.stringify(e[1])==='[0,1]')")
 page.get_by_role('button',name='Tester Direct · rouge fixe').click()
 assert page.evaluate("events.some(e=>e[0]==='once'&&e[1]===2&&e[2]===true)")
 page.once('dialog',lambda dialog:dialog.dismiss())
 page.get_by_label('Sortie de ROCCAT Pyro').select_option('auto')
 assert pyro.is_disabled()
 assert page.evaluate("events.some(e=>e[0]==='scan'&&e[1]===16742&&e[2]==='managed')")
 page.reload();page.wait_for_timeout(1450)
 page.get_by_role('button',name='Périphériques',exact=True).click()
 assert mode.input_value()=='managed'
 gpu.wait_for();assert gpu.is_checked() and mouse.is_checked() and not pyro.is_checked()
 page.get_by_role('button',name='Arrêter le moteur géré').click()
 mode.select_option('external')
 assert page.get_by_role('button',name='Envoyer à SignalRGB').is_visible()
 page.get_by_role('button',name='Détecter',exact=True).click()
 gpu.wait_for()
 assert page.evaluate("events.some(e=>e[0]==='scan'&&e[1]===6742&&e[2]==='external')")
 assert not gpu.is_checked()
 assert not errs,errs
 print('UI managed: installation, modes, conflicts, no auto claim, individual GPU/mouse, Pyro protection, resume, return to external OK (mock)')
 b.close()
