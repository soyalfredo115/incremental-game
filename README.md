# Cortar césped (prototipo)

Juego incremental 3D para navegador: solo cortar césped, muchísimo, en un único mapa dividido en zonas.
Está hecho con HTML, CSS y JS, con three.js empaquetado. No hay compilación, ni imágenes, ni archivos de sonido.

## Jugar

Abre `index.html` con doble clic. Si prefieres un servidor: `python -m http.server` y luego `http://localhost:8000`.

| Acción | Teclado y ratón | Mando | Táctil |
| --- | --- | --- | --- |
| Avanzar y retroceder | W / S | Palanca izquierda o gatillos | Palanca |
| Girar | Ratón o A / D | Las dos palancas | Palanca o arrastrar a la derecha |
| Abrir la zona de al lado | E | A | Abrir |
| Cámara cerca o lejos | C | Y | Cámara |
| Volver a crecer la zona | R | X | |
| Tamaño de la podadora (ajuste de prueba) | Rueda, + y − | LB / RB | |
| Pausa y opciones | Esc / P | Start | Pausa |

Todavía no guarda la partida: al recargar se empieza de nuevo. Solo se guardan las opciones.

## Archivos

Scripts clásicos bajo `K`, sin módulos, para que abra desde `file://`. Medidas en metros: x al este, z al sur, y arriba.

- `campo.js`: las reglas. Zonas (nombre, colores, altura, flores), `PRECIOS`, corte y vallas. No dibuja nada.
- `hierba.js`: dibuja las briznas. `escenario.js`: cielo, suelo, vallas y árboles.
- `podadora.js`: velocidad, giro, ancho de corte y su figura. `efectos.js`: los recortes. `sonido.js`: todo el audio.
- `rendimiento.js`: los niveles `minima|baja|media|alta` y el ajuste automático. Para ver uno: `?calidad=media`.
- `entrada.js`, `interfaz.js`, `main.js`: controles, marcador y menú, cámara y bucle.

## Cómo aguanta tanto césped

- Hay una sola baldosa de hierba de 4 × 4 m en memoria, que se repite girada por todo el mapa.
- Cuanto más lejos está una mata, menos briznas se dibujan y más anchas son. Es un cambio continuo, sin saltos.
  El contador cuenta siempre las del detalle completo.
- Lo cortado vive en una textura para todo el mapa, con una celda cada 8 cm. En cada fotograma se sube solo el trozo que cambia.

## Pruebas

`node tests/juego.js [reglas] [dibujo] [bucle]` (necesita Playwright con Chromium).
Con `index.html?prueba=1` el bucle no arranca: `K.paso(dt)` avanza y `K.pinta()` dibuja.
