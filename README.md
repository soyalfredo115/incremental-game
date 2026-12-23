# Cortar césped (prototipo)

Juego incremental 3D en Godot: solo cortar césped, muchísimo, en un único mapa dividido en zonas.
Este prototipo prueba dos cosas: que cortar se sienta bien y que el mapa aguante millones de briznas.

## Cómo jugarlo

1. Descarga [Godot 4.8](https://godotengine.org/download) (versión estándar, sin .NET).
2. En Godot: **Importar** y elige el archivo `project.godot` de esta carpeta.
3. Pulsa **F5**.

| Control | Acción |
| --- | --- |
| W / S | Avanzar y retroceder |
| Ratón o A / D | Girar |
| E | Abrir la zona que tienes delante, si te alcanza el césped |
| Rueda del ratón | Cambiar el tamaño de la podadora (ajuste de prueba) |
| C | Cambiar entre primera persona y cámara aérea |
| R | Hacer crecer de nuevo la zona en la que estás |
| Esc | Soltar el ratón |

## Dónde tocar

- **Zonas** (nombre, colores, altura, flores), **precios** y tamaño: nodo `Field` de `scenes/main.tscn`.
- **Podadora** (velocidad, giro, ancho de corte): nodo `Mower`.
- **Densidad y rendimiento**: constantes de `scripts/grass_library.gd`. Si va lento, baja `LOD_DISTANCES`.

## Cómo aguanta tanto césped

- En memoria solo hay cuatro baldosas distintas de 4 × 4 m, que se repiten por todo el mapa.
- De lejos se dibujan menos briznas pero más anchas. El contador cuenta siempre las del nivel completo.
- Lo cortado se guarda en una textura por zona que lee el shader, sin tocar las briznas una a una.
- El sonido se genera por código; no hay archivos de terceros.
