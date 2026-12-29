@echo off
setlocal EnableDelayedExpansion
title Ramya Fashions - Auto Push to Live Website
cd /d "%~dp0"

echo ========================================================
echo   Ramya Fashions ^& Products - Auto Push to Live Site
echo ========================================================
echo.

where git >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Git is not installed on this PC.
    echo Download from: https://git-scm.com
    pause
    exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js / npm is not installed on this PC.
    echo Download from: https://nodejs.org
    pause
    exit /b 1
)

REM Auto-set Git author identity on this PC if missing
for /f "delims=" %%i in ('git config user.name 2^>nul') do set GIT_NAME=%%i
if "!GIT_NAME!"=="" (
    echo Setting Git user.name to Ramya Fashions...
    git config user.name "Ramya Fashions"
)

for /f "delims=" %%i in ('git config user.email 2^>nul') do set GIT_EMAIL=%%i
if "!GIT_EMAIL!"=="" (
    echo Setting Git user.email to ramyafashionsboutique@gmail.com...
    git config user.email "ramyafashionsboutique@gmail.com"
)

REM Auto-generate timestamp commit message (no prompt needed)
for /f "delims=" %%t in ('powershell -NoProfile -Command "Get-Date -Format 'yyyy-MM-dd HH:mm'"') do set STAMP=%%t
if "!STAMP!"=="" set STAMP=auto-update
set MSG=Auto update Ramya Fashions website (!STAMP!)

echo [1/5] Pulling latest updates from GitHub (Office/Home sync)...
git pull --rebase --autostash origin main
if errorlevel 1 (
    echo.
    echo [ERROR] Could not pull latest updates from GitHub.
    echo Check your internet connection or resolve any conflict before pushing.
    pause
    exit /b 1
)

echo.
echo [2/5] Syncing saree folders ^& 3D products...
node scripts\sync-sarees.mjs
if errorlevel 1 (
    echo.
    echo [ERROR] Saree sync failed!
    pause
    exit /b 1
)
node scripts\sync-3d-products.mjs
if errorlevel 1 (
    echo.
    echo [ERROR] 3D products sync failed!
    pause
    exit /b 1
)

echo.
echo [3/5] Running production build check...
call npm run build
if errorlevel 1 (
    echo.
    echo [ERROR] Build failed! Fix the error above before pushing.
    pause
    exit /b 1
)

echo.
echo [4/5] Committing changes...
git add .
git diff --cached --quiet
if errorlevel 1 (
    git commit -m "!MSG!"
    if errorlevel 1 (
        echo.
        echo [ERROR] Commit failed! Check the message above.
        pause
        exit /b 1
    )
) else (
    echo No new file changes to commit. Checking if local commits need pushing...
)

echo.
echo [5/5] Pushing to GitHub (Vercel will auto-deploy in ~20 seconds)...
git push origin main
if errorlevel 1 (
    echo.
    echo [ERROR] Push failed. Make sure this PC is signed in to GitHub
    echo with access to College-Outpass/ramya-fashions-and-products.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo   SUCCESS! Live site updating at:
echo   https://www.ramyafashionsandproducts.in
echo   Hard refresh (Ctrl+Shift+R) after ~20 seconds.
echo ========================================================
pause
