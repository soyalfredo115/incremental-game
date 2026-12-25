class_name Sorpresas
## Lo que pasa entre la hierba sin avisar:
##   dientes de león   gigantes; al tocarlos revientan, arrancan un corro entero y prenden a los de al lado, en cadena.
##                     Vuelven a brotar al rato mientras quede hierba a su alrededor
##   topo              corre bajo la hierba, que se agita por donde pasa, y se asoma. Si le das antes de que se vaya, paga

const RADIO := 3.1
const REBROTE := 150.0
const VILANOS := 420
static var dientes: Array[Dictionary] = []
static var topo := { "vivo": false, "x": 0.0, "z": 0.0, "y": 0.0, "a": 0.0, "t": 0.0, "asoma": 0.0, "gira": 0.0, "vida": 0.0, "sale": 0.0, "cogido": 0.0, "espera": 40.0, "arriba": false, "campo": {} }
static var _cadena := 0
static var _sin_cadena := 0.0
static var _racimos: Array[MultiMesh] = []
static var _semillas: MultiMesh
static var _sn := 0
static var _topo: Node3D
static var _tierra: Node3D

static func carga() -> void:
	dientes.clear()
	for l in Datos.d.dientes:
		dientes.append({ "x": l[0], "z": l[1], "campo": int(l[2]), "alto": l[3], "gira": l[4], "crece": 1.0, "espera": 0.0, "mecha": 0.0, "ve": -1.0 })

static func replanta() -> void:
	for d in dientes:
		d.crece = 1.0
		d.mecha = 0.0
		d.espera = 0.0
	topo.vivo = false
	topo.espera = 40.0

static func _revienta(d: Dictionary) -> void:
	d.crece = 0.0
	d.espera = REBROTE
	d.mecha = 0.0
	_cadena += 1
	_sin_cadena = 0.8
	Eco.cuenta.dientes += 1
	Eco.cuenta.cadena = maxi(Eco.cuenta.cadena, _cadena)
	Jugador.explota(d.x, d.z, RADIO, 250.0, true)
	_vilanos(d)
	for o in dientes:
		if o.crece >= 1.0 and o.mecha == 0.0 and Vector2(o.x - d.x, o.z - d.z).length() < 5.4:
			o.mecha = 0.16 + randf() * 0.1
	Juego.revienta(d, _cadena)

## Lo suelta cerca del jugador, en un trozo con hierba por delante.
static func suelta_topo() -> bool:
	var reg := Mapa.region_en(Jugador.x, Jugador.z)
	if reg.is_empty():
		return false
	for k in 14:
		var a := Jugador.giro + (randf() - 0.5) * 2.4
		var d := randf_range(5.0, 11.0)
		var x := Jugador.x - sin(a) * d
		var z := Jugador.z - cos(a) * d
		var q := Mapa.campo_en(x, z, -1.0)
		if q.is_empty() or q.laberinto or not is_same(q.r, reg) or Matas.quedan(x, z, 1.0) < 25:
			continue
		topo.merge({ "vivo": true, "x": x, "z": z, "y": Mapa.alto(x, z), "a": randf() * TAU, "t": 0.0, "vida": 15.0, "asoma": 0.0, "sale": 1.6, "arriba": false, "cogido": 0.0, "campo": q }, true)
		return true
	return false

static func _anda_topo(dt: float) -> void:
	var T := topo
	if T.cogido > 0.0:
		T.cogido -= dt
		if T.cogido <= 0.0:
			T.vivo = false
		return
	if not T.vivo:
		T.espera -= dt
		if T.espera <= 0.0:
			T.espera = randf_range(80.0, 150.0) if suelta_topo() else 6.0
		return
	T.t += dt
	T.vida -= dt
	T.sale -= dt
	if T.sale <= 0.0:
		T.arriba = not T.arriba
		T.sale = 1.15 if T.arriba else randf_range(1.4, 2.4)
	T.asoma = move_toward(T.asoma, 1.0 if T.arriba else 0.0, dt / 0.16)
	if T.vida <= 0.0 and not T.arriba:
		T.vivo = false
		Sonido.topo("escapa", T.x, T.z)
		return
	if T.arriba:
		T.gira = atan2(Jugador.x - T.x, Jugador.z - T.z)
		return
	Sonido.topo("corre", T.x, T.z)
	var q: Dictionary = T.campo
	var dx: float = T.x - Jugador.x
	var dz: float = T.z - Jugador.z
	var a: float = T.a + sin(T.t * 1.9) * dt * 2.2
	if dx * dx + dz * dz < 16.0:
		a += sin(atan2(dz, dx) - a) * dt * 3.0
	var x: float = T.x + cos(a) * 2.7 * dt
	var z: float = T.z + sin(a) * 2.7 * dt
	if x < q.x0 + 0.6 or x > q.x1 - 0.6 or z < q.z0 + 0.6 or z > q.z1 - 0.6:
		a = atan2(q.cz - T.z, q.cx - T.x)
		x = T.x
		z = T.z
	T.a = a
	T.x = x
	T.z = z
	T.y = Mapa.alto(x, z)
	T.gira = PI / 2.0 - a

## Un golpe del jugador en ese corro.
static func toca(x: float, z: float, r: float) -> void:
	for d in dientes:
		if absf(d.x - x) < 6.0 and d.crece >= 1.0 and d.mecha == 0.0 and Vector2(d.x - x, d.z - z).length() < r + 0.35:
			d.mecha = 0.02
	var T := topo
	if T.vivo and T.cogido <= 0.0 and Vector2(T.x - x, T.z - z).length() < r + (0.75 if T.arriba else 0.45):
		T.cogido = 1.5
		Eco.cuenta.topos += 1
		var g := roundf(maxf(40.0, Jugador.cabe() * 1.2) * T.campo.vale * Eco.por_mata() * Eco.don("olfato"))
		Eco.gana(g)
		Juego.topo(T, g)

static func anda(dt: float) -> void:
	_sin_cadena -= dt
	if _sin_cadena <= 0.0:
		_cadena = 0
	for d in dientes:
		if d.mecha > 0.0:
			d.mecha -= dt
			if d.mecha <= 0.0:
				_revienta(d)
		if d.crece < 1.0:
			d.espera -= dt
			if d.espera <= 0.0:
				if d.crece == 0.0 and (Vector2(d.x - Jugador.x, d.z - Jugador.z).length() < 5.0 or Matas.quedan(d.x, d.z, 2.0) < 60):
					d.espera = 20.0
					continue
				d.crece = minf(1.0, d.crece + dt / 6.0)
	_anda_topo(dt)

# ------------------------------------------------------------------ dibujo

## Un vilano: el palito y su sombrilla de pelos, desde el centro hacia +y.
static func _vilano(l: float, w: float, n: int, f: float) -> PackedVector3Array:
	var p := PackedVector3Array([Vector3(-0.004, 0, 0), Vector3(0.004, 0, 0), Vector3(0, l, 0)])
	for i in n:
		var a := float(i) / n * TAU
		var c := cos(a)
		var s := sin(a)
		p.append_array([Vector3(-s * f, l * 0.97, c * f), Vector3(s * f, l * 0.97, -c * f), Vector3(c * w, l * 1.12, s * w)])
	return p

static func _bola() -> ArrayMesh:
	var base := _vilano(0.36, 0.15, 9, 0.0065)
	var pos := PackedVector3Array()
	var luz := PackedVector2Array()
	for i in 120:
		var u := 1.0 - 2.0 * (i + 0.5) / 120.0
		var k := sqrt(1.0 - u * u)
		var d := Vector3(cos(i * 2.39996) * k, u, sin(i * 2.39996) * k)
		var q := Quaternion(Vector3.UP, d)
		for v in base:
			pos.append(q * v)
			luz.append(Vector2((0.5 + 0.5 * d.y) * 0.6 + v.length(), 0))
	return _malla(pos, luz)

static func _malla(pos: PackedVector3Array, uv := PackedVector2Array()) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = pos
	if uv.size():
		a[Mesh.ARRAY_TEX_UV] = uv
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m

static func monta(padre: Node3D) -> void:
	var tallo := CylinderMesh.new()
	tallo.top_radius = 0.035
	tallo.bottom_radius = 0.05
	tallo.height = 1.0
	tallo.radial_segments = 7
	tallo.rings = 4
	var bola := _bola()
	var m1 := Ambiente.material("diente")
	m1.set_shader_parameter("uBola", false)
	var m2 := Ambiente.material("diente")
	m2.set_shader_parameter("uBola", true)
	for q in Mapa.campos: # uno por campo, para no dibujar los de la otra punta del mapa
		var l := dientes.filter(func(d: Dictionary) -> bool: return d.campo == q.i)
		if l.is_empty():
			continue
		for f: Array in [[tallo, m1], [bola, m2]]:
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.use_custom_data = true
			mm.mesh = f[0]
			mm.instance_count = l.size()
			var o := MultiMeshInstance3D.new()
			o.multimesh = mm
			o.material_override = f[1]
			o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			o.custom_aabb = AABB(Vector3(q.x0 - 1.0, Mapa.alto(q.cx, q.cz) - 6.0, q.z0 - 1.0), Vector3(q.x1 - q.x0 + 2.0, 14.0, q.z1 - q.z0 + 2.0))
			padre.add_child(o)
			for i in l.size():
				var d: Dictionary = l[i]
				mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(d.x, Mapa.alto(d.x, d.z), d.z)))
				d.k = i
				d.get_or_add("mm", []).append(mm)
	_semillas = MultiMesh.new()
	_semillas.transform_format = MultiMesh.TRANSFORM_3D
	_semillas.mesh = _malla(_vilano(0.22, 0.09, 6, 0.012))
	_semillas.instance_count = VILANOS
	for i in VILANOS:
		_semillas.set_instance_transform(i, Transform3D(Vector3.ZERO, Vector3.ZERO, Vector3(-99, 0, 0), Vector3.ZERO))
	Ambiente.racimo(padre, _semillas, "vilano")
	_topo = Modelos.nodo("topo")
	_tierra = Modelos.nodo("tierra")

## Los vilanos que salen volando.
static func _vilanos(d: Dictionary) -> void:
	var c := Vector3(d.x, Mapa.alto(d.x, d.z) + d.alto, d.z)
	for i in 60:
		var u := 1.0 - 2.0 * randf()
		var a := randf() * TAU
		var k := sqrt(1.0 - u * u)
		var v := randf_range(1.6, 4.2)
		_semillas.set_instance_transform(_sn, Transform3D(c + Vector3(cos(a) * k, u, sin(a) * k) * 0.3, Vector3(cos(a) * k * v, absf(u) * v * 0.9 + 0.5, sin(a) * k * v), Vector3(Luz.t, randf(), 0), Vector3.ZERO))
		_sn = (_sn + 1) % VILANOS

static func dibuja() -> void:
	for d in dientes:
		var k: float = d.crece + (0.12 if d.mecha > 0.0 else 0.0)
		if d.ve != k:
			d.ve = k
			for mm in d.mm:
				mm.set_instance_custom_data(d.k, Color(d.alto, k, d.gira, 0))
	var T := topo
	_topo.visible = T.vivo and (T.asoma > 0.02 or T.cogido > 0.0)
	_tierra.visible = T.vivo
	if not T.vivo:
		Luz.pon("uTopo", Vector4.ZERO)
		return
	var co: float = 1.0 - T.cogido / 1.5 if T.cogido > 0.0 else 0.0
	_tierra.position = Vector3(T.x, T.y, T.z)
	_tierra.scale = Vector3.ONE * (0.5 + 0.6 * maxf(T.asoma, 1.0 if co > 0.0 else 0.0))
	_topo.position = Vector3(T.x, T.y - 0.62 + 0.66 * T.asoma, T.z)
	_topo.rotation = Vector3(0, T.gira, sin(Luz.t * 13.0) * 0.06 if T.asoma > 0.5 else 0.0)
	if co > 0.0:
		_topo.position.y = T.y + 0.05 + sin(minf(1.0, co * 1.15) * PI) * 1.25 - smoothstep(0.86, 1.0, co) * 0.9
		_topo.rotation = Vector3(co * 12.6, T.gira, 0)
		_tierra.scale = Vector3.ONE * maxf(0.001, 1.1 * (1.0 - smoothstep(0.8, 1.0, co)))
	Luz.pon("uTopo", Vector4(T.x, T.z, 0.0 if co > 0.0 else 1.0 - T.asoma * 0.7, 0))
