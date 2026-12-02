@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Starting Sylvan Pet Hub & Mini Window...
start "" /b node "%~dp0server.mjs" --open
exit
