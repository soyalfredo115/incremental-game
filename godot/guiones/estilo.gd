class_name Estilo
## Colores, letras y piezas sueltas de los menús. Las medidas son para una pantalla de 1920 × 1080 vista desde el sofá:
## nada que haya que leer baja de 22 puntos.

const TINTA := Color("17393c")
const SUAVE := Color("5f7674")
const PAPEL := Color("faf4e4")
const PAPEL2 := Color("ecdfc2")
const VERDE := Color("1c7a78")
const VERDE2 := Color("135a59")
const ORO := Color("e9ab35")
const NOCHE := Color(0.055, 0.204, 0.22, 0.86)
const CREMA := Color("fdf3dc")
const AZUL := Color("2389b8")

static var tema: Theme
static var fina: Font
static var gorda: Font

static func monta() -> void:
	fina = load("res://fuentes/lato-latin-700-normal.woff2")
	gorda = load("res://fuentes/lato-latin-900-normal.woff2")
	tema = Theme.new()
	tema.default_font = fina
	tema.default_font_size = 24
	tema.set_color("font_color", "Label", TINTA)
	for e: Array in [["normal", PAPEL2], ["hover", Color("e4d3ac")], ["pressed", Color("d8c595")], ["disabled", Color("e6dcc3")]]:
		tema.set_stylebox(e[0], "Button", caja(e[1], 15, 24, 10))
	tema.set_stylebox("focus", "Button", _foco(15))
	for c: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]:
		tema.set_color(c, "Button", TINTA)
	tema.set_color("font_disabled_color", "Button", SUAVE)
	tema.set_font("font", "Button", gorda)
	var v := StyleBoxEmpty.new()
	tema.set_stylebox("panel", "ScrollContainer", v)
	tema.set_stylebox("focus", "ScrollContainer", v)
	for e: Array in [["scroll", Color(0, 0, 0, 0.06)], ["grabber", Color(0.09, 0.22, 0.23, 0.35)], ["grabber_highlight", VERDE], ["grabber_pressed", VERDE]]:
		tema.set_stylebox(e[0], "VScrollBar", caja(e[1], 6, 5, 5))
	tema.set_stylebox("slider", "HSlider", caja(Color(0.09, 0.22, 0.23, 0.2), 6, 6, 6))
	tema.set_stylebox("grabber_area", "HSlider", caja(VERDE, 6, 6, 6))
	tema.set_stylebox("grabber_area_highlight", "HSlider", caja(AZUL, 6, 6, 6))
	var bola := _bola(VERDE)
	tema.set_icon("grabber", "HSlider", bola)
	tema.set_icon("grabber_disabled", "HSlider", bola)
	tema.set_icon("grabber_highlight", "HSlider", _bola(AZUL))

static func _bola(c: Color) -> ImageTexture:
	var im := Image.create_empty(34, 34, false, Image.FORMAT_RGBA8)
	for y in 34:
		for x in 34:
			im.set_pixel(x, y, Color(c, clampf(16.5 - Vector2(x - 16.5, y - 16.5).length(), 0.0, 1.0)))
	return ImageTexture.create_from_image(im)

static func caja(c: Color, r := 12, mx := 0, my := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.set_corner_radius_all(r)
	s.corner_detail = 8
	s.content_margin_left = mx
	s.content_margin_right = mx
	s.content_margin_top = my
	s.content_margin_bottom = my
	return s

static func _foco(r: int) -> StyleBoxFlat:
	var s := caja(Color.TRANSPARENT, r + 5)
	s.draw_center = false
	s.border_color = AZUL
	s.set_border_width_all(5)
	s.set_expand_margin_all(7)
	return s

static func texto(t: String, tam := 24, c := TINTA, negrita := true) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_override("font", gorda if negrita else fina)
	l.add_theme_font_size_override("font_size", tam)
	l.add_theme_color_override("font_color", c)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

## Para leerlo encima del paisaje.
static func perfil(l: Label, n := 8) -> Label:
	l.add_theme_color_override("font_outline_color", Color(0.024, 0.118, 0.133, 0.75))
	l.add_theme_constant_override("outline_size", n)
	return l

static func panel(c: Color, r := 12, mx := 18, my := 10) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", caja(c, r, mx, my))
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return p

static func fila(sep := 12, vertical := false) -> BoxContainer:
	var b := BoxContainer.new()
	b.vertical = vertical
	b.add_theme_constant_override("separation", sep)
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return b

static func icono(n: String, tam: float, c := Color.WHITE) -> TextureRect:
	var t := TextureRect.new()
	t.texture = load("res://imagenes/%s.svg" % n)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	t.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	t.custom_minimum_size = Vector2(tam, tam)
	t.modulate = c
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return t

static func boton(t: String, tam: int, f := Callable(), c := Color.TRANSPARENT, letra := TINTA) -> Button:
	var b := Button.new()
	b.text = t
	b.add_theme_font_size_override("font_size", tam)
	if c.a > 0.0:
		for e: Array in [["normal", 0.0], ["hover", 0.18], ["pressed", -0.1], ["disabled", 0.0]]:
			var q := c.lightened(e[1]) if e[1] >= 0.0 else c.darkened(-e[1])
			b.add_theme_stylebox_override(e[0], caja(q, 15, 28, 12))
		for k: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]:
			b.add_theme_color_override(k, letra)
	if f.is_valid():
		b.pressed.connect(f)
	b.focus_entered.connect(Sonido.foco)
	b.mouse_entered.connect(Sonido.foco)
	return b

static func barra(alto: float, fondo: Color, lleno: Color) -> ProgressBar:
	var b := ProgressBar.new()
	b.show_percentage = false
	b.max_value = 1.0
	b.step = 0.0001
	b.custom_minimum_size.y = alto
	b.add_theme_stylebox_override("background", caja(fondo, int(alto / 2)))
	b.add_theme_stylebox_override("fill", caja(lleno, int(alto / 2)))
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return b

static func vacia(o: Node) -> void:
	for h in o.get_children():
		o.remove_child(h)
		h.queue_free()

## El dibujo del botón que hay que pulsar para esa acción, con teclado o con el mando que se esté usando.
static func pinta_tecla(p: PanelContainer, a: String) -> void:
	var d := Entrada.dibujo(a)
	if p.get_meta("va", "") == d:
		return
	p.set_meta("va", d)
	vacia(p)
	var redondo := Entrada.mando
	p.add_theme_stylebox_override("panel", caja(CREMA, 22 if redondo else 9, 7 if redondo else 11, 7 if redondo else 2))
	var forma: String = { "□": "boton_cuadrado", "△": "boton_triangulo", "○": "boton_circulo", "✕": "boton_cruz" }.get(d, "")
	if forma:
		p.add_child(icono(forma, 26))
	else:
		var l := texto(d, 22)
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		l.custom_minimum_size.x = 26 if redondo else 18
		p.add_child(l)
