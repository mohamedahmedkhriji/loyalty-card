@echo off
call :find
if not errorlevel 1 goto run
echo.
echo   This test needs the free tool cloudflared, made by Cloudflare.
echo   It is not on this PC yet. Press a key to install it now.
echo   If Windows asks for permission, choose Yes.
echo.
pause
where winget >nul 2>nul
if errorlevel 1 goto byhand
winget install --id Cloudflare.cloudflared -e
call :find
if not errorlevel 1 goto run
echo.
echo   The tool is not found yet. Restart the PC, then double-click start-online.cmd again.
echo   If it still fails, send a picture of this window.
pause
exit /b 1

:byhand
echo.
echo   Windows cannot install it alone. Open this page and install the Windows version:
echo   https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/
pause
exit /b 1

:run
set "ONLINE=1"
call "%~dp0start.cmd"
exit /b

:find
rem Just after the installation, Windows does not know the new tool yet: look where it is installed.
set "PATH=%PATH%;%ProgramFiles(x86)%\cloudflared;%ProgramFiles%\cloudflared;%LOCALAPPDATA%\Microsoft\WinGet\Links"
where cloudflared >nul 2>nul
exit /b %errorlevel%
