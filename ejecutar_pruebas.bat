@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

title Finanzas1 Project - Suite de Automatizacion y Pruebas

echo ===================================================================
echo               FINANZAS1 PROJECT - SUITE DE PRUEBAS AUTOMATIZADAS    
echo ===================================================================
echo.

cd /d "%~dp0"

:: 1. Verificar si Node.js o fnm estan en PATH
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    if exist "%ProgramFiles%\nodejs\node.exe" (
        set "PATH=%ProgramFiles%\nodejs;%PATH%"
    ) else if exist "%LOCALAPPDATA%\Programs\node\node.exe" (
        set "PATH=%LOCALAPPDATA%\Programs\node;%PATH%"
    ) else if exist "%ProgramFiles(x86)%\nodejs\node.exe" (
        set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
    ) else if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\Schniz.fnm_Microsoft.Winget.Source_8wekyb3d8bbwe\fnm.exe" (
        for /f "tokens=*" %%i in ('"%LOCALAPPDATA%\Microsoft\WinGet\Packages\Schniz.fnm_Microsoft.Winget.Source_8wekyb3d8bbwe\fnm.exe" env --shell cmd') do %%i
    )
)

where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] No se encontro Node.js en este equipo.
    echo Por favor ejecuta primero "iniciar_proyecto.bat" para instalarlo automaticamente.
    echo.
    pause
    exit /b 1
)

echo [INFO] Ejecutando pruebas automatizadas en todo el sistema...
echo.
call npm test

echo.
echo Presiona cualquier tecla para cerrar esta ventana...
pause >nul
