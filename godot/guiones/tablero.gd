class_name Tablero
extends Control
## El panel de mejoras, con el plano del mapa, las semillas y las figuritas; y la tarjeta del final de cada estación.

var _fichas: BoxContainer
var _saldo: Label
var _filas: BoxContainer
var _rollo: ScrollContainer
var _caja: Control
var _final: Control
var _ficha := "manos"
var _botones: Dictionary = {}
var _sin := {} ## lo que hacía falta para repintar: cambia de «no llega» a «puede»

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE
	hide()
	var f := ColorRect.new()
	f.color = Color(0.1, 0.18, 0.14, 0.5)
	f.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	f.gui_input.connect(func(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.pressed and _caja.visible:
			Juego.mejoras(false))
	add_child(f)
	_caja = PanelContainer.new()
	_caja.add_theme_stylebox_override("panel", Estilo.caja(Estilo.PAPEL, 26))
	_caja.clip_children = CanvasItem.CLIP_CHILDREN_AND_DRAW
	_centra(_caja, Vector2(1410, 930))
	var h := Estilo.fila(0)
	_caja.add_child(h)
	var izq := PanelContainer.new()
	izq.custom_minimum_size.x = 330
	izq.add_theme_stylebox_override("panel", Estilo.caja(Estilo.VERDE2, 0, 20, 24))
	var v := Estilo.fila(8, true)
	izq.add_child(v)
	var s := Estilo.panel(Estilo.ORO, 15, 18, 8)
	var sf := Estilo.fila(10)
	sf.add_child(Estilo.icono("moneda", 38))
	_saldo = Estilo.texto("", 34)
	sf.add_child(_saldo)
	s.add_child(sf)
	v.add_child(s)
	var hueco := Control.new()
	hueco.custom_minimum_size.y = 14
	v.add_child(hueco)
	_fichas = Estilo.fila(8, true)
	v.add_child(_fichas)
	h.add_child(izq)
	var m := MarginContainer.new()
	m.size_flags_horizontal = SIZE_EXPAND_FILL
	for e: Array in [["left", 40], ["right", 34], ["top", 24], ["bottom", 24]]:
		m.add_theme_constant_override("margin_" + e[0], e[1])
	_rollo = ScrollContainer.new()
	_rollo.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_rollo.follow_focus = true
	_filas = Estilo.fila(0, true)
	_filas.size_flags_horizontal = SIZE_EXPAND_FILL
	var dentro := MarginContainer.new()
	dentro.size_flags_horizontal = SIZE_EXPAND_FILL
	for e in ["left", "right", "top", "bottom"]:
		dentro.add_theme_constant_override("margin_" + e, 14)
	dentro.add_child(_filas)
	_rollo.add_child(dentro)
	m.add_child(_rollo)
	h.add_child(m)
	_final = Control.new()
	_final.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_final.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(_final)

func _centra(o: Control, t: Vector2) -> void:
	add_child(o)
	o.set_anchors_and_offsets_preset(PRESET_CENTER)
	o.offset_left = -t.x / 2.0
	o.offset_right = t.x / 2.0
	o.offset_top = -t.y / 2.0
	o.offset_bottom = t.y / 2.0

func _ve(g: String) -> bool:
	match g:
		"semillas": return Eco.vuelta() > 0 or Eco.semillas > 0 or Datos.d.raices.any(func(m: Dictionary) -> bool: return Eco.raiz[m.id] > 0)
		"hallazgos": return Eco.cuenta.figuras.size() > 0
		"campos": return true
	return Datos.d.mejoras.any(func(m: Dictionary) -> bool: return m.grupo == g and Eco.visible(m))

func _hay(g: String) -> bool:
	if g == "semillas":
		return Datos.d.raices.any(func(m: Dictionary) -> bool: return Eco.precio_raiz(m.id) <= Eco.semillas)
	return Datos.d.mejoras.any(func(m: Dictionary) -> bool: return m.grupo == g and Eco.visible(m) and Eco.precio(m.id) <= Eco.monedas)

func abre() -> void:
	show()
	_caja.show()
	_final.hide()
	_pinta()
	_enfoca()

func cierra() -> void:
	hide()
	Estilo.vacia(_filas)
	Estilo.vacia(_final)

func _enfoca(id := "") -> void:
	if _botones.has(id):
		_botones[id].grab_focus()
	elif _botones.size():
		_botones.values()[0].grab_focus()
	elif Entrada.mando:
		_rollo.focus_mode = Control.FOCUS_ALL
		_rollo.grab_focus()

## Pasa a la pestaña siguiente o a la anterior.
func pasa(d: int) -> void:
	if not _caja.visible:
		return
	var l: Array = Datos.d.grupos.map(func(g: Array) -> String: return g[0]).filter(_ve)
	_abre_ficha(l[posmod(l.find(_ficha) + d, l.size())])

func _abre_ficha(g: String) -> void:
	_ficha = g
	Sonido.boton()
	_pinta()
	_rollo.scroll_vertical = 0
	_enfoca()

func _process(dt: float) -> void:
	if not visible or not _caja.visible:
		return
	_saldo.text = Datos.monedas(Eco.monedas)
	if _botones.is_empty(): # páginas sin botones: el mando las sube y las baja
		_rollo.scroll_vertical += int((Input.get_action_strength("ui_down") - Input.get_action_strength("ui_up")) * 1100.0 * dt)
	# con los bichos vendiendo, lo que no se podía pagar se va encendiendo
	for id: String in _sin.keys():
		if _sin[id] <= Eco.monedas and _botones.has(id):
			_sin.erase(id)
			_viste(_botones[id], true)

func _viste(b: Button, puede: bool) -> void:
	for e: Array in [["normal", 0.0], ["hover", 0.2], ["pressed", 0.0]]:
		b.add_theme_stylebox_override(e[0], Estilo.caja((Estilo.ORO if puede else Color("e6dcc3")).lightened(e[1]), 15, 14, 10))
	for k: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(k, Estilo.TINTA if puede else Estilo.SUAVE)

func _pinta() -> void:
	Estilo.vacia(_fichas)
	for g in Datos.d.grupos:
		if not _ve(g[0]):
			continue
		var esta: bool = g[0] == _ficha
		var b := Estilo.boton(Idioma.tr_(g[1]), 26, _abre_ficha.bind(g[0]), Estilo.PAPEL if esta else Color(Estilo.VERDE2, 1.0), Estilo.TINTA if esta else Estilo.CREMA)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.focus_mode = FOCUS_NONE # con mando se cambia con L1 y R1
		b.custom_minimum_size.y = 66
		if _hay(g[0]):
			var p := Estilo.panel(Estilo.ORO, 8, 0, 0)
			b.add_child(p)
			p.set_anchors_and_offsets_preset(PRESET_CENTER_RIGHT)
			p.position += Vector2(-34, -8)
			p.custom_minimum_size = Vector2(16, 16)
		_fichas.add_child(b)
	Estilo.vacia(_filas)
	_botones.clear()
	_sin.clear()
	match _ficha:
		"campos": _pinta_campos()
		"hallazgos": _pinta_hallazgos()
		"semillas":
			_filas.add_child(Estilo.texto(Idioma.tr_("{0} semillas", Eco.semillas), 30))
			for m in Datos.d.raices:
				var n: int = Eco.raiz[m.id]
				var p := Eco.precio_raiz(m.id)
				_fila(m, n, int(m.tope), p, Idioma.tr_("{0} semillas", int(p)) if p != INF else "", Eco.semillas >= p, Eco.planta)
		_:
			for m in Datos.d.mejoras:
				if m.grupo == _ficha and Eco.visible(m):
					var p := Eco.precio(m.id)
					_fila(m, Eco.nivel[m.id], Eco.tope(m), p, Datos.monedas(p) if p != INF else "", Eco.monedas >= p, Eco.compra)
					if p != INF and p > Eco.monedas:
						_sin[m.id] = p

func _raya(o: Control) -> void:
	var p := PanelContainer.new()
	var s := Estilo.caja(Color.TRANSPARENT, 0, 0, 15)
	s.draw_center = false
	s.border_color = Estilo.PAPEL2
	s.border_width_bottom = 3
	p.add_theme_stylebox_override("panel", s)
	p.mouse_filter = MOUSE_FILTER_IGNORE
	p.add_child(o)
	_filas.add_child(p)

func _fila(m: Dictionary, n: int, tope: int, p: float, precio: String, puede: bool, compra: Callable) -> void:
	var f := Estilo.fila(24)
	var t := Estilo.fila(0, true)
	t.size_flags_horizontal = SIZE_EXPAND_FILL
	t.add_child(Estilo.texto(Idioma.tr_(m.nombre), 29))
	t.add_child(Estilo.texto(Eco.que(m, n) if p == INF else "%s → %s" % [Eco.que(m, n), Eco.que(m, n + 1)], 24, Estilo.SUAVE, false))
	f.add_child(t)
	if tope > 1:
		var l := Estilo.texto("%d/%d" % [n, tope], 23, Estilo.SUAVE, false)
		l.size_flags_vertical = SIZE_SHRINK_CENTER
		f.add_child(l)
	var b := Estilo.boton(Idioma.tr_("Máximo") if p == INF else precio, 30, Callable(self, "_compra").bind(m.id, compra))
	b.custom_minimum_size = Vector2(212, 68)
	b.size_flags_vertical = SIZE_SHRINK_CENTER
	_viste(b, puede and p != INF)
	if p == INF:
		b.add_theme_stylebox_override("normal", Estilo.caja(Color("cfe5dd"), 15, 14, 10))
		b.add_theme_color_override("font_color", Estilo.VERDE2)
	f.add_child(b)
	_botones[m.id] = b
	_raya(f)

func _compra(id: String, compra: Callable) -> void:
	if not compra.call(id):
		Sonido.toca("niega", { "v": 0.5 })
		var b: Button = _botones[id]
		var t := b.create_tween()
		var x := b.position.x
		for d: float in [-8.0, 8.0, 0.0]:
			t.tween_property(b, "position:x", x + d, 0.06)
		return
	Juego.compra()
	var y := _rollo.scroll_vertical
	_pinta()
	_enfoca(id)
	_rollo.set_deferred("scroll_vertical", y)
	var b: Button = _botones[id]
	b.pivot_offset = Vector2(106, 34)
	b.create_tween().tween_property(b, "scale", Vector2.ONE, 0.25).from(Vector2(1.09, 1.09))

func _pinta_campos() -> void:
	var p := Plano.new()
	p.custom_minimum_size = Vector2(700, 700.0 * Mapa.fondo / Mapa.ancho)
	p.size_flags_horizontal = SIZE_SHRINK_CENTER
	_filas.add_child(p)
	for q in Mapa.campos:
		var v := Estilo.fila(6, true)
		var f := Estilo.fila(20)
		var a := Estilo.texto(Idioma.tr_(q.nombre), 28)
		a.size_flags_horizontal = SIZE_EXPAND_FILL
		f.add_child(a)
		f.add_child(Estilo.texto("%s / %s" % [Datos.puntos(q.vendidas), Datos.puntos(q.total)], 23, Estilo.SUAVE, false))
		v.add_child(f)
		var pr := Eco.di_premio(q.premio[0], q.premio[1])
		v.add_child(Estilo.texto(Idioma.tr_("{0} y una llave", pr) if Mapa.puertas.any(func(o: Dictionary) -> bool: return o.llave == q.i) else pr, 23, Estilo.SUAVE, false))
		var b := Estilo.barra(16, Color(0.18, 0.23, 0.19, 0.2), Estilo.ORO if q.hecho else Estilo.VERDE)
		b.value = float(q.vendidas) / q.total
		v.add_child(b)
		_raya(v)

func _pinta_hallazgos() -> void:
	var n: int = Eco.cuenta.figuras.size()
	_filas.add_child(Estilo.texto("%d / %d · %s" % [n, Hallazgos.lista.size(), Eco.di_premio("valor", 0.02 * n)], 30))
	var g := GridContainer.new()
	g.columns = 3
	g.add_theme_constant_override("h_separation", 26)
	g.add_theme_constant_override("v_separation", 24)
	for q in Mapa.campos:
		var v := Estilo.fila(4, true)
		var f := Estilo.fila(4)
		f.alignment = BoxContainer.ALIGNMENT_CENTER
		for j in 3:
			f.add_child(Marcador.retrato(q.i * 3 + j, 94, Color("efe3c6"), Color("f6dc9a")))
		v.add_child(f)
		var l := Estilo.texto(Idioma.tr_(q.nombre), 22, Estilo.SUAVE, false)
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		v.add_child(l)
		g.add_child(v)
	_filas.add_child(g)

## El mapa visto desde arriba.
class Plano:
	extends Control
	func _init() -> void:
		mouse_filter = MOUSE_FILTER_IGNORE
	func _draw() -> void:
		var k := size.x / Mapa.ancho
		var p := func(x: float, z: float) -> Vector2: return Vector2(x - Mapa.x0, z - Mapa.z0) * k
		var caja := func(q: Dictionary) -> Rect2: return Rect2(p.call(q.x0, q.z0), Vector2(q.x1 - q.x0, q.z1 - q.z0) * k)
		draw_style_box(Estilo.caja(Color("3f8f2c"), 20), Rect2(Vector2.ZERO, size))
		for r in Mapa.regiones:
			draw_rect(caja.call(r), Color("7cc244"))
			draw_rect(caja.call(r), Color("8a5a30"), false, 3.0)
		var mos: Texture2D = load("res://datos/mosaicos.png")
		for i in range(Mapa.campos.size() - 1, -1, -1):
			var q: Dictionary = Mapa.campos[i]
			var d: Dictionary = Datos.d.mosaicos[i]
			var c: Rect2 = caja.call(q)
			draw_rect(c, Color("8b5128"))
			draw_texture_rect_region(mos, c, Rect2(d.x, d.y, d.nx, d.nz))
			var f: float = float(q.vendidas) / q.total
			if f < 1.0:
				draw_rect(c, Color(Color(q.punta[0], q.punta[1], q.punta[2]).linear_to_srgb(), 1.0 - f * 0.75))
		draw_rect(Rect2(p.call(-8, -17), Vector2(16, 9) * k), Estilo.ORO)
		for o in Mapa.puertas:
			draw_circle(p.call(o.x, o.z), 6.0, Color("fff4dc") if o.abierta else Color("ffc62e"), true, -1.0, true)
		for o in Cosas.molinos:
			draw_circle(p.call(o.x, o.z), 6.0, Estilo.CREMA, true, -1.0, true)
		var t := Transform2D(-Jugador.giro, p.call(Jugador.x, Jugador.z))
		var l := PackedVector2Array([t * Vector2(0, -14), t * Vector2(10, 11), t * Vector2(0, 5), t * Vector2(-10, 11)])
		draw_colored_polygon(l, Color.WHITE)
		l.append(l[0])
		draw_polyline(l, Estilo.TINTA, 2.5, true)

# ------------------------------------------------------------------ final de la estación

static func _tiempo(s: float) -> String:
	var h := int(s / 3600.0)
	var m := int(s / 60.0) % 60
	return "%d h %d min" % [h, m] if h else "%d min" % m

## Lo hecho, las semillas y la estación que viene. La del invierno cierra el año.
func acaba() -> void:
	show()
	_caja.hide()
	_final.show()
	Estilo.vacia(_final)
	_botones.clear()
	var v := Eco.vuelta()
	var n := v % 4
	var anio := n == 3
	var c := Eco.cuenta
	var antes: Array = [0, 0.0] if anio else c.antes
	var p := Estilo.panel(Estilo.PAPEL, 32, 56, 44)
	var l := Estilo.fila(20, true)
	p.add_child(l)
	var r := Estilo.fila(18)
	r.alignment = BoxContainer.ALIGNMENT_CENTER
	for i in 4:
		var q := Estilo.panel(Estilo.NOCHE if i <= n else Estilo.PAPEL2, 50, 20, 20)
		q.add_child(Estilo.icono(["primavera", "verano", "otono", "invierno"][i], 60, Color.WHITE if i <= n else Color(1, 1, 1, 0.3)))
		r.add_child(q)
	l.add_child(r)
	l.add_child(_medio(Idioma.tr_("Un año entero") if anio else Idioma.tr_(Juego.estacion(v)), 60, Estilo.TINTA))
	var g := GridContainer.new()
	g.columns = 3
	g.add_theme_constant_override("h_separation", 50)
	g.add_theme_constant_override("v_separation", 18)
	g.size_flags_horizontal = SIZE_SHRINK_CENTER
	var datos := [["Matas segadas", Datos.monedas(Matas.cortadas - antes[0])], ["Tiempo", _tiempo(c.segundos - antes[1])], ["Hallazgos", "%d / %d" % [c.figuras.size(), Hallazgos.lista.size()]]]
	if anio:
		datos.append_array([["Topos", str(c.topos)], ["Dientes de león", str(c.dientes)], ["Monedas", Datos.monedas(Eco.ganadas)]])
	for d: Array in datos:
		var q := Estilo.fila(0, true)
		q.add_child(_medio(Idioma.tr_(d[0]), 24, Estilo.SUAVE))
		q.add_child(_medio(d[1], 33, Estilo.TINTA))
		g.add_child(q)
	l.add_child(g)
	if anio:
		l.add_child(_medio(Idioma.tr_("Gracias por jugar"), 30, Estilo.TINTA))
	l.add_child(_medio("+%s · ×%d" % [Idioma.tr_("{0} semillas", Eco.semillas_siguiente()), Eco.temporada * 2], 34, Estilo.VERDE))
	var a := _medio(Idioma.tr_("Se quedan las semillas, las herramientas y los hallazgos. Lo demás vuelve a empezar."), 24, Estilo.SUAVE)
	a.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	a.custom_minimum_size.x = 640
	l.add_child(a)
	var b := Estilo.boton(Idioma.tr_(Juego.estacion(v + 1)) + " →", 33, Juego.temporada, Estilo.ORO)
	b.size_flags_horizontal = SIZE_SHRINK_CENTER
	l.add_child(b)
	_final.add_child(p)
	p.set_anchors_and_offsets_preset(PRESET_CENTER)
	p.grow_horizontal = GROW_DIRECTION_BOTH
	p.grow_vertical = GROW_DIRECTION_BOTH
	b.grab_focus()

func _medio(t: String, tam: int, c: Color) -> Label:
	var l := Estilo.texto(t, tam, c)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l
