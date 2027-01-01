export {};

type HardwareEngineStatus={installed:boolean;available:boolean;running:boolean;busy:boolean;phase:string;message:string;progress:{received:number;total:number}|null;conflicts:string[];advisories?:string[];version:string;port:number;source:string|null;verified?:boolean;expectedSha256?:string;sha256:string|null;releasePage:string};

type CaptureSourceInfo = { id: string; name: string; thumbnail: string; displayId?:string;kind?:string };

declare global {
  type EngineStatus=HardwareEngineStatus;
  interface Window {
    lumaCircuit?: {
      playback?(wanted:boolean):Promise<void>;
      onBands?(fn:(v:string|number[])=>void):()=>void;
      setLanguage?(lang:'en'|'fr'):Promise<void>;
      appName: string;
      appVersion: string;
      platform: string;
      onWindowActive?(fn:(visible:boolean)=>void):()=>void;
      enablePulse?(active:boolean|'led-mask'):Promise<void>;
      onPulse?(fn:(mask?:number[])=>void):()=>void;
      onPulseStatus?(fn:(state:string)=>void):()=>void;
      checkUpdates?():Promise<{status:'current'|'available'|'unpublished',version?:string,size?:number}>;
      downloadUpdate?(version:string):Promise<void>;
      showUpdate?():Promise<void>;
      onUpdateProgress?(fn:(pct:number)=>void):()=>void;
      getMetrics?():Promise<{cpu:number;workingMiB:number;privateMiB:number|null;processes:number}>;
      getStartup?():Promise<boolean>;
      setStartup?(value:boolean):Promise<boolean>;
      hide?():Promise<void>;
      quit?():Promise<void>;
      cursorDisplay?():Promise<string>;
      usbDetails?(id:string):Promise<import("./UsbIdentify").UsbProperties[]>;
      usbIdentity?():Promise<import("./UsbIdentify").UsbCandidate[]>;
      inventory():Promise<import("./PassiveDevices").UsbDevice[]>;
      engineStatus?():Promise<HardwareEngineStatus>;
      engineDiagnose?():Promise<HardwareEngineStatus>;
      engineInstall?(source:"download"|"import",repair?:boolean):Promise<HardwareEngineStatus>;
      engineCancel?():Promise<HardwareEngineStatus>;
      engineStop?():Promise<HardwareEngineStatus>;
      engineOpenRelease?():Promise<void>;
      scan(port:number,backend?:"external"|"managed",refresh?:boolean):Promise<import("./Align").Device[]>;
      once(i:number,grid:number[][][],cfg:unknown):Promise<string>;
      getRgbStats?():Promise<Record<number,number>>;
      releaseRgb?(ids:number[]):Promise<void>;
      sendFrameTracked?(ids:number[],grid:number[][][],settings:unknown,probe:unknown,preview?:boolean):Promise<{settled:boolean;frames?:Record<number,{red:number,green:number,blue:number}[]>}>;
      sendFrame(ids:number[]|"signal",grid:number[][][],settings:unknown,probe:unknown,preview?:boolean):Promise<void|Record<number,{red:number,green:number,blue:number}[]>>;
      installEffect(legacy?:boolean|string):Promise<void>;
      disconnect():Promise<void>;
      onLost(fn:()=>void):()=>void;
      getCaptureSources: () => Promise<CaptureSourceInfo[]>;
      selectCaptureSource: (sourceId: string) => boolean;
    };
  }
}
