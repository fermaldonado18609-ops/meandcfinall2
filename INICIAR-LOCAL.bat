@echo off
setlocal
cd /d "%~dp0"
echo Iniciando Me ^& My Love...
where powershell.exe >nul 2>nul
if errorlevel 1 (
  echo No se encontro Windows PowerShell. No se pudo iniciar el servidor local.
  pause
  exit /b 1
)
start "Me & My Love - servidor local" powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor-local.ps1"
timeout /t 2 /nobreak >nul
start "" "http://localhost:8000/"
echo.
echo La pagina se abrira en Chrome. Deja abierta la ventana del servidor.
echo Si no carga, revisa la ventana del servidor para ver el error.
