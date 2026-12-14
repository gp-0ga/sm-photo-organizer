@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0generic-photo-book.ps1" -WorkFolder "%~dp0"
pause
endlocal
