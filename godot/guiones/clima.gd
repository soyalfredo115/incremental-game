class_name Clima
## Lo propio de cada estación, siempre cerca del jugador y de uno en uno:
##   verano     un claro de sol que dora un corro de hierba: arrancarla ahí paga cinco veces más
##   otoño      un remolino de hojas que cruza el campo y deja la hierba suelta a su paso
##   invierno   un corro helado: al tocarlo se rompe entero y prende al de al lado
## La primavera, que es la primera, ya tiene bastante con los dientes de león y el topo.

const HIELOS := 5
const PICOS := 26
static var sol := { "vivo": false, "x": 0.0, "z": 0.0, "r": 3.2, "t": 0.0, "dura": 34.0, "oro": 0.0 }
static var remolino := { "vivo": false, "x": 0.0, "z": 0.0, "vx": 0.0, "vz": 0.0, "t": 0.0, "debe": 0.0 }
static var hielos: Array[Dictionary] = []
static var _espera := 14.0
static var _haz: MeshInstance3D
static var _corro: MeshInstance3D
static var _hojas: MultiMeshInstance3D
static var _hielo: MultiMeshInstance3D
static var _azar: PackedVector4Array = []

## Un sitio con hierba por delante del jugador, en su misma región.
static func _sitio(d0: float, d1: float, r: float) -> Dictionary:
	var reg := Mapa.region_en(Jugador.x, Jugador.z)
	if reg.is_empty() or reg.id == "cueva":
		return {}
	for k in 16:
		var a := Jugador.giro + (randf() - 0.5) * 2.2
		var d := randf_range(d0, d1)
		var x := Jugador.x - sin(a) * d
		var z := Jugador.z - cos(a) * d
		var q := Mapa.campo_en(x, z, -1.0)
		if q.is_empty() or not is_same(q.r, reg) or q.laberinto:
			continue
		if Matas.quedan(x, z, r) > r * r * 25.0:
			return { "x": x, "z": z, "q": q }
	return {}

static func suelta(que: int) -> bool:
	match que:
		1:
			var p := _sitio(5.0, 11.0, sol.r)
			if p.is_empty():
				return false
			sol.merge({ "vivo": true, "x": p.x, "z": p.z, "t": 0.0, "oro": 0.0 }, true)
			Juego.sol("sale")
			return true
		2:
			var p := _sitio(7.0, 13.0, 2.0)
			if p.is_empty():
				return false
			var a := Jugador.giro + (1.0 if randf() < 0.5 else -1.0) * randf_range(0.9, 1.9)
			var v := Vector2(-sin(a), -cos(a)) * 2.6
			remolino.merge({ "vivo": true, "t": 0.0, "vx": v.x, "vz": v.y, "debe": 0.0, "x": p.x - v.x * 2.5, "z": p.z - v.y * 2.5 }, true)
			return true
		3:
			var p := _sitio(4.0, 9.0, 2.0)
			if p.is_empty():
				return false
			hielos.clear()
			var a := randf() * TAU
			var x: float = p.x
			var z: float = p.z
			for i in HIELOS:
				if is_same(Mapa.campo_en(x, z, -0.8), p.q):
					hielos.append({ "x": x, "z": z, "t": -i * 0.18, "mecha": 0.0, "roto": 0.0 })
				a += (randf() - 0.5) * 1.5
				x += cos(a) * 3.0
				z += sin(a) * 3.0
			Sonido.hielo("sale", p.x, p.z)
			return hielos.size() > 0
	return false

## Suelta toda la hierba en pie de ese corro.
static func _afloja(x: float, z: float, r: float, giro: float) -> int:
	var k := 0
	for i in Matas.cerca(x, z, r, Matas.PLANTADA):
		if Matas.tiron(i, 250.0):
			var a := atan2(Matas.z[i] - z, Matas.x[i] - x) + giro + randf() - 0.5
			var d := r * (0.3 + 0.8 * randf())
			Matas.suelta(i, x + cos(a) * d, z + sin(a) * d)
			k += 1
	return k

## Se acaba de arrancar esa mata: si estaba en el claro de sol, paga aparte y en el momento. Avisa Matas.tiron.
static func dora(i: int) -> void:
	if sol.t < sol.dura and Vector2(Matas.x[i] - sol.x, Matas.z[i] - sol.z).length() < sol.r:
		sol.oro += Mapa.campos[Matas.campo[i]].vale * Eco.por_mata() * 4.0

static func toca(x: float, z: float, r: float) -> void:
	for h in hielos:
		if h.roto == 0.0 and h.mecha == 0.0 and h.t > 0.4 and Vector2(h.x - x, h.z - z).length() < r + 1.7:
			h.mecha = 0.02

static func anda(dt: float) -> void:
	var cual := Eco.vuelta() % 4
	if not sol.vivo and not remolino.vivo and hielos.is_empty() and cual > 0:
		_espera -= dt
		if _espera <= 0.0:
			_espera = randf_range(22.0, 45.0) if suelta(cual) else 5.0
	if sol.vivo:
		sol.t += dt
		if sol.oro > 0.0:
			var g := roundf(sol.oro)
			sol.oro = 0.0
			Eco.gana(g)
			Juego.sol("paga", g)
		if sol.t > sol.dura:
			sol.vivo = false
	if remolino.vivo:
		var r := remolino
		r.t += dt
		r.x += (r.vx + sin(r.t * 1.7) * 1.1) * dt
		r.z += (r.vz + cos(r.t * 1.3) * 1.1) * dt
		r.debe += dt
		if r.debe > 0.09:
			r.debe = 0.0
			var k := _afloja(r.x, r.z, 1.75, 1.3)
			if k:
				Juego.siega(r, k)
		if r.t > 9.0 or (r.t > 5.0 and Mapa.region_en(r.x, r.z).is_empty()):
			r.vivo = false
	var fin := hielos.size() > 0
	for h in hielos:
		h.t += dt
		if h.mecha > 0.0:
			h.mecha -= dt
			if h.mecha <= 0.0:
				h.mecha = 0.0
				h.roto = 0.001
				_afloja(h.x, h.z, 1.9, 0.0)
				var n := 0
				for o in hielos:
					if o.roto > 0.0:
						n += 1
					elif o.mecha == 0.0 and Vector2(o.x - h.x, o.z - h.z).length() < 4.4:
						o.mecha = 0.14
				Juego.rompe(h, n)
		if h.roto > 0.0:
			h.roto += dt
		if not (h.roto > 1.2 or (h.roto == 0.0 and h.t > 60.0)):
			fin = false
	if fin:
		hielos.clear()

static func quita() -> void:
	sol.vivo = false
	remolino.vivo = false
	hielos.clear()
	_espera = 14.0

# ------------------------------------------------------------------ dibujo

static func monta(padre: Node3D) -> void:
	var c := CylinderMesh.new()
	c.top_radius = 2.2
	c.bottom_radius = 3.3
	c.height = 16.0
	c.radial_segments = 40
	c.rings = 1
	c.cap_top = false
	c.cap_bottom = false
	_haz = Ambiente.malla(padre, c, "rayo")
	var q := PlaneMesh.new()
	q.size = Vector2(2, 2)
	_corro = Ambiente.malla(padre, q, "corro")
	_hojas = Ambiente.racimo(padre, Ambiente.copias(Ambiente.hoja(), 260, func(_i: int) -> Color: return Color(randf(), randf(), randf(), randf())), "remolino")
	var st := SurfaceTool.new()
	for i in 3: # tres picos inclinados
		var k := 1.0 - i * 0.28
		var p := CylinderMesh.new()
		p.top_radius = 0.0
		p.bottom_radius = 0.11 * k
		p.height = 0.95 * k
		p.radial_segments = 5
		p.rings = 0
		st.append_from(p, 0, Transform3D(Basis(Vector3.UP, i * 2.1) * Basis(Vector3.BACK, (0.45 if i else 0.05) * (1.0 if i % 2 else -1.0)), Vector3.ZERO) * Transform3D(Basis.IDENTITY, Vector3(0, 0.42 * k, 0)))
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = st.commit()
	mm.instance_count = HIELOS * PICOS
	_hielo = Ambiente.racimo(padre, mm, "hielo")
	for i in PICOS:
		var d := sqrt((i + 0.5) / PICOS) * 1.75
		_azar.append(Vector4(cos(i * 2.4) * d, sin(i * 2.4) * d, randf(), randf()))
	for o in [_haz, _corro, _hojas, _hielo]:
		o.visible = false

static func dibuja() -> void:
	_haz.visible = sol.vivo
	_corro.visible = sol.vivo
	if sol.vivo:
		var y := Mapa.alto(sol.x, sol.z)
		var k := smoothstep(0.0, 1.2, sol.t) * smoothstep(sol.dura, sol.dura - 3.0, sol.t)
		_haz.position = Vector3(sol.x + 0.9, y + 7.9, sol.z)
		_corro.position = Vector3(sol.x, y + 0.42, sol.z)
		_corro.scale = Vector3(sol.r, 1, sol.r)
		_haz.set_instance_shader_parameter("uK", k)
		_corro.set_instance_shader_parameter("uK", k)
	_hojas.visible = remolino.vivo
	if remolino.vivo:
		_hojas.set_instance_shader_parameter("uSitio", Vector4(remolino.x, Mapa.alto(remolino.x, remolino.z), remolino.z, smoothstep(0.0, 0.8, remolino.t) * smoothstep(9.0, 8.0, remolino.t)))
	_hielo.visible = not hielos.is_empty()
	if _hielo.visible:
		for j in HIELOS:
			var p := Vector3.ZERO
			var w := 0.0
			if j < hielos.size():
				var h := hielos[j]
				p = Vector3(h.x, Mapa.alto(h.x, h.z), h.z)
				w = -h.roto if h.roto > 0.0 else maxf(0.0, smoothstep(0.0, 0.5, h.t) + (0.15 if h.mecha > 0.0 else 0.0))
			for i in PICOS:
				var a := _azar[i]
				_hielo.multimesh.set_instance_transform(j * PICOS + i, Transform3D(Vector3(a.x, a.y, a.z), Vector3(a.w, w, 0), Vector3.ZERO, p))
