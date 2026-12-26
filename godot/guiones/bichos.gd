class_name Bichos
## Los ayudantes de hojalata que están averiados por el mapa. Se arreglan con monedas y trabajan solos en su región:
##   segador    va a por matas plantadas, las corta y las deja sueltas
##   recogedor  junta las sueltas y, cuando se llena, hace una bala
##   cargador   lleva las balas al molino de la región y las vende

static var lista: Array[Dictionary] = []
const ROTO := Color("6d5a4c")

static func carga() -> void:
	lista.clear()
	for i in Datos.d.bichos.size():
		var q: Dictionary = Datos.d.bichos[i]
		lista.append({ "i": i, "tipo": q.tipo, "region": Mapa.region(q.region), "x": q.x, "z": q.z, "x0": q.x, "z0": q.z, "precio": q.precio, "bien": false, "giro": q.giro,
			"carga": Eco.Carga.new(), "balas": [], "meta": -1, "va": {}, "t": 0.0, "trabaja": 0.0, "atasco": 0.0, "rodeo": 0.0, "lado": 1.0, "paso": 0.0, "espera": 0.0, "vel": 0.0, "visto": false, "ve": 0.0, "gorda": 0.0 })

static func replanta() -> void:
	for r in lista:
		r.merge({ "x": r.x0, "z": r.z0, "bien": false, "giro": r.i * 1.3, "carga": Eco.Carga.new(), "balas": [], "meta": -1, "va": {}, "t": 0.0, "trabaja": 0.0, "vel": 0.0 }, true)

# ------------------------------------------------------------------ reglas

static func _vel(r: Dictionary) -> float:
	return (2.2 * Eco.val("carRapidez") if r.tipo == "cargador" else 2.0 * sqrt(Eco.val("segRapidez" if r.tipo == "segador" else "recRapidez"))) * _cuerda

static var _cuerda := 1.0

## Camina hacia (x, z). true si ya está a menos de `cerca`.
static func _camina(r: Dictionary, x: float, z: float, cerca: float, dt: float) -> bool:
	var dx: float = x - r.x
	var dz: float = z - r.z
	var d := sqrt(dx * dx + dz * dz)
	if d <= cerca:
		return true
	var a := atan2(-dx, -dz)
	if r.rodeo > 0.0:
		r.rodeo -= dt
		a += r.lado * 1.35
	r.giro += angle_difference(r.giro, a) * minf(1.0, dt * 9.0)
	var v := minf(_vel(r) * dt, d)
	var de := Vector2(r.x, r.z)
	var p := Mapa.mueve(de, de - Vector2(sin(a), cos(a)) * v, 0.42)
	var hecho := p.distance_to(de)
	r.x = p.x
	r.z = p.y
	r.paso += hecho
	if hecho < v * 0.35:
		r.atasco += dt
		if r.atasco > 0.35:
			r.atasco = 0.0
			r.rodeo = 0.9
			r.lado = -r.lado
	else:
		r.atasco = 0.0
	return false

static func _segador(r: Dictionary, dt: float) -> void:
	if r.meta < 0 or Matas.estado[r.meta] != Matas.PLANTADA:
		r.meta = _busca(r, r.x + sin(r.i * 2.4) * 0.8, r.z + cos(r.i * 2.4) * 0.8, Matas.PLANTADA, dt)
		if r.meta < 0:
			return
	var x := Matas.x[r.meta]
	var z := Matas.z[r.meta]
	if not _camina(r, x, z, 0.75, dt):
		return
	r.trabaja = 0.3
	r.t += dt * 1.15 * Eco.val("segRapidez") * _cuerda
	if r.t < 1.0:
		return
	r.t = 0.0
	var n := int(Eco.val("segMatas"))
	var f := Eco.val("segFuerza") + Eco.premio("fuerza")
	for i in Matas.mas_cercanas(x, z, Matas.radio(n), Matas.PLANTADA, n):
		if Matas.tiron(i, f):
			Matas.suelta(i, Matas.x[i] + randf() * 0.5 - 0.25, Matas.z[i] + randf() * 0.5 - 0.25)
	if Matas.estado[r.meta] != Matas.PLANTADA:
		r.meta = -1

## Cuando no queda nada, no se pregunta en cada fotograma.
static func _busca(r: Dictionary, x: float, z: float, est: int, dt: float) -> int:
	if r.espera > 0.0:
		r.espera -= dt
		return -1
	var i := Matas.una_de(r.region, x, z, est)
	if i < 0:
		r.espera = 0.3
	return i

static func _empaca(r: Dictionary) -> void:
	Cosas.haz_bala(r.x + sin(r.giro) * 0.95, r.z + cos(r.giro) * 0.95, r.carga)
	r.carga = Eco.Carga.new()
	r.meta = -1

## Los campos ya segados y recogidos: lo que falta por vender de ellos va por delante, que de eso depende la llave.
static var _ultimas: Array[int] = []

static func apremia(c: Eco.Carga) -> bool:
	return c.n > 0 and _ultimas.any(func(i: int) -> bool: return c.por[i] > 0)

static func _recogedor(r: Dictionary, dt: float) -> void:
	var tope := int(Eco.val("recBala"))
	if r.carga.n >= tope or apremia(r.carga):
		_empaca(r)
	if r.meta < 0 or Matas.estado[r.meta] != Matas.SUELTA:
		r.meta = _busca(r, r.x, r.z, Matas.SUELTA, dt)
		if r.meta < 0:
			r.ocio = r.get("ocio", 0.0) + dt
			if r.carga.n and r.ocio > 4.0:
				_empaca(r)
			return
	r.ocio = 0.0
	_camina(r, Matas.x[r.meta], Matas.z[r.meta], 0.3, dt)
	r.t += dt * 44.0 * Eco.val("recRapidez") * _cuerda
	var n := int(r.t)
	if n < 1:
		return
	r.t = minf(r.t - n, 1.0)
	n = mini(n, tope - r.carga.n)
	var y := Mapa.alto(r.x, r.z) + 0.75
	for i in Matas.mas_cercanas(r.x, r.z, 1.15, Matas.SUELTA, n):
		if not is_same(Mapa.campos[Matas.campo[i]].r, r.region):
			continue
		var de := Vector3(Matas.x[i], Matas.altura(i) + 0.15, Matas.z[i])
		var c := Matas.coge(i)
		r.carga.por[c] += 1
		r.carga.n += 1
		r.trabaja = 0.3
		if r.visto:
			Matas.vuela(de, Vector3(r.x, y, r.z), 0.3, 0.35, c, 0.2)

static func _existe(b: Dictionary) -> bool:
	return Cosas.balas.any(func(o: Dictionary) -> bool: return is_same(o, b))

static func _cargador(r: Dictionary, dt: float) -> void:
	var q := Cosas.molino_de(r.region.id, r.x, r.z)
	if not q.abierto:
		return
	if r.balas.size() < Eco.val("carBalas"):
		if r.va.is_empty() or not _existe(r.va):
			r.va = {}
			var md := 1e9
			for b in Cosas.balas:
				var d := Vector2(b.x - r.x, b.z - r.z).length() - (1e4 if apremia(b.carga) else 0.0)
				if d < md and is_same(Mapa.region_en(b.x, b.z), r.region) and not lista.any(func(o: Dictionary) -> bool: return o.i != r.i and o.bien and is_same(o.va, b)):
					md = d
					r.va = b
		if not r.va.is_empty():
			if _camina(r, r.va.x, r.va.z, 0.95, dt):
				Cosas.quita_bala(r.va)
				r.balas.append(r.va.carga)
				r.va = {}
			return
	if r.balas.is_empty() or not _camina(r, q.x, q.z, 1.9, dt):
		return
	var b: Eco.Carga = r.balas.pop_back()
	if r.visto:
		var c := b.primero()
		var y := Mapa.alto(r.x, r.z) + 1.1
		for i in mini(14, b.n):
			Matas.vuela(Vector3(r.x + randf() * 0.6 - 0.3, y, r.z + randf() * 0.6 - 0.3), Vector3(q.bx + randf() * 0.4 - 0.2, q.by, q.bz + randf() * 0.4 - 0.2), 0.4 + randf() * 0.3, 1.2, c, 0.6)
	var g := Eco.vende(b)
	q.pulso = 1.0
	Juego.vende_bicho(g, q)

static func anda(dt: float) -> void:
	_cuerda = 1.0 + Eco.premio("robots")
	_ultimas.clear()
	for q in Mapa.campos:
		if not q.hecho and not q.plantadas and not q.sueltas:
			_ultimas.append(q.i)
	for r in lista:
		if not r.bien:
			continue
		r.trabaja = maxf(0.0, r.trabaja - dt)
		var x: float = r.x
		var z: float = r.z
		match r.tipo:
			"segador": _segador(r, dt)
			"recogedor": _recogedor(r, dt)
			"cargador": _cargador(r, dt)
		r.vel = Vector2(r.x - x, r.z - z).length() / dt
	# que no se atraviesen: los que se tocan se separan, y cede más el que no está cortando
	for i in lista.size():
		var a := lista[i]
		if not a.bien:
			continue
		for j in range(i + 1, lista.size()):
			var b := lista[j]
			var d := Vector2(b.x - a.x, b.z - a.z)
			if not b.bien or absf(d.x) > 1.7 or absf(d.y) > 1.7 or not is_same(a.region, b.region):
				continue
			var l := d.length()
			if l >= 1.7:
				continue
			if l < 0.01:
				d = Vector2(0.01, 0.01)
				l = 0.014
			d *= minf((1.7 - l) * 5.0, 3.5) * dt / l
			var ka := 0.5
			if (a.tipo == "segador") != (b.tipo == "segador"):
				ka = 0.25 if a.tipo == "segador" else 0.75
			var p := Mapa.mueve(Vector2(a.x, a.z), Vector2(a.x, a.z) - d * ka, 0.42)
			a.x = p.x
			a.z = p.y
			p = Mapa.mueve(Vector2(b.x, b.z), Vector2(b.x, b.z) + d * (1.0 - ka), 0.42)
			b.x = p.x
			b.z = p.y

# ------------------------------------------------------------------ dibujo

static func monta() -> void:
	for r in lista:
		var g := Modelos.nodo("bicho%d" % r.i)
		var n := { "g": g, "cuerpo": Modelos.parte(g, "cuerpo"), "cabeza": Modelos.parte(g, "cabeza"), "llave": Modelos.parte(g, "llave"), "rodillo": Modelos.parte(g, "rodillo"), "concha": Modelos.parte(g, "concha") }
		for l: Array in [["patas", "pata%d", 6], ["ojos", "ojo%d", 2], ["tijeras", "tijera%d", 2], ["pila", "bala%d", 6]]:
			var s: Array[Node3D] = []
			for k in l[2]:
				var o := Modelos.parte(g, l[1] % k)
				if o:
					s.append(o)
			n[l[0]] = s
		n.ojo_mat = []
		for o in n.ojos: # el ámbar de los ojos se apaga con el bicho averiado
			var m: ShaderMaterial = o.material_override.duplicate()
			o.material_override = m
			n.ojo_mat.append(m)
		n.oxido = _mallas(g, [])
		r.n = n
		r.cosa = { "x": r.x, "z": r.z, "r": 2.6, "y": 1.75, "lejos": 24.0,
			"cartel": func() -> Array: return [] if r.bien else [Idioma.tr_(Datos.d.nombreBicho[r.tipo]), Datos.monedas(Eco.coste(r.precio)), "puede" if Eco.monedas >= Eco.coste(r.precio) else "no"],
			"accion": func() -> String: return "" if r.bien else "Reparar",
			"usa": func() -> bool:
				if r.bien or not Eco.paga(Eco.coste(r.precio)):
					return false
				r.bien = true
				Eco.tiene[r.tipo] = true
				Juego.abre("repara")
				return true }
		Cosas.lista.append(r.cosa)

static func _mallas(o: Node, l: Array) -> Array:
	if o is GeometryInstance3D:
		l.append(o)
	for h in o.get_children():
		_mallas(h, l)
	return l

static func dibuja(cam: Vector3, dt: float) -> void:
	var t := Luz.t
	for r in lista:
		var d := Vector2(r.x - cam.x, r.z - cam.z).length()
		var n: Dictionary = r.n
		r.visto = d < 60.0
		r.cosa.x = r.x
		r.cosa.z = r.z
		n.g.visible = d < 72.0
		if not n.g.visible:
			continue
		var bien: bool = r.bien
		var ve := move_toward(r.ve, 1.0 if bien else 0.0, dt / 0.6)
		if ve != r.ve or not r.has("ya"):
			r.ve = ve
			r.ya = true
			for o in n.oxido:
				o.set_instance_shader_parameter("uOxido", (1.0 - ve) * 0.7)
			var ab := 0.15 + 0.85 * ve
			for m in n.ojo_mat:
				m.set_shader_parameter("uColor", Vector3(0.32 + 0.68 * ab, 0.22 + 0.33 * ab, 0.12 + 0.02 * ab))
		n.g.position = Vector3(r.x, Mapa.alto(r.x, r.z), r.z)
		n.g.rotation = Vector3(0, r.giro, 0.0 if bien else 0.16)
		var anda_ := minf(1.0, r.vel / 1.5)
		var p: float = r.paso * 5.0
		var tra: bool = r.trabaja > 0.0
		n.cuerpo.position.y = absf(sin(p)) * 0.025 * anda_ + sin(t * 2.4 + r.i) * 0.008 if bien else -0.1
		n.cuerpo.rotation = Vector3(sin(t * 24.0) * 0.025 if tra else 0.0, 0, sin(p) * 0.05 * anda_)
		n.cabeza.rotation = Vector3(0, sin(t * 0.9 + r.i * 2.0) * 0.25, 0) if bien else Vector3(0.4, 0.35, 0)
		for q in n.patas:
			var u: Dictionary = q.get_meta("dato")
			var f: float = p + u.f
			q.rotation = Vector3(0, u.a + sin(f) * 0.38 * anda_, u.l * maxf(0.0, cos(f)) * 0.28 * anda_ + (0.0 if bien else u.l * 0.2))
		if bien:
			n.llave.rotation.y += dt * (1.6 + 5.0 * anda_ + (5.0 if tra else 0.0))
		for o in n.ojos:
			o.scale.y = 0.15 if bien and sin(t * 1.3 + r.i * 5.0) > 0.985 else 1.0
		for i in n.tijeras.size():
			n.tijeras[i].rotation.y = (-1.0 if i else 1.0) * (0.35 * absf(sin(t * 13.0)) if tra else 0.12 + 0.06 * sin(t * 2.0) if bien else 0.3)
		if n.rodillo and bien:
			n.rodillo.rotation.x -= dt * (16.0 if tra else 3.0)
		if n.concha:
			r.gorda = Datos.sigue(r.gorda, minf(1.0, r.carga.n / Eco.val("recBala")), 5.0, dt)
			n.concha.scale = Vector3.ONE * (0.82 + 0.4 * r.gorda)
		for i in n.pila.size():
			n.pila[i].visible = i < r.balas.size()
