@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instala Node.js 20 LTS o superior desde https://nodejs.org/
  echo Luego vuelve a abrir este archivo.
  pause
  exit /b 1
)
start "Nexus Vault - Servidor local" cmd /k node server.js
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8787/"
endlocal
