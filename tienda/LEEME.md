# Arte de la tienda (Lawnderland)

Todo sale del propio juego y de la letra Lilita One (OFL). Hace falta Playwright con Chromium. Desde esta carpeta:

1. `node logo.js` dibuja el logo en una y dos líneas (`logo.html` tiene el dibujo).
2. `python3 tomas.py && node tomas.js k.json` saca las tomas del mapa sin marcador, una por formato.
3. `node capsulas.js` monta las cápsulas, la biblioteca, los iconos y el fondo en `salida/`, con las medidas de Steam.
4. `node capturas.js [01 02…]` saca las capturas de la página a 1920 × 1080 en `salida/capturas/`.

El protagonista es el escarabajo del juego con pupilas añadidas (`tomas.py`). Hay que repetir 2 a 4 cuando cambie el aspecto del juego.
