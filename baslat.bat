@echo off
setlocal
cd /d "%~dp0" || exit /b 1
title Sile Hikayeleri - Yerel Sunucu

set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" set "BROWSER=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" (
  echo Google Chrome bulunamadi.
  goto hata
)
set "BROWSER_ARGS="

rem Projenin yerel sunucusu zaten aciksa ayni adresi kullan.
powershell.exe -NoProfile -Command "try { $proje = Invoke-RestMethod -UseBasicParsing -Uri 'http://127.0.0.1:5173/package.json' -TimeoutSec 2 -ErrorAction Stop; if ($proje.name -eq 'sile-hikayeleri') { exit 0 } } catch {}; exit 1"
if not errorlevel 1 (
  start "" "%BROWSER%" "http://127.0.0.1:5173/"
  exit /b 0
)

where.exe npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Node.js ve npm bulunamadi.
  goto hata
)
if not exist "node_modules\vite\bin\vite.js" (
  call npm.cmd ci --ignore-scripts --no-audit --no-fund
  if errorlevel 1 goto hata
)

call npm.cmd run oyna -- --host 127.0.0.1
if errorlevel 1 goto hata
exit /b 0

:hata
echo Sile Hikayeleri baslatilamadi.
pause
exit /b 1
