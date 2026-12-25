extends Node
## Comprueba que todo se puede hacer con un mando y nada más: menú, ajustes, jugar, cortar, mejoras, pausa y desconexión.
##   godot --headless --path . res://pruebas/mando.tscn

var j: Juego
var _malo := 0

func _ready() -> void:
	Plataforma.monta()
	Plataforma._raiz = "user://mando/"
	DirAccess.make_dir_recursive_absolute(Plataforma._raiz)
	for f in DirAccess.get_files_at(Plataforma._raiz):
		DirAccess.remove_absolute(Plataforma._raiz + f)
	j = load("res://juego.tscn").instantiate()
	add_child(j)
	await _espera(3)
	await _todo()
	print("MANDO BIEN" if _malo == 0 else "MANDO CON %d FALLOS" % _malo)
	get_tree().quit(1 if _malo else 0)

func _mira(que: String, si: bool) -> void:
	print("  bien  " if si else "  MAL   ", que)
	if not si:
		_malo += 1

func _espera(n: int) -> void:
	for i in n:
		await get_tree().process_frame

func _boton(b: JoyButton, n := 2) -> void:
	for si: bool in [true, false]:
		var e := InputEventJoypadButton.new()
		e.button_index = b
		e.pressed = si
		e.pressure = 1.0 if si else 0.0
		Input.parse_input_event(e)
		await _espera(n)

func _eje(a: JoyAxis, v: float) -> void:
	var e := InputEventJoypadMotion.new()
	e.axis = a
	e.axis_value = v
	Input.parse_input_event(e)
	await _espera(1)

func _foco() -> Control:
	return get_viewport().gui_get_focus_owner()

func _todo() -> void:
	_mira("el menú empieza con un botón enfocado", _foco() is Button)
	await _boton(JOY_BUTTON_DPAD_RIGHT)
	await _boton(JOY_BUTTON_A)
	_mira("abre Ajustes", j.menu._abierto == "ajustes")
	_mira("el foco entra en los ajustes", _foco() != null and j.menu._paneles.is_ancestor_of(_foco()))
	await _boton(JOY_BUTTON_DPAD_DOWN)
	var c: String = Ajustes.a.calidad
	await _boton(JOY_BUTTON_DPAD_RIGHT)
	_mira("cambia la calidad (%s → %s)" % [c, Ajustes.a.calidad], c != Ajustes.a.calidad)
	await _boton(JOY_BUTTON_DPAD_LEFT)
	for i in 3:
		await _boton(JOY_BUTTON_DPAD_DOWN)
	var m: float = Ajustes.a.musica
	await _boton(JOY_BUTTON_DPAD_LEFT)
	_mira("baja la música (%.2f → %.2f)" % [m, Ajustes.a.musica], Ajustes.a.musica < m)
	var vistos := {}
	for i in 30:
		vistos[_foco()] = true
		await _boton(JOY_BUTTON_DPAD_DOWN, 1)
	_mira("se recorren todos los ajustes (%d controles)" % vistos.size(), vistos.size() >= 12)
	await _boton(JOY_BUTTON_B)
	_mira("B cierra los ajustes y el foco vuelve", j.menu._abierto == "" and _foco() is Button)
	await _boton(JOY_BUTTON_DPAD_RIGHT)
	await _boton(JOY_BUTTON_A)
	_mira("abre Logros", j.menu._abierto == "logros")
	await _boton(JOY_BUTTON_B)
	await _boton(JOY_BUTTON_DPAD_LEFT)
	await _boton(JOY_BUTTON_DPAD_LEFT)
	await _boton(JOY_BUTTON_A)
	_mira("Jugar empieza la partida", Juego.jugando)
	_mira("los dibujos son de mando", Entrada.mando)
	var a := Vector2(Jugador.x, Jugador.z)
	await _eje(JOY_AXIS_LEFT_Y, -1.0)
	await get_tree().create_timer(1.3).timeout
	await _eje(JOY_AXIS_LEFT_Y, 0.0)
	_mira("la palanca izquierda anda (%.1f m)" % a.distance_to(Vector2(Jugador.x, Jugador.z)), a.distance_to(Vector2(Jugador.x, Jugador.z)) > 1.5)
	var g := Jugador.giro
	await _eje(JOY_AXIS_RIGHT_X, 1.0)
	await get_tree().create_timer(0.3).timeout
	await _eje(JOY_AXIS_RIGHT_X, 0.0)
	_mira("la palanca derecha gira (%.2f)" % (Jugador.giro - g), absf(Jugador.giro - g) > 0.2)
	await _boton(JOY_BUTTON_A)
	_mira("A salta", Jugador.y > 0.0)
	Jugador.x = 0.0
	Jugador.z = 33.0
	Jugador.giro = 0.0
	Jugador.cabeceo = -0.8
	for i in 8:
		await _eje(JOY_AXIS_TRIGGER_RIGHT, 1.0)
		await get_tree().create_timer(0.35).timeout
		await _eje(JOY_AXIS_TRIGGER_RIGHT, 0.0)
		await _espera(2)
	_mira("R2 arranca hierba (%d matas)" % Jugador.carga.n, Jugador.carga.n > 5)
	Jugador.x = 5.5
	Jugador.z = 30.0
	Jugador.giro = -PI / 2.0
	await _boton(JOY_BUTTON_X)
	await get_tree().create_timer(1.6).timeout
	_mira("X vende en el molino (%d monedas)" % Eco.monedas, Eco.monedas > 5.0 and Jugador.carga.n == 0)
	Eco.monedas = 5000.0
	await _boton(JOY_BUTTON_Y)
	_mira("Y abre las mejoras", Juego.panel and j.tablero.visible)
	var antes := Eco.monedas
	await _boton(JOY_BUTTON_A)
	_mira("A compra (%d → %d)" % [antes, Eco.monedas], Eco.monedas < antes)
	_mira("el foco se queda en el panel", _foco() != null and j.tablero.is_ancestor_of(_foco()))
	var f := j.tablero._ficha
	await _boton(JOY_BUTTON_RIGHT_SHOULDER)
	_mira("R1 cambia de pestaña (%s → %s)" % [f, j.tablero._ficha], f != j.tablero._ficha)
	for i in 8:
		await _boton(JOY_BUTTON_RIGHT_SHOULDER)
		if j.tablero._ficha == "campos":
			break
	await _eje(JOY_AXIS_LEFT_Y, 1.0)
	await get_tree().create_timer(0.4).timeout
	await _eje(JOY_AXIS_LEFT_Y, 0.0)
	_mira("la lista de campos baja (%d)" % j.tablero._rollo.scroll_vertical, j.tablero._rollo.scroll_vertical > 50)
	await _boton(JOY_BUTTON_B)
	_mira("B cierra las mejoras", not Juego.panel and Juego.jugando)
	Eco.tiene.guadana = true
	var u: String = Jugador.util.id
	await _boton(JOY_BUTTON_RIGHT_SHOULDER)
	_mira("R1 cambia de herramienta (%s → %s)" % [u, Jugador.util.id], u != Jugador.util.id)
	await _boton(JOY_BUTTON_START)
	_mira("Options pausa", not Juego.jugando and j.menu.visible and _foco() is Button)
	await _boton(JOY_BUTTON_A)
	_mira("A continúa", Juego.jugando)
	Input.joy_connection_changed.emit(Entrada.aparato, false)
	await _espera(2)
	_mira("si se desconecta el mando, se pausa", not Juego.jugando)
	_mira("y la partida queda guardada", Guardado.hay())
	await _boton(JOY_BUTTON_A)
	for q in Mapa.campos:
		q.vendidas = q.total
		q.hecho = true
	Juego.final()
	await _espera(2)
	await _boton(JOY_BUTTON_A)
	_mira("A pasa de estación", Eco.vuelta() == 1 and Juego.jugando and not Juego.panel)
