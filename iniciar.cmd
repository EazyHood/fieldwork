@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22 or newer from https://nodejs.org/
  pause
  exit /b 1
)
echo Open http://127.0.0.1:4174 in your browser when Ready appears.
echo Keep this window open while you use Fieldwork.
node server.mjs
pause
