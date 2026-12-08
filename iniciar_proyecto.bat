@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

title Finanzas1 Project - Instalador e Iniciador Automático

echo ===================================================================
echo               FINANZAS1 PROJECT - AUTO-INSTALADOR Y EJECUTOR        
echo ===================================================================
echo.

cd /d "%~dp0"

:: 1. Verificar si Node.js ya está instalado en el sistema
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
    echo [INFO] Node.js no fue encontrado en esta computadora.
    echo [INFO] Iniciando instalacion automatica de Node.js LTS...
    echo Por favor espera un momento mientras se descarga e instala...
    echo.
    
    :: Intento 1: Usar winget si está disponible
    where winget >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        echo [1/2] Instalando Node.js mediante Windows Package Manager (winget)...
        winget install OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
    )
    
    :: Verificar si winget tuvo éxito
    if exist "%ProgramFiles%\nodejs\node.exe" (
        set "PATH=%ProgramFiles%\nodejs;%PATH%"
    )
    
    where node >nul 2>&1
    if %ERRORLEVEL% NEQ 0 (
        :: Intento 2: Descarga directa con PowerShell del instalador oficial MSI
        echo [2/2] Descargando instalador oficial de Node.js LTS desde nodejs.org...
        set "NODE_MSI=%TEMP%\nodejs_installer.msi"
        powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; (New-Object System.Net.WebClient).DownloadFile('https://nodejs.org/dist/v20.18.0/node-v20.18.0-x64.msi', $env:NODE_MSI)"
        
        if exist "%TEMP%\nodejs_installer.msi" (
            echo Instalando Node.js silenciosamente en tu equipo...
            msiexec /i "%TEMP%\nodejs_installer.msi" /qn /norestart
            timeout /t 8 /nobreak >nul
            del "%TEMP%\nodejs_installer.msi" >nul 2>&1
            
            if exist "%ProgramFiles%\nodejs\node.exe" (
                set "PATH=%ProgramFiles%\nodejs;%PATH%"
            )
        )
    )
)

:: Re-verificar Node.js
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ===================================================================
    echo [AVISO] No se pudo instalar Node.js automaticamente.
    echo Por favor instala Node.js ^(version LTS recomendada^) manualmente desde:
    echo    https://nodejs.org/
    echo Luego de instalarlo, vuelve a ejecutar este archivo 'iniciar_proyecto.bat'.
    echo ===================================================================
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js detectado y listo:
node -v
npm -v
echo.

:: 2. Crear archivo de configuracion .env.local si no existe
if not exist ".env.local" (
    if exist ".env.example" (
        echo [INFO] Configurando archivo de entorno .env.local...
        copy ".env.example" ".env.local" >nul
        echo [OK] Archivo .env.local generado.
        echo.
    )
)

:: 3. Verificar e instalar dependencias si faltan
if not exist "node_modules" (
    echo ===================================================================
    echo [INFO] Primera ejecucion detectada.
    echo [INFO] Instalando todas las dependencias del proyecto (npm install)...
    echo Esto solo se realiza la primera vez y tomara aproximadamente 1 minuto.
    echo ===================================================================
    echo.
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo [REINTENTO] Intentando instalacion con --legacy-peer-deps...
        call npm install --legacy-peer-deps
    )
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo [ERROR] Hubo un problema al instalar las dependencias.
        pause
        exit /b 1
    )
    echo [OK] Todas las dependencias quedaron instaladas con exito.
    echo.
)

:: 4. Abrir la aplicacion en el navegador e iniciar servidor
echo ===================================================================
echo   INICIANDO APLICACION EN:
echo   - Local: http://localhost:3000
echo   - Red Local: http://192.168.1.182:3000
echo   Se abrira automaticamente en tu navegador en 3 segundos...
echo ===================================================================
echo.

start "" "http://localhost:3000"
call npm run dev

pause
