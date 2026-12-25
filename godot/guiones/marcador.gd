class_name Marcador
extends Control
## Lo que se ve jugando: el campo arriba en medio, las monedas a la izquierda, abajo el tarro de la hierba con las
## herramientas, los carteles que flotan sobre las cosas y la flecha que lleva a lo siguiente.

var _campo: PanelContainer
var _campo_nombre: Label
var _campo_barra: ProgressBar
var _campo_cuenta: Label
var _banco: Control
var _saldo: Label
var _porque: Control
var _mejoras: PanelContainer
var _mejoras_tecla: PanelContainer
var _mejoras_n: PanelContainer
var _llaves: PanelContainer
var _doble: PanelContainer
var _usar: PanelContainer
var _usar_tecla: PanelContainer
var _usar_texto: Label
var _aviso: PanelContainer
var _bolsa: Control
var _bolsa_mat: ShaderMaterial
var _bolsa_n: Label
var _bolsa_cabe: Label
var _cinto: PanelContainer
var _casillas: Dictionary = {}
var _medallas: BoxContainer
var _fps: Label
var _numeros: Control
var _letreros: Control
var _carteles: Array[PanelContainer] = []
var _flecha: Control
var _visto := 0.0
var _late := 0.0
var _junta := 0.0
var _junta_t := 0.0
var _aviso_t := 0.0
var _reloj := 0.0
var _meta := Vector2.INF

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE
	_letreros = _capa()
	_numeros = _capa()
	_flecha = Estilo.icono("flecha", 52)
	_letreros.add_child(_flecha)
	add_child(Mira.new())
	# el campo
	_campo = Estilo.panel(Estilo.NOCHE, 12, 34, 12)
	var v := Estilo.fila(6, true)
	_campo_nombre = _centro(Estilo.texto("", 27, Estilo.CREMA))
	_campo_barra = Estilo.barra(11, Color(0.99, 0.95, 0.86, 0.2), Estilo.ORO)
	_campo_barra.custom_minimum_size.x = 360
	_campo_cuenta = _centro(Estilo.texto("", 22, Color(Estilo.CREMA, 0.85), false))
	for o in [_campo_nombre, _campo_barra, _campo_cuenta]:
		v.add_child(o)
	_campo.add_child(v)
	_ancla(_campo, 0.5, 0.0, Vector2(0, 40))
	# las monedas y lo que cuelga debajo
	var izq := Estilo.fila(14, true)
	izq.position = Vector2(56, 40)
	add_child(izq)
	_banco = Estilo.fila(14)
	_banco.add_child(Estilo.icono("moneda", 60))
	_saldo = Estilo.perfil(Estilo.texto("0", 47, Estilo.CREMA), 10)
	_banco.add_child(_saldo)
	izq.add_child(_banco)
	_porque = Control.new()
	_porque.mouse_filter = MOUSE_FILTER_IGNORE
	_banco.add_child(_porque)
	_mejoras = Estilo.panel(Estilo.NOCHE, 12, 12, 8)
	var f := Estilo.fila(12)
	_mejoras_tecla = PanelContainer.new()
	f.add_child(_mejoras_tecla)
	_mejoras.set_meta("texto", Estilo.texto("", 25, Estilo.CREMA))
	f.add_child(_mejoras.get_meta("texto"))
	_mejoras_n = Estilo.panel(Estilo.ORO, 16, 11, 1)
	_mejoras_n.add_child(Estilo.texto("", 22))
	f.add_child(_mejoras_n)
	_mejoras.add_child(f)
	_mejoras.size_flags_horizontal = SIZE_SHRINK_BEGIN
	izq.add_child(_mejoras)
	_llaves = _pastilla(izq, Estilo.ORO)
	_doble = _pastilla(izq, Color("a5e3df"))
	# lo que se puede usar
	_usar = Estilo.panel(Estilo.NOCHE, 15, 16, 11)
	f = Estilo.fila(14)
	_usar_tecla = PanelContainer.new()
	_usar_texto = Estilo.texto("", 28, Estilo.CREMA)
	f.add_child(_usar_tecla)
	f.add_child(_usar_texto)
	_usar.add_child(f)
	_ancla(_usar, 0.5, 0.75, Vector2.ZERO)
	_aviso = Estilo.panel(Estilo.NOCHE, 18, 46, 18)
	_aviso.add_child(_centro(Estilo.texto("", 37, Estilo.CREMA)))
	_aviso.modulate.a = 0.0
	_ancla(_aviso, 0.5, 0.19, Vector2.ZERO)
	# el tarro y las herramientas
	var abajo := Estilo.fila(20)
	abajo.alignment = BoxContainer.ALIGNMENT_CENTER
	_bolsa = Control.new()
	_bolsa.custom_minimum_size = Vector2(126, 126)
	_bolsa.pivot_offset = Vector2(63, 63)
	var c := ColorRect.new()
	c.size = Vector2(126, 126)
	_bolsa_mat = ShaderMaterial.new()
	_bolsa_mat.shader = load("res://sombras/tarro.gdshader")
	c.material = _bolsa_mat
	c.mouse_filter = MOUSE_FILTER_IGNORE
	_bolsa.add_child(c)
	_bolsa_n = Estilo.perfil(_centro(Estilo.texto("0", 32, Estilo.CREMA)), 7)
	_bolsa_cabe = Estilo.perfil(_centro(Estilo.texto("", 22, Estilo.CREMA, false)), 6)
	_bolsa_n.position = Vector2(0, 26)
	_bolsa_cabe.position = Vector2(0, 65)
	for l: Label in [_bolsa_n, _bolsa_cabe]:
		l.size = Vector2(126, 34)
		_bolsa.add_child(l)
	abajo.add_child(_bolsa)
	_cinto = Estilo.panel(Estilo.NOCHE, 20, 9, 9)
	_cinto.size_flags_vertical = SIZE_SHRINK_END
	f = Estilo.fila(9)
	for h in Datos.d.herramientas:
		var q := Estilo.panel(Estilo.ORO, 13, 13, 8)
		q.add_child(Estilo.icono("util_" + h.id, 48))
		f.add_child(q)
		_casillas[h.id] = q
	_cinto.add_child(f)
	abajo.add_child(_cinto)
	_ancla(abajo, 0.5, 1.0, Vector2(0, -44))
	_medallas = Estilo.fila(12, true)
	_ancla(_medallas, 0.5, 0.86, Vector2.ZERO)
	_fps = Estilo.perfil(Estilo.texto("", 22, Color.WHITE))
	_ancla(_fps, 1.0, 1.0, Vector2(-40, -30))
	for o: Control in [_llaves, _doble, _usar, _campo, _cinto]:
		o.hide()

class Mira:
	extends Control
	func _init() -> void:
		set_anchors_and_offsets_preset(PRESET_CENTER)
		mouse_filter = MOUSE_FILTER_IGNORE
	func _draw() -> void:
		draw_circle(Vector2.ZERO, 6.5, Color(0.18, 0.23, 0.19, 0.5), false, 7.0, true)
		draw_circle(Vector2.ZERO, 6.5, Color.WHITE, false, 3.6, true)

func _capa() -> Control:
	var c := Control.new()
	c.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	c.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(c)
	return c

func _centro(l: Label) -> Label:
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l

func _pastilla(padre: Control, c: Color) -> PanelContainer:
	var p := Estilo.panel(c, 12, 18, 6)
	p.add_child(Estilo.texto("", 23))
	p.size_flags_horizontal = SIZE_SHRINK_BEGIN
	padre.add_child(p)
	return p

## Lo sujeta a un punto de la pantalla y crece desde ahí.
func _ancla(o: Control, ax: float, ay: float, d: Vector2) -> void:
	add_child(o)
	o.anchor_left = ax
	o.anchor_right = ax
	o.anchor_top = ay
	o.anchor_bottom = ay
	o.offset_left = d.x
	o.offset_right = d.x
	o.offset_top = d.y
	o.offset_bottom = d.y
	o.grow_horizontal = GROW_DIRECTION_BOTH if ax == 0.5 else GROW_DIRECTION_BEGIN
	o.grow_vertical = GROW_DIRECTION_BEGIN if ay > 0.5 else GROW_DIRECTION_END

# ----------------------------------------------------------------- lo que avisa el juego

func gana(g: float) -> void:
	_junta += g

func di(t: String, s := 3.2) -> void:
	(_aviso.get_child(0) as Label).text = t
	_aviso.reset_size()
	_aviso_t = s

## La mochila tiembla cuando ya no cabe nada.
func sacude() -> void:
	var t := create_tween()
	for d: float in [-9.0, 9.0, -6.0, 6.0, 0.0]:
		t.tween_property(_bolsa.get_child(0), "position:x", d, 0.05)

## "+123" que sube desde un sitio del mundo.
func numero(t: String, p: Vector3, clase := "") -> void:
	var cam := get_viewport().get_camera_3d()
	if not cam or cam.is_position_behind(p):
		return
	if _numeros.get_child_count() > 12:
		_numeros.get_child(0).free()
	var tam: int = { "oro": 39, "suelta": 28 }.get(clase, 32)
	var l := Estilo.perfil(Estilo.texto(t, tam, { "oro": Color("ffe08a"), "suelta": Color("d5f2ff") }.get(clase, Color.WHITE)), 8)
	_numeros.add_child(l)
	var s := cam.unproject_position(p).clamp(size * Vector2(0.08, 0.12), size * Vector2(0.92, 0.85))
	l.position = s - l.get_minimum_size() / 2.0
	l.pivot_offset = l.get_minimum_size() / 2.0
	var w := l.create_tween().set_parallel()
	w.tween_property(l, "position:y", l.position.y - 90.0, 0.85).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	w.tween_property(l, "scale", Vector2.ONE, 0.13).from(Vector2(1.25, 1.25))
	w.tween_property(l, "modulate:a", 0.0, 0.34).set_delay(0.51)
	w.chain().tween_callback(l.queue_free)

func _asoma(o: Control) -> void:
	o.size_flags_horizontal = SIZE_SHRINK_CENTER
	_medallas.add_child(o)
	o.modulate.a = 0.0
	var t := o.create_tween()
	t.tween_property(o, "modulate:a", 1.0, 0.35)
	t.tween_interval(3.7)
	t.tween_property(o, "modulate:a", 0.0, 0.5)
	t.tween_callback(o.queue_free)

func logro(l: Dictionary) -> void:
	var p := Estilo.panel(Estilo.PAPEL, 38, 14, 11)
	var f := Estilo.fila(18)
	var e := Estilo.panel(Estilo.ORO, 26, 9, 9)
	e.add_child(Estilo.icono("estrella", 34))
	f.add_child(e)
	f.add_child(Estilo.texto(l.nombre[Idioma.id] + "  ", 28))
	p.add_child(f)
	_asoma(p)

## Asoma la figurita encontrada con las tres de su campo.
func hallazgo(i: int) -> void:
	var p := Estilo.panel(Estilo.NOCHE, 24, 20, 12)
	var f := Estilo.fila(10)
	for k in 3:
		f.add_child(retrato(i - i % 3 + k, 96, Color(0.99, 0.95, 0.86, 0.12), Color(0.99, 0.95, 0.86, 0.12)))
	p.add_child(f)
	_asoma(p)

## La figurita i en su círculo; en sombra si aún no se tiene.
static func retrato(i: int, tam: float, fondo: Color, fondo_si: Color) -> PanelContainer:
	var si := Hallazgos.tiene(i)
	var p := Estilo.panel(fondo_si if si else fondo, int(tam / 2), 4, 4)
	var a := AtlasTexture.new()
	a.atlas = load("res://datos/retratos.png")
	a.region = Rect2((i % 9) * 96, i / 9 * 96, 96, 96)
	var t := TextureRect.new()
	t.texture = a
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.custom_minimum_size = Vector2(tam - 8, tam - 8)
	t.mouse_filter = MOUSE_FILTER_IGNORE
	t.modulate = Color.WHITE if si else Color(0, 0, 0, 0.3)
	p.add_child(t)
	return p

# ----------------------------------------------------------------- qué toca ahora

## El sitio al que lleva la flecha, sin palabras. La primera que se cumpla.
static func objetivo() -> Vector2:
	var J := Jugador
	var yo := Vector2(J.x, J.z)
	var q0: Dictionary = Mapa.campos[0]
	var n := J.carga.n
	var aqui := Mapa.region_en(J.x, J.z)
	if aqui.is_empty():
		aqui = Mapa.regiones[0]
	if Eco.ganadas <= 0.0 and J.hueco() > 0:
		return Vector2(q0.cx, q0.z1)
	for q in Mapa.campos:
		if q.llave == 1:
			return Vector2(q.px, q.pz)
	if J.hueco() < 1:
		return _mas_cerca(yo, Cosas.molinos.filter(func(m: Dictionary) -> bool: return m.abierto))
	for p in Mapa.puertas:
		if not p.abierta and Mapa.campos[p.llave].llave == 2:
			return Vector2(p.x, p.z)
	if not q0.hecho:
		return Vector2(Cosas.molinos[0].x, Cosas.molinos[0].z) if n and not q0.plantadas and not q0.sueltas else Vector2(q0.cx, q0.z1)
	var m := Cosas.molino_de(aqui.id, J.x, J.z)
	if not m.is_empty() and not m.abierto and Eco.monedas >= Eco.coste(m.precio):
		return Vector2(m.x, m.z)
	for h in Datos.d.herramientas:
		if not Eco.tiene.has(h.id):
			if Eco.monedas >= h.precio:
				return Vector2(0, -13)
			break
	for r in Bichos.lista:
		if not r.bien and _abierta(r.region.id):
			if Eco.monedas >= Eco.coste(r.precio):
				return Vector2(r.x, r.z)
			break
	var c: Dictionary = {}
	for q in Mapa.campos:
		if not q.hecho and (c.is_empty() or _abierta(q.region)):
			c = q
			if _abierta(q.region):
				break
	if c.is_empty():
		return Vector2(9.6, -5)
	if not c.plantadas and not c.sueltas and not n:
		var l := Cosas.balas.filter(func(b: Dictionary) -> bool: return b.carga.por[c.i] > 0)
		if l.size():
			return _mas_cerca(yo, l)
	return Vector2(clampf(J.x, c.x0, c.x1), clampf(J.z, c.z0, c.z1))

static func _abierta(region: String) -> bool:
	return Mapa.puertas.any(func(p: Dictionary) -> bool: return p.abierta and p.a == region)

static func _mas_cerca(yo: Vector2, l: Array) -> Vector2:
	var m := Vector2.INF
	for o in l:
		var p := Vector2(o.x, o.z)
		if yo.distance_squared_to(p) < yo.distance_squared_to(m) or m == Vector2.INF:
			m = p
	return m

# ----------------------------------------------------------------- cada fotograma

func anda(dt: float) -> void:
	_visto = Eco.monedas if absf(Eco.monedas - _visto) < 0.6 else Datos.sigue(_visto, Eco.monedas, 14.0, dt)
	_saldo.text = Datos.monedas(_visto)
	_late = maxf(0.0, _late - dt * 5.0)
	_saldo.pivot_offset = Vector2(0, _saldo.size.y / 2.0)
	_saldo.scale = Vector2.ONE * (1.0 + _late * 0.1)
	_junta_t += dt
	if _junta > 0.0 and _junta_t > 0.28:
		_late = 1.0
		var s := "%.1f" % _junta if _junta < 100.0 and _junta != floorf(_junta) else Datos.monedas(_junta)
		var l := Estilo.perfil(Estilo.texto("+" + (s.replace(".", ",") if Idioma.id == "es" and _junta < 100.0 else s), 27, Color("ffe08a")), 7)
		_porque.add_child(l)
		l.position = Vector2(10, 14)
		var t := l.create_tween().set_parallel()
		t.tween_property(l, "position:y", 62.0, 0.9)
		t.tween_property(l, "modulate:a", 0.0, 0.9).set_ease(Tween.EASE_IN)
		t.chain().tween_callback(l.queue_free)
		_junta = 0.0
		_junta_t = 0.0
	var n := Jugador.carga.n
	var cabe := Jugador.cabe()
	_bolsa_n.text = Datos.puntos(n)
	_bolsa_cabe.text = Datos.puntos(cabe)
	_bolsa_n.add_theme_font_size_override("font_size", 32 if n < 100000 else 26)
	_bolsa_mat.set_shader_parameter("uK", minf(1.0, float(n) / cabe))
	_bolsa_mat.set_shader_parameter("uLlena", 1.0 if n >= cabe else 0.0)
	_bolsa.get_child(0).position.y = sin(Luz.t * 4.5) * 3.0 if n >= cabe else 0.0
	_aviso_t -= dt
	_aviso.modulate.a = move_toward(_aviso.modulate.a, 1.0 if _aviso_t > 0.0 else 0.0, dt * 5.0)
	var c := Cosas.cercana(Jugador.x, Jugador.z)
	var a := Idioma.tr_(c.accion.call()) if not c.is_empty() else Idioma.tr_("Coger") if not Jugador.bala().is_empty() else ""
	_usar.visible = a != "" and Jugador.echa.is_empty()
	if _usar.visible:
		var k: Array = c.cartel.call() if not c.is_empty() else []
		_usar_texto.text = a
		_usar_texto.add_theme_color_override("font_color", Color("ffb29c") if k.size() > 2 and k[2] == "no" else Estilo.CREMA)
		Estilo.pinta_tecla(_usar_tecla, "usar")
		_usar.reset_size()
	_reloj -= dt
	if _reloj > 0.0:
		return
	_reloj = 0.2
	_meta = objetivo()
	var q := Mapa.campo_en(Jugador.x, Jugador.z, 2.0)
	var r := Mapa.region_en(Jugador.x, Jugador.z)
	var vendidas := 0
	var total := 0
	for o in ([q] if not q.is_empty() else r.get("campos", [])):
		vendidas += o.vendidas
		total += o.total
	_campo.visible = total > 0
	if total:
		_campo_nombre.text = Idioma.tr_(q.nombre if not q.is_empty() else r.nombre)
		_campo_cuenta.text = "%s / %s" % [Datos.puntos(vendidas), Datos.puntos(total)]
		_campo_barra.value = float(vendidas) / total
	var hay := 0
	for m in Datos.d.mejoras:
		if Eco.visible(m) and Eco.precio(m.id) <= Eco.monedas:
			hay += 1
	_mejoras.get_meta("texto").text = Idioma.tr_("Mejoras")
	Estilo.pinta_tecla(_mejoras_tecla, "mejoras")
	_mejoras_n.visible = hay > 0
	(_mejoras_n.get_child(0) as Label).text = str(hay)
	var ll := Eco.llaves()
	_llaves.visible = ll > 0
	(_llaves.get_child(0) as Label).text = Idioma.tr_("1 llave") if ll == 1 else Idioma.tr_("{0} llaves", ll)
	_doble.visible = Eco.fuente > 0.0
	(_doble.get_child(0) as Label).text = Idioma.tr_("Monedas ×2 · {0} s", ceili(Eco.fuente))
	var tiene := 0
	for id: String in _casillas:
		var p: PanelContainer = _casillas[id]
		p.visible = Eco.tiene.has(id)
		tiene += int(p.visible)
		var si: bool = Jugador.util.id == id
		p.self_modulate.a = 1.0 if si else 0.0
		p.get_child(0).modulate = Estilo.TINTA if si else Color(Estilo.CREMA, 0.75)
	_cinto.visible = tiene > 1
	_fps.visible = Ajustes.a.fps
	_fps.text = "%d fps" % Engine.get_frames_per_second()

## Carteles que flotan sobre las cosas y la flecha.
func carteles(cam: Camera3D) -> void:
	var l: Array[Array] = []
	for c in Cosas.lista:
		var dx: float = c.x - Jugador.x
		var dz: float = c.z - Jugador.z
		if absf(dx) > c.lejos or absf(dz) > c.lejos:
			continue
		var d := sqrt(dx * dx + dz * dz)
		if d < c.lejos:
			var t: Array = c.cartel.call()
			if t.size():
				l.append([d, c, t])
	l.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	while _carteles.size() < 9:
		var p := PanelContainer.new()
		p.mouse_filter = MOUSE_FILTER_IGNORE
		var v := Estilo.fila(0, true)
		v.add_child(_centro(Estilo.texto("", 25)))
		v.add_child(_centro(Estilo.texto("", 22, Estilo.TINTA, false)))
		p.add_child(v)
		var h := Estilo.icono("hecho", 26, Estilo.CREMA)
		h.size_flags_horizontal = SIZE_SHRINK_CENTER
		v.add_child(h)
		_letreros.add_child(p)
		_carteles.append(p)
	var puestos: Array[Rect2] = [_campo.get_rect()] # van del más cercano al más lejano, y el que pisaría a otro no sale
	for i in _carteles.size():
		var p := _carteles[i]
		p.visible = false
		if i >= l.size():
			continue
		var d: float = l[i][0]
		var c: Dictionary = l[i][1]
		var t: Array = l[i][2]
		var w := Vector3(c.x, Mapa.alto(c.x, c.z) + c.y, c.z)
		if cam.is_position_behind(w):
			continue
		var s := cam.unproject_position(w)
		if s.x < -120.0 or s.y < 0.0 or s.x > size.x + 120.0 or s.y > size.y + 60.0 or (s.x < 330.0 and s.y < 200.0):
			continue
		p.visible = true
		if p.get_meta("clase", "-") != t[2]:
			p.set_meta("clase", t[2])
			p.add_theme_stylebox_override("panel", Estilo.caja({ "puede": Estilo.ORO, "hecho": Color(Estilo.VERDE, 0.9) }.get(t[2], Estilo.NOCHE), 12, 18, 7))
			var claro := Estilo.TINTA if t[2] == "puede" else Color("ffb29c") if t[2] == "no" else Estilo.CREMA
			for k in 2:
				p.get_child(0).get_child(k).add_theme_color_override("font_color", claro if k or t[2] != "no" else Estilo.CREMA)
		var v := p.get_child(0)
		(v.get_child(0) as Label).text = t[0]
		(v.get_child(1) as Label).text = t[1]
		v.get_child(1).visible = t[1] != "" and t[1] != "✓"
		v.get_child(2).visible = t[1] == "✓"
		p.reset_size()
		p.pivot_offset = Vector2(p.size.x / 2.0, p.size.y)
		p.position = s - p.pivot_offset
		p.scale = Vector2.ONE * clampf(9.0 / maxf(d, 1.0), 0.7, 1.0)
		var caja := Rect2(s - p.pivot_offset * p.scale, p.size * p.scale)
		if puestos.any(func(o: Rect2) -> bool: return o.intersects(caja)):
			p.visible = false
			continue
		puestos.append(caja)
		p.modulate.a = clampf((c.lejos - d) / 4.0, 0.0, 1.0)
		p.z_index = 9 - i
	_flecha.visible = _meta != Vector2.INF and _meta.distance_to(Vector2(Jugador.x, Jugador.z)) > 7.0
	if _flecha.visible:
		var w := Vector3(_meta.x, Mapa.alto(_meta.x, _meta.y) + 4.2, _meta.y)
		var s := cam.unproject_position(w) / size * 2.0 - Vector2.ONE
		if cam.is_position_behind(w):
			s = Vector2(s.x if absf(s.x) > 0.9 else 0.9 * signf(s.x), 1.0)
		s = Vector2(clampf(s.x, -0.9, 0.9), clampf(s.y, -0.7, 0.55))
		_flecha.position = (s + Vector2.ONE) / 2.0 * size - Vector2(26, 58 + 6.0 * sin(Luz.t * 6.0))
