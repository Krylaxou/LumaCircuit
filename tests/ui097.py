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
 appVersion:'0.9.7',checkUpdates:async()=>{events.push(['checkUpdate']);if(window.failCheck)throw Error('offline');return window.mockUpdate||{status:'unpublished'}},downloadUpdate:async version=>{window.got=version},showUpdate:async()=>{window.shown=true},
 setStartup:async v=>{localStorage.setItem('testBoot',String(v));return v},getStartup:async()=>localStorage.getItem('testBoot')!=='false',inventory:async()=>[],onLost:fn=>{window.simulateLoss=fn;return ()=>{}},
 engineStatus:async()=>({...engine}),engineInstall:async source=>{events.push(['install',source]);localStorage.setItem('mock-installed','true');engine.installed=true;engine.verified=true;engine.source='chocolatey-verified';return {...engine}},
 engineDiagnose:async()=>{events.push(['check']);return {...engine}},engineOpenRelease:async()=>{},
 scan:async(port,backend)=>{events.push(['scan',port,backend]);if(backend==='managed'){if(sessionStorage.getItem('fail1')&&events.filter(e=>e[0]==='scan').length===1)throw Error('USB not ready');if(engine.conflicts.length)throw Error('Ferme ces logiciels RGB');engine.running=true;engine.phase='running'}return [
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
 page.set_default_timeout(14000);page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}')

 def click(n):page.get_by_role('button',name=n,exact=True).click()
 from playwright.sync_api import expect
 def box(name):return page.get_by_role('checkbox',name=name,exact=True)
 boot=box('Lancer à la connexion Windows')
 resume=box('Reconnecter mes appareils RGB')
 expect(boot).to_be_checked()
 expect(resume).to_be_checked()
 expect(page.get_by_text('Au lancement, ta dernière session sera reprise.',exact=False)).to_be_visible()
 boot.uncheck()
 resume.uncheck()
 wait_until(page,"localStorage.getItem('lc70-resume')==='false' && localStorage.getItem('testBoot')==='false'")
 page.reload()
 page.locator("summary",has_text="Premiers pas").click()
 click("Revoir le guide")
 expect(boot).not_to_be_checked()
 expect(resume).not_to_be_checked()
 boot.check()
 resume.check()
 click('Fermer le guide')
 click('Profils')
 expect(page.get_by_label('Profil au démarrage',exact=True)).to_have_value('')
 expect(box('Lancer LumaCircuit à la connexion Windows')).to_be_checked()
 page.set_viewport_size({'width':960,'height':660})
 click('Mises à jour')
 dialog=page.get_by_role('dialog',name='Mises à jour')
 expect(dialog).to_be_visible()
 assert not page.evaluate("events.some(x=>x[0]==='checkUpdate')")
 auto=box('Vérifier automatiquement chaque jour')
 expect(auto).not_to_be_checked()
 click('Vérifier maintenant')
 expect(dialog).to_contain_text('Aucune version publique')
 page.evaluate("window.failCheck=true")
 click('Vérifier maintenant')
 expect(dialog).to_contain_text('Vérification impossible')
 page.evaluate("window.failCheck=false;window.mockUpdate={status:'available',version:'0.9.8',size:15000000}")
 click('Vérifier maintenant')
 expect(dialog).to_contain_text('Version 0.9.8 disponible')
 assert not page.evaluate('window.got')
 click('Télécharger la mise à jour')
 expect(dialog).to_contain_text('Fichier vérifié et prêt')
 assert page.evaluate('window.got')=='0.9.8'
 click('Afficher le fichier')
 assert page.evaluate('window.shown')
 auto.check()
 assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 click('Fermer les mises à jour')
 page.reload()
 click('Mises à jour')
 expect(auto).to_be_checked()
 assert not errs,errs
 print('OK defaults, opt-outs, updates and compact dialog')
 b.close()
