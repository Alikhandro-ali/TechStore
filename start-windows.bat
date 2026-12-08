@echo off
cd /d "%~dp0"
where python >nul 2>&1 || (echo Install Python and add it to PATH & pause & exit /b 1)
where npm.cmd >nul 2>&1 || (echo Install Node.js LTS & pause & exit /b 1)
cd backend
if not exist .venv\Scripts\python.exe python -m venv .venv
if errorlevel 1 goto fail
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto fail
start "TechStore Backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --port 8000"
cd ..\frontend
call npm.cmd install
if errorlevel 1 goto fail
start "TechStore Frontend" cmd /k "npm.cmd run dev -- --port 5173 --strictPort"
echo Open http://localhost:5173 after both servers start.
pause
exit /b 0
:fail
echo Installation failed. See errors above.
pause
exit /b 1
