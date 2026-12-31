from pathlib import Path
import shutil,subprocess,os,json,re
version=json.loads(Path('package.json').read_text(encoding="utf-8"))['version']
assert re.fullmatch(r'[0-9]+[.][0-9]+[.][0-9]+',version)
output=Path('release-public')
root=output/'win-unpacked'
assert (root/f'LumaCircuit {version}.exe').is_file()
packages='openrgb-sdk bufferpack lucide-react react react-dom loose-envify js-tokens scheduler yauzl buffer-crc32 pend'.split()
(root/'ThirdParty.txt').write_text('\n\n'.join(n+'\n'+Path('node_modules',n,'LICENSE').read_text() for n in packages),encoding='utf-8')
shutil.copy('LICENSE',root/'LICENSE.txt')
files=sorted(root.rglob('*'),reverse=True)
cleanup='\n'.join(('Delete' if f.is_file() else 'RMDir')+' "$INSTDIR\\'+str(f.relative_to(root)).replace('/','\\')+'"' for f in files)
script=r'''
Unicode true
RequestExecutionLevel user
Name "LumaCircuit @VERSION@"
OutFile "LumaCircuit-Setup-@VERSION@.exe"
SetCompressor /SOLID zlib
Icon "../assets/lumacircuit.ico"
!include "MUI2.nsh"
!include "x64.nsh"
!define MUI_WELCOMEPAGE_TITLE "Bienvenue dans LumaCircuit @VERSION@"
!define MUI_WELCOMEPAGE_TEXT "Installation pour ton compte Windows, sans droits administrateur.$\r$\n$\r$\nSur un nouveau PC, LumaCircuit démarre avec Windows et reprend tes effets et les sorties RGB choisies. Ces options restent modifiables.$\r$\n$\r$\nDéjà installé ? Quitte LumaCircuit depuis son icône près de l’horloge. Tes profils et le calibrage sont conservés."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"
Function .onInit
  §{IfNot} §{RunningX64}
    MessageBox MB_OK "Windows 64 bits requis."
    Abort
  §{EndIf}
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\LumaCircuit\@VERSION@"
FunctionEnd
Section
 verifyClosed:
 FindWindow $1 "Chrome_WidgetWin_1" "LumaCircuit"
 StrCmp $1 0 launchInstall
 MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "LumaCircuit est encore ouvert. Quitte-le depuis son icône près de l’horloge, puis clique sur Réessayer." IDRETRY verifyClosed
 Abort
 launchInstall:
 SetOutPath "$INSTDIR"
 File /r "win-unpacked\*.*"
 WriteUninstaller "$INSTDIR\Desinstaller.exe"
 CreateShortcut "$DESKTOP\LumaCircuit.lnk" "$INSTDIR\LumaCircuit @VERSION@.exe" "" "$INSTDIR\resources\lumacircuit.ico"
 CreateShortcut "$SMPROGRAMS\LumaCircuit.lnk" "$INSTDIR\LumaCircuit @VERSION@.exe" "" "$INSTDIR\resources\lumacircuit.ico"
 !define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\LumaCircuit-Desktop"
 WriteRegStr HKCU "§{UN}" "DisplayName" "LumaCircuit @VERSION@"
 WriteRegStr HKCU "§{UN}" "DisplayVersion" "@VERSION@"
 WriteRegStr HKCU "§{UN}" "DisplayIcon" "$INSTDIR\resources\lumacircuit.ico"
 WriteRegStr HKCU "§{UN}" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
 Exec '"$INSTDIR\LumaCircuit @VERSION@.exe" --install'
SectionEnd
Section "Uninstall"
 ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "LumaCircuit"
 StrCmp $0 '"$INSTDIR\LumaCircuit @VERSION@.exe" --background' 0 +2
 DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "LumaCircuit"
 ReadRegStr $1 HKCU "§{UN}" "DisplayVersion"
 StrCmp $1 "@VERSION@" 0 skipShortcuts
 DeleteRegKey HKCU "§{UN}"
 Delete "$DESKTOP\LumaCircuit.lnk"
 Delete "$SMPROGRAMS\LumaCircuit.lnk"
 skipShortcuts:
 CLEANUP
 Delete "$INSTDIR\Desinstaller.exe"
 RMDir "$INSTDIR"
SectionEnd
'''.replace('@VERSION@',version).replace('§','$').replace('CLEANUP',cleanup)
(output/'setup.nsi').write_text(script,encoding='utf-8-sig')
subprocess.run([os.environ.get('MAKENSIS','makensis'),'setup.nsi'],cwd=output,check=True)
