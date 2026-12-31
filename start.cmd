@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.13 or newer from https://nodejs.org then try again. & pause & exit /b 1)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)" || (echo Your Node.js is too old. Install 22.13 or newer from https://nodejs.org & pause & exit /b 1)
if not exist node_modules\node-forge call npm install || (pause & exit /b 1)
if not exist .env (call npm run setup & call npm run demo & pause)
if defined ONLINE (
  node scripts\online.js
  pause
  exit /b
)
if not defined PAGE set "PAGE=owner"
start "" /min cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000/%PAGE%"
call npm start
pause
