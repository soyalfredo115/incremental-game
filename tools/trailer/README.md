# Tráiler y vídeos cortos

Todo sale del juego de verdad, grabado fotograma a fotograma con el reloj parado: el vídeo queda fluido en cualquier
equipo y sale igual cada vez. Cuando cambie el arte, se vuelve a grabar con una orden.

```
node tools/trailer/montaje.js --graba si                      graba y monta todos los vídeos, en español y en inglés
node tools/trailer/montaje.js trailer-steam --graba si --fps 60   solo el tráiler, a 60 por segundo
node tools/trailer/captura.js guadana --foto 2.4 --ancho 960  una imagen, para probar una toma
```

- `guion.json`: el nombre del juego, el logo, la música, los planos de cada vídeo y sus rótulos. Es lo único que hay que
  tocar para cambiar un texto o un corte. `{matas}` se sustituye por las que tenga el mapa.
- `tomas.js`: cada toma, jugada dentro del juego. Se puede pedir solo un trozo: `captura.js manos:0.6-4.6`.
- `captura.js`: graba imagen, marcador y efectos de sonido. Los efectos se vuelven a tocar con `sonido.js`, sin prisa.
- `montaje.js`: corta, pone rótulos y música, y deja MP4 de 1920 × 1080 (o 1080 × 1920) con H.264 y AAC, como pide Steam.

Los vídeos quedan en `dist/trailer/videos`. Las tomas ya grabadas no se repiten: **borra `dist/trailer` si ha cambiado
el juego**. Si no está la pista de `musica`, suena la música del juego. Necesita Playwright con Chromium y ffmpeg.
