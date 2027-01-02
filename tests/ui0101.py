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
 page.set_default_timeout(14000);page.add_init_script(mock);page.goto(f'http://127.0.0.1:{server.server_port}')

 def click(n):page.get_by_role('button',name=n,exact=True).click()
 from playwright.sync_api import expect
 def heading(text):expect(page.get_by_role('heading',name=text,exact=True)).to_be_visible()
 click('Devices')
 click('Install and detect automatically')
 category=page.get_by_label('Device category',exact=True)
 category.select_option('aio')
 expect(page.get_by_role('button',name='Settings for AIO',exact=True)).to_be_visible()
 assert not page.get_by_role('button',name='Settings for RTX 3060',exact=True).count()
 category.select_option('all')
 click('Settings for Mixed RGB Hub')
 expect(page.get_by_text('Unconfigured LED headers',exact=True)).to_be_visible()
 layout=page.get_by_label('Zone layout',exact=True)
 layout.select_option('ring')
 page.get_by_label('Zone to adjust',exact=True).select_option('1')
 layout.select_option('horizontal')
 page.get_by_label('Zone to adjust',exact=True).select_option('0')
 expect(layout).to_have_value('ring')
 click('All devices')
 gpu=page.get_by_role('checkbox',name='RTX 3060 · 1 LED',exact=True)
 gpu.check()
 page.evaluate("window.gpuKey='replacement-gpu'")
 click('Rescan devices')
 expect(page.get_by_text('Hardware or zones changed. Check this device before enabling it again.',exact=True)).to_be_visible()
 expect(gpu).not_to_be_checked()
 gpu.check()
 expect(gpu).to_be_checked()
 gpu.uncheck()
 click('Settings for ROCCAT Pyro')
 click('Use this mode')
 click('All devices')
 card=page.locator('.passive-card').filter(has_text='USB keyboard (shared ID)')
 expect(card).to_be_visible()
 expect(card.get_by_text('RGB control not verified',exact=True)).to_be_visible()
 card.get_by_role('button',name='Read USB properties').click()
 expect(card.locator('pre')).to_contain_text('MI_03')
 assert page.locator('.passive-card').filter(has_text='Corsair M55 RGB Pro').count()==0
 page.get_by_text('Find a missing USB device',exact=True).click()
 click('1. Scan while unplugged')
 expect(page.get_by_text('Baseline saved. Connect the device using its USB cable, then compare.')).to_be_visible()
 page.evaluate("window.usbConnected=true")
 click('2. Plug in and compare')
 expect(page.get_by_text('046D:C232',exact=True)).to_be_visible()
 expect(page.get_by_text('Known virtual Logitech keyboard ID. Check the physical USB parent before choosing a driver.')).to_be_visible()
 expect(page.get_by_text('1234:5678',exact=True)).to_be_visible()
 page.get_by_text('Find a missing USB device',exact=True).click()

 page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED').check()
 page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED').uncheck()
 wait_until(page,"events.filter(e=>e[0]==='release').at(-1)?.[1]?.length===0")
 page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED').check()
 wait_until(page,"events.some(e=>e[0]==='frame'&&e[1].includes(2))")
 # A static unchanging screen with no capture must sleep between bounded heartbeats.
 page.wait_for_timeout(650)
 initial_frames=page.evaluate("events.filter(e=>e[0]==='frame').length")
 page.wait_for_timeout(1200)
 assert page.evaluate("events.filter(e=>e[0]==='frame').length")-initial_frames<=4
 assert page.get_by_role('checkbox',name='CORSAIR M55 RGB PRO Gaming Mouse · 1 LED').is_disabled()
 click('Settings for ROCCAT Pyro')
 page.get_by_role('checkbox',name='Enable this zone').uncheck()
 wait_until(page,"window.sentCfg?.[2]?.zones?.[0]?.disabled===true")
 page.get_by_role('checkbox',name='Enable this zone').check()
 click('All devices')
 before=page.evaluate("events.filter(e=>e[0]==='scan').length")
 click('Rescan devices')
 wait_until(page,f"events.filter(e=>e[0]==='scan').length>{before}")
 expect(page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED')).to_be_checked()
 assert page.evaluate("events.filter(e=>e[0]==='scan').at(-1)[3]") is True
 before=page.evaluate("events.filter(e=>e[0]==='scan').length")
 page.evaluate("window.extraUsb=true; window.simulateLoss()")
 wait_until(page,f"events.filter(e=>e[0]==='scan').length>{before}")
 expect(page.get_by_role('checkbox',name='ROCCAT Pyro · 105 LED')).to_be_checked()
 expect(page.locator('.passive-card').filter(has_text='Additional USB keyboard')).to_be_visible()

 click('Lighting')
 click('Visual alignment')
 frame=page.get_by_test_id('calibration-rect')
 frame.locator('.cal-drag').focus()
 page.keyboard.press('Shift+ArrowRight')
 wait_until(page,"window.sentCfg?.[2]?.gridOverride?.flat().some(c=>c[0]===255&&c[1]===225)")
 g=page.evaluate('window.sentCfg[2].gridOverride')
 assert any(c==[0,90,225] for row in g for c in row)
 for i in range(3):page.keyboard.press('Shift+ArrowRight')
 wait_until(page,"window.sentCfg[2].gridOverride.flat().filter(c=>c[0]+c[1]+c[2]===0).length>10")
 assert g!=page.evaluate('window.sentCfg[2].gridOverride')
 click('Complete calibration')
 click('Studio')
 page.locator('.ux-scenes button').filter(has_text='Audio').click()
 assert page.locator('.ux-audio').get_by_text('Listen to Windows audio').is_visible()
 assert page.locator('.ux-profiles #profiles').count()==1
 for width in (940,1280,1440):
  page.set_viewport_size({'width':width,'height':920})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  assert page.locator('.ux-preview').is_visible()
  assert page.evaluate('''() => {
   const box=s=>document.querySelector(s).getBoundingClientRect()
   return box('.ux-preview').bottom<=box('.ux-scenes').top &&
    box('.ux-scenes').bottom<=box('#effect-settings').top &&
    box('#effect-settings').bottom<=box('.footer').top
  }'''),width
 page.set_viewport_size({'width':1440,'height':920})

 click('Settings')
 box=page.locator('.app-preferences').get_by_label('Start with Windows')
 box.uncheck();expect(page.locator('.app-preferences').get_by_text('Disabled at Windows sign-in',exact=True)).to_be_visible()
 page.get_by_label('Language / Langue').select_option('fr')
 expect(page.locator('html')).to_have_attribute('lang','fr')
 expect(page.get_by_text('Réglages',exact=True).first).to_be_visible()
 assert not errs,errs
 print('Physical output frame, M55 reservation, Studio playback, profile placement, startup feedback and French checked')
 b.close()
