@echo off
setlocal
cd /d "%~dp0"
title Meine Lern-App - Start

echo Starte lokalen Server mit PowerShell (in Windows enthalten, keine Installation noetig)...
start "LernApp-Server (zum Beenden schliessen)" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 8080

echo.
echo Warte kurz, bis der Server bereit ist...
timeout /t 2 /nobreak >nul
echo Oeffne den Browser...
start "" http://localhost:8080

echo.
echo Fertig. Die App sollte jetzt im Browser offen sein.
echo Ein separates Fenster "LernApp-Server" haelt den Server am Laufen.
echo Zum Beenden der App einfach dieses "LernApp-Server"-Fenster schliessen.
echo.
echo Falls sich der Browser mit "keine Verbindung moeglich" meldet: Seite neu laden (F5),
echo der Server braucht manchmal 1-2 Sekunden laenger zum Starten.
echo.
echo Falls PowerShell von Windows blockiert wird (Firmen-PC o.ae.), hilft als Alternative
echo die kostenlose Chrome-Erweiterung "Web Server for Chrome": dort "CHOOSE FOLDER"
echo waehlen, diesen Ordner auswaehlen, und die angezeigte Web-Server-URL oeffnen.
echo.
pause

:ende
endlocal
