@echo off
cd /d "%~dp0"
title Misuri
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:4747"
node server.js
pause
