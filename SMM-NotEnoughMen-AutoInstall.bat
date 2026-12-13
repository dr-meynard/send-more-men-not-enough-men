@echo off
title NOT ENOUGH MEN! v1.0.6 - Auto-Installer
color 0E
echo.
echo  =========================================================
echo   NOT ENOUGH MEN! v1.0.6 (Spawn Menu + 10,000-Man Cap)
echo   1-Click Auto-Installer for SEND MORE MEN
echo  =========================================================
echo.
echo  Downloading latest release from GitHub...
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%PS%" set "PS=powershell"
"%PS%" -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$tmp=Join-Path $env:TEMP 'smm_nem_v106';" ^
  "if(Test-Path $tmp){Remove-Item $tmp -Recurse -Force};" ^
  "New-Item -ItemType Directory -Path $tmp | Out-Null;" ^
  "$zip=Join-Path $tmp 'mod.zip';" ^
  "$url='https://github.com/gerasimbodka-stack/send-more-men-not-enough-men/archive/refs/tags/v1.0.6.zip';" ^
  "Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing;" ^
  "Expand-Archive -Path $zip -DestinationPath $tmp -Force;" ^
  "$root=(Get-ChildItem -Path $tmp -Directory | Select-Object -First 1).FullName;" ^
  "Write-Host '[OK] Downloaded and extracted.' -ForegroundColor Green;" ^
  "& (Join-Path $root 'installer\patch_asar.ps1');" ^
  "Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue"

if %ERRORLEVEL% NEQ 0 (
  echo.
  echo  [ERROR] Installation failed. Make sure SEND MORE MEN is closed and try again.
  echo  Or download manually: https://github.com/gerasimbodka-stack/send-more-men-not-enough-men/releases/latest
)
echo.
pause
