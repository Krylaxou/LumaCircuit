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
 engineStatus:async()=>({...engine}),engineInstall:async source=>{events.push(['install',source]);localStorage.setItem('mock-installed','true');engine.installed=true;engine.verified=true;engine.source='chocolatey-verified';return {...engine}},
 engineDiagnose:async()=>({...engine}),engineOpenRelease:async()=>{},
 scan:async(port,backend)=>{events.push(['scan',port,backend]);if(backend==='managed'){if(engine.conflicts.length)throw Error('Ferme ces logiciels RGB');engine.running=true;engine.phase='running'}return [
 {name:'RTX 3060',count:1,names:['LED'],type:2,keepLive:true,directMode:true,modeName:'Direct'},
 {name:'Corsair Harpoon RGB Pro',count:1,names:['Logo'],type:6,keepLive:true,directMode:true,modeName:'Direct'},
 {name:'ROCCAT Pyro',count:105,names:Array.from({length:105},(_,i)=>'Key '+i),type:5,keepLive:false,directMode:true,modeName:'Static',layouts:{auto:Array.from({length:105},()=>[0,0]),fr:Array.from({length:105},()=>[0,0]),matrix:Array.from({length:105},()=>[0,0])}},
 {name:'Test Motherboard',count:0,names:[],type:0,keepLive:false,directMode:false,modeName:'Unknown'}
 ]},
 getRgbStats:async()=>({2:15}),sendFrame:async(...a)=>{events.push(['frame',a[0],a[2]?.[2]?.pyroHz]);return {}},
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
 page.set_default_timeout(10000);page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}')
 page.get_by_role('button',name='Périphériques',exact=True).click()
 mode=page.get_by_label('Mode de contrôle matériel')
 assert mode.input_value()=='external'
 page.evaluate("engine.conflicts=['SignalRgb.exe']")
 page.get_by_role('button',name='Installer et détecter automatiquement').click()
 page.get_by_text('Moteur géré indisponible.',exact=False).wait_for()
 assert mode.input_value()=='managed'
 assert page.get_by_role('button',name='Envoyer à SignalRGB').count()==0
 assert page.evaluate("events.some(e=>e[0]==='install'&&e[1]==='download')&&events.some(e=>e[0]==='scan'&&e[2]==='managed')")
 page.get_by_role('button',name='Vérifier les conflits').click()
 assert page.get_by_text('Logiciels détectés : SignalRgb.exe').is_visible()
 assert page.evaluate("!events.some(e=>e[0]==='frame')")
 page.evaluate("engine.conflicts=[]")
 page.get_by_role('button',name='Vérifier les conflits').click()
 page.get_by_role('button',name='Démarrer et détecter').click()
 page.get_by_text('Détails du moteur',exact=True).click()
 assert page.get_by_text('secours Chocolatey vérifié',exact=False).is_visible()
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
 page.once('dialog',lambda dialog:dialog.accept())
 page.get_by_label('Sortie de ROCCAT Pyro').select_option('auto')
 cap=page.get_by_label('Cadence du Pyro')
 assert cap.input_value()=='5'
 page.once('dialog',lambda dialog:dialog.dismiss())
 cap.select_option('25')
 assert cap.input_value()=='5'
 page.once('dialog',lambda dialog:dialog.accept())
 cap.select_option('25')
 assert cap.input_value()=='25'
 assert page.get_by_label('Cadence générale des sorties',exact=True).input_value()=='25'
 assert page.get_by_text('Cap effectif : 25 i/s.',exact=False).is_visible()
 pyro.check()
 page.wait_for_timeout(450)
 assert page.evaluate("events.some(e=>e[0]==='frame'&&e[1].includes(2)&&e[2]===25)")
 page.get_by_role('button',name='Revenir à 5 i/s').click()
 assert cap.input_value()=='5'
 page.wait_for_timeout(250)
 assert page.evaluate("events.some(e=>e[0]==='frame'&&e[1].includes(2)&&e[2]===5)")
 page.once('dialog',lambda dialog:dialog.accept())
 cap.select_option('15')
 page.wait_for_timeout(1100)
 assert page.get_by_text('Envois SDK sur la dernière seconde : 15',exact=False).is_visible()
 assert page.evaluate("events.some(e=>e[0]==='scan'&&e[1]===16742&&e[2]==='managed')")
 page.reload();page.wait_for_timeout(1450)
 page.get_by_role('button',name='Périphériques',exact=True).click()
 assert mode.input_value()=='managed'
 gpu.wait_for();assert gpu.is_checked() and mouse.is_checked() and pyro.is_checked()
 assert page.get_by_label('Cadence du Pyro').input_value()=='15'
 assert page.get_by_label('Cadence générale des sorties',exact=True).input_value()=='25'
 page.get_by_role('button',name='Arrêter le moteur géré').click()
 mode.select_option('external')
 assert page.get_by_role('button',name='Envoyer à SignalRGB').is_visible()
 page.get_by_role('button',name='Détecter',exact=True).click()
 gpu.wait_for()
 assert page.evaluate("events.some(e=>e[0]==='scan'&&e[1]===6742&&e[2]==='external')")
 assert not gpu.is_checked()
 # Simulate another clean setup, this time no conflict: one click, no auto claim.
 page.evaluate("localStorage.clear()")
 page.reload()
 page.get_by_role('button',name='Périphériques',exact=True).click()
 page.get_by_role('button',name='Installer et détecter automatiquement').click()
 gpu.wait_for()
 assert mode.input_value()=='managed' and not gpu.is_checked() and not mouse.is_checked()
 assert page.evaluate("events.filter(e=>e[0]==='install').length===1 && events.filter(e=>e[0]==='scan').length===1 && !events.some(e=>e[0]==='frame')")
 assert not errs,errs
 print('UI managed: one-click installation / scan, fallback label, modes, conflicts, no auto claim, individual GPU/mouse, Pyro protection, resume, adjustable Pyro cadence, confirmation, SDK stats, persistence, return to external OK (mock)')
 b.close()
