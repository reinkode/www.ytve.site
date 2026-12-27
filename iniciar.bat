@echo off
cd /d "%~dp0"
where pnpm >nul 2>nul || call npm install -g pnpm
call pnpm install || goto error
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000"
call pnpm dev
goto :eof
:error
echo.
echo No se pudo instalar. Copia el mensaje de arriba y enviamelo.
pause
