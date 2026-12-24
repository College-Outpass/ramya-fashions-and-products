@echo off
title Ramya Fashions - Push to Live Website
cd /d "%~dp0"

echo ========================================================
echo   Ramya Fashions ^& Products - Push Updates to Live Site
echo ========================================================
echo.

where git >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Git is not installed on this PC.
    echo Download from: https://git-scm.com
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js / npm is not installed on this PC.
    echo Download from: https://nodejs.org
    pause
    exit /b 1
)

echo Checking changed files...
git status -s
echo.

set /p MSG="Enter update message (press Enter for default): "
if "%MSG%"=="" set MSG=Update Ramya Fashions website

echo.
echo [1/3] Running production build check...
call npm run build
if errorlevel 1 (
    echo.
    echo [ERROR] Build failed! Fix the error above before pushing.
    pause
    exit /b 1
)

echo.
echo [2/3] Committing changes...
git add .
git commit -m "%MSG%"
if errorlevel 1 (
    echo.
    echo [ERROR] Commit failed! Make sure there are changes to commit and Git user.name / user.email are configured.
    pause
    exit /b 1
)

echo.
echo [3/3] Pushing to GitHub (Vercel will auto-deploy in ~20 seconds)...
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
echo ========================================================
pause
