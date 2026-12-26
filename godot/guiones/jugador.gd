class_name Jugador
## Andar, saltar, usar la herramienta, llevar matas en la mochila y echarlas al molino. Aquí no se dibuja nada (utiles.gd).

const OJO := 1.55
static var x := 0.0
static var z := 37.4
static var y := 0.0 ## altura del salto
static var giro := 0.0
static var cabeceo := -0.32
static var vel := 0.0
static var px := 0.0 ## dónde se apunta en el suelo
static var pz := 36.0
static var util: Dictionary
static var carga: Eco.Carga
static var pasada := 0.0
static var golpeando := false
static var usando := false
static var turno := 0
static var echa: Dictionary = {} ## el molino al que se está vendiendo
static var tiros: Array[Dictionary] = []
static var mira := -1
static var puno := -1 ## de qué campo es la hierba que se acaba de arrancar con la mano
static var _freno := 0.0 ## al cortar, la pasada se clava un instante
static var _v := Vector2.ZERO
static var _vy := 0.0
static var _hecho := false
static var _meta := -1
static var _debe := 0.0
static var _debe_vuelo := 0.0
static var _debe_echa := 0.0
static var _ritmo_echa := 0.0
static var _pedido := 0.0
static var _aviso_lleno := 0.0

static func empieza() -> void:
	carga = Eco.Carga.new()
	x = 0.0
	z = 37.4
	y = 0.0
	giro = 0.0
	cabeceo = -0.32
	echa = {}
	tiros.clear()
	empuna("mano")

static func frente() -> Vector2:
	return Vector2(-sin(giro), -cos(giro))

static func cabe() -> int:
	return roundi(Eco.val("mochila") * Eco.don("bolsillos"))

static func hueco() -> int:
	return maxi(0, cabe() - carga.n)

static func fuerza() -> float:
	var f := Eco.premio("fuerza")
	match util.id:
		"mano": f += Eco.val("fuerza")
		"guadana": f += Eco.val("guaFuerza")
		"petardos": f += 4.0
		"cortacesped": f += 5.0
	return f

static func _cadencia() -> float:
	match util.id:
		"mano": return util.cadencia * Eco.val("rapidez") * (1.0 + Eco.premio("rapidez"))
		"guadana": return util.cadencia * Eco.val("guaRapidez")
		"rastrillo": return util.cadencia * Eco.val("rasRapidez")
		"petardos": return util.cadencia * Eco.val("petRapidez")
	return util.cadencia

static func lejos() -> float:
	return util.lejos * (Eco.val("guaAncho") if util.id == "guadana" else Eco.val("aspLejos") if util.id == "aspiradora" else 1.0)

static func velocidad() -> float:
	return 3.7 * Eco.val("correr") * (1.0 + Eco.premio("correr")) * (1.45 if Entrada.corre else 1.0) * (Eco.val("corVel") if util.has("carro") else 1.0)

static func _radio_corte() -> float:
	return 1.05 * Eco.val("corAncho")

static func empuna(id: String) -> bool:
	if not Eco.tiene.has(id):
		return false
	for h in Datos.d.herramientas:
		if h.id == id:
			util = h
	golpeando = false
	usando = false
	pasada = 0.0
	_meta = -1
	return true

static func cambia(d: int) -> void:
	var l: Array = Datos.d.herramientas.filter(func(h: Dictionary) -> bool: return Eco.tiene.has(h.id))
	empuna(l[posmod(l.find(util) + d, l.size())].id)

static func _lleno() -> void:
	if _aviso_lleno <= 0.0:
		_aviso_lleno = 1.6
		Juego.lleno()

## Mete la mata en la mochila, con su vuelo. Si no cabe, una plantada se queda suelta donde estaba.
static func _gana(i: int, vuela := true) -> bool:
	var plantada := Matas.estado[i] == Matas.PLANTADA
	var ax := Matas.x[i]
	var az := Matas.z[i]
	if plantada and util.id == "mano" and randf() < Eco.val("suerte"):
		var g: float = Eco.por_mata() * Mapa.campos[Matas.campo[i]].vale * Eco.don("trebol")
		Eco.cuenta.oro += 1
		Eco.gana(g)
		Juego.oro(g, ax, az)
	if hueco() < 1:
		if plantada:
			Matas.suelta(i, ax + randf() * 0.5 - 0.25, az + randf() * 0.5 - 0.25)
		_lleno()
		return false
	var c := Matas.coge(i)
	carga.por[c] += 1
	carga.n += 1
	if vuela:
		var f := frente()
		var asp: bool = util.id == "aspiradora"
		Matas.vuela(Vector3(ax, Mapa.alto(ax, az) + 0.2, az), Vector3(x + f.x * 0.35 + f.y * 0.1, Mapa.alto(x, z) + y + (1.15 if asp else 0.85), z + f.y * 0.35), 0.22 if asp else 0.42, 0.1 if asp else 0.55, c, 0.15)
	return true

static func _cuantas(i: int) -> int:
	return int(Eco.val("cosecha")) * (3 if Matas.estado[i] == Matas.SUELTA else 1)

## Dónde se apunta en el suelo y qué se cogería.
static func _apunta() -> void:
	var lej := lejos()
	var f := frente()
	var q := (OJO + y) / tan(-cabeceo) if cabeceo < -0.04 else 99.0
	q = lej * 0.8 if util.id == "guadana" else clampf(q, 0.55, lej)
	px = x + f.x * q
	pz = z + f.y * q
	mira = -1
	var m := Vector4.ZERO
	match util.id:
		"mano":
			if golpeando and _meta < 0:
				px = x + f.x * 1.1
				pz = z + f.y * 1.1
			if golpeando and not _hecho and _meta >= 0:
				px = Matas.x[_meta]
				pz = Matas.z[_meta]
				mira = _meta
			else:
				var r := lej + 0.4
				for i in Matas.mas_cercanas(px, pz, 0.9, -1, 12):
					if Matas.dist2(i, x, z) < r * r:
						mira = i
						break
			if mira >= 0:
				m = Vector4(Matas.x[mira], Matas.z[mira], Matas.radio(_cuantas(mira)) - 0.05, Matas.estado[mira])
		"guadana":
			m = Vector4(x + f.x * lej * 0.62, z + f.y * lej * 0.62, lej * 0.6, 0)
		"rastrillo":
			var a := lerpf(2.5, 1.0, smoothstep(0.2, 0.7, pasada)) if golpeando else 2.2
			px = x + f.x * a
			pz = z + f.y * a
			m = Vector4(x + f.x * 1.9, z + f.y * 1.9, 1.5 * Eco.val("rasAncho"), 1)
		"cortacesped":
			m = Vector4(x + f.x * 1.25, z + f.y * 1.25, _radio_corte(), 0)
	Luz.pon("uMira", m)

const TAJO := Vector2(0.14, 0.58) ## entre qué partes de la pasada corta la guadaña
static var _siega: Array[Vector2] = [] ## matas al alcance: ángulo y cuál
static var _segadas := 0
static var _barre := 0 ## 0 no ha llegado, 1 segando, 2 ya ha pasado

## Por dónde va la hoja en ese punto de la pasada: radianes a la derecha de la mirada, de la derecha a la izquierda.
static func tajo(p: float) -> float:
	return lerpf(1.12, -1.12, smoothstep(TAJO.x, TAJO.y, p))

## La guadaña siega según pasa: cada mata cae cuando la hoja llega a ella.
static func _siega_ya() -> void:
	var f := frente()
	var r := lejos()
	if _barre == 0:
		_barre = 1
		_segadas = 0
		_siega.clear()
		for i in Matas.cerca(x, z, r, Matas.PLANTADA):
			var d := Vector2(Matas.x[i] - x, Matas.z[i] - z)
			if d.dot(f) > d.length() * 0.5:
				_siega.append(Vector2(f.angle_to(d), i))
		_siega.sort()
	var fin := pasada >= TAJO.y
	var a := -9.0 if fin else tajo(pasada)
	var fu := fuerza()
	var k := 0
	var n := 0
	while _siega.size() and _siega[-1].x >= a:
		var i := int(_siega.pop_back().y)
		n += 1
		if Matas.estado[i] == Matas.PLANTADA and Matas.tiron(i, fu):
			var l := 0.35 + randf() * 0.7
			Matas.suelta(i, Matas.x[i] + f.x * l * 0.4 + f.y * l, Matas.z[i] + f.y * l * 0.4 - f.x * l)
			k += 1
	_segadas += k
	if k:
		var p := f.rotated(maxf(a, -1.1)) * r * 0.7
		Juego.cae(k, x + p.x, z + p.y)
	if fin:
		_barre = 2
		if _segadas:
			_freno = 0.03
			Juego.arranca(_segadas, x + f.x * 1.3, z + f.y * 1.3, true)
		elif n:
			Juego.resiste(px, pz)

## El momento en que la pasada hace efecto.
static func _actua() -> void:
	var f := frente()
	match util.id:
		"mano":
			toca(px, pz, 0.35)
			if _meta < 0 or Matas.estado[_meta] == Matas.FUERA:
				Sonido.golpe("mano")
				return
			var est := Matas.estado[_meta]
			var suyo := Matas.campo[_meta]
			var ax := Matas.x[_meta]
			var az := Matas.z[_meta]
			var n := _cuantas(_meta)
			var l := Matas.mas_cercanas(ax, az, Matas.radio(n), est, n)
			var fu := fuerza()
			var k := 0
			for i in l:
				if est == Matas.SUELTA:
					if not _gana(i):
						break
					k += 1
				elif Matas.tiron(i, fu):
					_gana(i)
					k += 1
			if k:
				puno = suyo
				_freno = 0.035
				Juego.arranca(k, ax, az)
			elif l.size():
				Juego.resiste(ax, az)
		"guadana":
			var r := lejos()
			toca(x + f.x * r * 0.6, z + f.y * r * 0.6, r * 0.55)
			Sonido.golpe("guadana")
		"rastrillo":
			toca(px, pz, 0.7)
			var an := 1.15 * Eco.val("rasAncho")
			var l: Array[Vector3] = []
			for i in Matas.cerca(x + f.x * 1.7, z + f.y * 1.7, 1.9 + an, Matas.SUELTA):
				var d := Vector2(Matas.x[i] - x, Matas.z[i] - z)
				var a := d.dot(f)
				var s := d.x * -f.y + d.y * f.x
				if a > -0.4 and a < util.lejos + 0.3 and absf(s) < an:
					l.append(Vector3(a, s, i))
			l.sort()
			var k := 0
			for q in l:
				if hueco() > 0:
					if _gana(int(q.z), k < 60):
						k += 1
				elif q.x > 1.3:
					var a := 0.8 + randf() * 0.5
					Matas.suelta(int(q.z), x + f.x * a - f.y * q.y * 0.4, z + f.y * a + f.x * q.y * 0.4)
			if l.size() and not hueco():
				_lleno()
			Sonido.golpe("rastrillo")
			if k:
				Juego.arranca(k, px, pz)
		"petardos":
			if tiros.size() >= 6:
				return
			var c := cos(cabeceo + 0.12) * 15.0
			tiros.append({ "p": Vector3(x + f.x * 0.7 - f.y * 0.25, Mapa.alto(x, z) + y + OJO - 0.25, z + f.y * 0.7 + f.x * 0.25), "v": Vector3(f.x * c, sin(cabeceo + 0.12) * 15.0, f.y * c), "t": 0.0 })
			Sonido.golpe("petardos")

## Avisa de cada golpe a lo que puede haber entre la hierba.
static func toca(ax: float, az: float, r: float) -> void:
	Sorpresas.toca(ax, az, r)
	Gigantes.toca(ax, az, r)
	Clima.toca(ax, az, r)

## Arranca todo lo que haya a menos de r y lo desperdiga alrededor.
static func explota(ax: float, az: float, r: float, f: float, suave := false) -> int:
	if not suave:
		toca(ax, az, r)
	var k := 0
	for i in Matas.cerca(ax, az, r, Matas.PLANTADA):
		if Matas.tiron(i, f):
			var dx := Matas.x[i] - ax
			var dz := Matas.z[i] - az
			var a := atan2(dz, dx) + (randf() - 0.5) * 0.8
			var e := sqrt(dx * dx + dz * dz) + r * (0.15 + randf() * 0.45)
			Matas.suelta(i, ax + cos(a) * e, az + sin(a) * e)
			k += 1
	if not suave:
		Utiles.estalla(Vector3(ax, Mapa.alto(ax, az), az), r)
		Juego.estalla(ax, az)
	if k:
		Juego.arranca(k, ax, az, true)
	return k

static func _anda_tiros(dt: float) -> void:
	for i in range(tiros.size() - 1, -1, -1):
		var q := tiros[i]
		q.t += dt
		q.v.y -= 13.0 * dt
		q.p += q.v * dt
		if q.p.y <= Mapa.alto(q.p.x, q.p.z) + 0.08 or q.t > 4.0:
			tiros.remove_at(i)
			explota(q.p.x, q.p.z, 2.3 * Eco.val("petRadio"), 4.0 + Eco.premio("fuerza"))

static func _usa(dt: float) -> void:
	usando = Entrada.usa
	if Entrada.clic:
		_pedido = 0.35
	Entrada.clic = false
	_pedido -= dt
	_apunta()
	var f := frente()
	if util.id == "aspiradora":
		if not usando:
			return
		_debe += dt
		if _debe < 0.05:
			return
		var n := mini(int(_debe * 170.0 * Eco.val("aspFuerza")), 1200)
		_debe = 0.0
		var r := lejos()
		var l := PackedInt64Array()
		for i in Matas.cerca(x + f.x * r * 0.5, z + f.y * r * 0.5, r * 0.6, Matas.SUELTA):
			var dx := Matas.x[i] - x
			var dz := Matas.z[i] - z
			var e := sqrt(dx * dx + dz * dz)
			if e < r and (e < 0.9 or dx * f.x + dz * f.y > e * 0.86):
				l.append((int(e * 65536.0) << 21) | i)
		if l.size() and not hueco():
			_lleno()
			return
		l.sort()
		var k := 0
		for v in l:
			if k >= n or not _gana(v & Matas.BM, k < 6):
				break
			k += 1
		if k:
			Juego.arranca(k, px, pz)
		return
	if util.id == "cortacesped":
		_debe += dt
		if not usando or _debe < 0.06:
			return
		_debe = 0.0
		turno = 1 - turno
		var ax := x + f.x * 1.25
		var az := z + f.y * 1.25
		var r := _radio_corte()
		var k := 0
		var lleva := hueco()
		if turno: # se siega una vez de cada dos
			toca(ax, az, r)
			var fu := fuerza()
			for l in [Matas.cerca(ax, az, r, Matas.PLANTADA), Matas.cerca(x, z, 0.55, Matas.PLANTADA)]:
				for i in l:
					if Matas.tiron(i, fu):
						_gana(i, k < 5)
						k += 1
		if hueco() > 0:
			for l in [Matas.cerca(ax, az, r, Matas.SUELTA), Matas.cerca(x, z, 0.55, Matas.SUELTA)]:
				for i in l:
					if Matas.estado[i] == Matas.SUELTA and hueco() > 0 and _gana(i, k < 5):
						k += 1
		if k:
			Juego.arranca(k, ax, az, lleva < 1)
		return
	if not golpeando and ((usando and (util.id != "mano" or Eco.val("mantener") > 0.0)) or _pedido > 0.0):
		golpeando = true
		pasada = 0.0
		_hecho = false
		_barre = 0
		puno = -1
		turno = 1 - turno
		_meta = mira
		_pedido = 0.0
	var t := Vector4.ZERO
	if golpeando:
		var q := minf(_freno, dt * 0.8)
		_freno -= q
		pasada += (dt - q) * _cadencia()
		if util.id == "guadana" and _barre < 2 and pasada >= TAJO.x:
			_siega_ya()
		if not _hecho and pasada >= util.momento:
			_hecho = true
			_actua()
		elif util.id == "mano" and _meta >= 0 and not _hecho and Matas.estado[_meta] == Matas.PLANTADA:
			t = Vector4(Matas.x[_meta], Matas.z[_meta], smoothstep(0.24, util.momento, pasada), Matas.radio(_cuantas(_meta)))
		if pasada >= 1.0:
			golpeando = false
	Luz.pon("uTira", t)

## Echa la mochila al molino, en un chorro de un segundo más o menos.
static func _echa(dt: float) -> void:
	if echa.is_empty():
		return
	if not carga.n or Vector2(echa.x - x, echa.z - z).length() > 6.2:
		echa = {}
		_ritmo_echa = 0.0
		return
	if _ritmo_echa == 0.0:
		_ritmo_echa = carga.n / 1.1
	_debe_echa += dt * maxf(60.0, _ritmo_echa)
	var n := mini(carga.n, int(_debe_echa))
	if n < 1:
		return
	_debe_echa -= n
	_debe_vuelo += minf(n, 3.0)
	var f := frente()
	var c := carga.primero()
	while _debe_vuelo >= 1.0:
		_debe_vuelo -= 1.0
		Matas.vuela(Vector3(x + f.x * 0.5 + randf() * 0.5 - 0.25, Mapa.alto(x, z) + y + 1.1, z + f.y * 0.5 + randf() * 0.5 - 0.25), Vector3(echa.bx + randf() * 0.4 - 0.2, echa.by, echa.bz + randf() * 0.4 - 0.2), 0.45, 1.5, c, 0.6)
	var g := Eco.vende(carga, n)
	echa.pulso = 1.0
	Juego.vende(g)
	if not carga.n:
		echa = {}
		_ritmo_echa = 0.0

## Bala de un caracol al alcance: se puede echar a la mochila.
static func bala() -> Dictionary:
	var m: Dictionary = {}
	var md := 1.9
	if hueco() > 0:
		for b in Cosas.balas:
			var d := Vector2(b.x - x, b.z - z).length()
			if d < md:
				md = d
				m = b
	return m

static func coge_bala(b: Dictionary) -> void:
	var h := hueco()
	for c in carga.por.size():
		var k := mini(h, b.carga.por[c])
		b.carga.por[c] -= k
		b.carga.n -= k
		carga.por[c] += k
		carga.n += k
		h -= k
	if b.carga.n <= 0:
		Cosas.quita_bala(b)

static func anda(dt: float) -> void:
	giro = wrapf(giro + Entrada.gira.x, -PI, PI)
	cabeceo = clampf(cabeceo + Entrada.gira.y, -1.4, 1.2)
	_aviso_lleno -= dt
	var f := frente()
	var m := Entrada.mueve.limit_length(1.0) * velocidad()
	_v = _v.lerp(Vector2(f.x * m.y - f.y * m.x, f.y * m.y + f.x * m.x), 1.0 - exp(-(4.0 if y > 0.0 else 12.0) * dt))
	var a := Vector2(x, z)
	var b := Mapa.mueve(a, a + _v * dt)
	x = b.x
	z = b.y
	vel = minf(_v.length(), a.distance_to(b) / dt + 0.1)
	if y <= 0.0 and Input.is_action_just_pressed("saltar"):
		_vy = 4.7 * sqrt(Eco.val("salto"))
		y = 0.001
	if y > 0.0:
		_vy -= 13.5 * dt
		y = maxf(0.0, y + _vy * dt)
	_usa(dt)
	_anda_tiros(dt)
	_echa(dt)
	Luz.pon("uJug", Vector4(x, z, maxf(0.0, 1.0 - y * 2.0), 0))

## De qué campo es la hierba de ese sitio: para el color de las briznas que saltan.
static func campo_de(ax: float, az: float) -> int:
	return Mapa.campo_en(ax, az, 3.0).get("i", 0)
