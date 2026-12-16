@echo off
setlocal
cd /d "%~dp0"
if exist "..\DialogueTools\node_modules\node-win-x64\bin\node.exe" set "PATH=%~dp0..\DialogueTools\node_modules\node-win-x64\bin;%~dp0..\DialogueTools\node_modules\.bin;%PATH%"
if not exist node_modules\.bin\vite.cmd (
  call pnpm install --frozen-lockfile
  if errorlevel 1 goto fail
)
call pnpm dev --open
if not errorlevel 1 exit /b 0
:fail
pause
