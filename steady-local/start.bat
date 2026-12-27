@echo off
title Steady
cd /d "%~dp0"
rem set by some editors for their own terminal. It would keep the window from opening
set "ELECTRON_RUN_AS_NODE="
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\setup.ps1"
if errorlevel 1 (
  pause
  exit /b 1
)
if not defined STEADY_NO_OPEN start "" "runtime\Steady.exe"
