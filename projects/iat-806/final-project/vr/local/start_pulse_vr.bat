@echo off
title PULSE / SPACE - VR server (keep this window open)
cd /d "%USERPROFILE%\Downloads"
call "%USERPROFILE%\miniconda3\Scripts\activate.bat"
python -c "import aiohttp" 2>nul || pip install aiohttp
echo Opening the strap page in Microsoft Edge in a few seconds...
start "" cmd /c "timeout /t 4 >nul && start msedge http://localhost:8080/strap"
python pulse_vr_server.py %*
echo.
echo The server stopped. Press any key to close.
pause >nul
