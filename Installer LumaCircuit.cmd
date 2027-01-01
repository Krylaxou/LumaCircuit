@echo off
setlocal
title Installation LumaCircuit 0.10.3
set "LUMA_SOURCE=%~dp0"
echo Install LumaCircuit 0.10.3 for your Windows account.
echo Quit any running version before continuing.
echo Setup will create shortcuts and keep your profiles.
echo.
choice /C YN /N /M "Install now? [Y/N] "
if errorlevel 2 exit /b 0
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $src=$env:LUMA_SOURCE; $exe='LumaCircuit 0.10.3.exe'; if(-not (Test-Path -LiteralPath (Join-Path $src $exe))){throw 'Extract the entire archive before starting setup.'}; $dst=Join-Path $env:LOCALAPPDATA 'Programs\LumaCircuit\0.10.3'; if([IO.Path]::GetFullPath($src).TrimEnd('\') -ne [IO.Path]::GetFullPath($dst).TrimEnd('\')){New-Item -ItemType Directory -Force -Path $dst | Out-Null; Get-ChildItem -LiteralPath $src -Force | Copy-Item -Destination $dst -Recurse -Force -ErrorAction Stop}; $shell=New-Object -ComObject WScript.Shell; foreach($folder in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs'))){if($folder -and (Test-Path -LiteralPath $folder)){ $lnk=$shell.CreateShortcut((Join-Path $folder 'LumaCircuit.lnk')); $lnk.TargetPath=Join-Path $dst $exe; $lnk.WorkingDirectory=$dst; $ico=Join-Path $dst 'resources\lumacircuit.ico'; if(Test-Path -LiteralPath $ico){$lnk.IconLocation=$ico+',0'}; $lnk.Save() }}; Write-Host 'Installation complete. Starting LumaCircuit.'; Start-Process -FilePath (Join-Path $dst $exe) -WorkingDirectory $dst -ArgumentList '--install'"
if errorlevel 1 (
 echo Installation failed. Open the application from the extracted folder.
 pause
 exit /b 1
)
exit /b 0
