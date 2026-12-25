#!/usr/bin/env bash
# Instala el APK en un emulador, lo abre, juega un poco y saca capturas. Uso: emulador-android.sh app.apk carpeta
# Sale con 75 si lo que se cayó es el programa del emulador, no la aplicación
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
trap 'sale=$?; kill -0 $emu 2> /dev/null || { echo "Se cayó el emulador"; sale=75; }; tail -n 40 "$sal/emulador.txt"; timeout 20 adb logcat -d > "$sal/registro.txt" 2>/dev/null || true; adb emu kill > /dev/null 2>&1 || true; exit $sale' EXIT
for ((i = 0; i < 200; i++)); do
  kill -0 $emu 2> /dev/null || { echo 'El emulador se cerró al arrancar'; exit 1; }
  [ "$(timeout 10 adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break; sleep 2
done
[ $i -lt 200 ] || { echo 'El emulador no terminó de arrancar'; exit 1; }
timeout 120 adb install -r "$apk"
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
timeout 60 adb shell am start -n "$id/com.cortarcesped.juego.MainActivity"
echo 'Aplicación abierta'; sleep 20; timeout 60 adb exec-out screencap -p > "$sal/1-menu.png"
pid=$(adb shell pidof "$id" | tr -d '\r'); adb forward tcp:9222 "localabstract:webview_devtools_remote_$pid"
mira() { node "$(dirname "$0")/mira.js" "$1"; }
# espera a que una condición del juego se cumpla: el emulador dibuja sin tarjeta gráfica y va muy despacio
hasta() { for ((n = 0; n < 20; n++)); do [ "$(mira "!!($1)" || true)" = true ] && return; kill -0 $emu 2> /dev/null || exit 1; sleep 3; done; echo "No se cumple: $1"; timeout 60 adb exec-out screencap -p > "$sal/9-fallo.png"; exit 1; }
toque() { adb shell input tap $(mira "(() => { const r = document.querySelector('$1').getBoundingClientRect(), k = devicePixelRatio; return Math.round((r.left + r.width / 2) * k) + ' ' + Math.round((r.top + r.height / 2) * k); })()"); }
hasta 'window.K && K.listo && !document.getElementById("jugar").disabled'
echo "Pantalla: $(mira 'innerWidth + "x" + innerHeight + " @" + devicePixelRatio + " " + navigator.userAgent')"
echo "Fotogramas en 10 s: $(mira 'new Promise((r) => { let n = 0; const f = () => { n++; requestAnimationFrame(f); }; f(); setTimeout(() => r(n), 10000); })')"
mira 'window.toques = []; for (const t of ["pointerdown", "pointerup", "pointercancel", "click", "contextmenu"]) addEventListener(t, (e) => toques.push(t + " " + (e.target.id || e.target.tagName) + " " + Math.round(e.timeStamp)), true); 1' > /dev/null
toque '#jugar'; sleep 5; echo "Toques: $(mira 'toques')"
hasta 'K.jugando'; sleep 5; timeout 60 adb exec-out screencap -p > "$sal/2-jugando.png"
antes=$(mira 'K.Jugador.x + "," + K.Jugador.z'); adb shell input swipe 400 800 400 500 6000; sleep 2
echo "Andar: $antes → $(mira 'K.Jugador.x + "," + K.Jugador.z')"; timeout 60 adb exec-out screencap -p > "$sal/3-andando.png"
adb shell input keyevent KEYCODE_BACK; hasta '!K.jugando'; timeout 60 adb exec-out screencap -p > "$sal/4-atras.png"
[ "$(adb shell pidof "$id" | tr -d '\r')" = "$pid" ] || { echo 'La aplicación se cerró sola'; exit 1; }
# solo lo que escribe la aplicación: los servicios de Android también dejan errores suyos
if adb logcat -d --pid="$pid" | grep -E 'FATAL EXCEPTION|Uncaught '; then echo 'Hubo errores'; exit 1; fi
adb shell dumpsys package "$id" | grep -E 'versionCode|targetSdk' | head -2
