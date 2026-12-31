@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.13 or newer from https://nodejs.org then try again. & pause & exit /b 1)
if not exist node_modules\node-forge call npm install || (pause & exit /b 1)
node scripts\railway.js
pause
