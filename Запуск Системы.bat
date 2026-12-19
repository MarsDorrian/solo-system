@echo off
cd /d "%~dp0"
rem Всегда пересобираем dist, иначе окно покажет устаревший код.
echo Building the app, please wait...
call npm run build
start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0"
