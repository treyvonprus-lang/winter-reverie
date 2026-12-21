@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1 || goto offline
node -e "let [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||a===22&&b>=13?0:1)" || goto offline
if not exist node_modules\vite\package.json (
  call npm.cmd ci
  if errorlevel 1 goto offline
)
node launch.mjs
if errorlevel 1 goto offline
exit /b 0
:offline
if exist Winter-Reverie.html (
  start "" "%~dp0Winter-Reverie.html"
  exit /b 0
)
echo Please install Node.js 22.13 or later with npm.
pause

