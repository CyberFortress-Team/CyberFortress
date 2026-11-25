@echo off
title CyberFortress Sentinel — Interactive Cybersecurity Platform
cd /d "%~dp0"

echo ============================================================
echo   CYBERFORTRESS SENTINEL — ICT Semester Project (BS Cyber)
echo   Motto: Learn. Simulate. Detect. Defend.
echo   Tech Stack: HTML5, CSS3, Vanilla JS, Python Flask, SQLite
echo ============================================================
echo.

set PYTHON_CMD=python
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  if exist "%LOCALAPPDATA%\Python\bin\python.exe" (
    set PYTHON_CMD="%LOCALAPPDATA%\Python\bin\python.exe"
  ) else if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" (
    set PYTHON_CMD="%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
  ) else if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" (
    set PYTHON_CMD="%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
  )
)

echo Starting CyberFortress Sentinel Flask Server on http://127.0.0.1:5000 ...
echo Initializing SQLite database (cyberfortress.db)...
echo.

start http://127.0.0.1:5000/
%PYTHON_CMD% app.py

pause
