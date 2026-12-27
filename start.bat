@echo off
cd /d "%~dp0"
where pnpm >nul 2>nul || call npm install -g pnpm
call pnpm install || goto error
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000"
call pnpm dev
goto :eof
:error
echo.
echo Installation failed. Copy the message above and send it to me.
pause
