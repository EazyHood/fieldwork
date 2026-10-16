@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instala Node.js 22 o posterior desde https://nodejs.org/
  pause
  exit /b 1
)
echo Abre http://127.0.0.1:4174 en tu navegador cuando aparezca Ready.
echo Conserva esta ventana abierta mientras uses Fieldwork.
node server.mjs
pause
