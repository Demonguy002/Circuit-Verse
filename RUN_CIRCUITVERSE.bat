@echo off
cd /d "%~dp0"
echo Starting dependency-free CIRCUITVERSE on http://127.0.0.1:5193
echo No npm install, React, or external simulation package is required.
echo Keep this window open while using the laboratory.
where py >nul 2>nul
if %errorlevel%==0 (
  start "" /b cmd /c "timeout /t 2 /nobreak >nul ^& start http://127.0.0.1:5193"
  py -m http.server 5193 --bind 127.0.0.1
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" /b cmd /c "timeout /t 2 /nobreak >nul ^& start http://127.0.0.1:5193"
  python -m http.server 5193 --bind 127.0.0.1
  goto :eof
)
echo Python was not found. Opening the standalone page.
start "" "index.html"
pause
