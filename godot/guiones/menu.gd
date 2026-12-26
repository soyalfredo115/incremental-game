class_name Menu
extends Control
## El menú: el nombre arriba, los botones en fila abajo y el molino en medio, sin nada delante. Todo se maneja con mando.

var _botones: BoxContainer
var _paneles: Control
var _rollo: ScrollContainer
var _logo: TextureRect
var _abierto := ""
var _borra := false
var _escucha := "" ## la acción que está esperando tecla

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(0.02, 0.16, 0.17, 0.0), Color(0.02, 0.16, 0.17, 0.6)])
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill_to = Vector2(0, 1)
	var f := TextureRect.new()
	f.texture = t
	f.stretch_mode = TextureRect.STRETCH_SCALE
	f.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	f.anchor_top = 0.62
	f.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(f)
	_logo = TextureRect.new()
	_logo.texture = load("res://imagenes/logo.webp")
	_logo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_logo.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(_logo)
	_logo.set_anchors_and_offsets_preset(PRESET_CENTER_TOP)
	_logo.offset_left = -700
	_logo.offset_right = 700
	_logo.offset_top = 56
	_logo.offset_bottom = 290
	_paneles = Control.new()
	_paneles.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_paneles.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(_paneles)
	_botones = Estilo.fila(16)
	add_child(_botones)
	_botones.set_anchors_and_offsets_preset(PRESET_CENTER_BOTTOM)
	_botones.grow_horizontal = GROW_DIRECTION_BOTH
	_botones.grow_vertical = GROW_DIRECTION_BEGIN
	_botones.offset_bottom = -64
	_botones.offset_top = -64

func abre() -> void:
	show()
	_abierto = ""
	_borra = false
	Estilo.vacia(_paneles)
	_logo.show()
	pinta()
	_botones.get_child(0).grab_focus()

func pinta() -> void:
	var foco := -1
	for i in _botones.get_child_count():
		if _botones.get_child(i).has_focus():
			foco = i
	Estilo.vacia(_botones)
	_boton("Continuar" if Juego.sigue else "Jugar", Juego.juega, true)
	if Juego.sigue:
		_boton("¿Borrar la partida?" if _borra else "Empezar de nuevo", _nueva)
	_boton("Ajustes", _alterna.bind("ajustes"))
	_boton("Logros", _alterna.bind("logros"))
	if Plataforma.puede_salir:
		_boton("Salir", Juego.sal)
	if foco >= 0 and foco < _botones.get_child_count():
		_botones.get_child(foco).grab_focus()

func _boton(t: String, f: Callable, grande := false) -> void:
	var b := Estilo.boton(Idioma.tr_(t), 33 if grande else 27, func() -> void:
		Sonido.boton()
		f.call(), Estilo.ORO if grande else Estilo.NOCHE, Estilo.TINTA if grande else Estilo.CREMA)
	b.custom_minimum_size = Vector2(330 if grande else 200, 78)
	_botones.add_child(b)

func _nueva() -> void:
	if not _borra:
		_borra = true
		pinta.call_deferred()
		return
	_borra = false
	Guardado.borra()
	Juego.juega()

## Cierra lo que haya desplegado. false si no había nada.
func vuelve() -> bool:
	if _escucha:
		_escucha = ""
		_alterna("ajustes", true)
		return true
	if _borra:
		_borra = false
		pinta()
		return true
	if not _abierto:
		return false
	var i := 1 if not Juego.sigue else 2
	i += 1 if _abierto == "logros" else 0
	_cierra()
	_botones.get_child(i).grab_focus()
	return true

func _cierra() -> void:
	_abierto = ""
	Estilo.vacia(_paneles)
	_logo.show()

func _alterna(que: String, otra_vez := false) -> void:
	if _abierto == que and not otra_vez:
		_cierra()
		return
	_cierra()
	_abierto = que
	_logo.hide()
	var ancho := 760.0 if que == "ajustes" else 1280.0
	var p := Estilo.panel(Estilo.PAPEL, 26, 26, 20)
	p.mouse_filter = MOUSE_FILTER_STOP
	_paneles.add_child(p)
	p.set_anchors_and_offsets_preset(PRESET_CENTER_TOP)
	p.anchor_bottom = 1.0
	p.offset_left = -ancho / 2.0
	p.offset_right = ancho / 2.0
	p.offset_top = 56
	p.offset_bottom = -176
	_rollo = ScrollContainer.new()
	_rollo.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_rollo.follow_focus = true
	p.add_child(_rollo)
	var m := MarginContainer.new()
	m.size_flags_horizontal = SIZE_EXPAND_FILL
	for e in ["left", "right", "top", "bottom"]:
		m.add_theme_constant_override("margin_" + e, 14)
	_rollo.add_child(m)
	if que == "ajustes":
		_ajustes(m)
	else:
		_logros(m)

# ------------------------------------------------------------------ ajustes

func _ajustes(m: Control) -> void:
	var v := Estilo.fila(10, true)
	m.add_child(v)
	_elige(v, "Idioma", "idioma", [["auto", "Automático"], ["es", "Español"], ["en", "English"]])
	_elige(v, "Calidad", "calidad", [["auto", "Automática"], ["baja", "Baja"], ["media", "Media"], ["alta", "Alta"], ["ultra", "Ultra"]])
	if Plataforma.puede_salir:
		_elige(v, "Pantalla completa", "completa", [[false, "No"], [true, "Sí"]])
		_elige(v, "Límite de FPS", "limite", [[0, "No"], [30, "30"], [60, "60"], [120, "120"], [144, "144"]])
	_desliza(v, "Música", "musica", 0.0, 1.0)
	_desliza(v, "Sonido", "volumen", 0.0, 1.0)
	_desliza(v, "Ambiente", "ambiente", 0.0, 1.0)
	_desliza(v, "Sensibilidad", "sens", 0.3, 2.5)
	_desliza(v, "Campo de visión", "fov", 55.0, 95.0)
	_elige(v, "Invertir vertical", "invierte", [[false, "No"], [true, "Sí"]])
	_elige(v, "Vibración", "vibra", [[false, "No"], [true, "Sí"]])
	_elige(v, "Mover la cámara", "sacude", [[false, "No"], [true, "Sí"]])
	_elige(v, "Ver FPS", "fps", [[false, "No"], [true, "Sí"]])
	if Plataforma.puede_salir:
		var t := Estilo.texto(Idioma.tr_("Teclas"), 28)
		v.add_child(t)
		for a: String in Entrada.NOMBRES:
			var b := Estilo.boton("…" if _escucha == a else Entrada.rotulo(Entrada.teclas[a]), 25, func() -> void:
				_escucha = a
				_alterna.call_deferred("ajustes", true))
			b.custom_minimum_size.x = 180
			_linea(v, Entrada.NOMBRES[a], b)
			if _escucha == a:
				b.grab_focus.call_deferred()
		v.add_child(Estilo.boton(Idioma.tr_("Restablecer"), 25, func() -> void:
			Entrada.teclas = Entrada.FABRICA.duplicate()
			_teclas_puestas()))
	if not _escucha:
		_primero(v)

func _teclas_puestas() -> void:
	Entrada.aplica()
	Ajustes.pon("teclas", Entrada.teclas.duplicate(), get_viewport())
	var y := _rollo.scroll_vertical
	_alterna("ajustes", true)
	_rollo.set_deferred("scroll_vertical", y)

func _primero(o: Node) -> bool:
	for h in o.get_children():
		if (h is Control and h.focus_mode == FOCUS_ALL and h.is_visible_in_tree()) or _primero(h):
			if h is Control and h.focus_mode == FOCUS_ALL:
				h.grab_focus.call_deferred()
			return true
	return false

func _linea(v: Control, t: String, o: Control) -> void:
	var f := Estilo.fila(20)
	var l := Estilo.texto(Idioma.tr_(t), 26)
	l.size_flags_horizontal = SIZE_EXPAND_FILL
	l.size_flags_vertical = SIZE_SHRINK_CENTER
	f.add_child(l)
	f.add_child(o)
	f.custom_minimum_size.y = 60
	v.add_child(f)

## Un botón con el valor puesto: pulsarlo, o izquierda y derecha, pasa al siguiente.
func _elige(v: Control, t: String, k: String, l: Array) -> void:
	var b := Estilo.boton("", 25)
	var pasa := func(d: int) -> void:
		var i := 0
		for j in l.size():
			if l[j][0] == Ajustes.a[k]:
				i = j
		i = posmod(i + d, l.size())
		if d:
			Sonido.boton()
			Ajustes.pon(k, l[i][0], get_viewport())
			if k == "idioma":
				pinta()
				_alterna.call_deferred("ajustes", true)
			elif k == "vibra":
				Plataforma.vibra(0.6, 160.0)
		b.text = "‹   %s   ›" % Idioma.tr_(l[i][1])
	b.pressed.connect(pasa.bind(1))
	b.gui_input.connect(func(e: InputEvent) -> void:
		for q: Array in [["ui_left", -1], ["ui_right", 1]]:
			if e.is_action_pressed(q[0], true):
				pasa.call(q[1])
				b.accept_event())
	b.custom_minimum_size.x = 330
	pasa.call(0)
	_linea(v, t, b)

func _desliza(v: Control, t: String, k: String, a: float, b: float) -> void:
	var s := HSlider.new()
	s.min_value = a
	s.max_value = b
	s.step = (b - a) / 20.0
	s.value = Ajustes.a[k]
	s.custom_minimum_size = Vector2(330, 44)
	s.size_flags_vertical = SIZE_SHRINK_CENTER
	s.add_theme_stylebox_override("focus", Estilo.tema.get_stylebox("focus", "Button"))
	s.value_changed.connect(func(x: float) -> void:
		Ajustes.pon(k, x, get_viewport())
		if k != "musica":
			Sonido.boton())
	_linea(v, t, s)

# ------------------------------------------------------------------ logros

func _logros(m: Control) -> void:
	var v := Estilo.fila(18, true)
	m.add_child(v)
	v.add_child(Estilo.texto("%d / %d" % [Logros.ya.size(), Datos.d.logros.size()], 28, Estilo.SUAVE))
	var g := GridContainer.new()
	g.columns = 2
	g.add_theme_constant_override("h_separation", 30)
	g.add_theme_constant_override("v_separation", 18)
	v.add_child(g)
	for l in Datos.d.logros:
		var si := Logros.ya.has(l.id)
		var f := Estilo.fila(18)
		f.custom_minimum_size.x = 580
		var e := Estilo.panel(Estilo.ORO if si else Color("e6dcc3"), 30, 12, 12)
		e.size_flags_vertical = SIZE_SHRINK_CENTER
		e.add_child(Estilo.icono("estrella", 36, Color.WHITE if si else Color("bcae8c")))
		f.add_child(e)
		var t := Estilo.fila(0, true)
		t.add_child(Estilo.texto(l.nombre[Idioma.id], 27))
		var s: String = l.que[Idioma.id]
		if not si and l.meta > 1:
			s += " · %s / %s" % [Datos.monedas(minf(Logros.lleva(l.id), l.meta)), Datos.monedas(l.meta)]
		var q := Estilo.texto(s, 22, Estilo.SUAVE, false)
		q.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		q.custom_minimum_size.x = 480
		t.add_child(q)
		f.add_child(t)
		g.add_child(f)
	_rollo.focus_mode = FOCUS_ALL
	_rollo.grab_focus.call_deferred()

func _process(dt: float) -> void:
	if visible and _abierto == "logros":
		_rollo.scroll_vertical += int((Input.get_action_strength("ui_down") - Input.get_action_strength("ui_up")) * 1100.0 * dt)

func _input(e: InputEvent) -> void:
	if not visible or not _escucha or not e is InputEventKey or not e.pressed:
		return
	get_viewport().set_input_as_handled()
	Entrada.asigna(_escucha, e.physical_keycode)
	_escucha = ""
	_teclas_puestas()
