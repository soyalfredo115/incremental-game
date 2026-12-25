class_name Matas
## Cada mata de césped es una cosa: está plantada, suelta por el suelo o la lleva alguien. Nunca se pierde ninguna:
## plantadas + sueltas + llevadas + vendidas = total del campo.
##
## Cómo se dibuja un millón: el mapa va en trozos de 12 × 12 m y cada trozo son dos MultiMesh (en pie y sueltas) de copias
## iguales. El sitio de cada mata está en una capa de `sitios`, y lo que le ha pasado, en la misma capa de `estados`
## (sombras/mata.gdshader). Cortar una mata es cambiar un punto; no se rehace ninguna malla.
## Dentro de un trozo van antes las que se ven de lejos, así que alejarse es dibujar menos copias.

const PLANTADA := 0
const SUELTA := 1
const FUERA := 2
const PW := 64
const PH := 57
const BM := (1 << 21) - 1
const TROZO := 12.0
const VUELOS := 700

static var n: int
static var x: PackedFloat32Array ## dónde está ahora
static var z: PackedFloat32Array
static var hx: PackedFloat32Array ## dónde nació
static var hz: PackedFloat32Array
static var campo: PackedByteArray
static var estado: PackedByteArray
static var dano: PackedByteArray
static var cortadas := 0

static var _ini: PackedInt32Array ## plantadas: las de cada metro cuadrado, seguidas
static var _orden: PackedInt32Array
static var _cab: PackedInt32Array ## sueltas: lista enlazada por metro cuadrado
static var _sig: PackedInt32Array
static var _ant: PackedInt32Array
static var _celda: PackedInt32Array
static var _trozo: PackedInt32Array
static var _hueco: PackedInt32Array
static var _w: int
static var _h: int
static var _x0: float
static var _z0: float

static var trozos: Array[Trozo] = []
static var _sitios: Texture2DArray
static var _estados: Texture2DArray
static var _mat_pie: ShaderMaterial
static var _mat_suelta: ShaderMaterial
static var _pies: PackedByteArray
static var _pies_tex: ImageTexture
static var _pies_sucio := false
static var _pies_t := 0.0
static var _racimos: Dictionary = {}
static var _formas: Dictionary = {}
static var _vuelos: MultiMesh
static var _vi := 0
static var _sucios: Array[Trozo] = []

class Trozo:
	var i: int
	var centro: Vector3
	var hasta: PackedInt32Array ## cuántas se dibujan según lo lejos que esté
	var en_pie := 0
	var sueltas := 0
	var deriva := 1.0 ## lo más lejos que ha ido a parar una suelta
	var img: Image
	var sucio := false
	var pie: MultiMeshInstance3D
	var suelta: MultiMeshInstance3D
	var nivel := -1

static func carga() -> void:
	var b := Datos.abre("matas")
	n = Datos.d.total
	_w = Mapa.ancho
	_h = Mapa.fondo
	_x0 = Mapa.x0
	_z0 = Mapa.z0
	var nt: int = Datos.d.trozos.size()
	var o := 0
	hx = b.slice(o, o + n * 4).to_float32_array(); o += n * 4
	hz = b.slice(o, o + n * 4).to_float32_array(); o += n * 4
	var capa := PW * PH * 8
	var l: Array[Image] = []
	for i in nt:
		l.append(Image.create_from_data(PW, PH, false, Image.FORMAT_RGBAH, b.slice(o, o + capa)))
		o += capa
	_sitios = Texture2DArray.new()
	_sitios.create_from_images(l)
	_ini = b.slice(o, o + (_w * _h + 1) * 4).to_int32_array(); o += (_w * _h + 1) * 4
	_orden = b.slice(o, o + n * 4).to_int32_array(); o += n * 4
	_trozo = _de16(b.slice(o, o + n * 2)); o += n * 2
	_hueco = _de16(b.slice(o, o + n * 2)); o += n * 2
	campo = b.slice(o, o + n)
	x = hx.duplicate()
	z = hz.duplicate()
	_sig = PackedInt32Array(); _sig.resize(n)
	_ant = PackedInt32Array(); _ant.resize(n)
	_celda = PackedInt32Array(); _celda.resize(n)
	_cab = PackedInt32Array(); _cab.resize(_w * _h); _cab.fill(-1)
	estado = PackedByteArray(); estado.resize(n)
	dano = PackedByteArray(); dano.resize(n)
	for q in Mapa.campos:
		q.plantadas = int(q.total)
		q.sueltas = 0
		q.llevan = 0
		q.vendidas = 0
		q.hecho = false
		q.premiado = false
		q.llave = 0
		q.primera = int(q.primera)
		q.total = int(q.total)
		q.busca = [0, 0]
	var vacia := Image.create_empty(PW, PH, false, Image.FORMAT_RGBAF)
	l.fill(vacia)
	_estados = Texture2DArray.new()
	_estados.create_from_images(l)
	trozos.clear()
	for i in nt:
		var d: Array = Datos.d.trozos[i]
		var t := Trozo.new()
		t.i = i
		var cx: float = _x0 + d[0] * TROZO + TROZO / 2
		var cz: float = _z0 + d[1] * TROZO + TROZO / 2
		t.centro = Vector3(cx, Mapa.alto(cx, cz) + 0.4, cz)
		t.hasta = PackedInt32Array([int(d[4]), int(d[4]), int(d[3]), int(d[2])])
		t.en_pie = int(d[4])
		trozos.append(t)
	_pies = PackedByteArray(); _pies.resize(_w * _h)
	for c in _w * _h:
		_pies[c] = _ini[c + 1] - _ini[c]
	_pies_tex = ImageTexture.create_from_image(Image.create_from_data(_w, _h, false, Image.FORMAT_R8, _pies))

## Números de 16 bits a una lista normal.
static func _de16(b: PackedByteArray) -> PackedInt32Array:
	var r := PackedInt32Array()
	if b.size() & 2:
		b.resize(b.size() + 2)
	r.resize(b.size() >> 1)
	var g := b.to_int32_array() # de dos en dos
	var k := 0
	for v in g:
		r[k] = v & 0xffff
		r[k + 1] = (v >> 16) & 0xffff
		k += 2
	return r

# ------------------------------------------------------------------ reglas

## Las que hay en ese estado a menos de r.
static func cerca(px: float, pz: float, r: float, est: int) -> PackedInt32Array:
	var s := PackedInt32Array()
	var a0 := clampi(floori(px - r - _x0), 0, _w - 1)
	var a1 := clampi(floori(px + r - _x0), 0, _w - 1)
	var rr := r * r
	for b in range(clampi(floori(pz - r - _z0), 0, _h - 1), clampi(floori(pz + r - _z0), 0, _h - 1) + 1):
		if est == PLANTADA:
			for k in range(_ini[b * _w + a0], _ini[b * _w + a1 + 1]):
				var i := _orden[k]
				if estado[i] == 0:
					var dx := hx[i] - px
					var dz := hz[i] - pz
					if dx * dx + dz * dz <= rr:
						s.append(i)
		else:
			for a in range(a0, a1 + 1):
				var i := _cab[b * _w + a]
				while i >= 0:
					var dx := x[i] - px
					var dz := z[i] - pz
					if dx * dx + dz * dz <= rr:
						s.append(i)
					i = _sig[i]
	return s

## ¿Queda alguna en pie a menos de r? Más barato que contarlas.
static func quedan(px: float, pz: float, r: float) -> int:
	return cerca(px, pz, r, PLANTADA).size()

static func dist2(i: int, px: float, pz: float) -> float:
	var dx := x[i] - px
	var dz := z[i] - pz
	return dx * dx + dz * dz

## Las `cuantas` más cercanas, de cerca a lejos. est puede ser -1: cualquiera de las dos.
static func mas_cercanas(px: float, pz: float, r: float, est: int, cuantas: int) -> PackedInt32Array:
	var l := PackedInt64Array()
	for e in ([PLANTADA, SUELTA] if est < 0 else [est]):
		for i in cerca(px, pz, r, e):
			var dx := x[i] - px
			var dz := z[i] - pz
			l.append((int((dx * dx + dz * dz) * 65536.0) << 21) | i)
	l.sort()
	var s := PackedInt32Array()
	s.resize(mini(l.size(), cuantas))
	for k in s.size():
		s[k] = l[k] & BM
	return s

## Una mata cualquiera de la región, cerca si la hay, o -1. La usan los bichos.
static func una_de(region: Dictionary, px: float, pz: float, est: int) -> int:
	for r: float in [1.0, 2.5, 6.0]:
		var m := -1
		var md := 1e9
		for i in cerca(px, pz, r, est):
			var d := dist2(i, px, pz)
			if d < md and is_same(Mapa.campos[campo[i]].r, region):
				md = d
				m = i
		if m >= 0:
			return m
	var mejor: Dictionary = {}
	var md := 1e9
	for q in region.campos:
		if (q.plantadas if est == PLANTADA else q.sueltas) > 0:
			var d := Vector2(q.cx - px, q.cz - pz).length_squared()
			if d < md:
				md = d
				mejor = q
	if mejor.is_empty():
		return -1
	# en su campo, la primera que quede desde donde se dejó de buscar
	var fin: int = mejor.primera + mejor.total
	var i := estado.find(est, mejor.primera + mejor.busca[est])
	if i < 0 or i >= fin:
		i = estado.find(est, mejor.primera)
	if i < 0 or i >= fin:
		return -1
	mejor.busca[est] = i - mejor.primera
	return i

## Radio del corro que ocupan k matas juntas.
static func radio(k: float) -> float:
	return 0.2 + 0.155 * sqrt(k)

## Tira de una mata con esa fuerza. true si sale.
static func tiron(i: int, fuerza: float) -> bool:
	if estado[i] != PLANTADA:
		return false
	var v := mini(255, dano[i] + int(fuerza))
	dano[i] = v
	var dura: float = Mapa.campos[campo[i]].dura
	if v >= dura:
		if Clima.sol.vivo:
			Clima.dora(i)
		return true
	_apunta(i, 0.0, 0.0, 0.0, minf(0.98, v / dura))
	return false

## Quita la mata del suelo: ahora la lleva quien la ha cogido. Devuelve su campo.
static func coge(i: int) -> int:
	var c := campo[i]
	var q: Dictionary = Mapa.campos[c]
	if estado[i] == PLANTADA:
		_arranca(i, q)
	elif estado[i] == SUELTA:
		q.sueltas -= 1
		_saca(i)
	estado[i] = FUERA
	q.llevan += 1
	_apunta(i, 0.0, 0.0, 0.0, 2.0)
	return c

## La deja suelta en (px, pz), con un salto desde donde estaba. No sale de su región.
static func suelta(i: int, px: float, pz: float, salto := true) -> void:
	var q: Dictionary = Mapa.campos[campo[i]]
	var r: Dictionary = q.r
	var de := estado[i]
	if de == PLANTADA:
		_arranca(i, q)
	elif de == SUELTA:
		_saca(i)
	if de != SUELTA:
		q.sueltas += 1
	if r.id == "laberinto":
		var p := Mapa.despega(px, pz)
		px = p.x
		pz = p.y
	px = clampf(px, r.x0 + 0.8, r.x1 - 0.8)
	pz = clampf(pz, r.z0 + 0.8, r.z1 - 0.8)
	var ax := x[i]
	var az := z[i]
	x[i] = px
	z[i] = pz
	estado[i] = SUELTA
	var t := trozos[_trozo[i]]
	t.sueltas += 1
	var c := t.centro
	var lejos := maxf(absf(px - c.x), absf(pz - c.z)) - 6.0
	if lejos > t.deriva:
		t.deriva = lejos + 2.0
		t.nivel = -1
	_apunta(i, _junta(px - c.x, ax - px), _junta(pz - c.z, az - pz), Luz.t if salto else -99.0, 1.0)
	var k := clampi(floori(pz - _z0), 0, _h - 1) * _w + clampi(floori(px - _x0), 0, _w - 1)
	var h := _cab[k]
	_celda[i] = k
	_ant[i] = -1
	_sig[i] = h
	if h >= 0:
		_ant[h] = i
	_cab[k] = i

## Dos números en uno: dónde está (centímetros) y desde dónde salta (decímetros). Lo deshace sombras/suelta.gdshader.
static func _junta(p: float, d: float) -> float:
	return clampi(roundi(p * 100.0) + 32768, 0, 65535) * 256.0 + clampi(roundi(d * 10.0) + 128, 0, 255)

static func _arranca(i: int, q: Dictionary) -> void:
	q.plantadas -= 1
	cortadas += 1
	trozos[_trozo[i]].en_pie -= 1
	_pies[floori(hz[i] - _z0) * _w + floori(hx[i] - _x0)] -= 1
	_pies_sucio = true

static func _saca(i: int) -> void:
	var a := _ant[i]
	var s := _sig[i]
	if a >= 0:
		_sig[a] = s
	else:
		_cab[_celda[i]] = s
	if s >= 0:
		_ant[s] = a
	trozos[_trozo[i]].sueltas -= 1

static func _apunta(i: int, a: float, b: float, c: float, d: float) -> void:
	var t := trozos[_trozo[i]]
	if not t.img:
		t.img = Image.create_empty(PW, PH, false, Image.FORMAT_RGBAF)
	var h := _hueco[i]
	t.img.set_pixel(h & 63, h >> 6, Color(a, b, c, d))
	if not t.sucio:
		t.sucio = true
		_sucios.append(t)

static func vende(c: int, k: int) -> void:
	var q: Dictionary = Mapa.campos[c]
	q.llevan -= k
	q.vendidas += k

static func altura(i: int) -> float:
	return Mapa.alto(x[i], z[i])

## Vuelve a crecer todo el mapa.
static func replanta() -> void:
	x = hx.duplicate()
	z = hz.duplicate()
	estado.fill(0)
	dano.fill(0)
	_cab.fill(-1)
	for c in _w * _h:
		_pies[c] = _ini[c + 1] - _ini[c]
	_pies_sucio = true
	for q in Mapa.campos:
		q.plantadas = q.total
		q.sueltas = 0
		q.llevan = 0
		q.vendidas = 0
		q.hecho = false
		q.busca = [0, 0]
	for t in trozos:
		t.en_pie = t.hasta[0]
		t.sueltas = 0
		t.deriva = 1.0
		t.nivel = -1
		if t.img:
			t.img.fill(Color(0, 0, 0, 0))
			if not t.sucio:
				t.sucio = true
				_sucios.append(t)

# ------------------------------------------------------------------ guardado

## Lo que hay que guardar: el estado de cada mata y dónde está cada suelta, en centímetros.
static func lee() -> Dictionary:
	var s := PackedInt32Array()
	var i := estado.find(SUELTA)
	while i >= 0:
		s.append(roundi((x[i] - _x0) * 100.0) << 16 | roundi((z[i] - _z0) * 100.0))
		i = estado.find(SUELTA, i + 1)
	return { "estado": estado.compress(FileAccess.COMPRESSION_ZSTD), "sitios": s.to_byte_array().compress(FileAccess.COMPRESSION_ZSTD), "cuantas": s.size(), "total": n }

## Pone el césped como estaba. Lo que no está ni en pie ni suelto queda como llevado: guardado.gd dice cuánto se vendió.
static func pone(d: Dictionary) -> void:
	var e: PackedByteArray = d.estado.decompress(d.total, FileAccess.COMPRESSION_ZSTD)
	if e.size() != d.total:
		return
	var s := PackedInt32Array()
	if d.cuantas > 0:
		s = d.sitios.decompress(d.cuantas * 4, FileAccess.COMPRESSION_ZSTD).to_int32_array()
	var k := 0
	for v: int in [FUERA, SUELTA]:
		var i := e.find(v)
		while i >= 0 and i < n:
			if v == FUERA:
				coge(i)
			elif k < s.size():
				suelta(i, _x0 + (s[k] >> 16) / 100.0, _z0 + (s[k] & 0xffff) / 100.0, false)
				k += 1
			i = e.find(v, i + 1)
	cortadas = 0

# ------------------------------------------------------------------ dibujo

static func monta(padre: Node3D) -> void:
	for k in 4:
		_formas["p%d" % k] = Modelos.forma("pie%d" % k)
		_formas["s%d" % k] = Modelos.forma("suelta%d" % k)
	_mat_pie = _material("mata")
	_mat_suelta = _material("suelta")
	for t in trozos:
		t.pie = _malla(t, _mat_pie, padre)
		t.suelta = _malla(t, _mat_suelta, padre)
		t.suelta.visible = false
	_vuelos = MultiMesh.new()
	_vuelos.transform_format = MultiMesh.TRANSFORM_3D
	_vuelos.mesh = Modelos.forma("vuelo")
	_vuelos.instance_count = VUELOS
	for i in VUELOS:
		_vuelos.set_instance_transform(i, Transform3D(Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3(-99, 0.1, 0)))
	var v := MultiMeshInstance3D.new()
	v.multimesh = _vuelos
	v.material_override = ShaderMaterial.new()
	v.material_override.shader = load("res://sombras/vuelo.gdshader")
	v.custom_aabb = AABB(Vector3(-400, -50, -400), Vector3(800, 200, 800))
	v.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	padre.add_child(v)

static func _material(cual: String) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://sombras/%s.gdshader" % cual)
	m.set_shader_parameter("uSitio", _sitios)
	m.set_shader_parameter("uEstado", _estados)
	return m

static func _malla(t: Trozo, m: Material, padre: Node3D) -> MultiMeshInstance3D:
	var o := MultiMeshInstance3D.new()
	o.material_override = m
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.set_instance_shader_parameter("uCapa", t.i)
	o.set_instance_shader_parameter("uCentro", Vector2(t.centro.x, t.centro.z))
	padre.add_child(o)
	return o

## Copias iguales de una hoja, en paquetes de 128 en 128 que comparten todos los trozos. Las que sobran no se dibujan.
static func _racimo(forma: String, k: int) -> MultiMesh:
	var c := ceili(k / 128.0) * 128
	var clave := forma + str(c)
	if not _racimos.has(clave):
		var m := MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.mesh = _formas[forma]
		m.instance_count = c
		var b := PackedFloat32Array()
		b.resize(c * 12)
		for i in c:
			b[i * 12] = 1.0
			b[i * 12 + 5] = 1.0
			b[i * 12 + 10] = 1.0
		m.buffer = b
		_racimos[clave] = m
	return _racimos[clave]

static func pies() -> Texture2D:
	return _pies_tex

## Pone cada trozo con el detalle que le toca por distancia y sube a la tarjeta los que han cambiado.
static func dibuja(cam: Vector3) -> void:
	var cal := Calidad.cal
	for t in trozos:
		var d := maxf(0.0, t.centro.distance_to(cam) - 8.0)
		var k: int = 0 if d < cal.cerca else 1 if d < cal.medio else 2 if d < cal.lejos else 3
		if k != t.nivel:
			t.nivel = k
			t.pie.multimesh = _racimo("p%d" % k, t.hasta[k])
			t.suelta.multimesh = _racimo("s%d" % k, t.hasta[k])
			var alto := 3.0 + t.deriva * 0.4
			t.pie.custom_aabb = AABB(t.centro - Vector3(6.6, 2.4, 6.6), Vector3(13.2, 4.8, 13.2))
			t.suelta.custom_aabb = AABB(t.centro - Vector3(7.0 + t.deriva, alto, 7.0 + t.deriva), Vector3(14.0 + t.deriva * 2.0, alto * 2.0, 14.0 + t.deriva * 2.0))
		t.pie.visible = t.en_pie > 0
		t.suelta.visible = t.sueltas > 0
	if _sucios.size() > 6: # los más cercanos, antes
		_sucios.sort_custom(func(a: Trozo, b: Trozo) -> bool: return a.centro.distance_squared_to(cam) < b.centro.distance_squared_to(cam))
	for k in mini(6, _sucios.size()):
		var t: Trozo = _sucios.pop_front()
		t.sucio = false
		_estados.update_layer(t.img, t.i)
	if _pies_sucio and Luz.t - _pies_t > 0.12:
		_pies_sucio = false
		_pies_t = Luz.t
		_pies_tex.update(Image.create_from_data(_w, _h, false, Image.FORMAT_R8, _pies))

## Sube de golpe todo lo que haya cambiado: al cargar la partida.
static func sube() -> void:
	for t in _sucios:
		t.sucio = false
		_estados.update_layer(t.img, t.i)
	_sucios.clear()

## Una mata que vuela de a → b en `dura` segundos. Solo es dibujo.
static func vuela(a: Vector3, b: Vector3, dura: float, arco: float, c: int, fin := 0.35) -> void:
	_vuelos.set_instance_transform(_vi, Transform3D(a, b, Vector3(arco, c, randf()), Vector3(Luz.t, dura, fin)))
	_vi = (_vi + 1) % VUELOS

## Ha cambiado la calidad: que cada trozo vuelva a mirar qué detalle le toca.
static func repasa() -> void:
	for t in trozos:
		t.nivel = -1
