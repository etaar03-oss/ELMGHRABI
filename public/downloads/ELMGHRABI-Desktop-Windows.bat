@echo off
title ELMGHRABI Cloud - Desktop App Launcher
set "APP_URL=https://etaar03-oss.github.io/ELMGHRABI/"
set "SHORTCUT=%USERPROFILE%\Desktop\ELMGHRABI-Cloud.url"

if not exist "%SHORTCUT%" (
  (
    echo [InternetShortcut]
    echo URL=%APP_URL%
    echo IconIndex=0
  ) > "%SHORTCUT%"
)

where msedge >nul 2>nul
if %ERRORLEVEL%==0 (
  start "" msedge --app="%APP_URL%"
  exit /b
)

where chrome >nul 2>nul
if %ERRORLEVEL%==0 (
  start "" chrome --app="%APP_URL%"
  exit /b
)

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%"
  exit /b
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%"
  exit /b
)

start "" "%APP_URL%"
