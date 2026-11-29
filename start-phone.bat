@echo off
rem Starts Misuri so a phone on the same Wi-Fi can open it too.
rem Use only on your own home Wi-Fi.
cd /d "%~dp0"
title Misuri (phone mode)
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:4747"
node server.js --lan
pause
