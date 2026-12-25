#!/usr/bin/env bash
# Instala el APK en un emulador, lo abre, juega un poco y saca capturas. Uso: emulador-android.sh app.apk carpeta
set -euo pipefail
apk=$1; sal=$2; mkdir -p "$sal"; id=com.cortarcesped.juego.pruebas
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
imagen='system-images;android-35;google_apis;x86_64'
(yes || true) 2> /dev/null | sdkmanager --install "$imagen" emulator platform-tools > /dev/null
echo no | avdmanager create avd -n prueba -k "$imagen" -d pixel_6 --force
emulator -avd prueba -no-window -no-audio -no-boot-anim -no-snapshot -memory 4096 -gpu swiftshader_indirect > "$sal/emulador.txt" 2>&1 &
trap 'adb logcat -d > "$sal/registro.txt" 2>/dev/null || true; adb emu kill > /dev/null 2>&1 || true' EXIT
timeout 400 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
adb install -r "$apk"
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n "$id/com.cortarcesped.juego.MainActivity"
sleep 45; adb exec-out screencap -p > "$sal/1-menu.png"
tam=$(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+'); a=${tam%x*}; l=${tam#*x}
toca() { adb shell input tap $((l * $1 / 100)) $((a * $2 / 100)); }
toca 22 50; sleep 25; adb exec-out screencap -p > "$sal/2-jugando.png"
adb shell input keyevent KEYCODE_BACK; sleep 10; adb exec-out screencap -p > "$sal/3-atras.png"
adb shell pidof "$id" > /dev/null || { echo 'La aplicación se cerró sola'; exit 1; }
if adb logcat -d | grep -E 'FATAL EXCEPTION|Uncaught '; then echo 'Hubo errores'; exit 1; fi
adb shell dumpsys package "$id" | grep -E 'versionCode|targetSdk' | head -2
