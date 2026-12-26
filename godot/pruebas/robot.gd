extends Node
## Robot que juega solo, sin dibujar, para comprobar las reglas y medir cuánto dura una estación.
##   godot --headless --path . res://pruebas/robot.tscn -- [minutos de juego] [estación de salida, 0 a 9] [carpeta aparte]
## No descansa ni apunta mal, así que sus tiempos son un mínimo. Compra, arregla y abre con las mismas palancas que el jugador
## (las de Cosas.lista). Al final comprueba que no falte ni sobre una mata, y que la partida se guarda y se recupera igual.

const DT := 1.0 / 20.0
const DE := ["jardin", "patio", "patio", "patio", "claro", "huerto", "claro", "cantera"] ## de dónde sale cada puerta
var t := 0.0
var _sig := 0.0
var _plan := false ## a vender
var _recoge := false
var _atasco := 0.0
var _antes := Vector2.ZERO
var _cruza := {} ## la puerta que se está cruzando
var _vacios := {}
var _malo := 0
var _quieto := 0.0
var _quedaban := 0
var j: Juego

func di(s: String) -> void:
	print("%6.1f  %s  [%s, %.1f/mata, mochila %d]" % [t / 60.0, s, Datos.monedas(Eco.monedas), Eco.por_mata(), Jugador.cabe()])

func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	Plataforma.monta()
	Plataforma._raiz = "user://%s/" % (a[2] if a.size() > 2 else "robot")
	DirAccess.make_dir_recursive_absolute(Plataforma._raiz)
	for f in DirAccess.get_files_at(Plataforma._raiz):
		DirAccess.remove_absolute(Plataforma._raiz + f)
	j = load("res://juego.tscn").instantiate()
	add_child(j)
	j.set_process(false)
	seed(3)
	Juego.juega()
	var salida := int(a[1]) if a.size() > 1 else 0
	if salida:
		_adelanta(salida)
	var tope := (float(a[0]) if a.size() else 60.0) * 60.0
	var cero := Time.get_ticks_msec()
	var caros := PackedFloat32Array()
	while t < tope and not Eco.acabado():
		var us := Time.get_ticks_usec()
		_paso()
		if OS.has_environment("LENTO") and Time.get_ticks_usec() - us > 30000:
			print("  lento %.0f ms en %.2f min, %s campo %s" % [(Time.get_ticks_usec() - us) / 1000.0, t / 60.0, Jugador.util.id, _aqui()])
		caros.append((Time.get_ticks_usec() - us) / 1000.0)
	caros.sort()
	di("FIN de %s: %d semillas" % [Juego.estacion(Eco.vuelta()), Eco.semillas_siguiente()] if Eco.acabado() else "se acabó el tiempo en x%.0f z%.0f con %s" % [Jugador.x, Jugador.z, Jugador.util.id])
	print("figuritas ", Eco.cuenta.figuras.size(), "  topos ", Eco.cuenta.topos, "  dientes ", Eco.cuenta.dientes, "  logros ", Logros.ya.size(), "  gigantes ", Eco.cuenta.gigantes.size())
	print("ms por paso: media %.2f, 1 %% peor %.2f, peor %.1f" % [(Time.get_ticks_msec() - cero) / float(caros.size()), caros[int(caros.size() * 0.99)], caros[-1]])
	_cuadra("al acabar")
	_guarda()
	if Eco.acabado():
		Juego.final()
		Juego.temporada()
		_cuadra("estación nueva")
		if Matas.estado.count(Matas.PLANTADA) != Matas.n or Eco.monedas > 0.0 and Eco.vuelta() == 0:
			_mal("la estación nueva no empieza limpia")
	print("ROBOT BIEN" if _malo == 0 else "ROBOT CON %d FALLOS" % _malo)
	get_tree().quit(1 if _malo else 0)

func _mal(s: String) -> void:
	_malo += 1
	print("FALLO: ", s)

func _cuadra(cuando: String) -> void:
	for q in Mapa.campos:
		var c: int = q.plantadas + q.sueltas + q.llevan + q.vendidas
		if c != q.total:
			_mal("%s, %s: %d matas de %d" % [cuando, q.nombre, c, q.total])

func _foto() -> Array:
	return [Eco.monedas, Eco.ganadas, Eco.semillas, Eco.temporada, Eco.nivel.duplicate(), Eco.tiene.keys(), Eco.cuenta.figuras.size(), Matas.cortadas, hash(Matas.estado),
		Mapa.campos.map(func(q: Dictionary) -> Array: return [q.plantadas, q.sueltas, q.vendidas, q.llave, q.hecho]), Mapa.puertas.map(func(p: Dictionary) -> bool: return p.abierta),
		Cosas.molinos.map(func(m: Dictionary) -> bool: return m.abierto), Bichos.lista.map(func(r: Dictionary) -> bool: return r.bien), Cosas.balas.size(), Jugador.carga.n]

func _guarda() -> void:
	var a := _foto()
	if not Guardado.guarda():
		_mal("no se pudo guardar")
	var f := Plataforma.lee(Guardado.CLAVE)
	Guardado.borra()
	if Eco.monedas != 0.0 or Matas.estado.count(Matas.PLANTADA) != Matas.n:
		_mal("borrar la partida no la deja a cero")
	_cuadra("al borrar")
	Plataforma.escribe(Guardado.CLAVE, f)
	if not Guardado.carga():
		_mal("no se pudo leer la partida")
	var b := _foto()
	for i in a.size():
		if str(a[i]) != str(b[i]):
			_mal("al recuperar la partida cambia el dato %d: %s / %s" % [i, str(a[i]).left(200), str(b[i]).left(200)])
	_cuadra("al recuperar")

## Como si ya se hubieran cerrado n estaciones.
func _adelanta(n: int) -> void:
	for q in Mapa.campos:
		q.premiado = true
	for h in Datos.d.herramientas:
		Eco.tiene[h.id] = true
	Mapa.puertas[0].abierta = true
	Eco.temporada = 1 << n
	for s in n:
		Eco.semillas += 24 + 6 * s
	Eco.pide()
	_siembra()
	Jugador.x = 9.0
	Jugador.z = -3.0

func _siembra() -> void:
	for k in 40:
		for m in Datos.d.raices:
			if Eco.precio_raiz(m.id) <= Eco.semillas:
				Eco.planta(m.id)

## Usa lo que haya en ese sitio, igual que la tecla de usar.
func _tira(x: float, z: float) -> bool:
	for c in Cosas.lista:
		if c.has("usa") and absf(c.x - x) < 0.01 and absf(c.z - z) < 0.01 and c.accion.call() != "":
			return c.usa.call()
	return false

func _abierta(r: String) -> bool:
	return r == "jardin" or Mapa.puertas.any(func(p: Dictionary) -> bool: return p.abierta and p.a == r)

func _compras() -> void:
	var u: Dictionary = {}
	if Mapa.puertas[0].abierta:
		for h in Datos.d.herramientas:
			if not Eco.tiene.has(h.id):
				u = h
				break
	if u.size() and Eco.monedas >= u.precio:
		var g := Modelos.nodo("puesto_" + u.id)
		if not g or not _tira(g.position.x, g.position.z):
			_mal("no se puede comprar " + u.id)
			Eco.tiene[u.id] = true
		di("compra " + u.nombre)
		return
	for m in Cosas.molinos:
		if not m.abierto and _abierta(m.region) and Eco.monedas >= Eco.coste(m.precio):
			if not _tira(m.x, m.z):
				_mal("no se arregla el molino de " + m.region)
			di("molino de " + m.region)
	var r: Dictionary = {}
	for q in Bichos.lista:
		if not q.bien and _abierta(q.region.id):
			r = q
			break
	if r.size() and Eco.monedas >= Eco.coste(r.precio) * 1.1:
		r.cosa.usa.call()
		if not r.bien:
			_mal("no se arregla el bicho %d" % r.i)
			r.bien = true
		di("%s de %s" % [r.tipo, r.region.id])
	var meta := minf(u.precio if u.size() else 1e9, Eco.coste(r.precio) if r.size() else 1e9)
	for k in 6:
		var m := ""
		var mp := 1e18
		for q in Datos.d.mejoras:
			if Eco.visible(q) and not q.id in ["salto", "fuente"] and Eco.precio(q.id) < mp:
				mp = Eco.precio(q.id)
				m = q.id
		if m and (mp <= Eco.monedas * (0.5 if meta < 1e9 else 1.0) or (mp < meta * 0.06 and mp <= Eco.monedas)):
			Eco.compra(m)
		else:
			break
	for q in Mapa.campos:
		if q.llave == 1 and not _tira(q.px, q.pz):
			_mal("no se coge la llave de " + q.nombre)
	for p in Mapa.puertas:
		if not p.abierta and Mapa.campos[p.llave].llave == 2:
			if not _tira(p.x, p.z):
				_mal("no se abre " + p.nombre)
			di("abre " + p.nombre)
	for g in Gigantes.lista:
		if Gigantes.falta(g) and g.fuera <= 0.0 and _abierta(g.region) and Jugador.fuerza() * 40.0 >= Gigantes.vida(g):
			t += Gigantes.vida(g) / Jugador.fuerza() / 2.0 + 8.0
			for k in 400:
				if not Gigantes.falta(g):
					break
				g.golpe = 0.0
				Gigantes.toca(g.x, g.z, 1.0)
			di("gigante de " + g.region)
	_siembra()

## Puertas que hay que pasar de una región a otra; null si no se puede llegar.
func _ruta(a: String, b: String) -> Variant:
	var cola := [[a, []]]
	var v := { a: true }
	while cola.size():
		var q: Array = cola.pop_front()
		if q[0] == b:
			return q[1]
		for p in Mapa.puertas:
			var o: String = p.a if DE[p.i] == q[0] else DE[p.i] if p.a == q[0] else ""
			if p.abierta and o and not v.has(o):
				v[o] = true
				cola.append([o, q[1] + [p]])
	return null

func _aqui() -> String:
	return Mapa.region_en(Jugador.x, Jugador.z).get("id", "patio")

func _ir(x: float, z: float, cerca: float) -> bool:
	var d := Vector2(x - Jugador.x, z - Jugador.z)
	if d.length() < cerca:
		Entrada.mueve = Vector2.ZERO
		return true
	Jugador.giro = atan2(-d.x, -d.y)
	Entrada.mueve = Vector2(0, 1)
	Entrada.corre = true
	return false

func _viaja(x: float, z: float, cerca: float) -> bool:
	var a := _aqui()
	var b: String = Mapa.region_en(x, z).get("id", a)
	if a == b:
		_cruza = {}
		return _ir(x, z, cerca)
	var p: Variant = _ruta(a, b)
	if p == null:
		return false
	var g: Dictionary = p[0]
	var s := Vector2(0, 1.6 if Jugador.z < g.z else -1.6) if g.dir == "x" else Vector2(1.6 if Jugador.x < g.x else -1.6, 0)
	if is_same(_cruza, g) or _ir(g.x - s.x, g.z - s.y, 0.5):
		_cruza = {} if _ir(g.x + s.x, g.z + s.y, 0.5) else g
	return false

func _busca(f: Dictionary, est: int) -> int:
	for e: int in ([0, 1] if est < 0 else [est]):
		var l := Matas.mas_cercanas(Jugador.x, Jugador.z, 6.0, e, 1)
		if l.size() and Matas.campo[l[0]] == f.i:
			return l[0]
	var e := (0 if f.plantadas else 1) if est < 0 else est
	var i := Matas.estado.find(e, f.primera + f.busca[e])
	if i < 0 or i >= f.primera + f.total:
		i = Matas.estado.find(e, f.primera)
	if i < 0 or i >= f.primera + f.total:
		return -1
	f.busca[e] = i - f.primera
	return i

func _paso() -> void:
	t += DT
	Luz.t = t
	Entrada.usa = false
	Entrada.mueve = Vector2.ZERO
	Entrada.gira = Vector2.ZERO
	Entrada.corre = false
	Jugador.cabeceo = -0.9
	if t > _sig:
		_sig = t + 2.0
		_compras()
		for q in Mapa.campos:
			if q.hecho and not _vacios.has(q.i):
				_vacios[q.i] = true
				di("VACÍO " + q.nombre)
	var aq := _aqui()
	var f: Dictionary = {}
	for q in Mapa.campos:
		if not q.hecho and q.plantadas + q.sueltas > 0 and (f.is_empty() or q.dura < f.dura) and _ruta(aq, q.region) != null:
			f = q
	if _plan or Jugador.hueco() < 1 or (f.is_empty() and Jugador.carga.n):
		_plan = true
		var e: Dictionary = {}
		var ed := 1e9
		for m in Cosas.molinos:
			var d := Vector2(m.x - Jugador.x, m.z - Jugador.z).length()
			if m.abierto and d < ed and _ruta(aq, m.region) != null:
				ed = d
				e = m
		if e.size() and _viaja(e.x, e.z, 4.5) and Jugador.echa.is_empty() and Jugador.carga.n:
			_tira(e.x, e.z)
		if not Jugador.carga.n:
			_plan = false
	elif f.size():
		_siega(f)
	elif Cosas.balas.size():
		var b := Cosas.balas[0]
		if _viaja(b.x, b.z, 1.2) and not Jugador.bala().is_empty():
			Jugador.coge_bala(Jugador.bala())
	var aqui := Vector2(Jugador.x, Jugador.z)
	if aqui.distance_to(_antes) < 0.02 and Entrada.mueve.y > 0.0:
		_atasco += DT
		if _atasco > 0.6: # el robot no rodea: salta el estorbo
			_atasco = 0.0
			for k in range(1, 30):
				var p := aqui + Jugador.frente() * k * 0.7
				if Mapa.libre(p.x, p.y) and Mapa.mueve(p, p).distance_to(p) < 0.01:
					Jugador.x = p.x
					Jugador.z = p.y
					break
	else:
		_atasco = maxf(0.0, _atasco - DT * 0.3)
	_antes = Vector2(Jugador.x, Jugador.z)
	Jugador.anda(DT)
	Bichos.anda(DT)
	Eco.anda(DT)
	Cosas.anda(DT)
	Sorpresas.anda(DT)
	Hallazgos.anda(DT)
	Gigantes.anda(DT)
	Clima.anda(DT)
	Logros.anda(DT)
	j.hud.anda(DT)

## Lleva casi un minuto sin acercarse: aparece junto a lo que busca.
func _rescata(x: float, z: float) -> void:
	for r: float in [0.8, 1.6, 3.0, 5.0]:
		for k in 12:
			var p := Vector2(x, z) + Vector2.from_angle(k * TAU / 12.0) * r
			if Mapa.libre(p.x, p.y) and Mapa.mueve(p, p).distance_to(p) < 0.01:
				Jugador.x = p.x
				Jugador.z = p.y
				return

func _siega(f: Dictionary) -> void:
	var tie := Eco.tiene
	var id := "mano"
	var lleno: bool = f.sueltas > minf(1100.0, Jugador.cabe() * 1.3) or not f.plantadas
	var manos: float = Eco.val("cosecha") * Eco.val("rapidez") * 2.0 / ceilf(f.dura / (Eco.val("fuerza") + Eco.premio("fuerza")))
	if tie.has("cortacesped"):
		id = "cortacesped"
	elif f.sueltas and (_recoge or lleno):
		_recoge = f.sueltas > 8
		id = "aspiradora" if tie.has("aspiradora") else "rastrillo" if tie.has("rastrillo") else "mano"
	else:
		id = "petardos" if tie.has("petardos") else "guadana" if tie.has("guadana") and manos < 14.0 else "mano"
	if Jugador.util.id != id:
		Jugador.empuna(id)
	var i := _busca(f, -1 if id in ["cortacesped", "mano"] else 1 if id in ["aspiradora", "rastrillo"] else 0)
	if i < 0:
		return
	var d := sqrt(Matas.dist2(i, Jugador.x, Jugador.z))
	_quieto = _quieto + DT if f.plantadas + f.sueltas == _quedaban else 0.0
	_quedaban = f.plantadas + f.sueltas
	if _quieto > 50.0:
		_quieto = 0.0
		_rescata(Matas.x[i], Matas.z[i])
	Jugador.giro = atan2(-(Matas.x[i] - Jugador.x), -(Matas.z[i] - Jugador.z))
	if _viaja(Matas.x[i], Matas.z[i], { "mano": 1.6, "guadana": 1.3, "rastrillo": 1.7, "aspiradora": 2.2, "petardos": 4.6, "cortacesped": 0.6 }[id]) or id == "cortacesped":
		Jugador.cabeceo = -atan2(1.55, maxf(0.6, d))
		if id == "petardos":
			Jugador.cabeceo = -atan2(1.3, maxf(0.8, d)) + d * 0.029 - 0.12
		Entrada.usa = true
	if not Eco.nivel.mantener and id == "mano" and Entrada.usa and not Jugador.golpeando:
		Entrada.clic = true
