class_name Datos
## Lo que saca herramientas/exporta.js del juego web: números, textos, figuras y el sitio de cada mata.
## Aquí van también las cuentas sueltas que usa todo el mundo.

static var d: Dictionary
static var mundo: Dictionary
static var bin: PackedByteArray

static func carga() -> void:
	d = JSON.parse_string(FileAccess.get_file_as_string("res://datos/juego.json"))
	mundo = JSON.parse_string(FileAccess.get_file_as_string("res://datos/mundo.json"))
	bin = abre("mundo")

## Un archivo .bin.gz de datos/, ya descomprimido.
static func abre(nombre: String) -> PackedByteArray:
	return FileAccess.get_file_as_bytes("res://datos/%s.bin.gz" % nombre).decompress_dynamic(-1, FileAccess.COMPRESSION_GZIP)

static func rgb(l: Array) -> Vector3:
	return Vector3(l[0], l[1], l[2])

## Acerca a → b de forma suave, igual a cualquier número de fotogramas por segundo.
static func sigue(a: float, b: float, ritmo: float, dt: float) -> float:
	return a + (b - a) * (1.0 - exp(-ritmo * dt))

static func puntos(n: float) -> String:
	var s := str(roundi(n))
	var sep := "." if Idioma.id == "es" else ","
	var i := s.length() - 3
	while i > 0:
		s = s.insert(i, sep)
		i -= 3
	return s

## Monedas para leer de un vistazo: 950, 12.400, 1,25 M.
static func monedas(n: float) -> String:
	n = floorf(n + 1e-6)
	for q in [[1e12, " B"], [1e9, " G"], [1e6, " M"]]:
		if n >= q[0]:
			var t := ("%.2f" % (floorf(n / q[0] * 100.0) / 100.0)).rstrip("0").rstrip(".")
			return (t.replace(".", ",") if Idioma.id == "es" else t) + q[1]
	return puntos(n)
