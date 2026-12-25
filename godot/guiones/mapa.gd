class_name Mapa
## El terreno: regiones, campos, alturas y por dónde se puede andar. No dibuja nada. Los números vienen de js/mapa.js.

static var campos: Array
static var regiones: Array
static var puertas: Array
static var redondos: PackedVector3Array ## x, z y radio
static var muros: Array[Rect2]
static var x0: float
static var z0: float
static var ancho: int
static var fondo: int
static var _alt: PackedFloat32Array
static var _aw: int
static var _ah: int
static var _ax: float
static var _az: float
static var alturas: ImageTexture

static func carga() -> void:
	var d := Datos.d
	regiones = d.regiones
	campos = d.campos
	puertas = d.puertas
	x0 = d.lim.x0
	z0 = d.lim.z0
	ancho = d.lim.ancho
	fondo = d.lim.fondo
	for r in regiones:
		r.campos = []
	for i in campos.size():
		var q: Dictionary = campos[i]
		q.i = i
		q.r = region(q.region)
		q.r.campos.append(q)
	for i in puertas.size():
		var p: Dictionary = puertas[i]
		p.i = i
		p.llave = int(p.llave)
		p.abierta = p.llave < 0
		p.giro = 1.0 if p.abierta else 0.0
	redondos.clear()
	for o in d.redondos:
		redondos.append(Vector3(o[0], o[1], o[2]))
	muros.clear()
	for o in d.muros:
		muros.append(Rect2(o[0], o[1], o[2] - o[0], o[3] - o[1]))
	var a: Dictionary = d.alturas
	_aw = a.w
	_ah = a.h
	_ax = a.x0
	_az = a.z0
	var b := Datos.abre("alturas")
	_alt = b.to_float32_array()
	alturas = ImageTexture.create_from_image(Image.create_from_data(_aw, _ah, false, Image.FORMAT_RF, b))
	RenderingServer.global_shader_parameter_set("uAlturas", alturas.get_rid())

static func region(id: String) -> Dictionary:
	for r in regiones:
		if r.id == id:
			return r
	return {}

static func alto(x: float, z: float) -> float:
	var u := clampf(x - _ax, 0.0, _aw - 1.001)
	var v := clampf(z - _az, 0.0, _ah - 1.001)
	var a := int(u)
	var b := int(v)
	var i := b * _aw + a
	return lerpf(lerpf(_alt[i], _alt[i + 1], u - a), lerpf(_alt[i + _aw], _alt[i + _aw + 1], u - a), v - b)

static func en_cueva(x: float, z: float, m := 0.0) -> bool:
	return x > -94.0 - m and x < -30.0 + m and z > 50.0 and z < 106.0 + m

static func region_en(x: float, z: float) -> Dictionary:
	for r in regiones:
		if x >= r.x0 and x <= r.x1 and z >= r.z0 and z <= r.z1:
			return r
	return {}

static func campo_en(x: float, z: float, borde := 0.0) -> Dictionary:
	for q in campos:
		if x > q.x0 - borde and x < q.x1 + borde and z > q.z0 - borde and z < q.z1 + borde:
			return q
	return {}

## Aparta un sitio de los setos del laberinto, para que nada caiga dentro. Casillas de 4 m; paredes: oeste 1, este 2, norte 4, sur 8.
static func despega(x: float, z: float) -> Vector2:
	var i := clampi(floori((x + 102.0) / 4.0), 0, 12)
	var j := clampi(floori((z + 108.0) / 4.0), 0, 20)
	var a := x + 102.0 - i * 4.0
	var b := z + 108.0 - j * 4.0
	var p := int(Datos.d.laberinto[j * 13 + i])
	if p & 1:
		x += maxf(0.0, 0.75 - a)
	if p & 2:
		x -= maxf(0.0, a - 3.25)
	if p & 4:
		z += maxf(0.0, 0.75 - b)
	if p & 8:
		z -= maxf(0.0, b - 3.25)
	return Vector2(x, z)

static func libre(x: float, z: float, r := 0.45) -> bool:
	for q in regiones:
		if x > q.x0 + r and x < q.x1 - r and z > q.z0 + r and z < q.z1 - r:
			return true
	for p in puertas:
		if p.abierta:
			var a: float = x - p.x
			var b: float = z - p.z
			if p.dir != "x":
				var c := a
				a = b
				b = c
			if absf(a) < 1.9 - r and absf(b) < 1.2:
				return true
	return false

## Va de un sitio a otro resbalando por vallas, muros y cosas redondas. Devuelve dónde se queda.
static func mueve(de: Vector2, a: Vector2, r := 0.45) -> Vector2:
	var p := a
	if not libre(p.x, p.y, r):
		if libre(a.x, de.y, r):
			p.y = de.y
		elif libre(de.x, a.y, r):
			p.x = de.x
		else:
			p = de
	var b := p
	for o in redondos:
		var m := o.z + r
		var dx := p.x - o.x
		var dz := p.y - o.y
		if absf(dx) < m and absf(dz) < m:
			var l := sqrt(dx * dx + dz * dz)
			if l < m:
				p = Vector2(o.x + dx * m / l, o.y + dz * m / l) if l > 0.001 else Vector2(o.x + m, o.y)
	for v in 2:
		for q in muros:
			var g := q.grow(r)
			if g.has_point(p) and p.x > g.position.x and p.y > g.position.y:
				var w := p.x - g.position.x
				var e := g.end.x - p.x
				var n := p.y - g.position.y
				var s := g.end.y - p.y
				var m := minf(minf(w, e), minf(n, s))
				if m == w: p.x = g.position.x
				elif m == e: p.x = g.end.x
				elif m == n: p.y = g.position.y
				else: p.y = g.end.y
	if p != b and not libre(p.x, p.y, r):
		p = de
	return p
