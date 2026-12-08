@echo off
cd /d "%~dp0"
echo Launching Firefox with ShortForm Blocker loaded (temporary)...
npx --yes web-ext run --no-reload
pause
