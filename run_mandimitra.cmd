@echo off
title MandiMitra Launcher
echo ============================================
echo   MandiMitra - Starting Web Application
echo ============================================

if not exist "%~dp0backend\mandimitra.db" (
    echo Seeding SQLite database...
    python "%~dp0backend\seed_data.py"
)

echo Starting Flask Backend (http://127.0.0.1:5000)...
start "MandiMitra Backend" cmd /k "cd /d "%~dp0backend" && python app.py"

echo Starting Vite Frontend (http://localhost:5173)...
start "MandiMitra Frontend" cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"

ping 127.0.0.1 -n 4 >nul
start "" "http://localhost:5173"

echo.
echo MandiMitra is launching!
echo   Frontend: http://localhost:5173
echo   Backend:  http://127.0.0.1:5000
echo.
