# Aplicación de Android y iPhone

Capacitor envuelve el mismo juego de la raíz del repositorio; aquí no hay copia del código del juego.

- `prepara.js` copia el juego a `www/` y hace que `nativo.js` cargue la partida del teléfono antes que el resto.
- `nativo.js` define `window.PLATAFORMA`: partida en un archivo de la aplicación, vibración y botón de atrás.
- `icono.js` saca de `arte/` los iconos y las pantallas de carga.
- `../js/tactil.js` y `../css/tactil.css`: controles y pantalla pequeña. Sirven también en el navegador del teléfono.

El identificador `com.cortarcesped.juego` no se puede cambiar después de publicar. El nombre visible sí: `capacitor.config.json`,
`android/app/src/main/res/values/strings.xml` e `ios/App/App/Info.plist`.

## Compilar

GitHub lo hace con cada cambio (`.github/workflows/movil.yml`): compila las dos, las abre en un emulador y en un simulador, guarda
capturas y deja el APK de pruebas en la versión `prueba-movil`. La llave `android/pruebas.keystore` es pública y solo sirve para esas pruebas.

En un ordenador: `npm ci && npm run sincroniza`, y luego `cd android && ./gradlew assembleDebug`, o abrir `ios/App/App.xcodeproj` en Xcode.

## Tiendas

`.github/workflows/movil-tiendas.yml`, a mano, cuando existan las cuentas y los secretos que dice arriba el archivo. No hace falta un Mac propio.
