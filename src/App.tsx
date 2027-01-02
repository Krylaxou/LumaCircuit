import {Colors,Symmetry} from './Creative'
import {normalizePalette} from './engine/palette'
import {usePlayback} from './usePlayback'
import {framePreview,projectScreen} from './engine/framePreview'
import {Diagnostics,record} from './Diagnostics'
import {Updates} from './Updates'
import {bootKey,readPlan,cleanPlan,type BootPlan} from './engine/startup'
import {views} from './engine/audioVisual'
import Welcome from './Welcome'
import {PerfMonitor} from "./PerfMonitor"
import {ProfilePanel} from "./Profiles"
import {readProfiles,writeProfiles,normalize,makeProfile,type Settings} from "./engine/profiles"
import {defaultRoutes,routedGrid,routeChoices,mean,type Routes,type Samples,type DisplaySource} from "./engine/routing"
import {readCalibration} from "./engine/calibration"
import {Board,boards,defaultFit} from "./Board"
import {initial,defaults,gradient,spectrum,AudioControls,complement} from "./Palette"
import {lights,styles,type Style,type Hit} from "./engine/lights"
import {applyTone,defaultTone,defaultTones,type Tone} from "./engine/tone"
import {DevicePreview,emptyPreview} from "./DevicePreview"
import {Bridge} from "./Bridge"
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, AudioWaveform, Check, ChevronDown, CircleHelp, Cpu, Eye,
  Gamepad2, Keyboard, Monitor, Music2, Palette, Play, Power, Radio,
  Save, Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Square,
  Waves, X
} from "lucide-react";
import { hslToRgb, mix, rgbToCss, type RGB } from "./engine/color";
import { readAudioLevels, envelope, demoAudio, silence, ranges, defaultFrequencyColors, type AudioLevels } from "./engine/audio";
import {captureRate,profiles,performanceMode,type PerformanceMode} from "./engine/performance"
import { sampleAverageColor, sampleKeyboardColors } from "./engine/screen";
import {smoothColor,smoothGrid,smoothSamples} from "./engine/sampleState";

type Mode = "screen" | "audio" | "reactive" | "wave";
type KeyDef = { label: string; width?: number; code?: string };
type CaptureSource = DisplaySource & {thumbnail:string};

const modes: { id: Mode; name: string; detail: string; icon: typeof Monitor }[] = [
  { id: "screen", name: "Screen", detail: "Colors captured on screen", icon: Monitor },
  { id: "audio", name: "Audio", detail: "Bass, mids and treble", icon: AudioWaveform },
  { id: "reactive", name: "Reactive keyboard", detail: "Light up the keys you press", icon: Keyboard },
  { id: "wave", name: "RGB Animations", detail: "Animated color patterns", icon: Waves }
];

const scenes = [...modes].reverse().map(({id,name},j)=>({
  id, name:j===0?'Animation':name,
  art:<span className="scene-art" aria-hidden="true">{Array.from({length:23},(_,i)=>{
    const y=[10*Math.sin(i*.27),4*Math.cos(i*.45),0,0][j]
    const height=[17,11+14*Math.abs(Math.sin(i*.28)),8+34*Math.abs(Math.sin(i*.41)*Math.cos(i*.17)),36][j]
    return <i key={i} style={{height,transform:'translateY('+y+'px)',background:'hsl('+((165+j*38+i*10)%360)+' 92% 72%)'}}/>
  })}</span>
}))
function App() {
  useEffect(()=>{window.lumaCircuit?.setLanguage?.(document.documentElement.lang==='fr'?'fr':'en').catch(()=>{})},[])
  const [visibleUI,setVisibleUI]=useState(true)
  const visibleRef=useRef(true)
  useEffect(()=>window.lumaCircuit?.onWindowActive?.(v=>{visibleRef.current=v;setVisibleUI(v)}),[])

  const [fit,fitTo]=useState<typeof defaultFit>(()=>readCalibration(localStorage.getItem('lc6fit')))
  const [spot,pick]=useState('')
  const [comfort,setComfort]=useState(()=>localStorage.getItem('lc71-comfort')==='true')
  useEffect(()=>{localStorage.setItem('lc71-comfort',String(comfort))},[comfort])
  const [hardwarePreview,setHardwarePreview]=useState(emptyPreview)
  const [routes,setRoutes]=useState<Routes>(()=>{try{return {...defaultRoutes,...JSON.parse(localStorage.getItem('lc70-routes')||'{}')}}catch{return defaultRoutes}})
  useEffect(()=>{localStorage.setItem('lc70-routes',JSON.stringify(routes))},[routes])
  const [named,setNamed]=useState(()=>readProfiles(localStorage))
  const [plan,setPlan]=useState(()=>readPlan(localStorage,named))
  const [profileId,chooseProfile]=useState('')
  const [configuration,setConfiguration]=useState('')
  const [bootNote,noteBoot]=useState('')
  const bootHandled=useRef(false)
  const bootSettings=useRef('')
  function persistPlan(next:BootPlan){
    localStorage.setItem(bootKey,JSON.stringify(next));setPlan(next)
  }
  const [hydrated,setHydrated]=useState(false)
  const [startup,setStartup]=useState(false)
  const [startupNote,setStartupNote]=useState('')
  async function changeStartup(wanted:boolean){
    try{
      const actual=await window.lumaCircuit?.setStartup?.(wanted)
      setStartup(!!actual);setStartupNote(actual===wanted?(actual?'Enabled at Windows sign-in':'Disabled at Windows sign-in'):'Windows did not apply this setting.');record('Windows sign-in: '+String(actual))
    }catch{setStartupNote('Set not available.')}
  }
  const [resumeOutputs,setResumeOutputs]=useState(()=>localStorage.getItem('lc70-resume')!=='false')
  const [resumeCapture,setResumeCapture]=useState(()=>localStorage.getItem('lc70-resume-capture')==='true')
  const [screens,setScreens]=useState<DisplaySource[]>([])
  const screensRef=useRef<DisplaySource[]>([])
  const [samples,setSamples]=useState<Samples>({})
  const [cursorDisplay,setCursorDisplay]=useState('')
  const extraVideos=useRef(new Map<string,{video:HTMLVideoElement,stream:MediaStream}>())
  const primaryId=useRef('')
  const captureGeneration=useRef(0)
  useEffect(()=>{window.lumaCircuit?.getStartup?.().then(setStartup).catch(()=>{})},[])
  useEffect(()=>{if(!screens.length||![routes.keyboard,routes.mouse,...Object.values(routes.devices)].includes('cursor')||!window.lumaCircuit?.cursorDisplay)return;let live=true;const tick=()=>window.lumaCircuit?.cursorDisplay?.().then(v=>{if(live)setCursorDisplay(v)}).catch(()=>{});tick();const t=setInterval(tick,200);return()=>{live=false;clearInterval(t)}},[screens.length,routes])
  function updateScreens(next:DisplaySource[]){screensRef.current=next;setScreens(next);if(next.length)localStorage.setItem('lc70-capture-sources',JSON.stringify(next.map(({id,name,displayId,kind})=>({id,name,displayId,kind}))))}
  function setNamedProfiles(next:typeof named){writeProfiles(localStorage,next);setNamed(next);persistPlan(cleanPlan(plan,next))}

  const [harmony,harmonize]=useState('Additional')
  const [pulseWidth,setPulseWidth]=useState(35)
  const [pulseSpeed,setPulseSpeed]=useState(70)
  const rows=boards[+fit.full]
  const span=fit.full?22.5:18.25
  const shape=useRef(rows);shape.current=rows
  const codes=useMemo(()=>rows.map(row=>row.map(k=>k.code)),[rows])
  const positions=useMemo(()=>rows.map(row=>row.map(k=>(k.x+k.w/2)*15/span)),[rows,span])
  const keyLabels=useMemo(()=>rows.map(row=>row.map(k=>k.label)),[rows])
  const keyRegions=useMemo(()=>rows.map(row=>row.map(k=>[k.x,k.w])),[rows])
  const regionsRef=useRef(keyRegions);regionsRef.current=keyRegions
  const coords=useMemo(()=>new Map(rows.flatMap((row,i)=>row.map((key,j)=>[key.code,[i,j]] as const))),[rows])
  const setFit=useCallback((f:typeof fit)=>{fitTo(f);localStorage.setItem('lc6fit',JSON.stringify(f))},[])
  const [mode, setMode] = useState<Mode>("screen");
  const [perf,setPerf]=useState<PerformanceMode>(()=>performanceMode(localStorage.getItem('lc65-performance')))
  const profile=profiles[perf]
  useEffect(()=>{localStorage.setItem('lc65-performance',perf)},[perf])
  const [opts,options]=useState(()=>{try{return {...defaults,...JSON.parse(localStorage.getItem('lc65-audio')||'{}')}}catch{return defaults}})
  useEffect(()=>{localStorage.setItem('lc65-audio',JSON.stringify(opts))},[opts])
  const [demo,setDemo]=useState(false)
  const [demoSample,setDemoSample]=useState<AudioLevels>(silence)
  const runtime=useRef({profile,mode,opts});runtime.current={profile,mode,opts}
  const audioEnvelope=useRef<AudioLevels>(silence()),lastAudio=useRef(0)
  useEffect(()=>{
    if(!demo||mode!=='audio')return
    let frame=0;const start=performance.now();let prev=silence(),last=start
    const tick=()=>{const now=performance.now(),o=runtime.current.opts;prev=envelope(prev,demoAudio(now-start,o.focus),now-last,o.attack,o.release);last=now;setDemoSample(prev);frame=window.setTimeout(tick,1000/runtime.current.profile.hz)}
    tick();return()=>clearTimeout(frame)
  },[demo,mode])
  const [tones,setTones]=useState(()=>{
    try{const saved=JSON.parse(localStorage.getItem('lc62-tones')||'{}');const base=defaultTones();for(const k of Object.keys(base) as Mode[])base[k]={...base[k],...saved[k]};return base}catch{return defaultTones()}
  })
  const tone=tones[mode]||defaultTone
  function adjustTone(change:Partial<Tone>){setTones(prev=>({...prev,[mode]:{...prev[mode],...change}}))}
  useEffect(()=>{localStorage.setItem('lc62-tones',JSON.stringify(tones))},[tones])
  const [active, setActive] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [speed, setSpeed] = useState(62);
  const [smoothing, setSmoothing] = useState(0);
  
  const [screenColor, setScreenColor] = useState<RGB>({r:12,g:16,b:24});
  const [screenKeyColors, setScreenKeyColors] = useState<RGB[][]>([]);
  const [audio, setAudio] = useState<AudioLevels>({bass:0,mids:0,treble:0,overall:0});
  const [lastKey, setLastKey] = useState("");
  const [waveTick, setWaveTick] = useState(0);
  const hits=useRef<Hit[]>([])
  const [style,choose]=useState<Style>("ripple")
  
  const [duration,setDuration]=useState(1100)
  const [width,setWidth]=useState(42)
  const [reverse,flip]=useState(false)
  const smooth=useRef(smoothing)
  smooth.current=smoothing
  const [burst,setBurst]=useState("Stopped")
  const [power,setPower]=useState(100)
  const [boost,setBoost]=useState(100)
  const [burstColor,setBurstColor]=useState("#ffffff")
  const overlay=burst!=="Stopped"
  const generated=mode==="reactive"||mode==="wave"
  const [status, setStatus] = useState("Local overview · no piloted equipment");
  const [screenName, setScreenName] = useState("No screen captured");
  const [trackReady, setAudioReady] = useState(false);
  const playback=usePlayback(mode==='audio',opts.attack,opts.release)
  const playbackRef=useRef(playback.on);playbackRef.current=playback.on
  const audioReady=playback.on?playback.ready:trackReady
  const playbackControl=mode==='audio'&&window.lumaCircuit?.playback&&<div><button className="secondary-btn" onClick={()=>{setDemo(false);playback.set(!playback.on)}}>{playback.on?'Stop Windows audio':'Listen to Windows audio'}</button> <small role="status">{playback.on||!playback.ready?playback.message:''}</small></div>
  const [capturePickerOpen, setCapturePickerOpen] = useState(false);
  const pickerTrigger=useRef<HTMLElement|null>(null)
  const pickerDialog=useRef<HTMLElement|null>(null)
  useEffect(()=>{
    if(!capturePickerOpen)return
    const handle=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){event.preventDefault();setCapturePickerOpen(false);return}
      if(event.key!=='Tab')return
      const focusable=Array.from(pickerDialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled)')||[])
      const first=focusable[0],last=focusable.at(-1)
      if(!first||!last)return
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
    }
    window.addEventListener('keydown',handle)
    return()=>{window.removeEventListener('keydown',handle);pickerTrigger.current?.focus()}
  },[capturePickerOpen])
  const [captureStarting, setCaptureStarting] = useState(false);
  const [captureSources, setCaptureSources] = useState<CaptureSource[]>([]);
  const [notice, setNotice] = useState("Physical outputs are disabled on startup.");
  const [captureError, setCaptureError] = useState<{title:string; help:string; technical:string} | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number>(0);
  const lastScreenSample = useRef(0);

  const disposeCapture = useCallback(() => {
    captureGeneration.current++
    if (rafRef.current) clearTimeout(rafRef.current);
    for(const entry of extraVideos.current.values()){entry.stream.getTracks().forEach(t=>t.stop());entry.video.srcObject=null}
    extraVideos.current.clear();primaryId.current='';updateScreens([]);setSamples({})

    screenStreamRef.current?.getTracks().forEach(t => t.stop());
    screenStreamRef.current = null;
    if(audioContextRef.current)audioContextRef.current.onstatechange=null
    audioContextRef.current?.close().catch(() => undefined);
    audioContextRef.current = null;
    analyserRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setAudioReady(false);
    audioEnvelope.current=silence();lastAudio.current=0;setAudio(silence());
    setScreenName("No screen captured");
    setScreenColor({r:12,g:16,b:24});
    setScreenKeyColors([]);
  }, []);

  useEffect(() => () => disposeCapture(), [disposeCapture]);

  const [keyPalette,setKey]=useState(initial)
  const [linked,link]=useState(false)
  const cycle=!!keyPalette.rainbow
  const animateBase=tone.minimum>0&&tone.background==='rgb'
  const wakeAnimation=useRef<()=>void>(()=>{})
  useEffect(() => {
    // Reactive and solid effects sleep until an actual hit. Continuous effects
    // retain their configured cadence, including when the window is hidden.
    hits.current=[];setWaveTick(performance.now())
    let frame=0,live=true
    const continuous=animateBase||mode==="wave"&&(style!=="solid"||cycle)
    const schedule=()=>{if(live&&!frame&&(continuous||hits.current.length))frame=window.setTimeout(tick,1000/runtime.current.profile.hz)}
    const tick=()=>{frame=0;if(!live)return;const now=performance.now();hits.current=hits.current.filter(h=>now-h.time<duration);setWaveTick(now);schedule()}
    wakeAnimation.current=schedule;schedule()
    return()=>{live=false;clearTimeout(frame);wakeAnimation.current=()=>{}}
  }, [mode,duration,style,burst,fit.full,spot,perf,cycle,animateBase]);

  const openCapturePicker = async () => {
    pickerTrigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null
    try {
      const sources = await window.lumaCircuit?.getCaptureSources();
      if (!sources?.length) {
        setNotice("No screen or window available for capture.");
        return;
      }
      setCaptureSources(sources);
      setCapturePickerOpen(true);
    } catch (e) {
      setNotice(`Could not list screens: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  };

  const captureScreen = async (sourceId: string,sourceOverride?:DisplaySource) => {
    let pendingAudioContext: AudioContext | null = null;
    setCaptureStarting(true);
    setDemo(false);
    setCaptureError(null);
    setNotice("Connection to the capture source...");
    try {
      setCapturePickerOpen(false);
      const sourceInfo=sourceOverride||captureSources.find(x=>x.id===sourceId)||{id:sourceId,name:"Screen"}
      const selected = window.lumaCircuit?.selectCaptureSource(sourceId);
      if (!selected) throw new Error("The capture source could not be selected.");
      disposeCapture();const gen=captureGeneration.current;
      // Create/resume the audio context in the source-selection click gesture.
      pendingAudioContext = new AudioContext();
      const audioResume = pendingAudioContext.resume().catch(()=>undefined);
      const video = {frameRate:{ideal:Math.min(30,profile.hz),max:Math.min(60,profile.hz)}};
      let stream:MediaStream;
      try {
        stream=await navigator.mediaDevices.getDisplayMedia({video,audio:true});
      } catch(error) {
        if((error as DOMException)?.name!=='NotReadableError'||gen!==captureGeneration.current)throw error;
        if(!window.lumaCircuit?.selectCaptureSource(sourceId))throw error;
        stream=await navigator.mediaDevices.getDisplayMedia({video,audio:false});
      }
      if(gen!==captureGeneration.current){stream.getTracks().forEach(t=>t.stop());pendingAudioContext.close().catch(()=>{});return false}
      screenStreamRef.current = stream;primaryId.current=sourceId;updateScreens([sourceInfo]);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const track = stream.getVideoTracks()[0];
      setScreenName(track?.label || "Shared screen");
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length && pendingAudioContext) {
        await audioResume;
        const source = pendingAudioContext.createMediaStreamSource(new MediaStream(audioTracks));
        const analyser = pendingAudioContext.createAnalyser();
        analyser.fftSize = runtime.current.profile.fft;
        analyser.minDecibels = -85;
        analyser.maxDecibels = -20;
        analyser.smoothingTimeConstant = smoothing / 100 * 0.9;
        source.connect(analyser);
        audioContextRef.current = pendingAudioContext;
        pendingAudioContext = null;
        analyserRef.current = analyser;
        const ctx=audioContextRef.current
        ctx.onstatechange=()=>{
          if(ctx!==audioContextRef.current)return
          if(ctx.state==='running')setAudioReady(true)
          if(ctx.state==='suspended'){
            setAudioReady(false)
            void ctx.resume().catch(()=>setNotice('His suspension. Re-launch the capture.'))
          }
        }
        for(const track of audioTracks)track.addEventListener('ended',()=>{
          if(ctx===audioContextRef.current){setAudioReady(false);setNotice('Audio source interrupted. Relaunch the capture.')}
        },{once:true})
        setAudioReady(ctx.state==='running');
      } else if (pendingAudioContext) {
        await pendingAudioContext.close();
        pendingAudioContext = null;
      }
      setActive(true);
      setCaptureStarting(false);
      setStatus("Active capture");
      setNotice(audioTracks.length
        ? "Screen capture + active audio system. Real-time local scan."
        : "Screen capture is active. For sound, select Audio, then Listen to Windows audio.");
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if(screenStreamRef.current!==stream)return;disposeCapture();
        setActive(false);
        setStatus("Capture stopped");
      });
      animate();return true
    } catch (e) {
      pendingAudioContext?.close().catch(() => undefined);
      disposeCapture();
      setActive(false);
      setCaptureStarting(false);
      setCapturePickerOpen(false);
      setStatus("Catch error");
      const err = e as DOMException;
      const technical = err?.message || String(e);
      let title = "The capture couldn’t have started.";
      let help = "Close the selection window, then try again. If the problem persists, restart LumaCircuit.";
      if (err?.name === "NotAllowedError" || /permission denied|not allowed/i.test(technical)) {
        title = "Authorization to catch refused.";
        help = "LumaCircuit did not receive permission to capture this screen. Check that you are using the LumaCircuit app well, then restart it. If you canceled the selection, just click Start again.";
      } else if (err?.name === "NotFoundError") {
        title = "Source of capture not found.";
        help = "The selected screen or window is no longer available. Choose an available display or window.";
      } else if (err?.name === "NotReadableError") {
        title = "The source is inaccessible.";
        help = "Windows could not read this source, including in screen-only mode. Unlock the desktop, then try a whole display or another visible window. Protected content may be unavailable.";
      } else if (err?.name === "AbortError") {
        title = "The request for capture was interrupted.";
        help = "No capture is active. Re-launch the screen or window selection.";
      }
      setCaptureError({title, help, technical});
      setNotice(title);return false
    }
  };

  async function addScreen(sourceId:string,sourceOverride?:DisplaySource){
    if(captureStarting||screensRef.current.some(s=>s.id===sourceId))return
    const info=sourceOverride||captureSources.find(s=>s.id===sourceId);if(!info)return
    if(screensRef.current.length>=8){setNotice('Limit of 8 simultaneous sources.');return}
    const gen=captureGeneration.current
    setCaptureStarting(true);setCapturePickerOpen(false)
    let stream:MediaStream|null=null
    try{
      if(!window.lumaCircuit?.selectCaptureSource(sourceId))throw Error('Unauthorized source')
      stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:Math.min(30,profile.hz),max:Math.min(60,profile.hz)}},audio:false})
      if(gen!==captureGeneration.current){stream.getTracks().forEach(t=>t.stop());return}
      const video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream
      await video.play()
      if(gen!==captureGeneration.current){stream.getTracks().forEach(t=>t.stop());video.srcObject=null;return}
      extraVideos.current.set(sourceId,{video,stream});updateScreens([...screensRef.current,info])
      stream.getVideoTracks()[0]?.addEventListener('ended',()=>removeScreen(sourceId))
      setNotice('Source added. The screens are analyzed simultaneously.')
    }catch(e){stream?.getTracks().forEach(t=>t.stop());setNotice('Could not add this screen: '+String(e))}
    finally{setCaptureStarting(false)}
  }
  function removeScreen(id:string){
    const e=extraVideos.current.get(id);if(!e)return;extraVideos.current.delete(id);e.stream.getTracks().forEach(t=>t.stop());e.video.srcObject=null
    updateScreens(screensRef.current.filter(s=>s.id!==id));setSamples(old=>{const n={...old};delete n[id];return n})
  }
  const attemptedResume=useRef(false)
  useEffect(()=>{
    localStorage.setItem('lc70-resume-capture',String(resumeCapture))
  },[resumeCapture])
  useEffect(()=>{
    if(!hydrated||!resumeCapture||attemptedResume.current||!window.lumaCircuit)return
    let disposed=false
    const t=setTimeout(async()=>{
      if(disposed||attemptedResume.current||screenStreamRef.current)return;attemptedResume.current=true
      try{
        const saved=JSON.parse(localStorage.getItem('lc70-capture-sources')||'[]') as DisplaySource[]
        const known=await window.lumaCircuit!.getCaptureSources()
        const selected=saved.filter(s=>s.kind==='screen').map(s=>known.find(k=>k.kind==='screen'&&s.displayId&&k.displayId===s.displayId)||known.find(k=>k.kind==='screen'&&k.id===s.id&&k.name===s.name)).filter((v):v is CaptureSource=>!!v)
        if(disposed||!selected.length)return
        setCaptureSources(known)
        const ok=await captureScreen(selected[0].id,selected[0]);if(!ok){setNotice('Automatic capture refused: click Start capture to allow Windows.');return}
        for(const v of selected.slice(1))await addScreen(v.id,v)
      }catch{setNotice('Automatic capture not available. Start the capture manually.')}
    },1800)
    return()=>{disposed=true;clearTimeout(t)}
  },[hydrated,resumeCapture])
  const animate = () => {
    const tick = (now: number) => {
      const {profile,mode,opts}=runtime.current
      if ((visibleRef.current||mode==="screen")&&videoRef.current && now - lastScreenSample.current > (mode==='screen'?profile.screenEvery:500)) {
        try {
          const c = sampleAverageColor(videoRef.current);
          if(c)setScreenColor(prev => smoothColor(prev,c,1-smooth.current*.0095))
          if(mode==='screen'){
            const perKey=sampleKeyboardColors(videoRef.current,regionsRef.current,shape.current===boards[1]?22.5:18.25,profile.screenWidth,profile.screenHeight)
            if(perKey){
              const samplesNow:Samples={[primaryId.current]:perKey}
              for(const [id,e] of extraVideos.current){const next=sampleKeyboardColors(e.video,regionsRef.current,shape.current===boards[1]?22.5:18.25,profile.screenWidth,profile.screenHeight);if(next)samplesNow[id]=next}
              setSamples(old=>smoothSamples(old,samplesNow,1-smooth.current*.0095))
              setScreenKeyColors(old=>smoothGrid(old,perKey,1-smooth.current*.0095))
            }
          }
        } catch { /* Frame temporarily unavailable. */ }
        lastScreenSample.current=now
      }
      if(analyserRef.current&&!playbackRef.current&&(mode==="audio"||visibleRef.current)){
        analyserRef.current.smoothingTimeConstant=smooth.current*.009

        const analyser=analyserRef.current
        if(analyser.fftSize!==profile.fft)analyser.fftSize=profile.fft
        const dt=lastAudio.current?Math.min(250,now-lastAudio.current):1000/profile.hz
        lastAudio.current=now
        audioEnvelope.current=envelope(audioEnvelope.current,readAudioLevels(analyser),dt,opts.attack,opts.release)
        setAudio(audioEnvelope.current)
      }
      const idle=!visibleRef.current&&mode!=="screen"&&(mode!=="audio"||playbackRef.current||!analyserRef.current)
      rafRef.current = window.setTimeout(()=>tick(performance.now()),idle?250:1000/runtime.current.profile.hz);
    };
    rafRef.current = window.setTimeout(()=>tick(performance.now()),1000/runtime.current.profile.hz);
  };

  useEffect(() => {
    if (analyserRef.current) analyserRef.current.smoothingTimeConstant = smoothing / 100 * 0.9;
  }, [smoothing]);

  useEffect(()=>{
    const streams=[screenStreamRef.current,...Array.from(extraVideos.current.values(),e=>e.stream)]
    for(const stream of streams){const track=stream?.getVideoTracks()[0];if(track)track.applyConstraints({frameRate:captureRate(profile,mode,visibleUI)}).catch(()=>undefined)}
  },[perf,active,mode,visibleUI,screens.length])
  const stopCapture = () => {
    localStorage.removeItem("lc70-capture-sources");disposeCapture();
    setActive(false);
    setCaptureStarting(false);
    setStatus("Capture stopped");
    setNotice("Capture stopped. The RGB preview remains available.");
  };

  const [outside,setOutside]=useState(()=>localStorage.getItem('lc94-pulse')!=='off')
  const [origin,chooseOrigin]=useState(()=>localStorage.getItem('lc95-led')==='yes'?'key':localStorage.getItem('lc94-origin')==='random'?'random':'center')
  const originPicker=<label>Origin of the effect<select aria-label="Origin of the effect" value={origin} onChange={e=>{
    const v=e.target.value
    chooseOrigin(v);localStorage.setItem('lc95-led',v==='key'?'yes':'no')
    if(v!=='key')localStorage.setItem('lc94-origin',v)
  }}><option value="key">Pressed</option><option value="center">Keyboard Centre</option><option value="random">Random point</option></select>
  <small>”Pressed key” uses the physical positions on this PC, even during password entry. No text or recorded history. Uncheck the reaction in the background to stop it.</small></label>
  const [pulseStatus,reportPulse]=useState('off')
  const [received,markReceived]=useState(false)
  const [pulseAttempt,retryPulse]=useState(0)
  const reason=pulseStatus.split(':')[1]||'launch'
  const pulseProblem:Record<string,string>={missing:'LumaPulse.exe absent du dossier resources.',launch:'Windows did not launch LumaPulse.exe.',timeout:'The module is not responding.',pipe:'The communication channel was interrupted.',1:'Local channel unavailable.',2:'Windows initialization impossible.',3:'Control window unavailable.',4:'Initialization of the unavailable keyboard.',5:'The Windows loop was interrupted.',6:'The start signal was not transmitted.'}
  const pulseWanted=outside&&(overlay||mode==='reactive')&&!spot&&!capturePickerOpen
  useEffect(()=>{
    const api=window.lumaCircuit
    if(!api?.enablePulse||!api.onPulse||!api.onPulseStatus||!pulseWanted)return
    let live=true
    markReceived(false)
    const unsub=api.onPulse(mask=>{
      if(!live)return
      const time=performance.now()
      if(origin==='key'){
        if(!mask||mask.length!==18)return
        const batch:Hit[]=[]
        positions.forEach((row,i)=>row.forEach((x,j)=>{
          if(mask[i*3+(j>>3)]&(1<<(j%8)))batch.push({time,x,y:i})
        }))
        if(!batch.length)return
        hits.current=hits.current.concat(batch).slice(-24)
      }else{
        const i=origin==='random'?Math.floor(Math.random()*positions.length):3
        const row=positions[i]
        const x=origin==='random'?row[Math.floor(Math.random()*row.length)]:row.reduce((a,b)=>Math.abs(a-7.5)<=Math.abs(b-7.5)?a:b)
        hits.current=[...hits.current.slice(-23),{time,x,y:i}]
      }
      markReceived(true);setLastKey('External impulse')
      setWaveTick(time);wakeAnimation.current()
    })
     reportPulse('starting');const status=api.onPulseStatus(s=>{if(live)reportPulse(s)})
    api.enablePulse(origin==='key'?'led-mask':true).catch(()=>{if(live)reportPulse('error')})
    return()=>{live=false;unsub();status();void api.enablePulse!(false).catch(()=>{})}
  },[pulseWanted,origin,positions,pulseAttempt])
  const trigger=useCallback((i:number,j:number)=>{
    if(spot){pick(codes[i][j]);return}
    if((mode!=="reactive"&&!overlay)||capturePickerOpen)return
    const time=performance.now()
    hits.current=[...hits.current.slice(-23),{time,x:positions[i][j],y:i}]
    setLastKey(rows[i][j].label)
    setWaveTick(time);wakeAnimation.current()
  },[spot,mode,overlay,capturePickerOpen,codes,positions,rows])
  useEffect(()=>{
    function down(e:KeyboardEvent){
      if(e.repeat||(e.target instanceof HTMLInputElement&&e.target.type!=="range")||e.target instanceof HTMLSelectElement)return
      codes.forEach((row,i)=>{const j=row.indexOf(e.code);if(j>=0)trigger(i,j)})
    }
    window.addEventListener("keydown",down)
    return ()=>window.removeEventListener("keydown",down)
  },[mode,capturePickerOpen,overlay,spot,fit.full])

  const [audioPalette,setAudioPalette]=useState(()=>{try{return normalizePalette(JSON.parse(localStorage.getItem('lc65-audio-palette')||'{}'),true)}catch{return {...initial,three:true}}})
  useEffect(()=>{localStorage.setItem('lc65-audio-palette',JSON.stringify(audioPalette))},[audioPalette])
  const shownAudio=demo&&mode==='audio'?demoSample:playback.on?playback.levels:audio
  const currentAudio=linked?keyPalette:audioPalette
  const editAudio=linked?setKey:setAudioPalette
  const audioPaint=useMemo(()=>gradient(currentAudio),[currentAudio])
  const keyPaint=useMemo(()=>gradient(keyPalette),[keyPalette])
  // Only dependencies that affect this frame should invalidate it.
  const audioInput=mode==="audio"?shownAudio:null
  const screenInput=mode==="screen"?samples:null
  const screenReference=mode==="screen"?screenColor:null
  const screenFallback=mode==="screen"?screenKeyColors:null
  const effectTick=generated||overlay||animateBase?waveTick:0
  const colors=mode==='audio'?audioPaint:keyPaint
  const base=useMemo(()=>tone.minimum&&tone.background==='palette'?colors:animateBase?()=>hslToRgb(waveTick*.035,1,.5):undefined,[tone,colors,animateBase,animateBase?waveTick:0])
  const linkControl=<label><input type="checkbox" checked={linked} onChange={e=>link(e.target.checked)}/> Use animation palette for audio</label>
  const keyColors=<><Colors p={keyPalette} change={p=>setKey({...p,rainbow:false})} audio={false} single={style==='solid'||style==='pulse'&&mode==='wave'}/>
    <label><input type="checkbox" checked={cycle} onChange={e=>setKey({...keyPalette,rainbow:e.target.checked})}/> Animated RGB</label></>
  const pulseAt=useMemo(()=>{
    const front=overlay?lights(burst==="Fireworks"?"fireworks":burst==="Star"?"pulse":burst==="Horizontal"?"horizontal":"ripple",()=>({r:255,g:255,b:255}),pulseSpeed,pulseWidth,false,duration,effectTick,hits.current):null
    const fixed=gradient({...initial,a:burstColor})(0)
    return (c:{r:number,g:number,b:number},i:number,j:number)=>{
      const boosted={r:Math.min(255,c.r*boost/100),g:Math.min(255,c.g*boost/100),b:Math.min(255,c.b*boost/100)}
      const alpha=front&&positions[i]?.[j]!==undefined?front(positions[i][j],i).r/255*power/100:0
      return alpha?mix(boosted,harmony==="Additional"?complement(boosted):harmony==="Palette"?colors(positions[i][j]/15):fixed,alpha):boosted
    }
  },[overlay,burst,pulseSpeed,pulseWidth,duration,effectTick,burstColor,positions,power,boost,harmony,colors])
  const grid=useMemo(()=>{
    const drawAudio=audioInput?spectrum(audioInput,opts,audioPaint,performance.now()):null
    const paint=generated?lights(style,cycle?(u=>hslToRgb(u*300+effectTick*(reverse?-1:1)*(.005+speed*.0007),1,.5)):keyPaint,speed,width,reverse,duration,effectTick,mode==="reactive"?hits.current:null):null
    const selectedScreenGrid=screenInput?routedGrid(screenInput,screens,routes.keyboard,cursorDisplay):undefined
    const raw=rows.map((row,i)=>row.map((_,j)=>{
      const x=positions[i][j],off={r:0,g:0,b:0}
      const c=mode==="screen"?(active?selectedScreenGrid?.[i]?.[j]??screenFallback?.[i]?.[j]??off:off):
        mode==="audio"?((audioReady||demo)&&drawAudio?drawAudio(x,i):off):paint!(x,i)
      return pulseAt(c,i,j)
    }))
    return applyTone(raw,tone,mode==="audio"?audioPaint(0):screenReference??keyPaint(0),brightness,base)
  },[pulseAt,audioInput,screenInput,screenReference,screenFallback,effectTick,generated,mode,style,keyPaint,speed,width,reverse,duration,overlay,burst,pulseSpeed,pulseWidth,burstColor,rows,positions,active,audioReady,demo,opts,audioPaint,screens,routes.keyboard,cursorDisplay,power,boost,harmony,tone,brightness,base,cycle])
  const {mouseColor,routedOutputs}=useMemo(()=>{
    // Cache by physical source grid so devices sharing an output do not repeat tone mapping.
    const cache=new Map<object,number[][][]>()
    const routeCache=new Map<string,number[][][]>()
    const outputForRoute=(route:string)=>{
      if(mode!=='screen'||!active)return grid
      const previous=routeCache.get(route);if(previous)return previous
      const s=routedGrid(samples,screens,route,cursorDisplay);if(!s)return grid
      const found=cache.get(s);if(found){routeCache.set(route,found);return found}
      const out=applyTone(s.map((row,i)=>row.map((c,j)=>pulseAt(c,i,j))),tone,screenColor,brightness,base)
      cache.set(s,out);routeCache.set(route,out);return out
    }
    const mouseColor=mean(outputForRoute(routes.mouse))
    const routedOutputs:Record<string,number[][][]>=mode==='screen'?{...Object.fromEntries(Object.entries(routes.devices).map(([id,route])=>[id,outputForRoute(route)])),__primary:outputForRoute("primary")}:{}
    return {mouseColor,routedOutputs}
  },[pulseAt,grid,mode,active,screenInput,screens,cursorDisplay,boost,tone,screenReference,brightness,routes,base])
  const [projectFrame,setProjectFrame]=useState(()=>localStorage.getItem('lc10-project')==='yes')
  const screenProject=useMemo(()=>projectFrame&&mode==='screen'?(source:number[][][])=>projectScreen(source,rows,fit):undefined,[projectFrame,mode,rows,fit])
  const shown=useMemo(()=>spot?framePreview(rows,fit,spot):screenProject?screenProject(grid):grid,[spot,rows,fit,grid,screenProject])
  const signalGrid=useMemo(()=>{
    const remapped=shown.map(r=>r.slice())
    if(Object.keys(fit.swap).length)rows.forEach((row,i)=>row.forEach((key,j)=>{
      const dest=coords.get(fit.swap[key.code])
      if(dest)remapped[dest[0]][dest[1]]=shown[i][j]
    }))
    return remapped.map((r,i)=>[i===0?[+fit.full,fit.sx,fit.sy]:i===1?[100+fit.dx,100+fit.dy,spot==="__frame__"?3:spot==="__rect__"?2:spot?1:0]:i===2?[+fit.rectangle,100+fit.padX,100+fit.padY]:i===3?mouseColor:[0,0,0],...r])
  },[shown,coords,rows,fit,spot,mouseColor])
  const signal=generated?"Local effect":mode==="audio"?(demo?"Silent demonstration":audioReady?"Connected Audio":"Without audio"):active&&screenKeyColors.length?"Image received":"No image"

  const settingsSnapshot=useMemo(()=>({perf,mode,brightness,speed,smoothing,style,width,reverse,duration,keyPalette,audioPalette,linked,opts,burst,power,burstColor,boost,harmony,pulseSpeed,pulseWidth,tones,routes}),[perf,mode,brightness,speed,smoothing,style,width,reverse,duration,keyPalette,audioPalette,linked,opts,burst,power,burstColor,boost,harmony,pulseSpeed,pulseWidth,tones,routes])
  function applyProfile(input:Settings){
    const valid=normalize(input);if(!valid){setNotice('Profile invalid.');return}
    const p=valid.settings as any
    const num=(v:unknown,d:number,lo=0,hi=100)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):d
    const color=(x:unknown,d:string)=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x)?x:d
    const palette=normalizePalette;link(p.linked===true)
    if(p.tones&&typeof p.tones==='object'){const base=defaultTones();for(const k of Object.keys(base) as Mode[]){const t=p.tones[k];if(t)base[k]={minimum:num(t.minimum,15),background:['fixed','same','complement','palette','rgb'].includes(t.background)?t.background:'fixed',color:color(t.color,defaultTone.color),saturation:num(t.saturation,135,0,200),contrast:num(t.contrast,20)}}setTones(base)}
    harmonize(p.harmony==='Palette'?'Palette':p.harmony==='Solid'?'Solid':'Additional');setPulseSpeed(num(p.pulseSpeed,70));setPulseWidth(num(p.pulseWidth,35));setBurst(['Stopped','Ring','Star','Horizontal','Fireworks'].includes(p.burst)?p.burst:'Stopped');setPower(num(p.power,100));setBoost(num(p.boost,100,100,200));setBurstColor(color(p.burstColor,'#ffffff'))
    if(p.perf)setPerf(performanceMode(p.perf));setMode(p.mode);setBrightness(num(p.brightness,100));setSpeed(num(p.speed,62));setSmoothing(num(p.smoothing,0));setKey(palette(p.keyPalette??{a:p.selectedColor,b:p.second},false));setAudioPalette(palette(p.audioPalette,true))
    const o={...defaults};for(const k of Object.keys(defaults) as (keyof typeof defaults)[]){const d=defaults[k],v=p.opts?.[k];if(typeof d==='number'&&typeof v==='number'&&Number.isFinite(v))(o as any)[k]=Math.max(k==='focus'?-1:0,Math.min(1200,v));else if(typeof d==='boolean'&&typeof v==='boolean')(o as any)[k]=v;else if(typeof d==='string'&&typeof v==='string'&&v.length<80)(o as any)[k]=v}
    if(Array.isArray(p.opts?.frequencyColors))o.frequencyColors=defaultFrequencyColors.map((c,i)=>color(p.opts.frequencyColors[i],c));o.focus=Math.max(-1,Math.min(5,Math.round(o.focus)));options(o)
    if(Object.hasOwn(styles,p.style)){choose(p.style);setWidth(num(p.width,42));flip(!!p.reverse);setDuration(num(p.duration,1100,150,3000))}
    if(p.routes&&typeof p.routes==='object')setRoutes({keyboard:typeof p.routes.keyboard==='string'?p.routes.keyboard:'primary',mouse:typeof p.routes.mouse==='string'?p.routes.mouse:'primary',devices:p.routes.devices&&typeof p.routes.devices==='object'?Object.fromEntries(Object.entries(p.routes.devices).filter(([k,v])=>typeof v==='string')) as Record<string,string>:{} })
    setNotice('Profile loaded.')
  }
  useEffect(()=>{
    // Persist stable IDs for legacy profiles before allowing them as startup choices.
    if(named.length)writeProfiles(localStorage,named)
    const pinned=named.find(p=>p.id===plan.fallback)
    if(pinned){applyProfile(pinned.settings);chooseProfile(pinned.id);noteBoot('Loaded start profile · '+pinned.name)}
    else for(const key of ['lc70-session','lumacircuit-profile']){
      try{const p=normalize(JSON.parse(localStorage.getItem(key)||'null'))
        if(p){applyProfile(p.settings);noteBoot('Last session restored.');break}
      }catch{}
    }
    setHydrated(true)
  },[])
  useEffect(()=>{
    if(!hydrated)return
    const raw=JSON.stringify(settingsSnapshot)
    if(!bootSettings.current)bootSettings.current=raw
    else if(bootSettings.current!==raw)bootHandled.current=true
    const persist=()=>localStorage.setItem('lc70-session',raw)
    const id=setTimeout(persist,150)
    window.addEventListener('pagehide',persist)
    return()=>{clearTimeout(id);window.removeEventListener('pagehide',persist)}
  },[hydrated,settingsSnapshot])
  const setupRef=useRef<(key:string,automatic:boolean)=>void>(()=>{})
  setupRef.current=(key,automatic)=>{
    setConfiguration(key)
    if(!automatic||!key||bootHandled.current)return
    bootHandled.current=true
    const profile=named.find(p=>p.id===plan.configs[key])
    if(profile){applyProfile(profile.settings);chooseProfile(profile.id);noteBoot('Profile associated with loaded equipment · '+profile.name)}
  }
  const detected=useCallback((key:string,automatic:boolean)=>setupRef.current(key,automatic),[])
  const deviceLabel=hardwarePreview.items.filter(d=>d.count>0).map(d=>d.name).join(' + ')
  const [guide,showGuide]=useState(()=>localStorage.getItem('lc98-setup-step')!==null||!localStorage.getItem('lc93-guide')&&!localStorage.getItem('lc70-session')&&!localStorage.getItem('lc80-backend'))
  useEffect(()=>{if(guide&&!localStorage.getItem("lc98-setup-step"))localStorage.setItem("lc98-setup-step","0")},[guide])
  function closeGuide(){showGuide(false);localStorage.setItem('lc93-guide','done')}
  const [hardware,showHardware]=useState(false)
  const [simple,setSimple]=useState(()=>localStorage.getItem('lc941-view')==='simple')
  function view(on:boolean){
    pick('');setSimple(on);showHardware(false)
    localStorage.setItem('lc941-view',on?'simple':'studio')
    window.scrollTo(0,0)
  }
  function studio(id:string){if(simple){pick('');setSimple(false)}go(id,true)}
  const saveProfile=()=>{showHardware(false);const p=makeProfile('Profile '+(named.length+1),settingsSnapshot);setNamedProfiles([...named,p]);chooseProfile(p.id);setNotice('Filed profile. Rename it in Profiles.');const el=document.getElementById('profiles') as HTMLDetailsElement|null;if(el){el.open=true;requestAnimationFrame(()=>el.scrollIntoView({block:'center'}))}}

  function go(id:string,expand=false){
    showHardware(false)
    const target=document.getElementById(id)
    if(expand && target instanceof HTMLDetailsElement)target.open=true
    requestAnimationFrame(()=>target?.scrollIntoView({block:'start'}))
  }
  function selectMode(next:Mode){pick('');setMode(next);go('effects')}
  useEffect(()=>{record('Capture: '+status)},[status])
  useEffect(()=>{record('Playback: '+playback.message)},[playback.message])
  useEffect(()=>{if(spot)record('Calibration '+spot+' · '+[fit.dx,fit.dy,fit.sx,fit.sy].join(', '))},[spot,fit])
  const inspector=useMemo(()=>(<section className="panel controls-panel" id="effect-settings">
<div className="inspector-heading"><SlidersHorizontal size={19}/><h3>Adjustments for effect</h3></div>

<details className="profile-manager" id="routing" open={mode==='screen'?true:undefined}><summary>Screens and allocation RGB</summary><p>Capture multiple screens and then assign their color. The cursor tracking uses the screen on which the mouse is located.</p><div className="profile-fields">
{(['keyboard','mouse'] as const).map(k=><label key={k}>{k==='keyboard'?'Keyboard':'Souris (SignalRGB Split)'}<select aria-label={k==='keyboard'?'Keyboard screen':'Mouse screen'} value={routes[k]} onChange={e=>setRoutes({...routes,[k]:e.target.value})}>{routeChoices(screens).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}{!routeChoices(screens).some(v=>v.id===routes[k])&&<option value={routes[k]}>Registered screen (absent)</option>}</select></label>)}</div><small>The independent SignalRGB mouse uses the new 0.7 Split effect. With the 0.6.4 effect, it keeps the common pattern.</small></details>
{generated&&<div className="picks">{(Object.keys(styles) as Style[]).map(k=><button key={k} aria-pressed={style===k} onClick={()=>choose(k)}>{styles[k]}</button>)}</div>}
{generated&&style!=="rainbow"&&keyColors}
{mode==="audio"&&<>{linkControl}<AudioControls opts={opts} options={options} audioPalette={currentAudio} setAudioPalette={editAudio}/></>}
{mode==="screen"&&(tone.background==="palette"||harmony==="Palette")&&<Colors p={keyPalette} change={setKey} audio={false} single={false}/>}
{[
 {name:"Brightness",v:brightness,set:setBrightness},
 ...(!generated?[{name:"Smoothing",v:smoothing,set:setSmoothing}]:[]),
 ...(generated&&style!=="solid"&&!(mode==="reactive"&&style==="fade")?[{name:"Speed",v:speed,set:setSpeed}]:[]),
 ...(generated&&style!=="solid"&&!(mode==="wave"&&["fade","pulse"].includes(style))?[{name:"Dissemination",v:width,set:setWidth}]:[])
].map(({name,v,set})=><label key={name}>{name} · {v}%<input type="range" min="0" max="100" value={v} onChange={e=>set(+e.target.value)}/></label>)}
<label>Colour gain · {boost}%<input type="range" min="100" max="200" value={boost} onChange={e=>setBoost(+e.target.value)}/></label>
<details className="pulsar advanced-group" open>
<summary>Contrast and minimum lighting</summary>
<small>Settings specific to each effect. The background remains visible even in dark areas or without signal.</small>
<label>Minimum lighting · {tone.minimum}%<input type="range" min="0" max="100" value={tone.minimum} onChange={e=>adjustTone({minimum:+e.target.value})}/></label>
<label>Background color<select aria-label="Background color" value={tone.background} onChange={e=>adjustTone({background:e.target.value as Tone['background']})}><option value="fixed">Solid</option><option value="complement">Additional to effect</option><option value="same">Same colour as the effect</option><option value="palette">Palette</option><option value="rgb">RGB cycle</option></select></label>
{tone.background==="fixed"&&<label>Fixed background colour<input type="color" value={tone.color} onChange={e=>adjustTone({color:e.target.value})}/></label>}
<label>Saturation · {tone.saturation}%<input type="range" min="0" max="200" value={tone.saturation} onChange={e=>adjustTone({saturation:+e.target.value})}/></label>
<label>Contrast · {tone.contrast}%<input type="range" min="0" max="100" value={tone.contrast} onChange={e=>adjustTone({contrast:+e.target.value})}/></label>
<small>0% general brightness off all LEDs.</small>
</details>
<details className="pulsar advanced-group" open>
<summary>Pulsar · reaction to strikes</summary>
<div className="picks">{["Stopped","Ring","Star","Horizontal","Fireworks"].map(b=><button key={b} aria-pressed={burst===b} onClick={()=>setBurst(b)}>{b}</button>)}</div>
{overlay&&<>
<select aria-label="Color of Pulsar" value={harmony} onChange={e=>harmonize(e.target.value)}><option>Additional</option><option>Solid</option><option>Palette</option></select>
<label>Pulsar speed · {pulseSpeed}%<input type="range" value={pulseSpeed} onChange={e=>setPulseSpeed(+e.target.value)}/></label>
<label>Pulsar width · {pulseWidth}%<input type="range" value={pulseWidth} onChange={e=>setPulseWidth(+e.target.value)}/></label>
{harmony==="Solid"&&<label>Color of Pulsar<input type="color" value={burstColor} onChange={e=>setBurstColor(e.target.value)}/></label>}
<label>Intensity · {power}%<input type="range" min="0" max="100" value={power} onChange={e=>setPower(+e.target.value)}/></label>
<small>In the window, the effect starts from the key used.</small>
</>}
{window.lumaCircuit?.enablePulse&&<div className="outside94">
<label><input type="checkbox" checked={outside} onChange={e=>{const on=e.target.checked;setOutside(on);localStorage.setItem('lc94-pulse',on?'on':'off')}}/> React in the background</label>
{!outside&&<small>Option disabled · the strikes react only in LumaCircuit.</small>}
{outside&&<>
{originPicker}
<small role="status">{!pulseWanted?'On pause · active Pulsar or Reactive Keyboard and exits calibration.':pulseStatus.startsWith('error')?'Error '+reason+' · '+(pulseProblem[reason]||'Module stopped by Windows.'):received?'External impulse received':pulseStatus==='running'?'Module ready · type in another application to check.':pulseStatus==='ready'?'Ready · click in another application and type a few letters.':'Starting the module...'}</small>
{pulseWanted&&<button className="secondary-btn" onClick={()=>retryPulse(n=>n+1)}>Relaunch module</button>}
</>}
</div>}
</details>
{(mode==="reactive"||overlay)&&<label>Duration · {duration} ms<input type="range" min="150" max="3000" step="50" value={duration} onChange={e=>setDuration(+e.target.value)}/></label>}
{generated&&(["horizontal","vertical","diagonal","rain"].includes(style)||mode==="wave"&&["ripple","rainbow","aurora","comets","tide","fireworks","silk","prism","ember"].includes(style))&&<label className="choice"><input type="checkbox" checked={reverse} onChange={e=>flip(e.target.checked)}/> Reverse meaning</label>}
            <button className="text-button" onClick={()=>{adjustTone(defaultTone);if(mode==="audio"){setAudioPalette({...initial,three:true});options(defaults)}else if(generated){setKey(initial);setWidth(42);setSpeed(62);flip(false);setDuration(1100);choose("ripple")}setBrightness(100);setSmoothing(0);setBoost(100);setBurst("Stopped");harmonize("Additional");setPulseSpeed(70);setPulseWidth(35);setBurstColor("#ffffff");setPower(100)}}>Reset settings</button>
            <button className="secondary-btn full-btn" onClick={saveProfile}><Save size={15}/> Save Profile</button>
          </section>),[settingsSnapshot,named,screens,outside,origin,pulseStatus,pulseWanted,received,plan,profileId,configuration,deviceLabel,bootNote,startup,startupNote])
  return (
    <div className={"app-shell "+(!profile.glow?"potato-mode ":"")+(comfort?"comfort-mode":"")} tabIndex={0}>
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-mark" src="./lumacircuit.png" alt=""/>
          <div><strong>LumaCircuit</strong><span>0.12.0 · Studio RGB</span></div>
        </div>
        <nav aria-label="Main navigation">
          {simple?<button className={'nav-item '+(!hardware?'selected':'')} onClick={()=>view(true)}><Sparkles size={19}/> My lighting</button>:<>
          <div className="side-label">Studio</div>
          <button className="nav-item" onClick={()=>{showHardware(false);window.scrollTo(0,0)}}><Activity size={19}/> Overview</button>
          <button className="nav-item" onClick={()=>go('capture')}><Monitor size={19}/> Capture and screens</button>
          <div className="side-label nav-group">Effects</div>
          {modes.map(m=><button key={m.id} className={'nav-item '+(!hardware&&mode===m.id?'selected':'')} aria-pressed={mode===m.id} onClick={()=>selectMode(m.id)}><m.icon size={19}/>{m.name}</button>)}
          </>}<div className="side-label nav-group">Configuration</div>
          <button className="nav-item" onClick={()=>go('profiles',true)}><Save size={19}/> Profiles</button>
          <button className={'nav-item '+(hardware?'selected':'')} aria-current={hardware?'page':undefined} onClick={()=>{showHardware(true);window.scrollTo(0,0)}}><Cpu size={19}/> Devices</button>
          <Updates/>
          <button className="nav-item" onClick={()=>studio('telemetry')}><Activity size={19}/> Diagnostics</button>
        </nav>
        <div className="side-status"><span className={active?'status-light on':'status-light'}/><div><b>{active?'Active capture':'Inactive capture'}</b><small>{screens.length} screen{screens.length!==1?'s':''} · {signal}</small></div></div>
        <div className="sidebar-bottom">
          <details className="app-preferences"><summary><Settings2 size={17}/> Settings</summary><label>Language / Langue<select aria-label="Language / Langue" defaultValue={localStorage.getItem("lc10-lang")||"en"} onChange={e=>{localStorage.setItem("lc10-lang",e.target.value);location.reload()}}><option value="en">English</option><option value="fr">Français</option></select></label><Diagnostics/><button className="secondary-btn" onClick={()=>{showHardware(false);showGuide(true);window.scrollTo(0,0)}}>Run setup wizard</button><label className="startup-option"><input type="checkbox" checked={comfort} onChange={e=>setComfort(e.target.checked)}/> High contrast</label><small>Larger text, reinforced edges and high contrast.</small><label className="startup-option"><input type="checkbox" checked={startup} onChange={e=>void changeStartup(e.target.checked)}/> Start with Windows</label><small role="status">{startupNote||(startup?"Enabled":"Disabled")}</small><label className="startup-option"><input type="checkbox" checked={resumeCapture} onChange={e=>{attemptedResume.current=true;setResumeCapture(e.target.checked);if(e.target.checked&&screensRef.current.length)updateScreens(screensRef.current)}}/> Recapture screen and audio captures on startup</label><small>Upon authorization. Windows may require a new validation.</small></details><button className="nav-item" onClick={()=>window.lumaCircuit?.hide?.()}><Eye size={17}/> Hide in notification area</button><button className="nav-item" onClick={()=>window.lumaCircuit?.quit?.()}><Power size={17}/> Leave LumaCircuit</button>
        </div>
      </aside>

      <main className={"main-content"+(hardware?" hardware-page":simple?" simple-page":"")}>
        <header className="topbar">
          <div><h1>{hardware?'Devices':simple?'My lighting':'Studio Light'}</h1><p className="top-subtitle">{modes.find(m=>m.id===mode)?.name} · {signal}</p></div>
          <div className="header-settings">
            <div className="view941" role="group" aria-label="Interface">
              <button aria-pressed={simple} onClick={()=>view(true)}>Simple</button>
              <button aria-pressed={!simple} onClick={()=>view(false)}>Studio</button>
            </div>
            <label className="perf-choice">Performance<select aria-label="Performance Profile" value={perf} onChange={e=>setPerf(performanceMode(e.target.value))}>{Object.entries(profiles).map(([id,v])=><option key={id} value={id}>{v.label} · {v.hz} Hz</option>)}</select></label><button className="secondary-btn" onClick={saveProfile}><Save size={16}/> Save Profile</button></div>
        </header>
<section className="profileShelf"><ProfilePanel startup={startup} startupNote={startupNote} changeStartup={changeStartup} plan={plan} savePlan={persistPlan} configuration={configuration} devices={deviceLabel} bootNote={bootNote} current={profileId} chooseId={chooseProfile} items={named} change={setNamedProfiles} settings={settingsSnapshot} apply={p=>{bootHandled.current=true;applyProfile(p)}}/></section>
{!simple&&!hardware&&mode==="audio"&&<section className="audioShelf">{playbackControl}</section>}

        {!hardware&&guide&&<Welcome demo={()=>{pick('');setMode('wave');choose('rainbow')}} startup={startup} changeStartup={changeStartup} startupNote={startupNote} resume={resumeOutputs} setResume={setResumeOutputs} automatic={!plan.fallback} close={closeGuide} start={()=>{closeGuide();showHardware(true);window.scrollTo(0,0)}}/>}
        {simple&&!hardware&&<section className="easy">
          <h2>Choose an Effect</h2>
          <div className="scenes">{scenes.map(scene=><button key={scene.id} aria-pressed={mode===scene.id} onClick={()=>{pick('');setMode(scene.id)}}>
            {scene.art}<strong>{scene.name}</strong>{mode===scene.id&&<span><Check size={16}/> Assets</span>}
          </button>)}</div>
          {(!generated||active||captureStarting)&&<div className="easy-source">{playbackControl}
            <span role="status">{captureError&&!active?captureError.help:mode==='audio'&&demo?'Soundless demo on enabled outputs':active?(mode==='audio'&&!audioReady?'Audio not available · check source':screenName||'Active capture'):mode==='audio'?'Capture the sound of the PC or try demo.':'Choose a screen to pick up its colors.'}</span>
            {mode==='audio'&&<button className="secondary-btn" onClick={()=>setDemo(!demo)}>{demo?'Stop demo':'Silent demo'}</button>}
            <button className="primary-btn" onClick={active||captureStarting?stopCapture:openCapturePicker}>{active?'Stop capture':captureStarting?'Cancel':'Start capture'}</button>
          </div>}
          <div className="easy-body">
            <div className="easy-left">
              <section className="panel">
                <div className="easy-line"><h3>Live preview</h3><span>{generated?styles[style]:demo&&mode==='audio'?'Demo':active?'Active capture':'Without capture'}</span></div>
                <div className="keyboard-preview-wrap">
                  {visibleUI&&<Board project={projectFrame} toggleProject={v=>{setProjectFrame(v);localStorage.setItem("lc10-project",v?"yes":"no")}} fit={fit} set={setFit} spot={spot} pick={pick} grid={shown} trigger={trigger} signalActive={hardwarePreview.signal}/>}
                </div>
                <div className="easy-line"><small>{overlay||mode==='reactive'?'Tap or click on a button to test.':'Enable Pulsar to react to key presses.'}</small><span>{lastKey||''}</span></div>
              </section>
              <section className="easy-line panel"><div><h3>My devices</h3><p>{hardwarePreview.items.map(i=>i.name).join(' · ')||(hardwarePreview.signal?'Active signalRGB':'Detect and enable your devices.')}</p></div>
                <button className="secondary-btn" onClick={()=>{showHardware(true);window.scrollTo(0,0)}}>Manage</button>
              </section>
            </div>
            <section className="panel quick941">
              <h3>Quick settings</h3>
              {mode==='audio'&&<label>Viewer<select value={opts.view} onChange={e=>options({...opts,view:e.target.value,override:false})}>{views.map(v=><option key={v}>{v}</option>)}</select></label>}
              {generated&&<label>Animation<select value={style} onChange={e=>choose(e.target.value as Style)}>{Object.entries(styles).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>}
              {generated&&style!=='rainbow'&&keyColors}
              {mode==='audio'&&<>
               <Symmetry opts={opts} options={options}/>
               <label>Color source<select aria-label="Color source" value={opts.frequency||(opts.view==='Chromatic frequencies'&&!opts.override)?'frequency':opts.rgb?'rgb':'palette'} onChange={e=>options({...opts,override:true,rgb:e.target.value==='rgb',frequency:e.target.value==='frequency'})}>
               <option value="palette">Palette</option><option value="rgb">Animated RGB</option><option value="frequency">Frequency</option></select></label>
               {!opts.frequency&&!opts.rgb&&(opts.view!=='Chromatic frequencies'||opts.override)&&<><Colors p={currentAudio} change={editAudio} audio single={false}/>{linkControl}</>}
              </>}
              {[
                {name:'Brightness',v:brightness,set:setBrightness},
                ...(!generated?[{name:'Smoothing',v:smoothing,set:setSmoothing}]:style!=='solid'&&!(mode==='reactive'&&style==='fade')?[{name:'Speed',v:speed,set:setSpeed}]:[])
              ].map(({name,v,set})=><label key={name}><span className="easy-line">{name}<span>{v} %</span></span><input type="range" value={v} onChange={e=>set(+e.target.value)}/></label>)}
              <details><summary>Fine adjustment</summary><label>Effect width<input type="range" min="1" max="100" value={width} onChange={e=>setWidth(+e.target.value)}/></label></details><label>Pulsar<select value={burst} onChange={e=>setBurst(e.target.value)}>{['Stopped','Ring','Star','Horizontal','Fireworks'].map(b=><option key={b}>{b}</option>)}</select></label>
              {window.lumaCircuit?.enablePulse&&<div>
                <label className="easy-check"><input type="checkbox" checked={outside} onChange={e=>{const on=e.target.checked;setOutside(on);localStorage.setItem('lc94-pulse',on?'on':'off')}}/> React in the background</label>
                <small role="status">{!outside?'Reaction limited to this window.':!pulseWanted?'Available with Pulsar or Reactive Keyboard.':pulseStatus.startsWith('error')?'Module stopped · opens Studio to restart it.':received?'External impulse received':origin==='key'?'Localized effect on keys.':'Impulse without position.'}</small>
                {outside&&originPicker}
              </div>}
              <button className="text-button" onClick={()=>studio('effect-settings')}>All settings in Studio →</button>
            </section>
          </div>
        </section>}
        <section className="hero-card" id="capture">
          <div className="hero-copy">
            <h2>Screen and audio capture</h2>
            <p role="status">{notice}</p>
            <details className="quick-start"><summary>First steps</summary><button className="secondary-btn" onClick={()=>{showGuide(true);window.scrollTo(0,0)}}>Run setup wizard</button><ol><li>Choose an effect or try audio demo without sound.</li><li>For audio or screen, start the capture and select a screen.</li><li>In Physical Output, select SignalRGB or OpenRGB according to your devices.</li></ol><button className="secondary-btn" onClick={()=>{pick('');setMode('audio');setDemo(true)}}>Try Audio Demo</button></details>
            <div className="hero-buttons">
              <button className="primary-btn" onClick={openCapturePicker} disabled={captureStarting || active}>
                <Play size={16}/> {captureStarting ? "Connection..." : active ? "Active capture" : "Start capture"}
              </button>
              <button className="secondary-btn" onClick={openCapturePicker} disabled={!active||captureStarting}>Add Screen</button>
              <button className="secondary-btn" onClick={stopCapture} disabled={!active && !captureStarting && !capturePickerOpen}>
                <Square size={15}/> Stop capture
              </button>
              {capturePickerOpen && <button className="secondary-btn" onClick={() => { setCapturePickerOpen(false); setCaptureStarting(false); setNotice("Selection canceled."); }}>Cancel selection</button>}
            </div>
          </div>
          <div className="hero-visual multi-capture">
            <div className={'screen-cards '+(screens.length>1?'multiple':'')} data-active={active}>
              <div className="screen-tile"><video ref={videoRef} className="capture-video" muted playsInline/><div className="screen-caption"><strong>{screens[0]?.name||'Main screen'}</strong></div></div>
              {screens.slice(1).map(s=><div className="screen-tile" key={s.id}><video className="extra-preview" muted playsInline ref={el=>{const entry=extraVideos.current.get(s.id);if(el&&entry&&entry.video!==el){el.srcObject=entry.stream;entry.video.srcObject=null;entry.video=el;el.play().catch(()=>{})}}}/><div className="screen-caption"><strong>{s.name}</strong><button className="text-button" onClick={()=>removeScreen(s.id)}>Remove</button></div></div>)}
            </div>
            {!active&&<div className="capture-placeholder"><Monitor/><strong>No capture</strong><small>Only required for screen and audio modes.</small></div>}
          </div>
        </section>

        <div className="section-heading" id="effects"><div><h3>Choose an Effect</h3></div><button className="text-button" onClick={()=>{const e=document.getElementById("profiles") as HTMLDetailsElement;if(e){e.open=true;e.scrollIntoView({block:"center"})}}}>Manage profiles <ChevronDown size={15}/></button></div>
        <section className="mode-grid">
          {modes.map(m => {
            const Icon = m.icon;
            return <button key={m.id} className={`mode-card ${mode===m.id?"mode-active":""}`} aria-pressed={mode===m.id} onClick={()=>{pick("");setMode(m.id)}}>
              <div className="mode-icon"><Icon size={20}/></div><div className="mode-text"><b>{m.name}</b><small>{m.detail}</small></div>
              {mode===m.id && <Check size={17} className="mode-check"/>}
            </button>;
          })}
        </section>

        <div className="content-grid">
          <section className="panel keyboard-panel">
            <div className="panel-header"><div><h3>Live preview</h3><p>{mode==="reactive"?"Tap or click on the keys to launch a reaction.":modes.find(m=>m.id===mode)?.detail}</p></div><span className="tiny-pill">{signal}</span></div>
            <div>
              <div className="keyboard-preview-wrap">
                {visibleUI&&!simple&&<Board project={projectFrame} toggleProject={v=>{setProjectFrame(v);localStorage.setItem("lc10-project",v?"yes":"no")}} fit={fit} set={setFit} spot={spot} pick={pick} grid={shown} trigger={trigger} signalActive={hardwarePreview.signal}/>}
              </div>
            </div>
            <div className="keyboard-foot"><span><i className="legend-dot cyan-dot"/> {active && mode === "screen" ? "Colors from the actual capture" : <>Effect: {modes.find(m=>m.id===mode)?.name}</>}</span><span>Last key: <b>{lastKey || "—"}</b></span></div>
            {mode==='audio'&&<div className="audio-monitor"><div className="audio-monitor-head"><div><h3>Frequency analysis</h3><small>{demo?'Simulated data without sound':audioReady?'Live System Audio':'Start capture or demo'}</small></div><button className="secondary-btn" aria-pressed={demo} onClick={()=>setDemo(v=>!v)}>{demo?'Stop demo':'Silent demo'}</button></div>
              <div className="frequency-meters">{ranges.map((z,i)=><div key={z.name}><strong>{z.name}</strong><div className="freq-track"><i style={{width:Math.round((shownAudio.zones?.[i]??0)*100)+'%',background:opts.frequencyColors?.[i]??defaultFrequencyColors[i]}}/></div><small>{z.lo}–{z.hi} Hz</small></div>)}</div>
              {demo&&<small>The demo also animates already enabled RGB outputs. No sound is generated.</small>}
            </div>}
            <button className="secondary-btn open-devices" onClick={()=>{showHardware(true);window.scrollTo(0,0)}}><Cpu size={17}/> Manage devices</button>
            {visibleUI&&!simple&&!hardware&&<DevicePreview state={hardwarePreview} grid={shown} mouseColor={mouseColor}/>}
          </section>

          {inspector}
          <section className="telemetry-panel panel" id="telemetry">
            <div className="panel-header"><div><h3>Diagnosis of capture</h3><p>Values calculated from active capture</p></div><Activity size={18}/></div>
            <div className="telemetry-grid">
              <div className="metric"><span>BASS</span><strong>{Math.round(shownAudio.bass*100)}<small>%</small></strong><div className="meter"><i style={{width:`${shownAudio.bass*100}%`}}/></div></div>
              <div className="metric"><span>MEDIA</span><strong>{Math.round(shownAudio.mids*100)}<small>%</small></strong><div className="meter"><i style={{width:`${shownAudio.mids*100}%`}}/></div></div>
              <div className="metric"><span>AIGUS</span><strong>{Math.round(shownAudio.treble*100)}<small>%</small></strong><div className="meter"><i style={{width:`${shownAudio.treble*100}%`}}/></div></div>
              <div className="metric"><span>SCREEN COLOUR</span><strong className="rgb-value">{Math.round(screenColor.r)},{Math.round(screenColor.g)},{Math.round(screenColor.b)}</strong><div className="swatch" style={{background:rgbToCss(screenColor)}}/></div>
            </div>
            <PerfMonitor preset={profile.label}/>
            <div className="telemetry-footer"><span className={active?"green-text":""}><span className="tiny-dot"/> {status}</span><span>{active ? screenName : "No capture"} · {audioReady ? "Audio connected system" : "Audio not connected"}</span></div>
            {captureError && <div className="capture-error" role="alert"><strong>{captureError.title}</strong><p>{captureError.help}</p><details><summary>See technical details</summary><code>{captureError.technical}</code></details></div>}
          </section>
          <Bridge screenProject={screenProject} resume={resumeOutputs} setResume={setResumeOutputs} onSetup={detected} previewVisible={visibleUI} visible={hardware} performance={profile} onPreview={setHardwarePreview} routes={routes} setRoutes={setRoutes} screens={screens} calibrationGrid={spot?shown:null} routedOutputs={routedOutputs} grid={grid} signalGrid={signalGrid} keys={keyLabels}/>
        </div>
        <footer className="footer"><span>LumaCircuit 0.12.0</span><span>Local processing · Windows</span></footer>
      </main>

      {capturePickerOpen && (
        <div className="capture-backdrop" role="presentation" onClick={() => setCapturePickerOpen(false)}>
          <section className="capture-dialog" ref={pickerDialog} role="dialog" aria-modal="true" aria-label="Select a capture source" onClick={e => e.stopPropagation()}>
            <div className="capture-dialog-head"><div><h3>Select Source</h3><p>Selects the screen or window to scan.</p></div><button autoFocus className="icon-btn" onClick={() => setCapturePickerOpen(false)} aria-label="Close"><X size={18}/></button></div>
            <div className="capture-source-grid">
              {captureSources.map(source => (
                <button className="capture-source" key={source.id} disabled={screens.some(s=>s.id===source.id)} onClick={() => active?addScreen(source.id):captureScreen(source.id)}>
                  <img src={source.thumbnail} alt=""/><strong>{source.name}</strong><small>{screens.some(s=>s.id===source.id)?"Already captured":active?"Add this source":"Capture this source"}</small>
                </button>
              ))}
            </div>
            <p className="capture-privacy">The capture remains on your PC. The audio system is requested separately by Windows and is only analyzed locally.</p>
          </section>
        </div>
      )}

    </div>
  );
}

export default App;
