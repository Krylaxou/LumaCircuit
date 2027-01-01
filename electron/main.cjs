const { app, BrowserWindow, shell, desktopCapturer, session, ipcMain, Tray, Menu, nativeImage, screen, dialog } = require("electron");
const path = require("node:path");

// Preserve the validated calibration and preferences across portable upgrades.
// Only copy a prior profile when the stable location has no data.
if(process.platform==="win32"){
  try{const dir=require("./profile-data.cjs").migrateProfile(app.getPath("appData"),app.getPath("userData"));app.setPath("userData",dir)}
  catch(e){console.warn("[LumaCircuit] migration de profil indisponible",e.message)}
}
const enableOnInstall=process.platform==='win32'&&process.argv.includes('--install')&&require('./login-policy.cjs').installStartup(app.getPath('userData'))
const {ManagedEngine}=require("./managed-engine.cjs");
const managedEngine=new ManagedEngine({base:path.join(app.getPath("userData"),"hardware"),platform:process.platform});
let selectedCaptureSourceId = null;
let tray=null,mainWindow=null,quitting=false;
const valid=e=>mainWindow&&!mainWindow.isDestroyed()&&e.sender===mainWindow.webContents&&e.senderFrame===mainWindow.webContents.mainFrame
const loginOptions=()=>({path:process.execPath,args:["--background"],name:"LumaCircuit"})
const startupState=()=>{
 if(process.platform!=="win32"||!app.isPackaged)return false
 const state=app.getLoginItemSettings(loginOptions())
 const item=state.launchItems?.find(i=>i.name==="LumaCircuit"&&i.path?.toLowerCase()===process.execPath.toLowerCase()&&i.args?.includes('--background'))
 return item?item.enabled===true:state.openAtLogin
}
function setStartup(value){if(process.platform!=="win32"||!app.isPackaged)return false;app.setLoginItemSettings({...loginOptions(),openAtLogin:value});return startupState()}
require('./playback.cjs').attachPlayback({app,ipcMain,valid})
require('./updates.cjs').attach({app,ipcMain,shell,valid})
let trayLanguage='en'
function refreshTray(){
 const fr=trayLanguage==='fr'
 tray?.setContextMenu(Menu.buildFromTemplate([{label:fr?'Ouvrir LumaCircuit':'Open LumaCircuit',click:showWindow},{label:fr?'Masquer':'Hide',click:()=>mainWindow?.hide()},{type:'separator'},{label:fr?'Quitter LumaCircuit':'Quit LumaCircuit',click:()=>app.quit()}]))
}
ipcMain.handle('app:language',(e,lang)=>{if(valid(e)&&['en','fr'].includes(lang)){trayLanguage=lang;refreshTray()}})
function showWindow(){if(mainWindow){mainWindow.show();if(mainWindow.isMinimized())mainWindow.restore();mainWindow.focus()}}
let metricsAt=0,metricsCache=null;
ipcMain.handle("app:metrics",e=>{
  if(!valid(e))throw Error("Unknown window");
  const now=Date.now();
  if(!metricsCache||now-metricsAt>=750){
    metricsCache=require("./performance.cjs").aggregateMetrics(app.getAppMetrics());
    metricsAt=now;
  }
  return metricsCache;
});
ipcMain.handle("app:startup",e=>{if(!valid(e))throw Error("Unknown window");return startupState()})
ipcMain.handle("app:set-startup",(e,value)=>{if(!valid(e)||typeof value!=="boolean")throw Error("Invalid request");return setStartup(value)})
ipcMain.handle("app:hide",e=>{if(valid(e))mainWindow.hide()})
ipcMain.handle("app:quit",e=>{if(valid(e))app.quit()})
ipcMain.handle("screen:cursor",e=>{if(!valid(e))throw Error("Unknown window");return String(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).id)})
ipcMain.handle("engine:status",e=>{if(!valid(e))throw Error("Unknown window");return managedEngine.status()})
ipcMain.handle("engine:diagnose",e=>{if(!valid(e))throw Error("Unknown window");return managedEngine.diagnose()})
ipcMain.handle("engine:install",async(e,source,repair=false)=>{
  if(!valid(e)||!["download","import"].includes(source)||typeof repair!=="boolean")throw Error("Invalid request");
  if(source==="download")return managedEngine.install(null,repair)
  const result=await dialog.showOpenDialog(mainWindow,{title:"Select the official OpenRGB Windows x64 portable ZIP",properties:["openFile"],filters:[{name:"ZIP Archive",extensions:["zip"]}]})
  if(result.canceled||!result.filePaths.length)return managedEngine.status()
  const approval=await dialog.showMessageBox(mainWindow,{type:"warning",title:"Import an external program",message:"Only imports the Windows x64 d的OpenRGB 1.0 portable ZIP downloaded from openrgb.org.",detail:"The ZIP must correspond exactly to the known SHA-256 footprint of Scoop and Chocolatey; this is not a signature of the publisher. No launch will take place during the import.",buttons:["Cancel","Import this ZIP"],defaultId:0,cancelId:0})
  if(approval.response!==1)return managedEngine.status()
  return managedEngine.install(result.filePaths[0],repair)
})
ipcMain.handle("engine:cancel",e=>{if(!valid(e))throw Error("Unknown window");return managedEngine.cancelInstall()})
ipcMain.handle("engine:stop",e=>{if(!valid(e))throw Error("Unknown window");return managedEngine.stop()})
ipcMain.handle("engine:open-release",e=>{if(!valid(e))throw Error("Unknown window");return shell.openExternal(require("./managed-engine.cjs").RELEASE_PAGE)})
app.on("before-quit",()=>{quitting=true;managedEngine.shutdown();tray?.destroy();tray=null})


ipcMain.handle("capture:list-sources", async (e) => {
  if(!valid(e))throw Error("Unknown window");
  const sources = await desktopCapturer.getSources({
    types: ["screen", "window"],
    thumbnailSize: { width: 360, height: 202 },
    fetchWindowIcons: true
  });
  return sources.map(source => ({
    id: source.id,
    name: source.name,
    thumbnail: source.thumbnail.toDataURL(),
    displayId: source.display_id||"", kind:source.id.startsWith("screen:")?"screen":"window"
  }));
});

ipcMain.on("capture:select-source", (event, sourceId) => {
  if (!valid(event)||typeof sourceId !== "string" || sourceId.length > 512) {
    event.returnValue = false;
    return;
  }
  selectedCaptureSourceId = sourceId;
  event.returnValue = true;
});

if(!app.requestSingleInstanceLock()){app.quit();return}
app.on("second-instance",showWindow)
app.whenReady().then(() => {
  // Electron's display-media request handler is the authorization gate here.
  // Do not install a second permission-check handler: on some Windows/Electron
  // builds it vetoes getDisplayMedia before this source-selection handler runs.
  session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    const sourceId = selectedCaptureSourceId;
    selectedCaptureSourceId = null;
    if (!sourceId) {
      console.warn("[LumaCircuit] capture request rejected: no source selected", {
        securityOrigin: request.securityOrigin,
        userGesture: request.userGesture
      });
      callback(null);
      return;
    }
    try {
      const sources = await desktopCapturer.getSources({
        types: ["screen", "window"],
        thumbnailSize: { width: 0, height: 0 }
      });
      const source = sources.find(item => item.id === sourceId);
      if (!source) {
        console.warn("[LumaCircuit] selected capture source no longer exists", { sourceId });
        callback(null);
        return;
      }
      const streams = { video: source };
      if (request.audioRequested && process.platform === "win32") {
        streams.audio = "loopback";
      }
      console.info("[LumaCircuit] granting display capture", {
        sourceName: source.name,
        audioRequested: Boolean(request.audioRequested),
        securityOrigin: request.securityOrigin
      });
      callback(streams);
    } catch (error) {
      console.error("[LumaCircuit] unable to resolve selected capture source", error);
      callback(null);
    }
  });

  if(process.platform==="win32"){app.setAppUserModelId("studio.lumacircuit.preview6");if(enableOnInstall)setStartup(true)}
  createWindow();
  try{
    tray=new Tray(nativeImage.createFromPath(path.join(__dirname,"tray.png")))
    tray.setToolTip("LumaCircuit · RGB lighting")
    refreshTray()
    tray.on("double-click",showWindow);tray.on("click",showWindow)
  }catch(e){console.warn("Tray unavailable",e);showWindow()}
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

function createWindow() {
  const win = new BrowserWindow({
    show: !process.argv.includes("--background"),
    icon:path.join(__dirname,"tray.png"),
    width: 1440,
    height: 920,
    minWidth: 940,
    minHeight: 640,
    backgroundColor: "#0d1018",
    title: "LumaCircuit",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false
    }
  });

  mainWindow=win;
  const visibility=()=>{if(!win.isDestroyed())win.webContents.send('ui:visible',win.isVisible()&&!win.isMinimized())}
  const refresh=e=>{if(valid(e))visibility()}
  ipcMain.on('ui:request',refresh)
  for(const event of ['hide','show','minimize','restore'])win.on(event,visibility)
  win.on('closed',()=>ipcMain.removeListener('ui:request',refresh))

  win.on("close",e=>{if(!quitting&&tray){e.preventDefault();win.hide()}})
  win.on("closed",()=>{mainWindow=null})
  require("./lighting.cjs").attach(win,ipcMain,managedEngine);
  if(process.platform==="win32")require("./pulse.cjs").attachPulse(win,ipcMain,valid,path.join(app.isPackaged?process.resourcesPath:path.join(__dirname,"../assets"),"LumaPulse.exe"))
  win.webContents.on("will-navigate",e=>e.preventDefault());
  if (!app.isPackaged) {
    win.loadURL("http://127.0.0.1:5173");
  } else {
    win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
