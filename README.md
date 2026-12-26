# Lawnderland

Juego incremental 3D en primera persona: un solo mapa con un granero en medio, dieciséis campos y 1.084.409 matas de
césped. Se arrancan a mano, se llevan en la mochila a un molino que las paga y se gastan las monedas en mejoras,
herramientas y bichos de cuerda que trabajan solos. El nombre es provisional: `K.TITULO` en `idioma.js`, el `<title>` y el logo.
Está hecho con HTML, CSS y JS, con three.js empaquetado. No hay compilación ni archivos de sonido.

## Jugar

Abre `index.html` con doble clic. Si prefieres un servidor: `python -m http.server` y luego `http://localhost:8000`.

| Acción | Teclado y ratón | Mando | Táctil |
| --- | --- | --- | --- |
| Andar, correr | W A S D, Mayús | Palanca izquierda, LT o L3 | Palanca (a fondo corre) |
| Mirar | Ratón | Palanca derecha | Arrastrar a la derecha |
| Arrancar, usar la herramienta | Clic o F | RT | Botón grande (al arrastrarlo también apunta) o toque corto |
| Menús | Ratón | Cruceta o palanca, A y B; LB / RB cambian de pestaña | Tocar |
| Vender, abrir, comprar, reparar | E | X | Usar |
| Saltar | Espacio | A | Saltar |
| Mejoras y plano | Tab o Q | Y | Mejoras |
| Cambiar de herramienta | 1 a 6, rueda, X y Z | LB / RB | Cambiar |
| Pausa y opciones | Esc / P | Start | Pausa |

La partida se guarda sola en el navegador cada 15 segundos, al comprar y al salir o pausar.

## Cómo va

1. Arrancar matas hasta llenar la mochila (20 al empezar) y echarlas al molino (en el código, `embudo`).
2. Comprar mejoras: hay 28, casi todas de muchos niveles.
3. Vaciar un campo da un premio para siempre y, en siete de ellos, la llave de una puerta. Debajo aparece un mosaico.
4. En el granero se compran herramientas. Unas dejan las matas sueltas (guadaña, tirachinas), otras las recogen
   (rastrillo, tragahojas) y el cortacésped hace las dos cosas.
5. Los bichos averiados se reparan: el escarabajo corta (`segador`), el caracol hace balas (`recogedor`) y la hormiga
   las lleva al molino (`cargador`).
6. Entre la hierba hay 51 figuritas (tres por campo, +2 % de monedas cada una), dientes de león que revientan en cadena y un topo.
   Cada región tiene además una mata gigante que se arranca a tirones y da semillas, y cada estación algo propio.
7. Con todo vacío, la palanca del granero trae la estación siguiente: el mapa crece y cambia de color, cada mata vale el
   doble y se ganan semillas para ventajas permanentes. Monedas, mejoras, puertas, molinos y bichos vuelven a empezar;
   herramientas y hallazgos se quedan. Al acabar el invierno se cierra el año, y se puede seguir.

Duración medida con un robot que no descansa ni se equivoca: 44 minutos la primera estación y 20, 22 y 28 las siguientes.
Una persona tardará bastante más; está sin medir.

Las teclas se cambian en Ajustes. El programa de PC para Steam está en `desktop/` (ver `desktop/LEEME.md`).

## Archivos

Scripts clásicos bajo `K`, sin módulos, para que abra desde `file://`. Medidas en metros: x al este, z al sur, y arriba.

- `mapa.js`: regiones, campos (`M.campos`: tamaño, dureza, valor, premio y colores), puertas, alturas y choques.
- `matas.js`: el estado de cada mata (plantada, suelta o fuera) y su dibujo.
- `economia.js`: `E.lista` tiene cada mejora con su precio y su efecto. Monedas, premios y temporadas.
- `faros.js`: los rayos de luz que marcan lo último que queda en un campo.
- `manos.js`: los guantes (una sola piel esculpida al cargar), la manga y el puñado de hierba.
- `herramientas.js`: la lista de herramientas y sus figuras. `jugador.js`: qué hace cada una, andar, cargar y vender.
- `cosas.js`: embudos, puertas, llaves, puestos del granero, fuentes, cofres y balas. `robots.js`: los ayudantes.
- `escenario.js`: cielo, terreno, montes, vallas, faroles y granero. `plantas.js`: árboles, arbustos, rocas y flores.
  `prado.js`: la hierba corta que cubre el suelo cerca del jugador (no se corta).
- Aspecto: pintado a mano y muy vivo (verdes lima, cielo turquesa, madera con veta, metal naranja y verde con tornillos).
  Los materiales con manchas y veta salen de `U.mate`, `U.madera` y `U.metal` en `util.js`.
- `brillo.js`: el último paso del dibujo (resplandor, velo del sol y color); lo llevan los niveles con `brillo` en rendimiento.js. `cueva.js`: la cueva y su
  oscuridad. `gigantes.js`: la mata enorme de cada región, que da semillas. `clima.js`: lo propio de cada estación (claro de sol, remolino, hielo).
- `estaciones.js`: los colores, luces y lo que cae en cada estación. `hallazgos.js`: las figuritas y su vitrina. `sorpresas.js`:
  dientes de león y topo. `mosaicos.js`: los dibujos de debajo de la hierba. `molinos.js` y `bichos.js`: sus figuras.
- `idioma.js`: español e inglés. Todo texto pasa por `K.tr`; `K.Idioma.faltan` dice qué queda sin traducir.
- `ambiente.js`: polen, mariposas y briznas que saltan.
- Sonido, todo calculado por código (sin grabaciones ni música de otros, así que no hay licencias que pagar):
  `sonido_banco.js` fabrica cada muestra, `sonido_musica.js` tiene escritas las canciones (una por zona y la del menú) y
  `sonido.js` mezcla: el juego llama a `S.mata(n)`, `S.fiesta('llave')`…, y los pasos, motores, bichos y aves los mira
  él solo. Para una canción de una zona nueva basta con darle el mismo nombre que la región. `S.estado()` dice qué suena.
- Los textos del juego, los justos: nada que explique lo que ya se ve (lo pidió Alfredo).
- `paleta.js`: junta en una sola malla las piezas mates de distinto color (dentro de `U.funde`). `demo.js`: el corte y el final de la demo de Steam.
- `guardado.js`: la partida (`cesped_partida2`). `rendimiento.js`: niveles `minima|baja|media|alta|ultra` y ajuste automático.
- `plataforma.js`: guardar, logros, vibrar, pantalla y salir, según dónde se juegue. `logros.js`: la lista.
- `mando.js`: lee el mando, recorre los menús con él y vibra.
- `entrada.js`, `interfaz.js`, `main.js`: controles, marcador y panel, cámara y bucle.

Las matas se dibujan por trozos de 12 × 12 m, con cuatro figuras según la distancia (de lejos, una de cada 4 o de cada 16, más gordas). Más allá de `lejos` se
juntan en cuadros de 48 m. Un trozo solo se rehace cuando algo cambia en él, con un tope de tiempo por fotograma, y los vuelos los calcula la tarjeta gráfica.

## En el teléfono

`js/tactil.js` y `css/tactil.css` llevan los controles y la pantalla pequeña; `movil/` es la aplicación de Android y iPhone (ver `movil/LEEME.md`).
Con `U.movil` las figuras se hacen con menos caras y `rendimiento.js` usa niveles propios.

## Pruebas

`node tests/juego.js [mano] [utiles] [robots] [guardado] [dibujo] [bucle] [mando] [extras] [lleno] [tactil] [demo]` (necesita Playwright con Chromium).
`node tests/sonido.js` prueba el sonido, y `node tools/sonido/exporta.js <carpeta> [canción | canciones | trailer | efectos]` lo saca a WAV.
Con `index.html?prueba=1` el bucle no arranca: `K.paso(dt)` avanza y `K.pinta()` dibuja. Para ver un nivel: `?calidad=media`.
