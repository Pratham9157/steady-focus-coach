@echo off
title Steady setup
cd /d "%~dp0"
echo.
echo  Steady setup: installs the app's libraries and downloads the on-device AI models (about 85 MB).
echo  This is the only step that uses the internet.
echo.
where node >nul 2>nul || (echo  Node.js is required. Install it from https://nodejs.org and run setup again. & pause & exit /b 1)
call npm install --no-audit --no-fund || (echo  npm install failed. & pause & exit /b 1)
node scripts\fetch-models.mjs || (echo  Model download failed. Check your connection and run setup again. & pause & exit /b 1)
echo.
where ollama >nul 2>nul
if errorlevel 1 (
  echo  Optional: for the full AI coach, install Ollama from https://ollama.com
  echo  then run:  ollama pull llama3.2:3b
  echo  Without it, Steady uses its built-in offline coach.
) else (
  echo  Ollama found. Getting the coach model, about 2 GB, once...
  ollama pull llama3.2:3b
)
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\make-shortcuts.ps1"
echo.
echo  Done. Start Steady from the desktop shortcut, or run start.bat.
pause
