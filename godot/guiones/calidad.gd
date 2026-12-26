class_name Calidad
## Con cuánto detalle se dibuja. cerca y medio: metros hasta los que las matas llevan todas las hojas, y la mitad; lejos: hasta
## donde se dibuja una de cada 4, y luego una de cada 16; prado: hasta dónde se ve la hierba corta; arboles: a partir de
## dónde llevan la copa sencilla; sombra: metros de sombra; escala: puntos dibujados por punto de pantalla;
## mp: millones de puntos como mucho, para que una pantalla 4K no pida cuatro veces más que una normal.
## PS5: `alta` a 60 imágenes por segundo es el punto de partida; está sin medir en una consola.

const ORDEN: Array[String] = ["baja", "media", "alta", "ultra"]
const NIVELES := {
	"baja": { "cerca": 2.0, "medio": 14.0, "lejos": 55.0, "prado": 15.0, "arboles": 20.0, "sombra": 0.0, "escala": 0.6, "brillo": 0.0, "msaa": 0, "mp": 1.0 },
	"media": { "cerca": 7.0, "medio": 26.0, "lejos": 85.0, "prado": 23.0, "arboles": 45.0, "sombra": 38.0, "escala": 0.8, "brillo": 1.0, "msaa": 1, "mp": 2.0 },
	"alta": { "cerca": 13.0, "medio": 42.0, "lejos": 120.0, "prado": 32.0, "arboles": 75.0, "sombra": 60.0, "escala": 1.0, "brillo": 1.0, "msaa": 2, "mp": 3.7 },
	"ultra": { "cerca": 26.0, "medio": 75.0, "lejos": 190.0, "prado": 46.0, "arboles": 140.0, "sombra": 90.0, "escala": 1.0, "brillo": 1.0, "msaa": 2, "mp": 8.3 },
}
static var cal: Dictionary = NIVELES.alta
static var cual := "alta"

static func elige(c: String, vista: Viewport) -> void:
	cual = c if NIVELES.has(c) else "alta"
	cal = NIVELES[cual]
	mide(vista)
	vista.msaa_3d = cal.msaa
	for i in Modelos.arboledas.size():
		var o := Modelos.arboledas[i] as GeometryInstance3D
		if i % 2:
			o.visibility_range_begin = cal.arboles
		else:
			o.visibility_range_end = cal.arboles
	Matas.repasa()
	Prado.radio(cal.prado)
	Luz.calidad(cal)

## Cuántos puntos se dibujan, según el nivel y el tamaño de la ventana.
static func mide(vista: Viewport) -> void:
	var v := Vector2((vista as Window).size) if vista is Window else vista.get_visible_rect().size
	var k := clampf(sqrt(cal.mp * 1e6 / maxf(v.x * v.y, 1.0)), 0.3, cal.escala)
	vista.scaling_3d_scale = k
	vista.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR if k < 1.0 else Viewport.SCALING_3D_MODE_BILINEAR

static var _t := 0.0
static var _n := 0
static var _lentos := 0

## Con la calidad automática: si van dos tandas seguidas de 3 segundos por debajo de 50 imágenes, baja un nivel. No vuelve a
## subir, para no ir y venir.
static func vigila(real: float, vista: Viewport) -> void:
	if Ajustes.a.calidad != "auto" or cual == "baja" or (Engine.max_fps > 0 and Engine.max_fps < 55) or real > 0.5:
		return
	_t += real
	_n += 1
	if _t < 3.0:
		return
	_lentos = _lentos + 1 if _n / _t < 50.0 else 0
	_t = 0.0
	_n = 0
	if _lentos > 1:
		_lentos = 0
		elige(ORDEN[ORDEN.find(cual) - 1], vista)
