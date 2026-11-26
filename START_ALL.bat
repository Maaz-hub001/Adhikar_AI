@echo off
title Adhikar AI - Full Stack Launcher
color 0b
echo =====================================================================
echo           ADHIKAR AI - 1-CLICK SYSTEM ENVIRONMENT LAUNCHER
echo =====================================================================
echo.
echo [1/3] Starting Python YOLOv8 AI Vision Engine on port 5000...
start "Adhikar AI - Vision Engine (5000)" cmd /k "cd /d "%~dp0AdhikarAI\ai-engine" && python app.py"

timeout /t 3 /nobreak >nul

echo [2/3] Starting Node Unified Backend & Admin Gateway on 8085 / 5174...
start "Adhikar AI - Unified Server (8085 / 5174)" cmd /k "cd /d "%~dp0" && node unified_server.js"

timeout /t 2 /nobreak >nul

echo [3/3] Starting Vite Citizen Frontend on port 5173...
start "Adhikar AI - Citizen Portal (5173)" cmd /k "cd /d "%~dp0AdhikarAI\frontend" && npm run dev"

echo.
echo =====================================================================
echo ALL SERVICES ARE STARTING!
echo.
echo - Citizen Portal:      http://localhost:5173
echo - Dedicated Admin:     http://localhost:5174
echo - Backend Activity:    http://localhost:8085
echo - AI Vision Engine:    http://localhost:5000
echo =====================================================================
pause
