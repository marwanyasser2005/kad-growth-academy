@echo off
rem Opens the academy on this computer in personal mode. Needs Node.js 22.16 or newer.
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.16 or newer is required. Install it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
if not exist node_modules\esbuild call npm ci
if errorlevel 1 goto failed
if not exist dist\index.html call npm run build
if errorlevel 1 goto failed
echo Starting KAD ELEVATE Academy on http://localhost:4173
echo Keep the server window open while you use the site.
start "KAD ELEVATE Server" /d "%~dp0" cmd /k "npm start"
timeout /t 3 /nobreak >nul
start "" "http://localhost:4173"
endlocal
exit /b 0
:failed
echo Something went wrong. Please send the text above to your administrator.
pause
exit /b 1
