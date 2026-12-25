class_name Cosas
## Lo que se usa con un botón: molinos que compran la hierba, puertas, llaves, puestos del granero, fuentes, cofres y la
## palanca de temporada. Cada cosa: x, z, r (alcance), y (altura del cartel), lejos (hasta dónde se lee),
## cartel() → [título, detalle, clase] o [], accion() → texto o "", usa() → si se ha podido.

const TOPE_BALAS := 400
static var lista: Array[Dictionary] = []
static var molinos: Array
static var cofres: Array
static var fuentes: Array
static var balas: Array[Dictionary] = [] ## { x, z, carga, t, giro }
static var _anda: Array[Callable] = []
static var _grupos: Array[Array] = [] ## [nodo, hasta dónde se dibuja]
static var _pila: MultiMesh

static func carga() -> void:
	molinos = Datos.d.molinos
	cofres = Datos.d.cofres
	fuentes = Datos.d.fuentes
	for i in molinos.size():
		molinos[i].merge({ "i": i, "abierto": molinos[i].precio == 0, "pulso": 0.0, "rueda": 0.12, "brinca": 9.0 })
	for c in cofres:
		c.merge({ "abierto": false, "t": 0.0 })
	for f in fuentes:
		f.espera = 0.0

static func _nodo(n: String, lejos: float) -> Node3D:
	var o := Modelos.nodo(n)
	_grupos.append([o, lejos])
	return o

static func _pobre(p: float) -> String:
	return "puede" if Eco.monedas >= p else "no"

## El molino de esa región: abierto si lo hay, y de esos el más cercano.
static func molino_de(region: String, x: float, z: float) -> Dictionary:
	var m: Dictionary = {}
	var md := 1e12
	for q in molinos:
		if q.region == region:
			var d := Vector2(q.x - x, q.z - z).length() + (0.0 if q.abierto else 1e6)
			if d < md:
				md = d
				m = q
	return m

static func monta(padre: Node3D) -> void:
	for q in molinos:
		_molino(q)
	_molino_grande()
	for p in Mapa.puertas:
		_puerta(p)
	for q in Mapa.campos:
		_campo(q)
	for h in Datos.d.herramientas:
		if h.precio > 0:
			_puesto(h)
	_palanca()
	for i in fuentes.size():
		_fuente(i, fuentes[i])
	for i in cofres.size():
		_cofre(i, cofres[i])
	var b := Modelos.nodo("bala")
	b.visible = false
	_pila = MultiMesh.new()
	_pila.transform_format = MultiMesh.TRANSFORM_3D
	var m := b.get_child(0) as MeshInstance3D
	_pila.mesh = m.mesh
	_pila.instance_count = TOPE_BALAS
	_pila.visible_instance_count = 0
	var o := MultiMeshInstance3D.new()
	o.multimesh = _pila
	o.material_override = m.material_override
	o.custom_aabb = AABB(Vector3(-400, -50, -400), Vector3(800, 200, 800))
	padre.add_child(o)

static func _molino(q: Dictionary) -> void:
	var g := _nodo("molino%d" % q.i, 95.0)
	var fig := Modelos.parte(g, "molino")
	var aspas := Modelos.parte(g, "aspas")
	var telas := Modelos.parte(g, "telas")
	var tapa := Modelos.parte(g, "tapa")
	var mon: Array[Node3D] = []
	for k in 6:
		mon.append(Modelos.parte(g, "moneda%d" % k))
	var boca := g.to_local(Vector3(q.bx, q.by, q.bz))
	lista.append({ "x": q.x, "z": q.z, "r": 5.0, "y": 2.6, "lejos": 40.0, "molino": q,
		"cartel": func() -> Array: return [] if q.abierto else [Datos.monedas(Eco.coste(q.precio)), "", _pobre(Eco.coste(q.precio))],
		"accion": func() -> String: return ("Vender" if Jugador.carga.n else "") if q.abierto else "Arreglar",
		"usa": func() -> bool:
			if q.abierto:
				Jugador.echa = q
				return true
			if not Eco.paga(Eco.coste(q.precio)):
				return false
			q.abierto = true
			q.rueda = 6.0
			Juego.abre("embudo")
			return true })
	# las aspas: una brisa cuando no pasa nada, y cada venta les da un empujón
	_anda.append(func(dt: float) -> void:
		if q.pulso > 0.95:
			q.rueda = minf(9.0, q.rueda + dt * 26.0)
		q.pulso = maxf(0.0, q.pulso - dt * 4.0)
		q.rueda = Datos.sigue(q.rueda, 0.45 if q.abierto else 0.0, 0.8, dt)
		if q.pulso > 0.7 and q.brinca > 0.75:
			q.brinca = 0.0
		q.brinca += dt
		if not g.visible:
			return
		aspas.rotation.z -= q.rueda * dt
		telas.visible = q.abierto
		tapa.visible = not q.abierto
		fig.rotation.z = 0.0 if q.abierto else 0.045
		for i in 6:
			var t: float = q.brinca - i * 0.05
			mon[i].visible = t > 0.0 and t < 0.7
			if mon[i].visible:
				mon[i].position = boca + Vector3(cos(i * 2.4) * t * 0.7, t * 3.6 - t * t * 5.2, sin(i * 2.4) * t * 0.7)
				mon[i].rotation = Vector3(1.57, 0, t * 9.0 + i))

## El del patio: no se usa, pero gira más deprisa cuanto más se vende.
static func _molino_grande() -> void:
	var aspas := Modelos.parte(Modelos.nodo("molinoGrande"), "aspas")
	var v := [0.25]
	_anda.append(func(dt: float) -> void:
		var s := 0.0
		for q in molinos:
			s += q.pulso
		v[0] = Datos.sigue(v[0], 0.22 + 0.7 * s, 0.5, dt)
		aspas.rotation.z -= v[0] * dt)

static func _puerta(p: Dictionary) -> void:
	var g := _nodo("puerta%d" % p.i, 95.0)
	var a := Modelos.parte(g, "hoja0")
	var b := Modelos.parte(g, "hoja1")
	var c := Modelos.parte(g, "candado")
	var c2 := Modelos.parte(g, "candado2")
	lista.append({ "x": p.x, "z": p.z, "r": 3.6, "y": 3.0, "lejos": 34.0,
		"cartel": func() -> Array:
			if p.abierta:
				return []
			var q: Dictionary = Mapa.campos[p.llave]
			return [Idioma.tr_(p.nombre), "", "puede"] if q.llave == 2 else [Idioma.tr_(p.nombre), "%s %d %%" % [Idioma.tr_(q.nombre), int(q.vendidas * 100.0 / q.total)], ""],
		"accion": func() -> String: return "Abrir" if not p.abierta and Mapa.campos[p.llave].llave == 2 else "",
		"usa": func() -> bool:
			if p.abierta or Mapa.campos[p.llave].llave != 2:
				return false
			p.abierta = true
			Juego.abre("puerta")
			return true })
	_anda.append(func(dt: float) -> void:
		p.giro = move_toward(p.giro, 1.0 if p.abierta else 0.0, dt / 0.9)
		var k := smoothstep(0.0, 1.0, p.giro) * 1.75
		a.rotation.y = -k
		b.rotation.y = k
		c.visible = not p.abierta
		c2.visible = c.visible)

## El letrero de cada campo y, si abre una puerta, el pedestal con su llave.
static func _campo(q: Dictionary) -> void:
	_nodo("letrero%d" % q.i, 58.0)
	lista.append({ "x": q.lx, "z": q.lz, "r": 0.0, "y": 1.9, "lejos": 26.0,
		"cartel": func() -> Array: return [Idioma.tr_(q.nombre), "✓" if q.hecho else "", "hecho" if q.hecho else ""] })
	if not Modelos.nodo("pedestal%d" % q.i):
		return
	var g := _nodo("pedestal%d" % q.i, 58.0)
	var k := Modelos.parte(g, "llave")
	var halo := Modelos.parte(g, "halo")
	lista.append({ "x": q.px, "z": q.pz, "r": 2.6, "y": 2.1, "lejos": 30.0,
		"cartel": func() -> Array: return [],
		"accion": func() -> String: return "Coger" if q.llave == 1 else "",
		"usa": func() -> bool:
			if q.llave != 1:
				return false
			q.llave = 2
			Juego.abre("llave")
			return true })
	_anda.append(func(_dt: float) -> void:
		k.visible = q.llave == 1
		halo.visible = k.visible
		k.position.y = 1.35 + sin(Luz.t * 2.2) * 0.07
		k.rotation.y = Luz.t * 1.6)

static func _puesto(h: Dictionary) -> void:
	var g := _nodo("puesto_" + h.id, 34.0)
	var f := Modelos.parte(g, "muestra")
	lista.append({ "x": g.position.x, "z": g.position.z, "r": 3.0, "y": 2.55, "lejos": 11.0,
		"cartel": func() -> Array: return [] if Eco.tiene.has(h.id) else [Idioma.tr_(h.nombre), Datos.monedas(h.precio), _pobre(h.precio)],
		"accion": func() -> String: return "" if Eco.tiene.has(h.id) else "Comprar",
		"usa": func() -> bool:
			if Eco.tiene.has(h.id) or not Eco.paga(h.precio):
				return false
			Eco.tiene[h.id] = true
			Jugador.empuna(h.id)
			Juego.util(h)
			return true })
	_anda.append(func(_dt: float) -> void:
		f.visible = not Eco.tiene.has(h.id)
		f.rotation.y = Luz.t * 0.6)

static func _palanca() -> void:
	var g := _nodo("palanca", 58.0)
	var palo := Modelos.parte(g, "palo")
	var si := [false, 0.0] # preguntar por todos los campos en cada fotograma no hace falta
	lista.append({ "x": g.position.x, "z": g.position.z, "r": 2.6, "y": 2.4, "lejos": 12.0,
		"cartel": func() -> Array: return [Idioma.tr_(Juego.estacion(Eco.vuelta() + 1)), "×%d" % (Eco.temporada * 2), "puede"] if si[0] else [],
		"accion": func() -> String: return "Empezar" if si[0] else "",
		"usa": func() -> bool:
			if not Eco.acabado():
				return false
			Juego.final()
			return true })
	_anda.append(func(dt: float) -> void:
		si[1] -= dt
		if si[1] <= 0.0:
			si[1] = 0.3
			si[0] = Eco.acabado()
		palo.rotation.z = sin(Luz.t * 3.0) * 0.25 + 0.5 if si[0] else 0.5)

static func _fuente(i: int, f: Dictionary) -> void:
	var g := _nodo("fuente%d" % i, 58.0)
	var agua: Array[Node3D] = [Modelos.parte(g, "agua0"), Modelos.parte(g, "agua1")]
	var gotas: Array[Node3D] = []
	for k in 6:
		gotas.append(Modelos.parte(g, "gota%d" % k))
	lista.append({ "x": f.x, "z": f.z, "r": 3.0, "y": 2.3, "lejos": 26.0,
		"cartel": func() -> Array: return ["%d s" % ceili(f.espera), "", ""] if f.espera > 0.0 else [Idioma.tr_("Monedas ×2"), "", "puede"],
		"accion": func() -> String: return "" if f.espera > 0.0 else "Beber",
		"usa": func() -> bool:
			if f.espera > 0.0:
				return false
			f.espera = 240.0
			Eco.fuente = Eco.val("fuente")
			Juego.abre("fuente")
			return true })
	_anda.append(func(dt: float) -> void:
		f.espera = maxf(0.0, f.espera - dt)
		if not g.visible:
			return
		var si: bool = f.espera <= 0.0
		agua[0].visible = si
		agua[1].visible = si
		for j in 6:
			var k := fmod(Luz.t * 0.9 + j / 6.0, 1.0)
			gotas[j].visible = si
			gotas[j].position = Vector3(cos(j * 1.047) * k * 0.8, 1.35 + 1.1 * k - 1.9 * k * k, sin(j * 1.047) * k * 0.8))

static func _cofre(i: int, c: Dictionary) -> void:
	var g := _nodo("cofre%d" % i, 58.0)
	var tapa := Modelos.parte(g, "tapa")
	var oro := Modelos.parte(g, "oro")
	lista.append({ "x": c.x, "z": c.z, "r": 2.4, "y": 1.5, "lejos": 9.0,
		"cartel": func() -> Array: return [],
		"accion": func() -> String: return "" if c.abierto else "Abrir",
		"usa": func() -> bool:
			if c.abierto:
				return false
			c.abierto = true
			var n: float = c.oro * Eco.don("olfato") * Eco.temporada
			Eco.gana(n)
			Juego.cofre(c, n)
			return true })
	_anda.append(func(dt: float) -> void:
		c.t = move_toward(c.t, 1.0 if c.abierto else 0.0, dt / 0.5)
		tapa.rotation.x = -1.9 * smoothstep(0.0, 1.0, c.t)
		oro.visible = not c.abierto or c.t < 0.9)

# --------------------------------------------- balas que hacen los caracoles

static func haz_bala(x: float, z: float, c: Eco.Carga, t := Luz.t) -> void:
	balas.append({ "x": x, "z": z, "carga": c, "t": t, "giro": randf() * TAU })

static func quita_bala(b: Dictionary) -> void:
	for i in balas.size():
		if is_same(balas[i], b):
			balas.remove_at(i)
			return

## Todo cerrado otra vez, para la estación siguiente.
static func replanta() -> void:
	for q in molinos:
		q.abierto = q.precio == 0
	for c in cofres:
		c.abierto = false
	for f in fuentes:
		f.espera = 0.0
	balas.clear()
	Jugador.carga = Eco.Carga.new()
	Jugador.echa = {}

static func anda(dt: float) -> void:
	for f in _anda:
		f.call(dt)

static func dibuja(cam: Vector3) -> void:
	for g in _grupos:
		var p: Vector3 = g[0].position
		g[0].visible = Vector2(p.x - cam.x, p.z - cam.z).length() < g[1]
	var n := mini(TOPE_BALAS, balas.size())
	_pila.visible_instance_count = n
	for i in n:
		var b := balas[i]
		var k := clampf((Luz.t - b.t) / 0.35, 0.0, 1.0)
		var s: float = (0.8 + minf(0.5, b.carga.n / 900.0)) * (0.2 + 0.8 * k + 0.25 * sin(k * PI))
		_pila.set_instance_transform(i, Transform3D(Basis(Vector3.UP, b.giro).scaled(Vector3.ONE * s), Vector3(b.x, Mapa.alto(b.x, b.z), b.z)))

## Lo que se puede usar desde (x, z): lo más cercano que tenga algo que hacer.
static func cercana(x: float, z: float) -> Dictionary:
	var m: Dictionary = {}
	var md := 1e9
	for c in lista:
		if absf(c.x - x) > 7.0 or not c.has("accion"):
			continue
		var d := Vector2(c.x - x, c.z - z).length() - (1.0 if c.has("molino") else 0.0)
		if d < c.r and d < md and c.accion.call() != "":
			md = d
			m = c
	return m
