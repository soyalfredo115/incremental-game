#!/usr/bin/env bash
# Instala el APK en un emulador, lo abre, juega un poco y saca capturas. Uso: emulador-android.sh app.apk carpeta
set -euo pipefail
apk=$1; sal=$2; mkdir -p "$sal"; id=com.cortarcesped.juego.pruebas
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
# en GitHub, avdmanager y emulator no miran por su cuenta la misma carpeta
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
imagen='system-images;android-35;google_apis;x86_64'
(yes || true) 2> /dev/null | sdkmanager --install "$imagen" emulator platform-tools > /dev/null
echo no | avdmanager create avd -n prueba -k "$imagen" -d pixel_6 --force
emulator -avd prueba -no-window -no-audio -no-boot-anim -no-snapshot -memory 4096 -gpu swiftshader_indirect > "$sal/emulador.txt" 2>&1 &
emu=$!
trap 'tail -n 40 "$sal/emulador.txt"; timeout 20 adb logcat -d > "$sal/registro.txt" 2>/dev/null || true; adb emu kill > /dev/null 2>&1 || true' EXIT
for ((i = 0; i < 200; i++)); do
  kill -0 $emu 2> /dev/null || { echo 'El emulador se cerró al arrancar'; exit 1; }
  [ "$(timeout 10 adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break; sleep 2
done
[ $i -lt 200 ] || { echo 'El emulador no terminó de arrancar'; exit 1; }
timeout 120 adb install -r "$apk"
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
timeout 60 adb shell am start -n "$id/com.cortarcesped.juego.MainActivity"
echo 'Aplicación abierta'; sleep 45; timeout 60 adb exec-out screencap -p > "$sal/1-menu.png"
# busca el botón por su texto, porque el sitio cambia con la pantalla
sitio=$(timeout 60 adb exec-out uiautomator dump /dev/tty | tr '>' '\n' | grep -E 'text="(Jugar|Play)"' | grep -oE '\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]' | head -1)
[ -n "$sitio" ] || { echo 'No aparece el botón de jugar'; exit 1; }
read -r x0 y0 x1 y1 <<< "$(echo "$sitio" | tr -c '0-9\n' ' ')"
adb shell input tap $(((x0 + x1) / 2)) $(((y0 + y1) / 2)); sleep 25; timeout 60 adb exec-out screencap -p > "$sal/2-jugando.png"
adb shell input keyevent KEYCODE_BACK; sleep 10; timeout 60 adb exec-out screencap -p > "$sal/3-atras.png"
adb shell pidof "$id" > /dev/null || { echo 'La aplicación se cerró sola'; exit 1; }
if adb logcat -d | grep -E 'FATAL EXCEPTION|Uncaught '; then echo 'Hubo errores'; exit 1; fi
adb shell dumpsys package "$id" | grep -E 'versionCode|targetSdk' | head -2
