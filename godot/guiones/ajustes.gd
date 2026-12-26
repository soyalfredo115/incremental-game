class_name Ajustes
## Lo que elige cada jugador en el menú. Se guarda aparte de la partida: no se pierde al empezar de nuevo.

static var a := { "calidad": "auto", "volumen": 0.7, "musica": 0.5, "ambiente": 0.6, "sens": 1.0, "fps": false, "idioma": "auto", "fov": 68.0, "limite": 0, "invierte": false, "vibra": true, "sacude": true, "completa": true, "teclas": {} }

static func carga() -> void:
	var b := Plataforma.lee("ajustes")
	if b.size():
		var d: Variant = bytes_to_var(b)
		if d is Dictionary:
			for k in d:
				if a.has(k) and typeof(a[k]) == typeof(d[k]):
					a[k] = d[k]
	for k in a.teclas:
		if Entrada.FABRICA.has(k):
			Entrada.teclas[k] = a.teclas[k]

static func guarda() -> void:
	Plataforma.escribe("ajustes", var_to_bytes(a))

static func pon(k: String, v: Variant, vista: Viewport) -> void:
	a[k] = v
	aplica(vista, k)
	guarda()

## Aplica un ajuste, o todos si no se dice cuál.
static func aplica(vista: Viewport, k := "") -> void:
	if k in ["", "idioma"]:
		Idioma.id = a.idioma if a.idioma != "auto" else ("es" if Plataforma.idioma() == "es" else "en")
	if k in ["", "calidad"]:
		Calidad.elige("alta" if a.calidad == "auto" else a.calidad, vista)
	if k in ["", "limite"]:
		Engine.max_fps = a.limite
	if k in ["", "completa"] and Plataforma.puede_salir and DisplayServer.get_name() != "headless" and not OS.has_environment("LAWN_PRUEBA"):
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if a.completa else DisplayServer.WINDOW_MODE_MAXIMIZED)
	Entrada.sens = a.sens
	Entrada.invierte = a.invierte
	Sonido.volumen = a.volumen
	Sonido.musica = a.musica
	Sonido.ambiente = a.ambiente
	Sonido.pon()
