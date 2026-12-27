@echo off
rem Opens Steady. The first time it also fetches what is too large for GitHub (see steady-local\scripts\setup.ps1).
if not exist "%~dp0steady-local\start.bat" (
  echo.
  echo   Steady is still inside the ZIP file.
  echo   Right-click the ZIP, choose "Extract All", then open Steady.bat in the new folder.
  echo.
  pause
  exit /b 1
)
call "%~dp0steady-local\start.bat"
