import {Updates} from './Updates'
import {bootKey,readPlan,cleanPlan,type BootPlan} from './engine/startup'
import {views} from './engine/audioVisual'
import Welcome from './Welcome'
import {PerfMonitor} from "./PerfMonitor"
import {ProfilePanel} from "./Profiles"
import {readProfiles,writeProfiles,normalize,makeProfile,type Settings} from "./engine/profiles"
import {defaultRoutes,routedGrid,routeChoices,mean,type Routes,type Samples,type DisplaySource} from "./engine/routing"
import {Board,boards,defaultFit} from "./Board"
import {initial,defaults,gradient,Colors,spectrum,AudioControls,complement} from "./Palette"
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
import {profiles,performanceMode,type PerformanceMode} from "./engine/performance"
import { sampleAverageColor, sampleKeyboardColors } from "./engine/screen";

type Mode = "screen" | "audio" | "reactive" | "wave";
type KeyDef = { label: string; width?: number; code?: string };
type CaptureSource = DisplaySource & {thumbnail:string};

const modes: { id: Mode; name: string; detail: string; icon: typeof Monitor }[] = [
  { id: "screen", name: "Écran", detail: "Couleurs capturées à l'écran", icon: Monitor },
  { id: "audio", name: "Audio", detail: "Basses, médiums et aigus", icon: AudioWaveform },
  { id: "reactive", name: "Clavier réactif", detail: "Retour visuel des frappes", icon: Keyboard },
  { id: "wave", name: "Animations RGB", detail: "Animation fluide en dégradé", icon: Waves }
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
  const [visibleUI,setVisibleUI]=useState(true)
  const visibleRef=useRef(true)
  useEffect(()=>window.lumaCircuit?.onWindowActive?.(v=>{visibleRef.current=v;setVisibleUI(v)}),[])

  const [fit,fitTo]=useState<typeof defaultFit>(()=>({...defaultFit,...JSON.parse(localStorage.getItem('lc6fit')||'{}')}))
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
      setStartup(!!actual);setStartupNote(actual===wanted?'':'Disponible dans la version Windows installée.')
    }catch{setStartupNote('Réglage indisponible.')}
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

  const [harmony,harmonize]=useState('Complémentaire')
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
  const [burst,setBurst]=useState("Arrêt")
  const [power,setPower]=useState(100)
  const [boost,setBoost]=useState(100)
  const [burstColor,setBurstColor]=useState("#ffffff")
  const overlay=burst!=="Arrêt"
  const generated=mode==="reactive"||mode==="wave"
  const [status, setStatus] = useState("Aperçu local · aucun matériel piloté");
  const [screenName, setScreenName] = useState("Aucun écran capturé");
  const [audioReady, setAudioReady] = useState(false);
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
  const [notice, setNotice] = useState("Les sorties physiques sont désactivées au démarrage.");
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
    setScreenName("Aucun écran capturé");
    setScreenColor({r:12,g:16,b:24});
    setScreenKeyColors([]);
  }, []);

  useEffect(() => () => disposeCapture(), [disposeCapture]);

  const wakeAnimation=useRef<()=>void>(()=>{})
  useEffect(() => {
    // Reactive and solid effects sleep until an actual hit. Continuous effects
    // retain their configured cadence, including when the window is hidden.
    hits.current=[];setWaveTick(performance.now())
    let frame=0,live=true
    const continuous=mode==="wave"&&style!=="solid"
    const schedule=()=>{if(live&&!frame&&(continuous||hits.current.length))frame=window.setTimeout(tick,1000/runtime.current.profile.hz)}
    const tick=()=>{frame=0;if(!live)return;const now=performance.now();hits.current=hits.current.filter(h=>now-h.time<duration);setWaveTick(now);schedule()}
    wakeAnimation.current=schedule;schedule()
    return()=>{live=false;clearTimeout(frame);wakeAnimation.current=()=>{}}
  }, [mode,duration,style,burst,fit.full,spot,perf]);

  const openCapturePicker = async () => {
    pickerTrigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null
    try {
      const sources = await window.lumaCircuit?.getCaptureSources();
      if (!sources?.length) {
        setNotice("Aucun écran ou fenêtre disponible pour la capture.");
        return;
      }
      setCaptureSources(sources);
      setCapturePickerOpen(true);
    } catch (e) {
      setNotice(`Impossible de lister les écrans : ${e instanceof Error ? e.message : "erreur inconnue"}`);
    }
  };

  const captureScreen = async (sourceId: string,sourceOverride?:DisplaySource) => {
    let pendingAudioContext: AudioContext | null = null;
    setCaptureStarting(true);
    setDemo(false);
    setCaptureError(null);
    setNotice("Connexion à la source de capture…");
    try {
      setCapturePickerOpen(false);
      const sourceInfo=sourceOverride||captureSources.find(x=>x.id===sourceId)||{id:sourceId,name:"Écran"}
      const selected = window.lumaCircuit?.selectCaptureSource(sourceId);
      if (!selected) throw new Error("La source de capture n'a pas pu être sélectionnée.");
      disposeCapture();const gen=captureGeneration.current;
      // Create/resume the audio context in the source-selection click gesture.
      pendingAudioContext = new AudioContext();
      const audioResume = pendingAudioContext.resume();
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: Math.min(30,profile.hz), max: Math.min(60,profile.hz) } },
        audio: true
      });
      if(gen!==captureGeneration.current){stream.getTracks().forEach(t=>t.stop());pendingAudioContext.close().catch(()=>{});return false}
      screenStreamRef.current = stream;primaryId.current=sourceId;updateScreens([sourceInfo]);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const track = stream.getVideoTracks()[0];
      setScreenName(track?.label || "Écran partagé");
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
            void ctx.resume().catch(()=>setNotice('Son suspendu. Relance la capture.'))
          }
        }
        for(const track of audioTracks)track.addEventListener('ended',()=>{
          if(ctx===audioContextRef.current){setAudioReady(false);setNotice('Source audio interrompue. Relance la capture.')}
        },{once:true})
        setAudioReady(ctx.state==='running');
      } else if (pendingAudioContext) {
        await pendingAudioContext.close();
        pendingAudioContext = null;
      }
      setActive(true);
      setCaptureStarting(false);
      setStatus("Capture active");
      setNotice(audioTracks.length
        ? "Capture écran + audio système active. Analyse locale en temps réel."
        : "Capture écran active, mais aucun flux audio n'a été fourni par Windows.");
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if(screenStreamRef.current!==stream)return;disposeCapture();
        setActive(false);
        setStatus("Capture arrêtée");
      });
      animate();return true
    } catch (e) {
      pendingAudioContext?.close().catch(() => undefined);
      disposeCapture();
      setActive(false);
      setCaptureStarting(false);
      setCapturePickerOpen(false);
      setStatus("Erreur de capture");
      const err = e as DOMException;
      const technical = err?.message || String(e);
      let title = "La capture n'a pas pu démarrer.";
      let help = "Ferme la fenêtre de sélection, puis réessaie. Si le problème persiste, redémarre LumaCircuit.";
      if (err?.name === "NotAllowedError" || /permission denied|not allowed/i.test(technical)) {
        title = "Autorisation de capture refusée.";
        help = "LumaCircuit n'a pas reçu l'autorisation de capturer cet écran. Vérifie que tu utilises bien l'application LumaCircuit, puis relance-la. Si tu as annulé la sélection, clique simplement sur Démarrer à nouveau.";
      } else if (err?.name === "NotFoundError") {
        title = "Source de capture introuvable.";
        help = "L'écran ou la fenêtre sélectionnée n'est plus disponible. Rouvre la liste et choisis une source encore ouverte.";
      } else if (err?.name === "NotReadableError") {
        title = "La source est inaccessible.";
        help = "Windows ou une autre application empêche la lecture de cette source. Ferme les outils de capture concurrents et réessaie.";
      } else if (err?.name === "AbortError") {
        title = "La demande de capture a été interrompue.";
        help = "Aucune capture n'est active. Relance la sélection de l'écran ou de la fenêtre.";
      }
      setCaptureError({title, help, technical});
      setNotice(title);return false
    }
  };

  async function addScreen(sourceId:string,sourceOverride?:DisplaySource){
    if(captureStarting||screensRef.current.some(s=>s.id===sourceId))return
    const info=sourceOverride||captureSources.find(s=>s.id===sourceId);if(!info)return
    if(screensRef.current.length>=8){setNotice('Limite de 8 sources simultanées.');return}
    const gen=captureGeneration.current
    setCaptureStarting(true);setCapturePickerOpen(false)
    let stream:MediaStream|null=null
    try{
      if(!window.lumaCircuit?.selectCaptureSource(sourceId))throw Error('Source non autorisée')
      stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:Math.min(30,profile.hz),max:Math.min(60,profile.hz)}},audio:false})
      if(gen!==captureGeneration.current){stream.getTracks().forEach(t=>t.stop());return}
      const video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream
      await video.play()
      if(gen!==captureGeneration.current){stream.getTracks().forEach(t=>t.stop());video.srcObject=null;return}
      extraVideos.current.set(sourceId,{video,stream});updateScreens([...screensRef.current,info])
      stream.getVideoTracks()[0]?.addEventListener('ended',()=>removeScreen(sourceId))
      setNotice('Source ajoutée. Les écrans sont analysés simultanément.')
    }catch(e){stream?.getTracks().forEach(t=>t.stop());setNotice('Impossible d’ajouter cet écran : '+String(e))}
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
        const ok=await captureScreen(selected[0].id,selected[0]);if(!ok){setNotice('Capture automatique refusée : clique sur Démarrer la capture pour autoriser Windows.');return}
        for(const v of selected.slice(1))await addScreen(v.id,v)
      }catch{setNotice('Capture automatique indisponible. Démarre la capture manuellement.')}
    },1800)
    return()=>{disposed=true;clearTimeout(t)}
  },[hydrated,resumeCapture])
  const animate = () => {
    const tick = (now: number) => {
      const {profile,mode,opts}=runtime.current
      if ((visibleRef.current||mode==="screen")&&videoRef.current && now - lastScreenSample.current > (mode==='screen'?profile.screenEvery:500)) {
        try {
          const c = sampleAverageColor(videoRef.current);
          if(c)setScreenColor(prev => mix(prev,c,1-smooth.current*.0095))
          if(mode==='screen'){
            const perKey=sampleKeyboardColors(videoRef.current,regionsRef.current,shape.current===boards[1]?22.5:18.25,profile.screenWidth,profile.screenHeight)
            if(perKey){
              const samplesNow:Samples={[primaryId.current]:perKey}
              for(const [id,e] of extraVideos.current){const next=sampleKeyboardColors(e.video,regionsRef.current,shape.current===boards[1]?22.5:18.25,profile.screenWidth,profile.screenHeight);if(next)samplesNow[id]=next}
              setSamples(old=>Object.fromEntries(Object.entries(samplesNow).map(([id,g])=>[id,g.map((row,i)=>row.map((v,j)=>mix(old[id]?.[i]?.[j]??v,v,1-smooth.current*.0095)))])))
              setScreenKeyColors(old=>perKey.map((r,i)=>r.map((v,j)=>mix(old[i]?.[j]??v,v,1-smooth.current*.0095))))
            }
          }
        } catch { /* Frame temporarily unavailable. */ }
        lastScreenSample.current=now
      }
      if(analyserRef.current&&(mode==="audio"||visibleRef.current)){
        analyserRef.current.smoothingTimeConstant=smooth.current*.009

        const analyser=analyserRef.current
        if(analyser.fftSize!==profile.fft)analyser.fftSize=profile.fft
        const dt=lastAudio.current?Math.min(250,now-lastAudio.current):1000/profile.hz
        lastAudio.current=now
        audioEnvelope.current=envelope(audioEnvelope.current,readAudioLevels(analyser),dt,opts.attack,opts.release)
        setAudio(audioEnvelope.current)
      }
      rafRef.current = window.setTimeout(()=>tick(performance.now()),1000/runtime.current.profile.hz);
    };
    rafRef.current = window.setTimeout(()=>tick(performance.now()),1000/runtime.current.profile.hz);
  };

  useEffect(() => {
    if (analyserRef.current) analyserRef.current.smoothingTimeConstant = smoothing / 100 * 0.9;
  }, [smoothing]);

  useEffect(()=>{
    const streams=[screenStreamRef.current,...Array.from(extraVideos.current.values(),e=>e.stream)]
    for(const stream of streams){const track=stream?.getVideoTracks()[0];if(track)track.applyConstraints({frameRate:{ideal:Math.min(30,profile.hz),max:Math.min(60,profile.hz)}}).catch(()=>undefined)}
  },[perf,active])
  const stopCapture = () => {
    localStorage.removeItem("lc70-capture-sources");disposeCapture();
    setActive(false);
    setCaptureStarting(false);
    setStatus("Capture arrêtée");
    setNotice("Capture arrêtée. L'aperçu RGB reste disponible.");
  };

  const [outside,setOutside]=useState(()=>localStorage.getItem('lc94-pulse')!=='off')
  const [origin,chooseOrigin]=useState(()=>localStorage.getItem('lc95-led')==='yes'?'key':localStorage.getItem('lc94-origin')==='random'?'random':'center')
  const originPicker=<label>Origine de l’effet<select aria-label="Origine de l’effet" value={origin} onChange={e=>{
    const v=e.target.value
    chooseOrigin(v);localStorage.setItem('lc95-led',v==='key'?'yes':'no')
    if(v!=='key')localStorage.setItem('lc94-origin',v)
  }}><option value="key">Touche pressée</option><option value="center">Centre du clavier</option><option value="random">Point aléatoire</option></select>
  <small>« Touche pressée » utilise les positions physiques sur ce PC, même pendant la saisie de mots de passe. Aucun texte ni historique enregistré. Décoche la réaction en arrière-plan pour l’arrêter.</small></label>
  const [pulseStatus,reportPulse]=useState('off')
  const [received,markReceived]=useState(false)
  const [pulseAttempt,retryPulse]=useState(0)
  const reason=pulseStatus.split(':')[1]||'launch'
  const pulseProblem:Record<string,string>={missing:'LumaPulse.exe absent du dossier resources.',launch:'Windows n’a pas lancé LumaPulse.exe.',timeout:'Le module ne répond pas.',pipe:'Le canal de communication a été interrompu.',1:'Canal local indisponible.',2:'Initialisation Windows impossible.',3:'Fenêtre de contrôle indisponible.',4:'Initialisation du clavier indisponible.',5:'La boucle Windows s’est interrompue.',6:'Le signal de démarrage n’a pas été transmis.'}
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
      markReceived(true);setLastKey('Impulsion externe')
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
  const [keyPalette,setKey]=useState(initial)
  const [audioPalette,setAudioPalette]=useState(()=>{try{return {...initial,three:true,...JSON.parse(localStorage.getItem('lc65-audio-palette')||'{}')}}catch{return {...initial,three:true}}})
  useEffect(()=>{localStorage.setItem('lc65-audio-palette',JSON.stringify(audioPalette))},[audioPalette])
  const shownAudio=demo&&mode==='audio'?demoSample:audio
  const audioPaint=useMemo(()=>gradient(audioPalette),[audioPalette])
  const keyPaint=useMemo(()=>gradient(keyPalette),[keyPalette])
  // Only dependencies that affect this frame should invalidate it.
  const audioInput=mode==="audio"?shownAudio:null
  const screenInput=mode==="screen"?samples:null
  const screenReference=mode==="screen"?screenColor:null
  const screenFallback=mode==="screen"?screenKeyColors:null
  const effectTick=generated||overlay?waveTick:0
  const pulseAt=useMemo(()=>{
    const front=overlay?lights(burst==="Feu d’artifice"?"fireworks":burst==="Étoile"?"pulse":burst==="Horizontale"?"horizontal":"ripple",()=>({r:255,g:255,b:255}),pulseSpeed,pulseWidth,false,duration,effectTick,hits.current):null
    const fixed=gradient({...initial,a:burstColor})(0)
    return (c:{r:number,g:number,b:number},i:number,j:number)=>{
      const boosted={r:Math.min(255,c.r*boost/100),g:Math.min(255,c.g*boost/100),b:Math.min(255,c.b*boost/100)}
      const alpha=front&&positions[i]?.[j]!==undefined?front(positions[i][j],i).r/255*power/100:0
      return alpha?mix(boosted,harmony==="Complémentaire"?complement(boosted):fixed,alpha):boosted
    }
  },[overlay,burst,pulseSpeed,pulseWidth,duration,effectTick,burstColor,positions,power,boost,harmony])
  const grid=useMemo(()=>{
    const drawAudio=audioInput?spectrum(audioInput,opts,audioPaint,performance.now()):null
    const paint=generated?lights(style,keyPaint,speed,width,reverse,duration,effectTick,mode==="reactive"?hits.current:null):null
    const selectedScreenGrid=screenInput?routedGrid(screenInput,screens,routes.keyboard,cursorDisplay):undefined
    const raw=rows.map((row,i)=>row.map((_,j)=>{
      const x=positions[i][j],off={r:0,g:0,b:0}
      const c=mode==="screen"?(active?selectedScreenGrid?.[i]?.[j]??screenFallback?.[i]?.[j]??off:off):
        mode==="audio"?((audioReady||demo)&&drawAudio?drawAudio(x,i):off):paint!(x,i)
      return pulseAt(c,i,j)
    }))
    return applyTone(raw,tone,mode==="audio"?audioPaint(0):screenReference??keyPaint(0),brightness)
  },[pulseAt,audioInput,screenInput,screenReference,screenFallback,effectTick,generated,mode,style,keyPaint,speed,width,reverse,duration,overlay,burst,pulseSpeed,pulseWidth,burstColor,rows,positions,active,audioReady,demo,opts,audioPaint,screens,routes.keyboard,cursorDisplay,power,boost,harmony,tone,brightness])
  const {mouseColor,routedOutputs}=useMemo(()=>{
    // Cache by physical source grid so devices sharing an output do not repeat tone mapping.
    const cache=new Map<object,number[][][]>()
    const routeCache=new Map<string,number[][][]>()
    const outputForRoute=(route:string)=>{
      if(mode!=='screen'||!active)return grid
      const previous=routeCache.get(route);if(previous)return previous
      const s=routedGrid(samples,screens,route,cursorDisplay);if(!s)return grid
      const found=cache.get(s);if(found){routeCache.set(route,found);return found}
      const out=applyTone(s.map((row,i)=>row.map((c,j)=>pulseAt(c,i,j))),tone,screenColor,brightness)
      cache.set(s,out);routeCache.set(route,out);return out
    }
    const mouseColor=mean(outputForRoute(routes.mouse))
    const routedOutputs:Record<string,number[][][]>=mode==='screen'?{...Object.fromEntries(Object.entries(routes.devices).map(([id,route])=>[id,outputForRoute(route)])),__primary:outputForRoute("primary")}:{}
    return {mouseColor,routedOutputs}
  },[pulseAt,grid,mode,active,screenInput,screens,cursorDisplay,boost,tone,screenReference,brightness,routes])
  const shown=useMemo(()=>spot?rows.map(row=>row.map(k=>(k.code===spot||spot==="__rect__"||spot==="__frame__")?[0,240,220]:[0,0,0])):grid,[spot,rows,grid])
  const signalGrid=useMemo(()=>{
    const remapped=shown.map(r=>r.slice())
    if(Object.keys(fit.swap).length)rows.forEach((row,i)=>row.forEach((key,j)=>{
      const dest=coords.get(fit.swap[key.code])
      if(dest)remapped[dest[0]][dest[1]]=shown[i][j]
    }))
    return remapped.map((r,i)=>[i===0?[+fit.full,fit.sx,fit.sy]:i===1?[100+fit.dx,100+fit.dy,spot==="__frame__"?3:spot==="__rect__"?2:spot?1:0]:i===2?[+fit.rectangle,100+fit.padX,100+fit.padY]:i===3?mouseColor:[0,0,0],...r])
  },[shown,coords,rows,fit,spot,mouseColor])
  const signal=generated?"Effet local":mode==="audio"?(demo?"Démonstration silencieuse":audioReady?"Audio connecté":"Sans audio"):active&&screenKeyColors.length?"Image reçue":"Sans image"

  const settingsSnapshot=useMemo(()=>({perf,mode,brightness,speed,smoothing,style,width,reverse,duration,keyPalette,audioPalette,opts,burst,power,burstColor,boost,harmony,pulseSpeed,pulseWidth,tones,routes}),[perf,mode,brightness,speed,smoothing,style,width,reverse,duration,keyPalette,audioPalette,opts,burst,power,burstColor,boost,harmony,pulseSpeed,pulseWidth,tones,routes])
  function applyProfile(input:Settings){
    const valid=normalize(input);if(!valid){setNotice('Profil invalide.');return}
    const p=valid.settings as any
    const num=(v:unknown,d:number,lo=0,hi=100)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):d
    const color=(x:unknown,d:string)=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x)?x:d
    const palette=(x:any,three:boolean)=>({...initial,a:color(x?.a,initial.a),b:color(x?.b,initial.b),c:color(x?.c,initial.c),hue:num(x?.hue,0,-180,180),three:typeof x?.three==='boolean'?x.three:three})
    if(p.tones&&typeof p.tones==='object'){const base=defaultTones();for(const k of Object.keys(base) as Mode[]){const t=p.tones[k];if(t)base[k]={minimum:num(t.minimum,15),background:['fixed','same','complement'].includes(t.background)?t.background:'fixed',color:color(t.color,defaultTone.color),saturation:num(t.saturation,135,0,200),contrast:num(t.contrast,20)}}setTones(base)}
    harmonize(p.harmony==='Fixe'?'Fixe':'Complémentaire');setPulseSpeed(num(p.pulseSpeed,70));setPulseWidth(num(p.pulseWidth,35));setBurst(['Arrêt','Anneau','Étoile','Horizontale','Feu d’artifice'].includes(p.burst)?p.burst:'Arrêt');setPower(num(p.power,100));setBoost(num(p.boost,100,100,200));setBurstColor(color(p.burstColor,'#ffffff'))
    if(p.perf)setPerf(performanceMode(p.perf));setMode(p.mode);setBrightness(num(p.brightness,100));setSpeed(num(p.speed,62));setSmoothing(num(p.smoothing,0));setKey(palette(p.keyPalette??{a:p.selectedColor,b:p.second},false));setAudioPalette(palette(p.audioPalette,true))
    const o={...defaults};for(const k of Object.keys(defaults) as (keyof typeof defaults)[]){const d=defaults[k],v=p.opts?.[k];if(typeof d==='number'&&typeof v==='number'&&Number.isFinite(v))(o as any)[k]=Math.max(k==='focus'?-1:0,Math.min(1200,v));else if(typeof d==='boolean'&&typeof v==='boolean')(o as any)[k]=v;else if(typeof d==='string'&&typeof v==='string'&&v.length<80)(o as any)[k]=v}
    if(Array.isArray(p.opts?.frequencyColors))o.frequencyColors=defaultFrequencyColors.map((c,i)=>color(p.opts.frequencyColors[i],c));o.focus=Math.max(-1,Math.min(5,Math.round(o.focus)));options(o)
    if(Object.hasOwn(styles,p.style)){choose(p.style);setWidth(num(p.width,42));flip(!!p.reverse);setDuration(num(p.duration,1100,150,3000))}
    if(p.routes&&typeof p.routes==='object')setRoutes({keyboard:typeof p.routes.keyboard==='string'?p.routes.keyboard:'primary',mouse:typeof p.routes.mouse==='string'?p.routes.mouse:'primary',devices:p.routes.devices&&typeof p.routes.devices==='object'?Object.fromEntries(Object.entries(p.routes.devices).filter(([k,v])=>typeof v==='string')) as Record<string,string>:{} })
    setNotice('Profil chargé.')
  }
  useEffect(()=>{
    // Persist stable IDs for legacy profiles before allowing them as startup choices.
    if(named.length)writeProfiles(localStorage,named)
    const pinned=named.find(p=>p.id===plan.fallback)
    if(pinned){applyProfile(pinned.settings);chooseProfile(pinned.id);noteBoot('Profil de démarrage chargé · '+pinned.name)}
    else for(const key of ['lc70-session','lumacircuit-profile']){
      try{const p=normalize(JSON.parse(localStorage.getItem(key)||'null'))
        if(p){applyProfile(p.settings);noteBoot('Dernière session restaurée.');break}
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
    if(profile){applyProfile(profile.settings);chooseProfile(profile.id);noteBoot('Profil associé au matériel chargé · '+profile.name)}
  }
  const detected=useCallback((key:string,automatic:boolean)=>setupRef.current(key,automatic),[])
  const deviceLabel=hardwarePreview.items.filter(d=>d.count>0).map(d=>d.name).join(' + ')
  const [guide,showGuide]=useState(()=>!localStorage.getItem('lc93-guide')&&!localStorage.getItem('lc70-session')&&!localStorage.getItem('lc80-backend'))
  function closeGuide(){showGuide(false);localStorage.setItem('lc93-guide','done')}
  const [hardware,showHardware]=useState(false)
  const [simple,setSimple]=useState(()=>localStorage.getItem('lc941-view')==='simple')
  function view(on:boolean){
    pick('');setSimple(on);showHardware(false)
    localStorage.setItem('lc941-view',on?'simple':'studio')
    window.scrollTo(0,0)
  }
  function studio(id:string){if(simple){pick('');setSimple(false)}go(id,true)}
  const saveProfile=()=>{showHardware(false);if(simple){pick('');setSimple(false)}const p=makeProfile('Profil '+(named.length+1),settingsSnapshot);setNamedProfiles([...named,p]);chooseProfile(p.id);setNotice('Profil enregistré. Renomme-le dans Profils.');const el=document.getElementById('profiles') as HTMLDetailsElement|null;if(el){el.open=true;requestAnimationFrame(()=>el.scrollIntoView({block:'center'}))}}

  function go(id:string,expand=false){
    showHardware(false)
    const target=document.getElementById(id)
    if(expand && target instanceof HTMLDetailsElement)target.open=true
    requestAnimationFrame(()=>target?.scrollIntoView({block:'start'}))
  }
  function selectMode(next:Mode){pick('');setMode(next);go('effects')}
  const inspector=useMemo(()=>(<section className="panel controls-panel" id="effect-settings">
<div className="inspector-heading"><SlidersHorizontal size={19}/><h3>Réglages de l’effet</h3></div>
<ProfilePanel startup={startup} startupNote={startupNote} changeStartup={changeStartup} plan={plan} savePlan={persistPlan} configuration={configuration} devices={deviceLabel} bootNote={bootNote} current={profileId} chooseId={chooseProfile} items={named} change={setNamedProfiles} settings={settingsSnapshot} apply={p=>{bootHandled.current=true;applyProfile(p)}}/>
<details className="profile-manager" id="routing" open={mode==='screen'?true:undefined}><summary>Écrans et attribution RGB</summary><p>Capture plusieurs écrans puis attribue leur couleur. Le suivi du curseur utilise l’écran sur lequel se trouve la souris.</p><div className="profile-fields">
{(['keyboard','mouse'] as const).map(k=><label key={k}>{k==='keyboard'?'Clavier':'Souris (SignalRGB Split)'}<select aria-label={k==='keyboard'?'Écran du clavier':'Écran de la souris'} value={routes[k]} onChange={e=>setRoutes({...routes,[k]:e.target.value})}>{routeChoices(screens).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}{!routeChoices(screens).some(v=>v.id===routes[k])&&<option value={routes[k]}>Écran enregistré (absent)</option>}</select></label>)}</div><small>La souris SignalRGB indépendante utilise le nouvel effet 0.7 Split. Avec l’effet 0.6.4, elle garde le canevas commun.</small></details>
{generated&&<div className="picks">{(Object.keys(styles) as Style[]).map(k=><button key={k} aria-pressed={style===k} onClick={()=>choose(k)}>{styles[k]}</button>)}</div>}
{generated&&style!=="rainbow"&&<Colors p={keyPalette} change={setKey} audio={false} single={style==="solid"||style==="pulse"&&mode==="wave"}/>}
{mode==="audio"&&<AudioControls opts={opts} options={options} audioPalette={audioPalette} setAudioPalette={setAudioPalette}/>}
{[
 {name:"Luminosité",v:brightness,set:setBrightness},
 ...(!generated?[{name:"Lissage",v:smoothing,set:setSmoothing}]:[]),
 ...(generated&&style!=="solid"&&!(mode==="reactive"&&style==="fade")?[{name:"Vitesse",v:speed,set:setSpeed}]:[]),
 ...(generated&&style!=="solid"&&!(mode==="wave"&&["fade","pulse"].includes(style))?[{name:"Diffusion",v:width,set:setWidth}]:[])
].map(({name,v,set})=><label key={name}>{name} · {v}%<input type="range" min="0" max="100" value={v} onChange={e=>set(+e.target.value)}/></label>)}
<label>Gain des couleurs · {boost}%<input type="range" min="100" max="200" value={boost} onChange={e=>setBoost(+e.target.value)}/></label>
<details className="pulsar advanced-group" open>
<summary>Contraste et éclairage minimum</summary>
<small>Réglages propres à chaque effet. Le fond reste visible même dans les zones sombres ou sans signal.</small>
<label>Éclairage minimum · {tone.minimum}%<input type="range" min="0" max="100" value={tone.minimum} onChange={e=>adjustTone({minimum:+e.target.value})}/></label>
<label>Couleur du fond<select aria-label="Couleur du fond" value={tone.background} onChange={e=>adjustTone({background:e.target.value as Tone['background']})}><option value="fixed">Fixe</option><option value="complement">Complémentaire à l’effet</option><option value="same">Même teinte que l’effet</option></select></label>
{tone.background==="fixed"&&<label>Couleur fixe du fond<input type="color" value={tone.color} onChange={e=>adjustTone({color:e.target.value})}/></label>}
<label>Saturation · {tone.saturation}%<input type="range" min="0" max="200" value={tone.saturation} onChange={e=>adjustTone({saturation:+e.target.value})}/></label>
<label>Contraste · {tone.contrast}%<input type="range" min="0" max="100" value={tone.contrast} onChange={e=>adjustTone({contrast:+e.target.value})}/></label>
<small>0 % de luminosité générale éteint toutes les LED.</small>
</details>
<details className="pulsar advanced-group" open>
<summary>Pulsar · réaction aux frappes</summary>
<div className="picks">{["Arrêt","Anneau","Étoile","Horizontale","Feu d’artifice"].map(b=><button key={b} aria-pressed={burst===b} onClick={()=>setBurst(b)}>{b}</button>)}</div>
{overlay&&<>
<select aria-label="Couleur du Pulsar" value={harmony} onChange={e=>harmonize(e.target.value)}><option>Complémentaire</option><option>Fixe</option></select>
<label>Vitesse du Pulsar · {pulseSpeed}%<input type="range" value={pulseSpeed} onChange={e=>setPulseSpeed(+e.target.value)}/></label>
<label>Largeur du Pulsar · {pulseWidth}%<input type="range" value={pulseWidth} onChange={e=>setPulseWidth(+e.target.value)}/></label>
{harmony==="Fixe"&&<label>Couleur du Pulsar<input type="color" value={burstColor} onChange={e=>setBurstColor(e.target.value)}/></label>}
<label>Intensité · {power}%<input type="range" min="0" max="100" value={power} onChange={e=>setPower(+e.target.value)}/></label>
<small>Dans la fenêtre, l’effet part de la touche utilisée.</small>
</>}
{window.lumaCircuit?.enablePulse&&<div className="outside94">
<label><input type="checkbox" checked={outside} onChange={e=>{const on=e.target.checked;setOutside(on);localStorage.setItem('lc94-pulse',on?'on':'off')}}/> Réagir en arrière-plan</label>
{!outside&&<small>Option désactivée · les frappes réagissent seulement dans LumaCircuit.</small>}
{outside&&<>
{originPicker}
<small role="status">{!pulseWanted?'En pause · active Pulsar ou Clavier réactif et quitte le calibrage.':pulseStatus.startsWith('error')?'Erreur '+reason+' · '+(pulseProblem[reason]||'Module arrêté par Windows.'):received?'Impulsion externe reçue':pulseStatus==='running'?'Module prêt · tape dans une autre application pour vérifier.':pulseStatus==='ready'?'Prêt · clique dans une autre application et tape quelques lettres.':'Démarrage du module…'}</small>
{pulseWanted&&<button className="secondary-btn" onClick={()=>retryPulse(n=>n+1)}>Relancer le module</button>}
</>}
</div>}
</details>
{(mode==="reactive"||overlay)&&<label>Durée · {duration} ms<input type="range" min="150" max="3000" step="50" value={duration} onChange={e=>setDuration(+e.target.value)}/></label>}
{generated&&(["horizontal","vertical","diagonal","rain"].includes(style)||mode==="wave"&&["ripple","rainbow","aurora","comets","tide","fireworks"].includes(style))&&<label className="choice"><input type="checkbox" checked={reverse} onChange={e=>flip(e.target.checked)}/> Inverser le sens</label>}
            <button className="text-button" onClick={()=>{adjustTone(defaultTone);if(mode==="audio"){setAudioPalette({...initial,three:true});options(defaults)}else if(generated){setKey(initial);setWidth(42);setSpeed(62);flip(false);setDuration(1100);choose("ripple")}setBrightness(100);setSmoothing(0);setBoost(100);setBurst("Arrêt");harmonize("Complémentaire");setPulseSpeed(70);setPulseWidth(35);setBurstColor("#ffffff");setPower(100)}}>Réinitialiser les réglages</button>
            <button className="secondary-btn full-btn" onClick={saveProfile}><Save size={15}/> Enregistrer le profil</button>
          </section>),[settingsSnapshot,named,screens,outside,origin,pulseStatus,pulseWanted,received,plan,profileId,configuration,deviceLabel,bootNote,startup,startupNote])
  return (
    <div className={"app-shell "+(!profile.glow?"potato-mode ":"")+(comfort?"comfort-mode":"")} tabIndex={0}>
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-mark" src="./lumacircuit.png" alt=""/>
          <div><strong>LumaCircuit</strong><span>0.9.7 · Studio RGB</span></div>
        </div>
        <nav aria-label="Navigation principale">
          {simple?<button className={'nav-item '+(!hardware?'selected':'')} onClick={()=>view(true)}><Sparkles size={19}/> Mon éclairage</button>:<>
          <div className="side-label">Studio</div>
          <button className="nav-item" onClick={()=>{showHardware(false);window.scrollTo(0,0)}}><Activity size={19}/> Vue d’ensemble</button>
          <button className="nav-item" onClick={()=>go('capture')}><Monitor size={19}/> Capture et écrans</button>
          <div className="side-label nav-group">Effets</div>
          {modes.map(m=><button key={m.id} className={'nav-item '+(!hardware&&mode===m.id?'selected':'')} aria-pressed={mode===m.id} onClick={()=>selectMode(m.id)}><m.icon size={19}/>{m.name}</button>)}
          </>}<div className="side-label nav-group">Configuration</div>
          <button className="nav-item" onClick={()=>studio('profiles')}><Save size={19}/> Profils</button>
          <button className={'nav-item '+(hardware?'selected':'')} aria-current={hardware?'page':undefined} onClick={()=>{showHardware(true);window.scrollTo(0,0)}}><Cpu size={19}/> Périphériques</button>
          <Updates/>
          <button className="nav-item" onClick={()=>studio('telemetry')}><Activity size={19}/> Diagnostic</button>
        </nav>
        <div className="side-status"><span className={active?'status-light on':'status-light'}/><div><b>{active?'Capture active':'Capture inactive'}</b><small>{screens.length} écran{screens.length!==1?'s':''} · {signal}</small></div></div>
        <div className="sidebar-bottom">
          <details className="app-preferences"><summary><Settings2 size={17}/> Préférences</summary><label className="startup-option"><input type="checkbox" checked={comfort} onChange={e=>setComfort(e.target.checked)}/> Confort visuel</label><small>Textes plus grands, bords renforcés et contraste élevé.</small><label className="startup-option"><input type="checkbox" checked={startup} onChange={e=>void changeStartup(e.target.checked)}/> Démarrer avec Windows</label><small>{startupNote}</small><label className="startup-option"><input type="checkbox" checked={resumeCapture} onChange={e=>{attemptedResume.current=true;setResumeCapture(e.target.checked);if(e.target.checked&&screensRef.current.length)updateScreens(screensRef.current)}}/> Reprendre les captures écran et audio au démarrage</label><small>Sur autorisation. Windows peut exiger une nouvelle validation.</small></details><button className="nav-item" onClick={()=>window.lumaCircuit?.hide?.()}><Eye size={17}/> Masquer dans la zone de notification</button><button className="nav-item" onClick={()=>window.lumaCircuit?.quit?.()}><Power size={17}/> Quitter LumaCircuit</button>
        </div>
      </aside>

      <main className={"main-content"+(hardware?" hardware-page":simple?" simple-page":"")}>
        <header className="topbar">
          <div><h1>{hardware?'Périphériques':simple?'Mon éclairage':'Studio lumière'}</h1><p className="top-subtitle">{modes.find(m=>m.id===mode)?.name} · {signal}</p></div>
          <div className="header-settings">
            <div className="view941" role="group" aria-label="Interface">
              <button aria-pressed={simple} onClick={()=>view(true)}>Simple</button>
              <button aria-pressed={!simple} onClick={()=>view(false)}>Studio</button>
            </div>
            <label className="perf-choice">Performance<select aria-label="Profil de performance" value={perf} onChange={e=>setPerf(performanceMode(e.target.value))}>{Object.entries(profiles).map(([id,v])=><option key={id} value={id}>{v.label} · {v.hz} Hz</option>)}</select></label><button className="secondary-btn" onClick={saveProfile}><Save size={16}/> Enregistrer le profil</button></div>
        </header>

        {!hardware&&guide&&<Welcome startup={startup} changeStartup={changeStartup} startupNote={startupNote} resume={resumeOutputs} setResume={setResumeOutputs} automatic={!plan.fallback} close={closeGuide} start={()=>{closeGuide();showHardware(true);window.scrollTo(0,0)}}/>}
        {simple&&!hardware&&<section className="easy">
          <h2>Choisir un effet</h2>
          <div className="scenes">{scenes.map(scene=><button key={scene.id} aria-pressed={mode===scene.id} onClick={()=>{pick('');setMode(scene.id)}}>
            {scene.art}<strong>{scene.name}</strong>{mode===scene.id&&<span><Check size={16}/> Actif</span>}
          </button>)}</div>
          {(!generated||active||captureStarting)&&<div className="easy-source">
            <span role="status">{captureError&&!active?captureError.help:mode==='audio'&&demo?'Démo sans son sur les sorties activées':active?(mode==='audio'&&!audioReady?'Audio indisponible · vérifie la source':screenName||'Capture active'):mode==='audio'?'Capture le son du PC ou essaie la démo.':'Choisis un écran pour reprendre ses couleurs.'}</span>
            {mode==='audio'&&<button className="secondary-btn" onClick={()=>setDemo(!demo)}>{demo?'Arrêter la démo':'Démo silencieuse'}</button>}
            <button className="primary-btn" onClick={active||captureStarting?stopCapture:openCapturePicker}>{active?'Arrêter la capture':captureStarting?'Annuler':'Démarrer la capture'}</button>
          </div>}
          <div className="easy-body">
            <div className="easy-left">
              <section className="panel">
                <div className="easy-line"><h3>Aperçu en direct</h3><span>{generated?styles[style]:demo&&mode==='audio'?'Démo':active?'Capture active':'Sans capture'}</span></div>
                <div className="keyboard-preview-wrap">
                  {visibleUI&&<Board fit={fit} set={setFit} spot="" pick={pick} grid={shown} trigger={trigger} signalActive={hardwarePreview.signal}/>}
                </div>
                <div className="easy-line"><small>{overlay||mode==='reactive'?'Tape ou clique sur une touche pour tester.':'Active Pulsar pour réagir à la frappe.'}</small><span>{lastKey||''}</span></div>
              </section>
              <section className="panel easy-line"><div><h3>Mes appareils</h3><p>{hardwarePreview.items.map(i=>i.name).join(' · ')||(hardwarePreview.signal?'SignalRGB actif':'Détecte et active tes périphériques.')}</p></div>
                <button className="secondary-btn" onClick={()=>{showHardware(true);window.scrollTo(0,0)}}>Gérer</button>
              </section>
            </div>
            <section className="panel quick941">
              <h3>Réglages rapides</h3>
              {mode==='audio'&&<label>Visualiseur<select value={opts.view} onChange={e=>options({...opts,view:e.target.value})}>{views.map(v=><option key={v}>{v}</option>)}</select></label>}
              {generated&&<label>Animation<select value={style} onChange={e=>choose(e.target.value as Style)}>{Object.entries(styles).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>}
              {generated&&style!=='rainbow'&&<div className="quick-colors">{[
                ['Lagon','#32ffcf','#2289ff','#975cff'],['Aurore','#ff6754','#ff42bd','#7448ff'],['Soleil','#ffbd32','#fe5224','#ee176e']
              ].map(([name,a,b,c])=><button key={name} title={name} aria-label={name} aria-pressed={keyPalette.a===a&&keyPalette.b===b&&keyPalette.c===c} style={{background:'linear-gradient(110deg,'+a+','+b+','+c+')'}} onClick={()=>setKey({...keyPalette,a,b,c,hue:0,three:true})}/>)}</div>}
              {[
                {name:'Luminosité',v:brightness,set:setBrightness},
                ...(!generated?[{name:'Lissage',v:smoothing,set:setSmoothing}]:style!=='solid'&&!(mode==='reactive'&&style==='fade')?[{name:'Vitesse',v:speed,set:setSpeed}]:[])
              ].map(({name,v,set})=><label key={name}><span className="easy-line">{name}<span>{v} %</span></span><input type="range" value={v} onChange={e=>set(+e.target.value)}/></label>)}
              <label>Pulsar<select value={burst} onChange={e=>setBurst(e.target.value)}>{['Arrêt','Anneau','Étoile','Horizontale','Feu d’artifice'].map(b=><option key={b}>{b}</option>)}</select></label>
              {window.lumaCircuit?.enablePulse&&<div>
                <label className="easy-check"><input type="checkbox" checked={outside} onChange={e=>{const on=e.target.checked;setOutside(on);localStorage.setItem('lc94-pulse',on?'on':'off')}}/> Réagir en arrière-plan</label>
                <small role="status">{!outside?'Réaction limitée à cette fenêtre.':!pulseWanted?'Disponible avec Pulsar ou Clavier réactif.':pulseStatus.startsWith('error')?'Module arrêté · ouvre Studio pour le relancer.':received?'Impulsion externe reçue':origin==='key'?'Effet localisé sur les touches.':'Impulsion sans position.'}</small>
                {outside&&originPicker}
              </div>}
              <button className="text-button" onClick={()=>studio('effect-settings')}>Tous les réglages dans Studio →</button>
            </section>
          </div>
        </section>}
        <section className="hero-card" id="capture">
          <div className="hero-copy">
            <h2>Capture d’écran et audio</h2>
            <p role="status">{notice}</p>
            <details className="quick-start"><summary>Premiers pas</summary><button className="secondary-btn" onClick={()=>{showGuide(true);window.scrollTo(0,0)}}>Revoir le guide</button><ol><li>Choisis un effet ou essaie la démo audio sans son.</li><li>Pour l’audio ou l’écran, démarre la capture et sélectionne un écran.</li><li>Dans Sortie physique, sélectionne SignalRGB ou OpenRGB selon tes appareils.</li></ol><button className="secondary-btn" onClick={()=>{pick('');setMode('audio');setDemo(true)}}>Essayer la démo audio</button></details>
            <div className="hero-buttons">
              <button className="primary-btn" onClick={openCapturePicker} disabled={captureStarting || active}>
                <Play size={16}/> {captureStarting ? "Connexion…" : active ? "Capture active" : "Démarrer la capture"}
              </button>
              <button className="secondary-btn" onClick={openCapturePicker} disabled={!active||captureStarting}>Ajouter un écran</button>
              <button className="secondary-btn" onClick={stopCapture} disabled={!active && !captureStarting && !capturePickerOpen}>
                <Square size={15}/> Arrêter la capture
              </button>
              {capturePickerOpen && <button className="secondary-btn" onClick={() => { setCapturePickerOpen(false); setCaptureStarting(false); setNotice("Sélection annulée."); }}>Annuler la sélection</button>}
            </div>
          </div>
          <div className="hero-visual multi-capture">
            <div className={'screen-cards '+(screens.length>1?'multiple':'')} data-active={active}>
              <div className="screen-tile"><video ref={videoRef} className="capture-video" muted playsInline/><div className="screen-caption"><strong>{screens[0]?.name||'Écran principal'}</strong></div></div>
              {screens.slice(1).map(s=><div className="screen-tile" key={s.id}><video className="extra-preview" muted playsInline ref={el=>{const entry=extraVideos.current.get(s.id);if(el&&entry&&entry.video!==el){el.srcObject=entry.stream;entry.video.srcObject=null;entry.video=el;el.play().catch(()=>{})}}}/><div className="screen-caption"><strong>{s.name}</strong><button className="text-button" onClick={()=>removeScreen(s.id)}>Retirer</button></div></div>)}
            </div>
            {!active&&<div className="capture-placeholder"><Monitor/><strong>Aucune capture</strong><small>Requise uniquement pour les modes écran et audio.</small></div>}
          </div>
        </section>

        <div className="section-heading" id="effects"><div><h3>Choisir un effet</h3></div><button className="text-button" onClick={()=>{const e=document.getElementById("profiles") as HTMLDetailsElement;if(e){e.open=true;e.scrollIntoView({block:"center"})}}}>Gérer les profils <ChevronDown size={15}/></button></div>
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
            <div className="panel-header"><div><h3>Aperçu en direct</h3><p>{mode==="reactive"?"Tape ou clique sur les touches pour lancer une réaction.":modes.find(m=>m.id===mode)?.detail}</p></div><span className="tiny-pill">{signal}</span></div>
            <div>
              <div className="keyboard-preview-wrap">
                {visibleUI&&!simple&&<Board fit={fit} set={setFit} spot={spot} pick={pick} grid={shown} trigger={trigger} signalActive={hardwarePreview.signal}/>}
              </div>
            </div>
            <div className="keyboard-foot"><span><i className="legend-dot cyan-dot"/> {active && mode === "screen" ? "Couleurs issues de la capture réelle" : `Effet : ${modes.find(m=>m.id===mode)?.name}`}</span><span>Dernière touche : <b>{lastKey || "—"}</b></span></div>
            {mode==='audio'&&<div className="audio-monitor"><div className="audio-monitor-head"><div><h3>Analyse des fréquences</h3><small>{demo?'Données simulées sans son':audioReady?'Audio système en direct':'Démarre la capture ou la démo'}</small></div><button className="secondary-btn" aria-pressed={demo} onClick={()=>setDemo(v=>!v)}>{demo?'Arrêter la démo':'Démo silencieuse'}</button></div>
              <div className="frequency-meters">{ranges.map((z,i)=><div key={z.name}><strong>{z.name}</strong><div className="freq-track"><i style={{width:Math.round((shownAudio.zones?.[i]??0)*100)+'%',background:opts.frequencyColors?.[i]??defaultFrequencyColors[i]}}/></div><small>{z.lo}–{z.hi} Hz</small></div>)}</div>
              {demo&&<small>La démo anime aussi les sorties RGB déjà activées. Aucun son n’est généré.</small>}
            </div>}
            <button className="secondary-btn open-devices" onClick={()=>{showHardware(true);window.scrollTo(0,0)}}><Cpu size={17}/> Gérer les périphériques</button>
            {visibleUI&&!simple&&!hardware&&<DevicePreview state={hardwarePreview} grid={shown} mouseColor={mouseColor}/>}
          </section>

          {inspector}
        </div>

        <div className="content-grid lower-grid">
          <section className="panel telemetry-panel" id="telemetry">
            <div className="panel-header"><div><h3>Diagnostic de la capture</h3><p>Valeurs calculées depuis la capture active</p></div><Activity size={18}/></div>
            <div className="telemetry-grid">
              <div className="metric"><span>BASSES</span><strong>{Math.round(shownAudio.bass*100)}<small>%</small></strong><div className="meter"><i style={{width:`${shownAudio.bass*100}%`}}/></div></div>
              <div className="metric"><span>MÉDIUMS</span><strong>{Math.round(shownAudio.mids*100)}<small>%</small></strong><div className="meter"><i style={{width:`${shownAudio.mids*100}%`}}/></div></div>
              <div className="metric"><span>AIGUS</span><strong>{Math.round(shownAudio.treble*100)}<small>%</small></strong><div className="meter"><i style={{width:`${shownAudio.treble*100}%`}}/></div></div>
              <div className="metric"><span>COULEUR ÉCRAN</span><strong className="rgb-value">{Math.round(screenColor.r)},{Math.round(screenColor.g)},{Math.round(screenColor.b)}</strong><div className="swatch" style={{background:rgbToCss(screenColor)}}/></div>
            </div>
            <PerfMonitor preset={profile.label}/>
            <div className="telemetry-footer"><span className={active?"green-text":""}><span className="tiny-dot"/> {status}</span><span>{active ? screenName : "Aucune capture"} · {audioReady ? "Audio système connecté" : "Audio non connecté"}</span></div>
            {captureError && <div className="capture-error" role="alert"><strong>{captureError.title}</strong><p>{captureError.help}</p><details><summary>Voir les détails techniques</summary><code>{captureError.technical}</code></details></div>}
          </section>
          <Bridge resume={resumeOutputs} setResume={setResumeOutputs} onSetup={detected} previewVisible={visibleUI} visible={hardware} performance={profile} onPreview={setHardwarePreview} routes={routes} setRoutes={setRoutes} screens={screens} routedOutputs={routedOutputs} grid={grid} signalGrid={signalGrid} keys={keyLabels}/>
        </div>
        <footer className="footer"><span>LumaCircuit 0.9.7</span><span>Traitement local · Windows</span></footer>
      </main>

      {capturePickerOpen && (
        <div className="capture-backdrop" role="presentation" onClick={() => setCapturePickerOpen(false)}>
          <section className="capture-dialog" ref={pickerDialog} role="dialog" aria-modal="true" aria-label="Choisir une source de capture" onClick={e => e.stopPropagation()}>
            <div className="capture-dialog-head"><div><h3>Choisir une source</h3><p>Sélectionne l'écran ou la fenêtre à analyser.</p></div><button autoFocus className="icon-btn" onClick={() => setCapturePickerOpen(false)} aria-label="Fermer"><X size={18}/></button></div>
            <div className="capture-source-grid">
              {captureSources.map(source => (
                <button className="capture-source" key={source.id} disabled={screens.some(s=>s.id===source.id)} onClick={() => active?addScreen(source.id):captureScreen(source.id)}>
                  <img src={source.thumbnail} alt=""/><strong>{source.name}</strong><small>{screens.some(s=>s.id===source.id)?"Déjà capturé":active?"Ajouter cette source":"Capturer cette source"}</small>
                </button>
              ))}
            </div>
            <p className="capture-privacy">La capture reste sur ton PC. L'audio système est demandé séparément par Windows et n'est analysé que localement.</p>
          </section>
        </div>
      )}

    </div>
  );
}

export default App;
