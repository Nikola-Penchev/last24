@echo off
title News of the last 24 hours
start "" http://localhost:8123
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause
