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
 ]},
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
 page.set_default_timeout(10000);page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}')
 page.get_by_role('button',name='Périphériques',exact=True).click()
 mode=page.get_by_label('Mode de contrôle matériel')
 assert mode.input_value()=='external'
 def click(n):page.get_by_role('button',name=n,exact=True).click()
 click('Installer et détecter automatiquement')
 assert page.locator('.deck-card').count()==9
 gpu=page.get_by_role('checkbox',name='RTX 3060 · 1 LED')
 assert not gpu.is_checked()
 gpu.check()
 query=page.get_by_label('Rechercher un appareil')
 query.fill('memoire')
 assert page.locator('.deck-card').count()==1
 assert page.locator('#devices').get_by_text('DIMM',exact=True).is_visible()
 query.fill('absent')
 click('Tout afficher')
 page.locator('.finder92 button').nth(1).click()
 assert page.locator('.deck-card').count()==1 and gpu.is_checked()
 page.locator('.finder92 button').first.click()
 click('Réglages de RTX 3060')
 page.locator('.live92').wait_for()
 page.keyboard.press('Escape')
 assert page.locator('.deck-card').count()==9
 for name,sample in [('AIO','ring'),('DIMM','vertical'),('Ruban','horizontal'),('Tapis','edge'),('Carte','horizontal')]:
  click('Réglages de '+name)
  assert page.get_by_label('Couleurs de '+name).input_value()==sample
  if name=='Ruban':page.get_by_label('Couleurs de Ruban').select_option('edge')
  click('Tous les appareils')
 click('Réglages de ROCCAT Pyro')
 page.get_by_label('Sortie de ROCCAT Pyro').select_option('keep')
 page.once('dialog',lambda dialog:dialog.accept())
 page.get_by_label('Cadence du Pyro').select_option('25')
 click('Tous les appareils')
 page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED').check()
 page.wait_for_timeout(300)
 for w,h in [(1440,920),(960,680)]:
  page.set_viewport_size({'width':w,'height':h})
  page.wait_for_timeout(200)
  assert page.locator('.bars92.ribbon').evaluate('el=>el.offsetHeight>16 && el.offsetWidth>50')
  page.screenshot(path='/tmp/deck'+str(w)+'.png')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert page.locator('.deck-card').nth(2).evaluate('el=>el.getBoundingClientRect().bottom<=innerHeight')
 click('Réglages de ROCCAT Pyro')
 assert page.get_by_text('Calibrage automatique actif').is_visible()
 page.locator('.align select').first.select_option('fr')
 click('Appliquer le calibrage automatique')
 page.get_by_label('Zone à régler',exact=True).select_option('1')
 click('Identifier en turquoise · 2 s')
 page.wait_for_timeout(2250)
 assert page.get_by_role('button',name='Identifier en turquoise · 2 s').is_visible()
 page.get_by_label('Couleur fixe pour cette zone').check()
 page.reload()
 page.wait_for_timeout(1600)
 click('Périphériques')
 click('Réglages de ROCCAT Pyro')
 click('Revenir au réglage précédent')
 click('Tous les appareils')
 click('Réglages de Ruban')
 assert page.get_by_label('Couleurs de Ruban').input_value()=='edge'
 click('Tous les appareils')
 click('Réglages de ROCCAT Pyro')
 assert page.locator('.align select').first.input_value()=='fr'
 assert page.get_by_label('Sortie de ROCCAT Pyro').input_value()=='keep'
 assert page.get_by_label('Cadence du Pyro').input_value()=='25'
 assert page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED').is_checked()
 page.get_by_label('Zone à régler',exact=True).select_option('1')
 assert page.get_by_label('Couleur fixe pour cette zone').is_checked()
 click('Tous les appareils')
 click('Moteur et sorties')
 assert page.get_by_label('Cadence générale des sorties').input_value()=='25'
 click('Vue d’ensemble')
 assert not page.locator('#devices').is_visible()
 before=page.evaluate('events.length')
 page.wait_for_timeout(400)
 assert page.evaluate('events.length')>before
 click('Gérer les périphériques')
 assert gpu.is_checked()
 page.evaluate("window.simulateLoss()")
 click('Reconnecter ma sélection')
 assert gpu.is_checked()
 assert page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED').is_checked()
 assert not page.get_by_role('checkbox',name='DIMM · 12 LED').is_checked()
 page.evaluate("window.extra=[{name:'RTX 3060',count:1,names:['LED'],type:2,keepLive:true,directMode:true,modeName:'Direct'}];window.simulateLoss()")
 click('Reconnecter ma sélection')
 assert gpu.count()==2 and not gpu.first.is_checked() and not gpu.last.is_checked()
 assert page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED').is_checked()
 click('Moteur et sorties')
 click('Arrêter le moteur géré')
 mode.select_option('external')
 click('SignalRGB')
 click('Envoyer à SignalRGB')
 page.wait_for_timeout(350)
 assert page.evaluate("events.some(e=>e[0]==='frame'&&e[1]==='signal')")
 assert not errs,errs
 print('Device navigation, automatic detection, Pyro 25, persistence, background frames, Signal and viewports OK')
 b.close()
