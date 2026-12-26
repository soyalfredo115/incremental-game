class_name Modelos
## Monta en Godot las figuras del juego web a partir de datos/mundo.json y mundo.bin.
##
## mundo.json
##   mallas      v, i: cuántos vértices e índices. El resto, dónde empieza cada tramo en mundo.bin:
##               p posición, n normal, ix índices, c color, b brillo, a sitio de la veta, uv dibujo, h dedo y cuánto sigue a cada falange (guantes)
##   materiales  t: qué sombreador le toca (sombras/), y sus números
##   nodos       nombre, malla, mat, som (da sombra), m (matriz por filas), hijos, dato
##               copias + co: muchas iguales, 16 números cada una (matriz y color)
##               lejos: metros hasta los que se ve; sencilla: la malla que se pone de lejos
## Los nodos forma_* no se montan: son las hojas del césped, que usa matas.gd (ver forma()).

const SOMBRA := { "mate": "mate", "copa": "copa", "suelo": "suelo", "montes": "montes", "boveda": "boveda", "gigante": "gigante", "cascada": "cascada", "tela": "tela", "punado": "punado" }

static var _mallas: Dictionary = {}
static var _mats: Dictionary = {}
static var _nodos: Dictionary = {}
static var arboledas: Array[Node3D] = [] ## las que cambian a la figura sencilla de lejos: [cerca, lejos] seguidas

static func malla(i: int) -> ArrayMesh:
	if _mallas.has(i):
		return _mallas[i]
	var q: Dictionary = Datos.mundo.mallas[i]
	var n: int = q.v
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = _tramo(q.p, n * 12).to_vector3_array()
	a[Mesh.ARRAY_NORMAL] = _tramo(q.n, n * 12).to_vector3_array()
	a[Mesh.ARRAY_INDEX] = _tramo(q.ix, int(q.i) * 4).to_int32_array()
	var f := 0
	if q.has("a"):
		a[Mesh.ARRAY_CUSTOM0] = _tramo(q.a, n * 12).to_float32_array()
		f |= Mesh.ARRAY_CUSTOM_RGB_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	if q.has("c"):
		a[Mesh.ARRAY_CUSTOM1] = _tramo(q.c, n * 4)
	if q.has("b"):
		a[Mesh.ARRAY_CUSTOM2] = _tramo(q.b, n * 4)
	if q.has("uv"):
		a[Mesh.ARRAY_TEX_UV] = _tramo(q.uv, n * 8).to_vector2_array()
	if q.has("h"):
		var w := _tramo(q.h, n * 12).to_float32_array()
		var hu := PackedInt32Array()
		var pe := PackedFloat32Array()
		for j in n:
			var d := int(w[j * 3])
			var u := w[j * 3 + 1]
			var k := w[j * 3 + 2]
			hu.append_array([0, 1 + d, 6 + d, 0])
			pe.append_array([1.0 - u, u * (1.0 - k), u * k, 0.0])
		a[Mesh.ARRAY_BONES] = hu
		a[Mesh.ARRAY_WEIGHTS] = pe
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, f)
	_mallas[i] = m
	return m

static func _tramo(o: int, largo: int) -> PackedByteArray:
	return Datos.bin.slice(o, o + largo)

static func material(i: int, copias := false) -> Material:
	var k := i * 2 + int(copias)
	if _mats.has(k):
		return _mats[k]
	var q: Dictionary = Datos.mundo.materiales[i]
	var m := ShaderMaterial.new()
	match q.t:
		"mate":
			m.shader = _mate(q.dos)
			m.set_shader_parameter("uMancha", q.mancha > 0)
			m.set_shader_parameter("uCopias", copias)
			m.set_shader_parameter("uEmi", Datos.rgb(q.emi))
		"luz":
			if q.op < 1.0:
				m.shader = load("res://sombras/halo.gdshader")
				m.set_shader_parameter("uColor", Vector4(q.color[0], q.color[1], q.color[2], q.op))
			else:
				m.shader = load("res://sombras/luciente.gdshader")
				m.set_shader_parameter("uColor", Datos.rgb(q.color))
		_:
			m.shader = load("res://sombras/%s.gdshader" % SOMBRA[q.t])
			if q.t == "copa":
				m.set_shader_parameter("uDibujo", _hojas("res://datos/copa%d.png" % q.dibujo))
			elif q.t == "tela":
				m.set_shader_parameter("uDibujo", load("res://datos/tela.png"))
			elif q.t == "gigante":
				m.set_shader_parameter("uA", Datos.rgb(q.a))
				m.set_shader_parameter("uB", Datos.rgb(q.b))
				m.set_shader_parameter("uLuce", q.luce)
	_mats[k] = m
	return m

## El dibujo de las hojas en luz lineal, con sus copias menores hechas ya así. Hechas en sRGB, el negro de lo transparente
## pesa de más y de lejos las copas salen apagadas.
static func _hojas(ruta: String) -> Texture2D:
	var m: Image = load(ruta).get_image()
	m.clear_mipmaps()
	m.convert(Image.FORMAT_RGBAH)
	for y in m.get_height():
		for x in m.get_width():
			m.set_pixel(x, y, m.get_pixel(x, y).srgb_to_linear())
	m.generate_mipmaps()
	return ImageTexture.create_from_image(m)

static var _dos: Shader
static func _mate(dos: bool) -> Shader:
	var s: Shader = load("res://sombras/mate.gdshader")
	if not dos:
		return s
	if not _dos: # el mismo, pero se ve por las dos caras
		_dos = Shader.new()
		_dos.code = s.code.replace("cull_back", "cull_disabled").replace("\"comun.gdshaderinc\"", "\"res://sombras/comun.gdshaderinc\"")
	return _dos

## La malla de unas hojas de césped: pie0-3, suelta0-3, vuelo, prado0-1.
static func forma(nombre: String) -> ArrayMesh:
	for q in Datos.mundo.nodos:
		if q.get("nombre", "") == "forma_" + nombre:
			return malla(q.malla)
	return null

## Monta todo lo que hay en el mundo dentro de `padre`. Lo que tiene nombre se pide luego con nodo().
static func monta(padre: Node3D) -> void:
	for q in Datos.mundo.nodos:
		var n: String = q.get("nombre", "")
		if n.begins_with("forma_"):
			continue
		var o := _nodo(q)
		if o:
			padre.add_child(o)
			if n:
				_nodos[n] = o

static func nodo(nombre: String) -> Node3D:
	return _nodos.get(nombre)

## Busca por nombre dentro de una figura.
static func parte(o: Node, nombre: String) -> Node3D:
	return o.find_child(nombre, true, false) as Node3D if o else null

static func _nodo(q: Dictionary) -> Node3D:
	var o: Node3D
	if q.has("copias"):
		if q.copias == 0:
			return null
		o = _copias(q)
	elif q.has("malla"):
		var mi := MeshInstance3D.new()
		mi.mesh = malla(q.malla)
		mi.material_override = material(q.mat)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if q.has("som") else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		o = mi
	else:
		o = Node3D.new()
	if q.has("nombre"):
		o.name = q.nombre
	if q.has("m"):
		var m: Array = q.m
		o.transform = Transform3D(Vector3(m[0], m[4], m[8]), Vector3(m[1], m[5], m[9]), Vector3(m[2], m[6], m[10]), Vector3(m[3], m[7], m[11]))
	if q.has("dato"):
		o.set_meta("dato", q.dato)
	for h in q.get("hijos", []):
		var c := _nodo(h)
		if c:
			o.add_child(c)
	return o

static func _copias(q: Dictionary) -> Node3D:
	var co := _tramo(q.co, int(q.copias) * 64).to_float32_array()
	var o := _racimo(q, malla(q.malla), co)
	if q.has("lejos"):
		o.visibility_range_end = q.lejos + 20.0
	if q.has("sencilla"):
		var s := _racimo(q, malla(q.sencilla), co)
		var g := Node3D.new()
		g.add_child(o)
		g.add_child(s)
		arboledas.append_array([o, s])
		return g
	return o

static func _racimo(q: Dictionary, m: Mesh, co: PackedFloat32Array) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = m
	mm.instance_count = q.copias
	mm.buffer = co
	var o := MultiMeshInstance3D.new()
	o.multimesh = mm
	o.material_override = material(q.mat, true)
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if q.has("som") else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return o
