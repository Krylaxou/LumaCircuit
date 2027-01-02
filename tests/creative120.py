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
localStorage.setItem('lc941-view','simple'); localStorage.setItem('lc93-guide','done');

window.engine={installed:localStorage.getItem('mock-installed')==='true',available:true,running:false,busy:false,phase:'idle',message:'',progress:null,conflicts:[],version:'1.0',port:16742,source:'official-https',sha256:'f'.repeat(64),releasePage:'https://openrgb.org/releases.html'};
window.lumaCircuit={onWindowActive:fn=>{window.vis=fn;return ()=>{}},
 enablePulse:async value=>{window.pulseEnabled=value},onPulse:fn=>{window.pulse=fn;return ()=>{window.pulse=null}},onPulseStatus:fn=>{window.pulseState=fn;return ()=>{}},
 getCaptureSources:async()=>[{id:'screen:1:0',name:'Test screen',thumbnail:'',displayId:'1'}],selectCaptureSource:()=>true,
 appVersion:'0.9.9',playback:async want=>{window.playing=want;if(want)window.receive?.('ready')},onBands:fn=>{window.receive=fn;return ()=>{window.receive=null}},
checkUpdates:async()=>{events.push(['checkUpdate']);if(window.failCheck)throw Error('offline');return window.mockUpdate||{status:'unpublished'}},downloadUpdate:async version=>{window.got=version},showUpdate:async()=>{window.shown=true},
 setStartup:async v=>{localStorage.setItem('testBoot',String(v));return v},getStartup:async()=>localStorage.getItem('testBoot')!=='false',inventory:async()=>[{id:'05AC:0250',kind:'keyboard',name:'USB keyboard (shared ID)',sharedId:true,usbParent:true},{id:'1B1C:1B70',kind:'mouse',name:'Corsair M55 RGB Pro',protected:true,usbParent:true},...(window.extraUsb?[{id:'1234:5678',kind:'keyboard',name:'Additional USB keyboard',usbParent:true}]:[])],usbDetails:async id=>[{bus:'HID',name:'Generic keyboard',className:'Keyboard',product:'USB Keyboard',manufacturer:'Example',tokens:['MI_03','HID_DEVICE_UP:0001_U:0006']}],usbIdentity:async()=>window.usbConnected?[{id:'046D:C232',names:['Gaming Virtual Keyboard'],interfaces:1,usbParent:false,virtualHint:true},{id:'1234:5678',names:['Generic keyboard'],interfaces:2,usbParent:true,virtualHint:false}]:[],onLost:fn=>{window.simulateLoss=fn;return ()=>{}},
 engineStatus:async()=>({...engine}),engineInstall:async source=>{events.push(['install',source]);localStorage.setItem('mock-installed','true');engine.installed=true;engine.verified=true;engine.source='chocolatey-verified';return {...engine}},
 engineDiagnose:async()=>{events.push(['check']);return {...engine}},engineOpenRelease:async()=>{},
 scan:async(port,backend,refresh)=>{events.push(['scan',port,backend,refresh]);if(backend==='managed'){if(sessionStorage.getItem('fail1')&&events.filter(e=>e[0]==='scan').length===1)throw Error('USB not ready');if(engine.conflicts.length)throw Error('Ferme ces logiciels RGB');engine.running=true;engine.phase='running'}return [
 {name:'RTX 3060',controllerKey:window.gpuKey||'old-gpu',count:1,names:['LED'],type:2,keepLive:true,directMode:true,modeName:'Direct'},
 {name:'Corsair Harpoon RGB Pro',count:1,names:['Logo'],type:6,keepLive:true,directMode:true,modeName:'Direct'},
 {name:'ROCCAT Pyro',count:105,names:Array.from({length:105},(_,i)=>'Key '+i),type:5,calibration:{recommended:true,lang:'us',recognized:103,pad:17},zones:[{name:'Principal',start:0,count:88},{name:'Pavé',start:88,count:17}],keepLive:true,directMode:true,modeName:'Static',layouts:{smart:Array.from({length:105},()=>[1,1]),auto:Array.from({length:105},()=>[0,0]),fr:Array.from({length:105},()=>[0,0]),matrix:Array.from({length:105},()=>[0,0])}},
 ...[['AIO',3],['DIMM',1],['Ruban',4],['Tapis',7],['Carte',0]].map(([name,type])=>({name,type,count:12,names:[],keepLive:true,directMode:true,modeName:'Direct'})),
 {name:'CORSAIR M55 RGB PRO Gaming Mouse',type:5,count:1,keepLive:true,names:['Logo']}, ...window.extra||[],
 {name:'Mixed RGB Hub',type:3,count:12,names:[],keepLive:true,directMode:true,modeName:'Direct',zones:[{name:'Fan A',start:0,count:6},{name:'Strip B',start:6,count:6}],zoneInfo:[{name:'Fan A',count:6},{name:'Strip B',count:6},{name:'ARGB 3',count:0,min:0,max:60}]},
 {name:'Test Motherboard',count:0,names:[],type:0,keepLive:false,directMode:false,modeName:'Unknown'}
 ].filter(d=>!(sessionStorage.getItem('late')&&events.filter(e=>e[0]==='scan').length===1&&d.type===5))},
 releaseRgb:async ids=>{events.push(['release',ids])},getRgbStats:async()=>({2:15}),sendFrame:async(...a)=>{window.sentCfg=a[2];window.ledGrid=a[1];window.routed=a[2]?.[0]?.gridOverride;events.push(['frame',a[0],a[2]?.[2]?.pyroHz]);return {0:[{red:80,green:227,blue:210}],2:Array.from({length:105},(_,i)=>({red:100+Math.floor(i*1.4),green:185-i,blue:248}))}},
 sendFrameTracked:async(...a)=>({settled:true,frames:await window.lumaCircuit.sendFrame(...a)}),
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
 page.set_default_timeout(5000);page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}')
 import json
 from playwright.sync_api import expect
 def btn(n):return page.get_by_role('button',name=n,exact=True)
 page.locator('.scenes').get_by_text('Animation',exact=True).first.click()
 for w,h in [(1366,768),(940,640),(800,650)]:
  page.set_viewport_size({'width':w,'height':h})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  if os.getenv('LC_SHOTS'):page.screenshot(path='../ux'+str(w)+'.png')
 page.set_viewport_size({'width':1440,'height':920})
 btn('Pause preview').click()
 key=page.locator('.keycap').first
 still=key.get_attribute('style')
 page.wait_for_timeout(240)
 assert key.get_attribute('style')==still
 btn('Resume preview').click()
 expect(key).not_to_have_attribute('style',still)
 btn('Expand preview').click()
 expect(btn('Reduce preview')).to_be_visible()
 page.keyboard.press('Escape')
 expect(btn('Expand preview')).to_be_visible()
 page.locator('select:has(option[value="silk"])').first.select_option('silk')
 btn('Edit palette').click()
 btn('Palettes').click()
 btn('Borealis').click()
 page.locator('.cr-wheel').click(position={'x':40,'y':60})
 page.get_by_label('HEX',exact=True).fill('#FF0000')
 for _ in range(11):btn('Add color').click()
 expect(btn('Add color')).to_be_disabled()
 page.get_by_label('Palette name').fill('Pulse')
 btn('Save a copy').click()
 if os.getenv('LC_SHOTS'):page.locator('dialog.cr').screenshot(path='../wheel.png')
 with page.expect_download() as downloaded:btn('Export').click()
 data=downloaded.value.path()
 assert len(json.loads(data.read_text())['palette']['stops'])==16
 btn('Remove color').click()
 page.locator('.cr input[type=file]').set_input_files(data)
 expect(btn('Add color')).to_be_disabled()
 btn('Apply palette').click()
 btn('Profiles').click()
 expect(page.locator('#profiles')).to_have_attribute('open','')
 page.get_by_label('Profile Name',exact=True).fill('Test 16')
 btn('Create Profile').click()
 with page.expect_download() as downloaded:btn('Export JSON').click()
 profile=downloaded.value.path()
 assert len(json.loads(profile.read_text())['settings']['keyPalette']['stops'])==16
 btn('Lighting').click()
 btn('Edit palette').click()
 btn('Remove color').click()
 btn('Apply palette').click()
 btn('Profiles').click()
 page.locator('#profiles input[type=file]').set_input_files(profile)
 expect(page.locator('#profiles > summary')).to_contain_text('2')
 btn('Load').click()
 btn('Lighting').click()
 btn('Edit palette').click()
 expect(btn('Add color')).to_be_disabled()
 page.keyboard.press('Escape')
 page.locator('.scenes').get_by_text('Audio',exact=True).first.click()
 page.locator('select[aria-label=Symmetry]:visible').select_option('both')
 page.get_by_label('Color source',exact=True).select_option('palette')
 page.locator('.quick941').get_by_label('Use animation palette for audio').check()
 btn('Edit palette').click()
 expect(btn('Add color')).to_be_disabled()
 page.keyboard.press('Escape')
 btn('Studio').click()
 expect(page.locator('select[aria-label=Symmetry]:visible')).to_have_value('both')
 btn('Orbit').click()
 wait_until(page,"JSON.parse(localStorage.getItem('lc70-session')).opts.view==='Orbit'")
 page.evaluate("localStorage.setItem('lc10-lang','fr')")
 page.set_viewport_size({'width':800,'height':650})
 page.reload()
 page.locator('.cr-open:visible').first.click()
 expect(btn('Appliquer la palette')).to_be_visible()
 expect(btn('Ajouter une couleur')).to_be_disabled()
 assert page.locator('dialog.cr').evaluate('el=>el.scrollWidth<=el.clientWidth')
 assert not errs,errs
 b.close()
server.shutdown()
