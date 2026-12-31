@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel% EQU 0 (
  echo Starting SecureRedact at http://127.0.0.1:5500
  echo Press Ctrl+C to stop.
  py -m http.server 5500 --bind 127.0.0.1 --directory dist
) else (
  echo Starting SecureRedact at http://127.0.0.1:5500
  echo Press Ctrl+C to stop.
  python -m http.server 5500 --bind 127.0.0.1 --directory dist
)
pause
