@echo off
setlocal
title Installation LumaCircuit 0.9.7
set "LUMA_SOURCE=%~dp0"
echo Installation de LumaCircuit 0.9.7 pour ton compte Windows.
echo Ferme les anciennes versions avant de continuer.
echo Cette installation conserve les anciennes versions et cree des raccourcis.
echo.
choice /C ON /N /M "Installer maintenant ? [O/N] "
if errorlevel 2 exit /b 0
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $src=$env:LUMA_SOURCE; $exe='LumaCircuit 0.9.7.exe'; if(-not (Test-Path -LiteralPath (Join-Path $src $exe))){throw 'Extraire le ZIP Windows en entier avant de lancer cet installateur.'}; $dst=Join-Path $env:LOCALAPPDATA 'Programs\LumaCircuit\0.9.7'; if([IO.Path]::GetFullPath($src).TrimEnd('\') -ne [IO.Path]::GetFullPath($dst).TrimEnd('\')){New-Item -ItemType Directory -Force -Path $dst | Out-Null; Get-ChildItem -LiteralPath $src -Force | Copy-Item -Destination $dst -Recurse -Force -ErrorAction Stop}; $shell=New-Object -ComObject WScript.Shell; foreach($folder in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs'))){if($folder -and (Test-Path -LiteralPath $folder)){ $lnk=$shell.CreateShortcut((Join-Path $folder 'LumaCircuit.lnk')); $lnk.TargetPath=Join-Path $dst $exe; $lnk.WorkingDirectory=$dst; $ico=Join-Path $dst 'resources\lumacircuit.ico'; if(Test-Path -LiteralPath $ico){$lnk.IconLocation=$ico+',0'}; $lnk.Save() }}; Write-Host 'Installation terminee. Lancement de LumaCircuit.'; Start-Process -FilePath (Join-Path $dst $exe) -WorkingDirectory $dst -ArgumentList '--install'"
if errorlevel 1 (
 echo L'installation a echoue. Tu peux toujours lancer le fichier EXE directement depuis le dossier extrait.
 pause
 exit /b 1
)
exit /b 0
