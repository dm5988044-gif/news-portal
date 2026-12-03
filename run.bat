@echo off
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0"
echo Starting Online News Portal Backend (port 5000) and Frontend (port 3000)...
start "News Portal Backend" cmd /k "set PATH=C:\Program Files\nodejs;%PATH% && cd /d %~dp0backend && npm run dev"
start "News Portal Frontend" cmd /k "set PATH=C:\Program Files\nodejs;%PATH% && cd /d %~dp0frontend && npm run dev"
