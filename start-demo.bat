@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 22.12 or newer from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
node -e "fetch('http://127.0.0.1:5174/',{signal:AbortSignal.timeout(2000)}).then(r=>r.text()).then(html=>process.exit(html.includes('<title>CampusConnect AI</title>')?0:1)).catch(()=>process.exit(1))" >nul 2>&1
if not errorlevel 1 (
  start "" "http://127.0.0.1:5174/"
  exit /b 0
)
if not exist "node_modules\.bin\vite.cmd" (
  echo Installing CampusConnect AI dependencies. Internet access is needed the first time.
  call npm.cmd install --no-audit --no-fund
  if errorlevel 1 (
    echo Installation failed. Check your network and try again.
    pause
    exit /b 1
  )
)
echo Launching CampusConnect AI. Keep this window open during the demo.
call npm.cmd run dev -- --open
if errorlevel 1 pause
