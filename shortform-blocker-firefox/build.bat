@echo off
REM Build script for ShortForm Blocker (Firefox) - Windows
REM Requires: Node.js >= 18 and npm.

echo === ShortForm Blocker build ===

where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
  echo ERROR: Node.js is not installed. Install from https://nodejs.org/
  exit /b 1
)
node -v

where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
  echo ERROR: npm is not installed.
  exit /b 1
)

where web-ext >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
  echo Installing web-ext...
  call npm install -g web-ext
)

echo === Linting ===
call web-ext lint
if %ERRORLEVEL% NEQ 0 exit /b %ERRORLEVEL%

echo === Building ===
call web-ext build --overwrite-dest
if %ERRORLEVEL% NEQ 0 exit /b %ERRORLEVEL%

echo === Done ===
echo Output: web-ext-artifacts\shortform_blocker-*.zip
echo Rename to .xpi for submission.
