# Versión de PC y Steam

El juego web, sin cambios, dentro de Electron. `js/plataforma.js` es la única puerta: `preload.js` define
`window.PLATAFORMA` y con eso la partida va a archivos, los logros a Steam y aparece el botón de salir.

```sh
cd desktop
npm install                                   # la primera vez
npm run jugar                                 # abre el juego en su ventana
node ../tools/empaquetar.js 1.0.0             # ejecutable de este sistema, en dist/paquetes/
node ../tools/empaquetar.js 1.0.0 --plataforma=win32   # el de Windows desde otro sistema (solo sin Steam)
node ../tools/empaquetar.js 1.0.0 --demo      # la demo de Steam (se combina con --plataforma)
node ../tests/escritorio.js                   # prueba el ejecutable
```

`.github/workflows/pc.yml` hace y prueba los de Windows y Linux en cada pull request. Al subir una etiqueta
`v1.0.0` o lanzarlo a mano, además quedan guardados 3 días en Actions, en Artifacts.

## Dónde se guarda

Windows: `%APPDATA%\CortarCesped\partida\`. Linux: `~/.config/CortarCesped/partida/`. Un archivo por clave, más la
copia de la sesión anterior (`.bak`), que se usa si el archivo está roto. La carpeta sale de `juego.json` y no lleva el nombre del
juego para poder cambiarlo: después de publicar, no se toca, o se perderían las partidas.

## Conectar con Steam

Pasos que necesitan la cuenta de Steamworks:

1. Pon el número de aplicación en `steamAppId` de `desktop/juego.json`.
2. Descarga el Steamworks SDK de partner.steamgames.com y copia su carpeta `redistributable_bin` en
   `desktop/steamworks_sdk/`. Git no la sube: sus condiciones no permiten publicarla en un repositorio abierto.
3. Logros (Stats & Achievements): crea uno por fila de `steam/logros.csv`, con el mismo *API Name*, y sus dos iconos de
   `steam/logros/`. Se rehacen con `node tools/logros.js`. Publica los cambios en Steamworks.
4. Nube (Steam Cloud): 10 MB y 10 archivos por usuario. En Auto-Cloud, raíz `WinAppDataRoaming`, subcarpeta `CortarCesped/partida`,
   patrones `cesped_partida2.json` y `cesped_logros.json`. Los ajustes no: dependen de cada ordenador.
5. Mando: marca compatibilidad completa. Todo el juego y los menús se manejan con él; reconoce Xbox, PlayStation y Nintendo.
6. Empaqueta en Windows, cambia los números de `steam/subir.vdf` y súbelo con `steamcmd`.

En Steam Deck funciona la versión de Windows con Proton, así que basta un depósito de Windows.

## La demo de Steam

Es el mismo juego hasta la puerta del Claro: patio, Jardín y Huerto. El corte está en las dos listas de arriba de `js/demo.js`
(`regiones` y `utiles`). En el navegador se ve con `index.html?demo=1`.

- En Steam la demo es otra aplicación, con su número y su depósito. Su número va en `demo.steamAppId` de `juego.json`, y se sube con
  `steam/subir-demo.vdf`. El botón de la lista de deseados necesita también el `steamAppId` del juego completo.
- No da logros, como pide Valve. Lo conseguido se cuenta igual y el juego completo entrega esos logros al abrir la partida.
- La partida se guarda en `CortarCespedDemo`. El juego completo la copia la primera vez que se abre, si no hay otra propia.
  Eso ocurre dentro del mismo ordenador; la nube de Steam compartida con la demo no funciona hasta que sale el juego.
- El paquete lleva los archivos del juego entero: alguien con maña podría abrir el resto.

## Steam abierto

Falta probar con Steam abierto: que salten los logros y que aparezca la capa de Steam (Mayús + Tab). Con Electron la
capa a veces no se ve; `main.js` ya pone las dos opciones de Chromium que suele necesitar.
