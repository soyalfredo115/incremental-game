# Lawnderland en Godot

El mismo juego que la versión web, rehecho en Godot 4.8 como base para PS5. La versión web sigue siendo la de Steam, Android y
iPhone; esta carpeta no depende de ella al jugar, pero sí toma de allí los datos.

Se abre con Godot 4.8 (`project.godot`) y se ejecuta con F5. La primera vez tarda unos segundos en importar.

## Qué hay

| Carpeta | Qué es |
| --- | --- |
| `guiones/` | El juego. `juego.gd` monta el mundo y lleva el bucle; cada archivo hace una cosa y se llama como en `js/` |
| `sombras/` | Los sombreadores. `comun.gdshaderinc` lleva la luz y la niebla de todos |
| `datos/`, `sonido/` | Generados desde la versión web. No se tocan a mano |
| `herramientas/` | Los programas que los generan |
| `pruebas/` | Un robot que juega, una prueba de mando y las capturas |

### Traer cambios de la versión web

Campos, matas, precios, textos, modelos y dibujos salen de `js/`. Si allí cambian:

    cd godot
    NODE_PATH=$(npm root -g) node herramientas/exporta.js      # datos/
    node herramientas/sonido.js <carpeta con las canciones>    # sonido/, a partir de tools/sonido/exporta.js

Lo que cambie en las reglas (`js/*.js`) hay que pasarlo a mano al guion del mismo nombre.

## Pruebas

    godot --headless --path . res://pruebas/robot.tscn -- 75 0 a   # juega la primavera entera
    godot --headless --path . res://pruebas/mando.tscn             # todo el juego solo con mando
    godot --headless --path . res://pruebas/alcance.tscn           # se llega andando a cada mata
    LAWN_PRUEBA=1 godot --path . res://pruebas/fotos.tscn -- <carpeta>

El robot compra, abre y vende con las mismas palancas que el jugador, comprueba que no falte ni sobre una mata y que la partida
se guarda y se recupera igual. Ninguna prueba toca la partida de quien juega.

## Programa de Windows

    godot --headless --path . --export-release Windows salida/windows/Lawnderland.exe

Hacen falta las plantillas de exportación de Godot 4.8. En cada pull request que toque esta carpeta, `.github/workflows/godot.yml`
lo hace, lo abre en Windows y lo deja una semana en Artifacts.

## Para PS5

Las herramientas de PS5 para Godot solo se entregan con licencia de desarrollador de Sony. Sin ella no se puede compilar ni
probar en la consola, así que nada de lo de abajo está comprobado allí. Lo que depende de la consola está separado en
`guiones/plataforma.gd`; el resto del juego no se entera.

| Qué | Cómo está | Qué falta con el kit |
| --- | --- | --- |
| Mando | Se juega entero sin teclado, con los dibujos ✕ ○ □ △ | Vibración y gatillos propios del DualSense |
| Desconectar el mando | Pausa y guarda | Mostrar el aviso de la consola |
| Reposo y menú de la consola | Pausa y guarda al perder el foco | Confirmar que Godot avisa igual en PS5 |
| Partida guardada | Con firma y copia anterior, en `lee`, `escribe` y `borra` | Usar el guardado de Sony y el usuario que juega (`_raiz`) |
| Trofeos | Los logros ya llaman a `Plataforma.logro(id)` | Darlos de alta con esos mismos identificadores |
| Idioma | Español e inglés, según el sistema | Leerlo de la consola en `idioma` |
| Salir | El botón desaparece en consola | Nada |
| Rendimiento | Niveles en `guiones/calidad.gd` | Medir `alta` a 60 imágenes por segundo |

Los requisitos exactos de Sony son confidenciales: la lista sale de lo que cuentan en público otros estudios y hay que
repasarla con la documentación oficial.
