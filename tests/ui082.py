from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import threading,os,tempfile
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
mock=r"""
window.events=[];window.selected='a';
window.lumaCircuit={getMetrics:async()=>({cpu:3.2,workingMiB:180,privateMiB:125,processes:4}),getStartup:async()=>true,setStartup:async x=>{events.push(['startup',x]);return x},hide:async()=>events.push(['hide']),quit:async()=>events.push(['quit']),cursorDisplay:async()=>'2',inventory:async()=>[{id:'pyro',name:'Roccat Pyro',kind:'keyboard'},{id:'mouse',name:'Corsair Harpoon Pro',kind:'mouse'}],onLost:()=>()=>{},getCaptureSources:async()=>[{id:'a',displayId:'1',name:'Écran A',kind:'screen',thumbnail:''},{id:'b',displayId:'2',name:'Écran B',kind:'screen',thumbnail:''}],selectCaptureSource:id=>{selected=id;return true},scan:async()=>[{name:'RTX 3060',count:1,names:['LED'],keepLive:true}],sendFrame:async(...a)=>{events.push(['frame',a[0]]);return []},disconnect:async()=>{},installEffect:async()=>{}};
Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{value:async()=>{const c=document.createElement('canvas');c.width=320;c.height=180;const ctx=c.getContext('2d');const color=selected==='a'?'red':'blue';const paint=()=>{ctx.fillStyle=color;ctx.fillRect(0,0,320,180);ctx.fillStyle='white';ctx.font='24px sans-serif';ctx.fillText('Écran '+color,20,40)};paint();setInterval(paint,50);return c.captureStream(20)}});
localStorage.setItem('lc6fit',JSON.stringify({full:true,sx:85,sy:45,dx:0,dy:0,rectangle:true,padX:2,padY:0,swap:{}}));
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-gpu','--single-process'])
 page=b.new_page(viewport={'width':1440,'height':920});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}');page.wait_for_timeout(650)
 assert page.locator('.brand-mark').evaluate('(e)=>e.complete&&e.naturalWidth>0')
 assert page.locator('.keycap').count()==105
 assert '0.8.2' in page.locator('.brand').inner_text()
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 page.screenshot(path=str(Path(tempfile.gettempdir())/'luma082-default.png'))
 page.get_by_role('button',name='Clavier réactif',exact=True).first.click();page.wait_for_timeout(200)
 page.evaluate("window.before=Array.from(document.querySelectorAll('.keycap')).map(e=>e.style.background).join('|')")
 page.get_by_role('button',name='Numpad5',exact=True).click();page.wait_for_timeout(120)
 assert page.evaluate("window.before!==Array.from(document.querySelectorAll('.keycap')).map(e=>e.style.background).join('|')")
 page.wait_for_timeout(1250)
 assert page.evaluate("window.before===Array.from(document.querySelectorAll('.keycap')).map(e=>e.style.background).join('|')")
 page.get_by_role('button',name='Animations RGB',exact=True).first.click();page.wait_for_timeout(300)
 assert page.locator('.mode-card.mode-active').inner_text().startswith('Animations RGB')
 assert page.locator('.palette-library').is_visible()
 assert page.locator('.keycap').first.evaluate('(e)=>getComputedStyle(e).backgroundColor')!='rgb(0, 0, 0)'
 page.get_by_role('button',name='Calibrer SignalRGB').click();assert page.locator('.cal-stage').is_visible();page.get_by_role('button',name='Terminer le calibrage').click()
 page.get_by_role('button',name='Audio',exact=True).first.click();page.get_by_role('button',name='Démo silencieuse').click();page.wait_for_timeout(600);assert page.locator('.freq-track i').count()==6
 page.get_by_role('button',name='Arrêter la démo').click()
 page.get_by_role('button',name='Profils',exact=True).click();page.get_by_role('textbox',name='Nom du profil').fill('Studio UX');page.get_by_role('button',name='Créer un profil').click();assert page.get_by_text('Profil créé.',exact=True).is_visible()
 page.get_by_role('textbox',name='Nom du profil').fill('Studio confort');page.get_by_role('button',name='Renommer').click();assert page.get_by_text('Profil renommé.',exact=True).is_visible()
 page.get_by_role('button',name='Écran',exact=True).first.click()
 page.get_by_role('button',name='Démarrer la capture').click();assert page.get_by_role('dialog').is_visible();assert page.evaluate("document.activeElement.getAttribute('aria-label')")=='Fermer'
 page.keyboard.press('Shift+Tab');assert 'Écran B' in page.evaluate('document.activeElement.innerText')
 page.keyboard.press('Escape');assert not page.get_by_role('dialog').count()
 assert page.evaluate('document.activeElement.innerText').strip()=='Démarrer la capture'
 page.get_by_role('button',name='Démarrer la capture').click();page.get_by_role('button',name='Écran A Capturer cette source').click();page.wait_for_timeout(600)
 page.get_by_role('button',name='Ajouter un écran').click();page.get_by_role('button',name='Écran B Ajouter cette source').click();page.wait_for_timeout(600)
 assert page.locator('.screen-tile').count()==2
 page.get_by_label('Écran du clavier',exact=True).select_option('a');page.get_by_label('Écran de la souris',exact=True).select_option('cursor')
 page.wait_for_timeout(350);assert page.locator('.keycap').first.evaluate('(e)=>getComputedStyle(e).backgroundColor')!='rgb(0, 0, 0)'
 page.get_by_role('button',name='Vue d’ensemble').click();page.screenshot(path=str(Path(tempfile.gettempdir())/'luma082-multi.png'))
 page.get_by_text('Préférences',exact=True).click();page.get_by_label('Confort visuel').check();assert page.locator('.comfort-mode').count()==1
 page.get_by_role('button',name='Vue d’ensemble').click();page.screenshot(path=str(Path(tempfile.gettempdir())/'luma082-comfort.png'))
 page.set_viewport_size({'width':960,'height':680});page.wait_for_timeout(250);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),page.evaluate('document.documentElement.scrollWidth');page.screenshot(path=str(Path(tempfile.gettempdir())/'luma082-narrow.png'))
 page.get_by_role('button',name='Périphériques',exact=True).click();assert page.locator('#devices').is_visible();page.get_by_role('button',name='Envoyer à SignalRGB').click();page.wait_for_timeout(300);assert page.evaluate("events.some(e=>e[0]==='frame'&&e[1]==='signal')")
 page.get_by_role('button',name='Diagnostic',exact=True).click();page.get_by_text('Consommation du logiciel',exact=True).click();page.get_by_role('button',name='Mesurer pendant 10 s').click()
 page.wait_for_timeout(11200)
 assert page.get_by_text('Mesure terminée.',exact=False).is_visible()
 assert page.get_by_text('3.2 %',exact=True).count()==2
 assert not errs,errs
 print('UI: logo, 105 keys, 4 engines, palette, calibration, six bands, profiles, focus trap, two captured streams, routing, comfort, 960px width, SignalRGB output, reactive wake/sleep and process metrics OK')
 b.close()
