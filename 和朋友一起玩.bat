@echo off
chcp 65001 >nul
title LINEA
cd /d "%~dp0"
where py >nul 2>nul && (py -3 linea_server.py %* & goto end)
where python >nul 2>nul && (python linea_server.py %* & goto end)
echo Python 3 not found. Install it from https://www.python.org/downloads/
:end
pause
