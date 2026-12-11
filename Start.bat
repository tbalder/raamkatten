@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is nog niet geinstalleerd.
  echo Download de LTS-versie van https://nodejs.org en installeer die.
  echo Dubbelklik daarna nog een keer op Start.bat.
  pause
  exit /b
)
if not exist node_modules (
  echo Eerste keer: onderdelen worden gedownload. Dit duurt even.
  call npm install
)
echo De katten komen eraan! Je vindt ze straks als kattenicoon bij de klok.
call npm start
