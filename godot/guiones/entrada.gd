class_name Entrada
## Teclado, ratón y mando reducidos a unas pocas acciones. Los nombres son los de Ajustes → Teclas.

const FABRICA := { "adelante": KEY_W, "atras": KEY_S, "izquierda": KEY_A, "derecha": KEY_D, "correr": KEY_SHIFT, "saltar": KEY_SPACE, "cortar": KEY_F, "usar": KEY_E, "mejoras": KEY_TAB, "mas": KEY_X, "menos": KEY_Z }
const OTRAS := { "adelante": KEY_UP, "atras": KEY_DOWN, "izquierda": KEY_LEFT, "derecha": KEY_RIGHT, "mejoras": KEY_Q, "pausa": KEY_ESCAPE }
const MANDO := { "saltar": [JOY_BUTTON_A], "usar": [JOY_BUTTON_X], "mejoras": [JOY_BUTTON_Y, JOY_BUTTON_BACK, JOY_BUTTON_TOUCHPAD], "pausa": [JOY_BUTTON_START], "mas": [JOY_BUTTON_RIGHT_SHOULDER, JOY_BUTTON_DPAD_RIGHT], "menos": [JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_DPAD_LEFT] }
const NOMBRES := { "adelante": "Adelante", "atras": "Atrás", "izquierda": "Izquierda", "derecha": "Derecha", "correr": "Correr", "saltar": "Saltar", "cortar": "Arrancar", "usar": "Usar", "mejoras": "Mejoras", "mas": "Herramienta siguiente", "menos": "Herramienta anterior" }

static var teclas: Dictionary = FABRICA.duplicate()
static var mando := false ## lo último que se ha tocado es un mando
static var aparato := 0
static var sens := 1.0
static var invierte := false
static var mueve := Vector2.ZERO ## x a la derecha, y adelante
static var gira := Vector2.ZERO  ## radianes de este fotograma
static var usa := false          ## ¿se mantiene pulsado cortar?
static var clic := false         ## ¿se acaba de pulsar? Lo apaga quien lo use
static var corre := false
static var _raton := Vector2.ZERO
static var _antes := false
static var _trota := false
static var _rueda := 0

static func monta() -> void:
	for a in FABRICA.keys() + ["pausa", "util1", "util2", "util3", "util4", "util5", "util6"]:
		if not InputMap.has_action(a):
			InputMap.add_action(a)
	for q: Array in [["ui_accept", JOY_BUTTON_A], ["ui_cancel", JOY_BUTTON_B]]: # Godot no los trae puestos
		var e := InputEventJoypadButton.new()
		e.button_index = q[1]
		e.device = -1
		InputMap.action_add_event(q[0], e)
	aplica()

static func aplica() -> void:
	for a in FABRICA.keys() + ["pausa"]:
		InputMap.action_erase_events(a)
		if teclas.has(a):
			_tecla(a, teclas[a])
		if OTRAS.has(a) and not teclas.values().has(OTRAS[a]):
			_tecla(a, OTRAS[a])
		for b in MANDO.get(a, []):
			var e := InputEventJoypadButton.new()
			e.button_index = b
			e.device = -1
			InputMap.action_add_event(a, e)
	for i in 6:
		InputMap.action_erase_events("util%d" % (i + 1))
		_tecla("util%d" % (i + 1), KEY_1 + i)

static func _tecla(a: String, c: int) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = c as Key
	InputMap.action_add_event(a, e)

## Pone una tecla a una acción; si ya la usaba otra, se intercambian. false si es de las fijas.
static func asigna(a: String, c: int) -> bool:
	if c == KEY_ESCAPE or (c >= KEY_0 and c <= KEY_9) or c == KEY_META or (c >= KEY_F1 and c <= KEY_F12):
		return false
	for b in teclas:
		if b != a and teclas[b] == c:
			teclas[b] = teclas[a]
	teclas[a] = c
	aplica()
	return true

static func rotulo(c: int) -> String:
	var r: String = { KEY_SPACE: "Espacio", KEY_SHIFT: "Mayús", KEY_CTRL: "Ctrl", KEY_ENTER: "Intro", KEY_BACKSPACE: "Retroceso", KEY_UP: "↑", KEY_DOWN: "↓", KEY_LEFT: "←", KEY_RIGHT: "→" }.get(c, "")
	return Idioma.tr_(r) if r else OS.get_keycode_string(DisplayServer.keyboard_get_keycode_from_physical(c as Key) if DisplayServer.get_name() != "headless" else c as Key)

## Qué dibujo lleva el botón de esa acción en el mando que se está usando.
static func dibujo(a: String) -> String:
	if not mando:
		return rotulo(teclas[a])
	return { "playstation": { "usar": "□", "mejoras": "△" }, "nintendo": { "usar": "Y", "mejoras": "X" }, "xbox": { "usar": "X", "mejoras": "Y" } }[marca()].get(a, "")

static func marca() -> String:
	var n := Input.get_joy_name(aparato).to_lower()
	if Plataforma.nombre == "ps5" or n.contains("sony") or n.contains("dualsense") or n.contains("dualshock") or n.contains("playstation") or n.contains("ps4") or n.contains("ps5"):
		return "playstation"
	return "nintendo" if n.contains("nintendo") or n.contains("switch") or n.contains("joy-con") else "xbox"

## Todo lo que llega del jugador pasa por aquí para saber con qué está jugando.
static func oye(e: InputEvent) -> void:
	if e is InputEventJoypadButton or (e is InputEventJoypadMotion and absf(e.axis_value) > 0.35):
		mando = true
		aparato = e.device
	elif e is InputEventKey or e is InputEventMouseButton or (e is InputEventMouseMotion and e.relative.length() > 4.0):
		mando = false
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		_raton += e.relative.limit_length(200.0)
	elif e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP:
			_rueda = 1
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_rueda = -1

static func limpia() -> void:
	mueve = Vector2.ZERO
	gira = Vector2.ZERO
	usa = false
	clic = false
	_raton = Vector2.ZERO
	_rueda = 0
	_antes = true

## Zona muerta redonda, para que las diagonales no se enganchen a los ejes.
static func _palanca(x: JoyAxis, y: JoyAxis, curva: float) -> Vector2:
	var v := Vector2(Input.get_joy_axis(aparato, x), Input.get_joy_axis(aparato, y))
	var l := v.length()
	return Vector2.ZERO if l < 0.17 else v / l * pow(minf(1.0, (l - 0.17) / 0.79), curva)

static func rueda() -> int:
	var r := _rueda
	_rueda = 0
	return r

static func lee(dt: float) -> void:
	var izq := _palanca(JOY_AXIS_LEFT_X, JOY_AXIS_LEFT_Y, 1.0)
	var der := _palanca(JOY_AXIS_RIGHT_X, JOY_AXIS_RIGHT_Y, 1.7)
	mueve = Vector2(Input.get_action_strength("derecha") - Input.get_action_strength("izquierda") + izq.x, Input.get_action_strength("adelante") - Input.get_action_strength("atras") - izq.y).clamp(-Vector2.ONE, Vector2.ONE)
	gira = Vector2(-_raton.x * 0.0022 - der.x * 3.0 * dt, -_raton.y * 0.002 - der.y * 2.0 * dt) * sens
	if invierte:
		gira.y = -gira.y
	_raton = Vector2.ZERO
	if Input.is_joy_button_pressed(aparato, JOY_BUTTON_LEFT_STICK):
		_trota = true
	if izq == Vector2.ZERO:
		_trota = false
	corre = _trota or Input.is_action_pressed("correr") or Input.get_joy_axis(aparato, JOY_AXIS_TRIGGER_LEFT) > 0.4
	usa = Input.is_action_pressed("cortar") or Input.get_joy_axis(aparato, JOY_AXIS_TRIGGER_RIGHT) > 0.3 or (Input.mouse_mode == Input.MOUSE_MODE_CAPTURED and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT))
	if usa and not _antes:
		clic = true
	elif not usa:
		clic = false
	_antes = usa
