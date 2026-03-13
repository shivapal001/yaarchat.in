@echo off
title YaarChat - Local Server
color 0A

echo.
echo  ╔══════════════════════════════════════╗
echo  ║       YaarChat - Local Mode 💬       ║
echo  ║    Bina internet ke bhi chalta hai!  ║
echo  ╚══════════════════════════════════════╝
echo.

:: Check if node is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo  ❌ Node.js nahi mila!
    echo  nodejs.org se download karo aur install karo.
    echo.
    pause
    exit
)

:: Install dependencies if node_modules missing
if not exist "node_modules" (
    echo  📦 Pehli baar hai - packages install ho rahe hain...
    echo  (Ek baar hi hoga, thoda wait karo)
    echo.
    npm install
    echo.
)

:: Get local IP
echo  🌐 Tumhara Local IP Address:
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4" ^| findstr /v "127.0.0.1"') do (
    set IP=%%a
    setlocal EnableDelayedExpansion
    set IP=!IP: =!
    echo      http://!IP!:3000
    echo.
    echo  ══════════════════════════════════════
    echo  Dost ko yeh address batao!
    echo  Mobile mein browser kholo aur type karo:
    echo      http://!IP!:3000
    echo  ══════════════════════════════════════
    endlocal
)

echo.
echo  💡 Dono same WiFi par hone chahiye
echo  💡 Is window ko band mat karo!
echo  💡 Band karna ho toh Ctrl+C dabao
echo.

:: Start server
node server.js

pause
