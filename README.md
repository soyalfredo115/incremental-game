# Cortar césped (prototipo)

Juego incremental 3D para navegador: solo cortar césped, muchísimo, en un único mapa dividido en zonas.
Se empieza arrancándolo con las manos y se va comprando algo mejor: tijeras, hoz, guadaña, desbrozadora, podadora y tractor.
Está hecho con HTML, CSS y JS, con three.js empaquetado. No hay compilación, ni imágenes, ni archivos de sonido.

## Jugar

Abre `index.html` con doble clic. Si prefieres un servidor: `python -m http.server` y luego `http://localhost:8000`.

| Acción | Teclado y ratón | Mando | Táctil |
| --- | --- | --- | --- |
| Andar | W A S D | Palanca izquierda | Palanca |
| Mirar | Ratón | Palanca derecha | Arrastrar a la derecha |
| Cortar (mantén) | Clic o espacio | RT | Cortar |
| Conducir podadora y tractor | W / S, ratón o A / D | RT / LT o palancas | Palanca |
| Comprar herramienta, alcance, ritmo | 1, 2, 3 | Cruceta ↑ ← → | Tocar el botón |
| Cambiar de herramienta | Rueda, X y Z | LB / RB | Cambiar |
| Abrir la zona de al lado | E | A | Abrir |
| Cámara lejana, al conducir | C | Y | Cámara |
| Volver a crecer la zona | R | X | |
| Pausa y opciones | Esc / P | Start | Pausa |

La partida se guarda sola en el navegador cada 10 segundos, al comprar y al salir o pausar.

## Archivos

Scripts clásicos bajo `K`, sin módulos, para que abra desde `file://`. Medidas en metros: x al este, z al sur, y arriba.

- `campo.js`: las reglas del mapa. Zonas (nombre, colores, altura, flores), `PRECIOS`, corte y vallas. No dibuja nada.
- `herramientas.js`: `T.lista` tiene cada herramienta con su precio, radio y cadencia. Debajo, sus figuras y las manos.
- `jugador.js`: andar, conducir, las pasadas y las mejoras (`J.MEJORAS`). `vehiculos.js`: figura de la podadora y el tractor.
- `guardado.js`: la partida. `hierba.js`: dibuja las briznas. `escenario.js`: cielo, suelo, vallas y árboles.
- `efectos.js`: los recortes. `sonido.js`: todo el audio.
- `rendimiento.js`: los niveles `minima|baja|media|alta` y el ajuste automático. Para ver uno: `?calidad=media`.
- `entrada.js`, `interfaz.js`, `main.js`: controles, marcador y menú, cámara y bucle.

## Cómo aguanta tanto césped

- Hay una sola baldosa de hierba de 4 × 4 m en memoria, que se repite girada por todo el mapa.
- Cuanto más lejos está una mata, menos briznas se dibujan y más anchas son. Es un cambio continuo, sin saltos.
  El contador cuenta siempre las del detalle completo.
- Lo cortado vive en una textura para todo el mapa, con una celda cada 8 cm. En cada fotograma se sube solo el trozo que cambia.

## Pruebas

`node tests/juego.js [mano] [reglas] [dibujo] [bucle]` (necesita Playwright con Chromium).
Con `index.html?prueba=1` el bucle no arranca: `K.paso(dt)` avanza y `K.pinta()` dibuja.
