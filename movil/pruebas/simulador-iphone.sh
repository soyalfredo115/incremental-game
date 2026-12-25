#!/usr/bin/env bash
# Instala la aplicación en un simulador de iPhone, la abre y saca capturas. Uso: simulador-iphone.sh App.app carpeta
set -euo pipefail
app=$1; sal=$2; mkdir -p "$sal"; id=com.cortarcesped.juego
sim=$(xcrun simctl list devices available | grep -E '^ +iPhone [0-9]+ Pro \(' | tail -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot "$sim"; xcrun simctl bootstatus "$sim" -b
xcrun simctl install "$sim" "$app"
xcrun simctl launch "$sim" "$id"
sleep 40; xcrun simctl io "$sim" screenshot "$sal/1-menu.png"
xcrun simctl spawn "$sim" launchctl list | grep "$id" || { echo 'La aplicación se cerró sola'; exit 1; }
