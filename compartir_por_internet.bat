@echo off
chcp 65001 >nul
title Compartir Proyecto por Internet (Cloudflare Tunnel)

echo ===================================================================
echo     GENERANDO ENLACE PÚBLICO SEGURO Y DIRECTO (CLOUDFLARE)
echo ===================================================================
echo.
echo [1/2] Conectando con la red global de Cloudflare...
echo.

"%~dp0cloudflared.exe" tunnel --url http://localhost:3000

pause
