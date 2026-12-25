class_name Plataforma
## Lo único que cambia entre el PC y una consola. El resto del juego nunca toca archivos, trofeos ni cuentas: lo pide aquí.
## Para PS5 se cambia el cuerpo de estas funciones por las llamadas del kit de Sony; los nombres y lo que devuelven, no.
## Lo que falta por conectar allí está en LEEME.md → «Para PS5».

static var nombre := "pc"
static var puede_salir := true
static var _raiz := "user://" ## en consola, la carpeta del usuario que ha empezado la partida

static func monta() -> void:
	if OS.has_feature("ps5"):
		nombre = "ps5"
		puede_salir = false # en consola se sale con el botón de la consola

## Lo guardado con ese nombre, o vacío. Si lo último se quedó a medio escribir, vale la copia anterior.
static func lee(clave: String) -> PackedByteArray:
	for f in [_raiz + clave + ".sav", _raiz + clave + ".ant"]:
		if FileAccess.file_exists(f):
			var b := FileAccess.get_file_as_bytes(f)
			if b.size() > 32 and _firma(b.slice(32)) == b.slice(0, 32):
				return b.slice(32)
	return PackedByteArray()

## Escribe aparte y cambia el nombre al final: un corte de luz nunca deja la partida rota.
static func escribe(clave: String, datos: PackedByteArray) -> bool:
	var f := FileAccess.open(_raiz + clave + ".tmp", FileAccess.WRITE)
	if not f:
		return false
	f.store_buffer(_firma(datos))
	f.store_buffer(datos)
	f.close()
	if f.get_error() != OK:
		return false
	var d := DirAccess.open(_raiz)
	if d.file_exists(clave + ".sav"):
		if d.file_exists(clave + ".ant"):
			d.remove(clave + ".ant")
		d.rename(clave + ".sav", clave + ".ant")
	return d.rename(clave + ".tmp", clave + ".sav") == OK

static func borra(clave: String) -> void:
	var d := DirAccess.open(_raiz)
	for e: String in [".sav", ".ant", ".tmp"]:
		if d.file_exists(clave + e):
			d.remove(clave + e)

static func _firma(b: PackedByteArray) -> PackedByteArray:
	var h := HashingContext.new()
	h.start(HashingContext.HASH_SHA256)
	h.update(b)
	return h.finish()

## Se acaba de ganar un logro. Los identificadores (js/logros.js) no cambian nunca: son los de los trofeos.
static func logro(_id: String) -> void:
	pass

static func vibra(fuerza: float, ms: float) -> void:
	if Entrada.mando:
		Input.start_joy_vibration(Entrada.aparato, fuerza * 0.6, fuerza, ms / 1000.0)

static func idioma() -> String:
	return OS.get_locale_language()
