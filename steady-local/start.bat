@echo off
title Steady (keep this window open)
cd /d "%~dp0"
if not exist node_modules\@mediapipe\tasks-vision (
  echo First run: setting up...
  call setup.bat
)
node server.mjs
