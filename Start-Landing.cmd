@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if not errorlevel 1 (
  node.exe scripts\serve.mjs
  exit /b
)
set "RELTECH_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%RELTECH_NODE%" (
  "%RELTECH_NODE%" scripts\serve.mjs
  exit /b
)
echo Install Node.js to start the local Angular preview.
pause
