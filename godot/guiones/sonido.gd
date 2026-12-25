class_name Sonido
## Qué suena, cuándo, desde dónde y a qué volumen. Los sonidos y las canciones son los del juego web, pasados a archivo por
## herramientas/sonido.js. Tres volúmenes: efectos, música y ambiente, de 0 a 1.
## Buses: Efectos (con cinco hermanos que lo echan a un lado), Eco, Natura y Musica.

const LADOS: Array[float] = [-0.7, -0.35, 0.0, 0.35, 0.7]
const TOPE_VOCES := 44
## De cada zona: fuerza de cada fondo, qué animales se oyen y cada cuántos segundos.
const ZONAS := {
	"cueva": { "cueva": 0.5, "cascada": 0.05, "aves": ["gota"], "cada": [0.7, 3.2] },
	"patio": { "viento": 0.3, "hojas": 0.16, "aves": ["gorrion", "gorrion", "paloma", "veleta"], "cada": [2.5, 8.0] },
	"jardin": { "viento": 0.16, "hojas": 0.28, "aves": ["gorrion", "carbonero", "abeja", "mirlo"], "cada": [2.0, 6.0] },
	"huerto": { "viento": 0.2, "hojas": 0.36, "aves": ["carbonero", "mirlo", "abeja", "paloma", "gorrion"], "cada": [2.0, 6.0] },
	"claro": { "viento": 0.2, "hojas": 0.5, "grillos": 0.1, "aves": ["cuco", "mirlo", "carpintero", "carbonero", "mirlo"], "cada": [2.5, 7.0] },
	"cantera": { "viento": 0.55, "chicharras": 0.2, "cascada": 0.14, "aves": ["aguila", "gorrion", "aguila"], "cada": [7.0, 18.0] },
	"pradera": { "viento": 0.6, "hojas": 0.12, "grillos": 0.16, "cascada": 0.1, "aves": ["alondra", "alondra", "aguila", "abeja", "gorrion"], "cada": [3.0, 9.0] },
	"laberinto": { "viento": 0.34, "hojas": 0.42, "aves": ["mirlo", "cuco", "paloma"], "cada": [6.0, 15.0] },
}
const CALMA: Array[Dictionary] = [{}, { "chicharras": 0.14, "viento": 0.7 }, { "viento": 1.4, "hojas": 1.6, "aves": 2.0 }, { "viento": 1.6, "hojas": 0.25, "grillos": 0.0, "chicharras": 0.0, "aves": 3.5 }]
const VOZ := { "abeja": 0.3, "aguila": 0.26, "alondra": 0.2, "veleta": 0.2, "carpintero": 0.4, "paloma": 0.32, "cuco": 0.3 }

static var volumen := 0.7
static var musica := 0.5
static var ambiente := 0.6
static var _padre: Node
static var _banco: Dictionary
static var _canciones: Dictionary
static var _trozos: Dictionary = {}
static var _voces: Array[AudioStreamPlayer] = []
static var _fines: Array[float] = [] ## cuándo se empieza a callar cada voz, o 0
static var _cola: Array[Array] = [] ## [cuándo, id, opciones]
static var _bucles: Dictionary = {}
static var _ultimo: Dictionary = {}
static var _t := 0.0
static var _tono: Dictionary
static var _paso := 0
static var _calla := 9.0
static var _hierba := 0.0
static var _vende := 0.0
static var _venta := 0
static var _vendia := false
static var _compras := 0
static var _andado := 0.0
static var _aire := 0.0
static var _pie := false
static var _trino := 3.0
static var _charla := 6.0
static var _mira := 0.0
static var _zona := "patio"
static var _util := ""
static var _suena := {} ## la canción: { id, p, sube }
static var _viejas: Array[AudioStreamPlayer] = []
static var _espera := 1.2
static var _otra := 0.0
static var _agacha := 1.0
static var _agacha_fin := 0.0
static var _tapa: AudioEffectLowPassFilter

static func monta(padre: Node) -> void:
	_padre = padre
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://sonido/banco.json"))
	_banco = d.banco
	_canciones = d.canciones
	_tono = _canciones.menu
	for i in LADOS.size():
		_bus("Efectos%d" % i, "Efectos", AudioEffectPanner.new()).pan = LADOS[i]
	_bus("Eco", "Efectos", AudioEffectReverb.new())
	var r := AudioServer.get_bus_effect(AudioServer.get_bus_index("Eco"), 0) as AudioEffectReverb
	r.room_size = 0.72
	r.damping = 0.45
	r.dry = 0.0
	r.wet = 0.55
	_tapa = _bus("Musica", "Master", AudioEffectLowPassFilter.new())
	_tapa.cutoff_hz = 18000.0
	_bus("Natura", "Master")
	_bus("Efectos", "Master")
	var l := AudioEffectHardLimiter.new()
	l.ceiling_db = -1.0
	AudioServer.add_bus_effect(0, l)
	for i in TOPE_VOCES:
		var p := AudioStreamPlayer.new()
		padre.add_child(p)
		_voces.append(p)
		_fines.append(0.0)
	pon()

static func _bus(nombre: String, a: String, efecto: AudioEffect = null) -> AudioEffect:
	AudioServer.add_bus(1)
	AudioServer.set_bus_name(1, nombre)
	AudioServer.set_bus_send(1, a)
	if efecto:
		AudioServer.add_bus_effect(1, efecto)
	return efecto

static func _nivel(bus: String, v: float) -> void:
	AudioServer.set_bus_volume_linear(AudioServer.get_bus_index(bus), v)

## Aplica los tres volúmenes.
static func pon() -> void:
	_nivel("Efectos", 0.85 * pow(volumen / 0.7, 1.6))
	_nivel("Natura", 0.6 * pow(ambiente / 0.6, 1.6))
	_nivel("Musica", 0.62 * pow(musica / 0.5, 1.6) * _agacha)

static func _trozo(id: String, v: int, vuelta := false) -> AudioStream:
	var k := "%s-%d" % [id, v]
	if not _trozos.has(k):
		var s: AudioStreamOggVorbis = load("res://sonido/%s.ogg" % k)
		if vuelta:
			s.loop = true
		_trozos[k] = s
	return _trozos[k]

static func _cualquiera(id: String) -> int:
	var l: Array = _banco[id]
	if l.size() < 2:
		return int(l[0])
	var v := int(l.pick_random())
	while v == _ultimo.get(id, -1):
		v = int(l.pick_random())
	_ultimo[id] = v
	return v

static func _vario(a := 0.06) -> float:
	return 1.0 + (randf() - 0.5) * 2.0 * a

static func _libre() -> int:
	for i in _voces.size():
		if not _voces[i].playing:
			return i
	return -1

## Suena una vez. v: fuerza; tono: velocidad (2 = una octava más); p: izquierda o derecha; en: dentro de cuántos segundos;
## eco: 0 a 1; cual: qué variante; bus: por qué volumen; fin: segundos hasta que calla.
static func toca(id: String, o := {}) -> void:
	var v: float = o.get("v", 1.0)
	if v < 0.004 or not _padre:
		return
	if o.get("en", 0.0) > 0.0:
		var q := o.duplicate()
		q.en = 0.0
		_cola.append([_t + o.en, id, q])
		return
	var i := _libre()
	if i < 0:
		return
	var p := _voces[i]
	p.stream = _trozo(id, o.get("cual", -1) if o.get("cual", -1) >= 0 else _cualquiera(id))
	p.pitch_scale = clampf(o.get("tono", 1.0), 0.05, 8.0)
	p.volume_linear = v
	p.bus = o.get("bus", _lado(o.get("p", 0.0)))
	p.play()
	_fines[i] = _t + o.fin if o.has("fin") else 0.0
	var e: float = o.get("eco", 0.0) * v
	if e > 0.02:
		var j := _libre()
		if j >= 0:
			var q := _voces[j]
			q.stream = p.stream
			q.pitch_scale = p.pitch_scale
			q.volume_linear = e
			q.bus = "Eco"
			q.play()
			_fines[j] = _fines[i]

static func _lado(p: float) -> String:
	return "Efectos%d" % clampi(roundi(p / 0.35) + 2, 0, 4)

## Un sonido como mucho cada `s` segundos.
static func _cada(id: String, s: float) -> bool:
	if _t - _ultimo.get("·" + id, -99.0) < s:
		return false
	_ultimo["·" + id] = _t
	return true

## Cómo llega algo que suena en (x, z): x la fuerza, y el lado.
static func _sitio(x: float, z: float, alcance := 8.0) -> Vector2:
	var dx := x - Jugador.x
	var dz := z - Jugador.z
	var d := sqrt(dx * dx + dz * dz)
	var c := dx * cos(Jugador.giro) - dz * sin(Jugador.giro)
	return Vector2(1.0 / (1.0 + pow(d / alcance, 2.0)), 0.0 if d < 0.6 else 0.75 * c / d * minf(1.0, d / 3.0))

## Nota de instrumento, con número MIDI: se toca la grabación más cercana, más deprisa o más despacio.
static func _nota(ins: String, n: float, o := {}) -> void:
	var m := 0
	var md := 999.0
	for k in _banco[ins]:
		if absf(k - n) < md:
			md = absf(k - n)
			m = int(k)
	var d: float = o.get("d", 1.0)
	toca(ins, { "cual": m, "tono": pow(2.0, (n - m) / 12.0), "v": o.get("v", 0.4), "en": o.get("en", 0.0), "eco": o.get("eco", 0.0), "p": o.get("p", 0.0), "fin": d if ins == "acordeon" else d * 1.25 + 0.5 })

## La nota i de la escala de la canción que suena: todo lo que tintinea va afinado con ella.
static func _alegre(i: int) -> float:
	var e: Array = _tono.notas
	return _tono.base + 12.0 * floorf(float(i) / e.size()) + e[posmod(i, e.size())]

# ------------------------------------------------------- lo que avisa el juego

## Sale hierba. n: cuántas matas de una vez. El «pop» sube por la escala mientras no se pare.
static func mata(n := 4) -> void:
	var seguido: bool = Jugador.util.id in ["cortacesped", "aspiradora"]
	var mucho := minf(1.0, log(1.0 + n) / log(2.0) / 9.0)
	_calla = 0.0
	_hierba = minf(1.0, _hierba + 0.25 + mucho * 0.5)
	if seguido and not _cada("mata", 0.09):
		return
	var i := _paso if _paso < 11 else 8 + [0, 1, 2, 1][(_paso - 11) % 4] as int
	_paso += 1
	toca("mata", { "v": 0.22 if seguido else 0.62 + 0.3 * mucho, "tono": _vario(0.09) * (1.06 - 0.22 * mucho), "p": (randf() - 0.5) * 0.3 })
	if n > 12 and not seguido:
		toca("mata", { "v": 0.4, "tono": 0.8 * _vario(), "p": (randf() - 0.5) * 0.6, "en": 0.03 })
	toca("pop", { "v": 0.1 if seguido else 0.3, "tono": pow(2.0, (_alegre(i) - 72.0) / 12.0), "eco": 0.12 })
	if n >= 40 and not seguido:
		for j in [2, 4]:
			toca("pop", { "v": 0.18, "tono": pow(2.0, (_alegre(i + j) - 72.0) / 12.0), "en": j * 0.022, "eco": 0.15 })

static func golpe(id: String) -> void:
	match id:
		"guadana": toca("guadana", { "v": 0.72, "tono": _vario(), "p": 0.15 })
		"rastrillo": toca("rastrillo", { "v": 0.6, "tono": _vario() })
		"petardos": toca("lanza", { "v": 0.75, "tono": _vario(), "eco": 0.15 })
		"mano": toca("papel", { "v": 0.14, "tono": _vario(0.15), "cual": 0 })

static func suelto(id: String, v: float, tono := 0.06) -> void:
	toca(id, { "v": v, "tono": _vario(tono) })

static func bum(x: float, z: float) -> void:
	var k := _sitio(x, z, 22.0)
	toca("bum", { "v": 0.95 * k.x, "tono": _vario(0.08), "p": k.y, "eco": 0.4 })
	agacha(0.55, 0.5)

## Una venta del jugador.
static func moneda() -> void:
	_vende = 0.25
	if not _cada("moneda", 0.062):
		return
	var i := mini(14, _venta)
	_venta += 1
	toca("moneda", { "v": 0.34, "tono": pow(2.0, (_alegre(i) - _tono.base) / 12.0) * 0.72 * _vario(0.012), "p": (randf() - 0.5) * 0.5 })
	if i % 3 == 0:
		toca("tolva", { "v": 0.3, "tono": _vario(0.15) })

## La de un bicho, a lo lejos.
static func moneda_lejos(x: float, z: float) -> void:
	if _cada("lejos", 0.12):
		var k := _sitio(x, z, 7.0)
		toca("moneda", { "v": 0.4 * k.x, "tono": _vario(), "p": k.y, "eco": 0.1 })
		toca("moneda", { "v": 0.3 * k.x, "tono": 1.2 * _vario(), "p": k.y, "en": 0.07 })

static func compra() -> void:
	_compras = 0 if _cada("racha", 4.0) else _compras + 1
	_ultimo["·racha"] = _t
	toca("tic", { "v": 0.4 })
	toca("moneda", { "v": 0.22 })
	for n in 3:
		_nota("kalimba", _alegre(mini(8, _compras) + n * 2) + 12.0, { "en": n * 0.065, "v": 0.42, "d": 1.2, "eco": 0.25 })

## Fanfarria con la tónica de la canción que suena. larga: la de vaciar un campo.
static func _fanfarria(larga: bool, en := 0.0) -> void:
	var b: float = _tono.base + (3.0 if _tono.menor else 0.0)
	var q: Array = [0, 4, 7, 12, 7, 12, 16, 19, 24] if larga else [0, 4, 7, 12]
	var r := 0.095 if larga else 0.075
	for i in q.size():
		var t := en + i * r
		_nota("guitarra", b + q[i], { "en": t, "d": 1.2, "v": 0.36, "eco": 0.25, "p": -0.2 })
		_nota("marimba", b + 12.0 + q[i], { "en": t, "d": 1.0, "v": 0.3, "eco": 0.2, "p": 0.2 })
		if i % 2 == 0 or not larga:
			_nota("campanas", b + 24.0 + q[i], { "en": t, "d": 2.0, "v": 0.16, "eco": 0.4 })
	var f := en + (q.size() - 1) * r
	for n in [0, 7, 12, 16, 19]:
		_nota("acordeon", b + n, { "en": f, "d": 1.5 if larga else 0.5, "v": 0.12 if larga else 0.07, "eco": 0.3 })
	_nota("contrabajo", b - 24.0, { "en": f, "d": 1.6, "v": 0.6 })
	if larga:
		toca("bombo", { "v": 0.8, "en": f, "eco": 0.3 })
		toca("brillo", { "v": 0.32, "en": f, "eco": 0.4 })
		toca("palmas", { "v": 0.4, "en": f + 2.0 * r, "eco": 0.3 })
		toca("palmas", { "v": 0.45, "en": f + 4.0 * r, "eco": 0.3 })
	agacha(0.25 if larga else 0.5, 2.4 if larga else 0.9)

## Algo que celebrar.
static func fiesta(que: String) -> void:
	match que:
		"campo": _fanfarria(true)
		"logro":
			for i in 4:
				_nota("campanas", _tono.base + 24.0 + [0, 4, 7, 12][i], { "en": i * 0.09, "d": 2.0, "v": 0.2, "eco": 0.5 })
			agacha(0.6, 1.0)
		"puerta":
			toca("puerta", { "v": 0.9, "eco": 0.3 })
			_fanfarria(false, 1.45)
		"embudo":
			toca("madera", { "v": 0.8, "eco": 0.2 })
			_fanfarria(false, 0.45)
		"util":
			toca("caja", { "v": 0.6 })
			toca("coge", { "v": 0.6, "en": 0.2 })
			_fanfarria(false, 0.35)
		"llave":
			toca("llave", { "v": 0.7, "eco": 0.3 })
			toca("brillo", { "v": 0.35, "eco": 0.4 })
			_fanfarria(false, 0.25)
		"cofre":
			toca("madera", { "v": 0.7, "tono": 1.25 })
			toca("tesoro", { "v": 0.7, "en": 0.3, "eco": 0.2 })
		"fuente":
			toca("chapuzon", { "v": 0.6, "eco": 0.25 })
			toca("brillo", { "v": 0.3, "en": 0.25, "tono": 0.8, "eco": 0.4 })
			agacha(0.6, 1.0)
		"oro":
			toca("mata", { "v": 0.5 })
			toca("brillo", { "v": 0.26, "tono": 1.3, "eco": 0.3 })
			for i in 4:
				toca("moneda", { "v": 0.3, "tono": 1.0 + i * 0.12, "en": 0.05 * i })
		"repara":
			toca("taller", { "v": 0.75, "eco": 0.15 })
			agacha(0.5, 1.6)
		"temporada":
			toca("crece", { "v": 0.8, "eco": 0.3 })
			_fanfarria(true, 1.6)
		"hallazgo":
			toca("brillo", { "v": 0.36, "eco": 0.4 })
			for i in 5:
				_nota("kalimba", _alegre([0, 2, 4, 7, 9][i]) + 12.0, { "en": 0.05 + i * 0.1, "d": 1.6, "v": 0.4, "eco": 0.4 })
			agacha(0.45, 1.4)
		"sol":
			toca("brillo", { "v": 0.4, "tono": 0.8, "eco": 0.5 })
			for i in 3:
				_nota("campanas", _alegre(i * 2) + 12.0, { "en": i * 0.16, "d": 2.4, "v": 0.14, "eco": 0.5 })

## Diente de león que estalla; cadena: el número que hace en la reacción. Cada uno suena más agudo.
static func estallido(cadena: int, x: float, z: float) -> void:
	var k := _sitio(x, z, 14.0)
	var i := mini(12, cadena - 1)
	toca("estallido", { "v": 0.75 * k.x, "tono": 0.92 + i * 0.045, "p": k.y, "eco": 0.35 })
	_nota("kalimba", _alegre(i) + 12.0, { "v": 0.4 * k.x, "d": 1.4, "eco": 0.35, "p": k.y })
	if cadena > 1:
		_nota("campanas", _alegre(i) + 24.0, { "en": 0.05, "v": 0.12 * k.x, "d": 1.5, "eco": 0.4, "p": k.y })

static func topo(que: String, x: float, z: float) -> void:
	var k := _sitio(x, z, 7.0)
	match que:
		"corre":
			if _cada("topo", 0.8):
				toca("topoCorre", { "v": 0.6 * k.x, "tono": _vario(0.1), "p": k.y })
		"pillado":
			toca("topoPillado", { "v": 0.6 })
			toca("mata", { "v": 0.6 })
			_fanfarria(false, 0.35)
		"escapa": toca("topoEscapa", { "v": 0.55 * k.x, "p": k.y, "eco": 0.1 })

## Tirón a una mata gigante; n: cuánto ha salido ya, de 0 a 1. Cada vez más agudo.
static func gigante(n: float, x: float, z: float) -> void:
	var k := _sitio(x, z, 10.0)
	toca("raiz", { "v": 0.8 * k.x, "tono": 0.78 + 0.5 * n, "p": k.y, "eco": 0.15 })
	toca("mata", { "v": 0.45 * k.x, "tono": 0.6 + 0.35 * n, "p": k.y })

static func gigante_sale() -> void:
	toca("desgarro", { "v": 0.95, "eco": 0.35 })
	toca("tesoro", { "v": 0.7, "en": 0.35, "eco": 0.3 })
	_fanfarria(true, 0.3)

static func paga_sol() -> void:
	if _cada("sol", 0.09):
		toca("moneda", { "v": 0.32, "tono": 1.2 + randf() * 0.25 })

static func siega(x: float, z: float) -> void:
	if _cada("siega", 0.22):
		var k := _sitio(x, z, 10.0)
		toca("mata", { "v": 0.4 * k.x, "tono": _vario(0.12), "p": k.y })

static func hielo(que: String, x: float, z: float, n := 1) -> void:
	var k := _sitio(x, z, 10.0)
	if que == "sale":
		toca("escarcha", { "v": 0.45 * k.x, "p": k.y, "eco": 0.3 })
	else:
		toca("hielo", { "v": 0.75 * k.x, "tono": 0.9 + n * 0.06, "p": k.y, "eco": 0.3 })
		_nota("campanas", _alegre(n) + 24.0, { "v": 0.16 * k.x, "d": 1.2, "eco": 0.4, "p": k.y })

static func boton() -> void:
	toca("tic", { "v": 0.45, "cual": 0 })

static func foco() -> void:
	if _cada("foco", 0.04):
		toca("tic", { "v": 0.12, "cual": 1, "tono": 1.3 })

static func papel(abre: bool) -> void:
	toca("papel", { "v": 0.4, "cual": 0 if abre else 1 })

# --------------------------------------------------------- sonidos que no paran

## Pone el bucle `id` a esa fuerza, tono y lado; lo enciende y lo apaga solo.
static func _bucle(id: String, v: float, k := 1.0, p := 0.0, natura := false, s := 0.08) -> void:
	var q: Dictionary = _bucles.get(id, {})
	if q.is_empty():
		if v < 0.005:
			return
		q = { "p": AudioStreamPlayer.new(), "va": 0.0 }
		q.p.stream = _trozo(id, 0, true)
		q.p.volume_linear = 0.0
		_padre.add_child(q.p)
		_bucles[id] = q
		q.p.play(randf() * q.p.stream.get_length())
	q.v = v
	q.s = s
	q.p.pitch_scale = maxf(0.05, k)
	var b := "Natura" if natura else _lado(p)
	if q.p.bus != b:
		q.p.bus = b

static func _anda_bucles(dt: float) -> void:
	for id in _bucles.keys():
		var q: Dictionary = _bucles[id]
		q.va = Datos.sigue(q.va, q.v, 1.0 / q.s, dt)
		q.p.volume_linear = q.va
		if q.v < 0.005 and q.va < 0.003:
			q.p.queue_free()
			_bucles.erase(id)

static func _maquinas(dt: float, viva: bool) -> void:
	var id: String = Jugador.util.id
	var si := 1.0 if Jugador.usando else 0.0
	var cor := viva and id == "cortacesped"
	var asp := viva and id == "aspiradora"
	_hierba = maxf(0.0, _hierba - dt * 3.2)
	_vende = maxf(0.0, _vende - dt)
	_bucle("cortacesped", 0.26 + 0.2 * si if cor else 0.0, 0.72 + 0.4 * si + minf(0.2, Jugador.vel * 0.02) - 0.1 * _hierba * si, 0.0, false, 0.1)
	_bucle("aspiradora", 0.1 + 0.26 * si if asp else 0.0, 0.62 + 0.42 * si + 0.06 * _hierba, 0.0, false, 0.1)
	_bucle("siega", 0.42 * _hierba if (cor or asp) and si > 0.0 else 0.0, 0.95 if cor else 1.2, 0.0, false, 0.05)
	if _vende > 0.0:
		_vendia = true
	elif _vendia:
		_vendia = false
		if _venta > 3:
			toca("caja", { "v": 0.5, "eco": 0.12 })
			_nota("kalimba", _alegre(5) + 12.0, { "v": 0.35, "d": 1.0, "eco": 0.2 })
			_nota("kalimba", _alegre(7) + 12.0, { "en": 0.08, "v": 0.35, "d": 1.4, "eco": 0.2 })
		_venta = 0

static func _piernas(dt: float) -> void:
	if Jugador.y > 0.02:
		if _aire == 0.0:
			toca("paso", { "v": 0.3, "tono": 1.25 })
		_aire += dt
		return
	if _aire > 0.12:
		toca("cae", { "v": minf(0.55, 0.2 + _aire * 0.4), "tono": _vario() })
	_aire = 0.0
	_andado += Jugador.vel * dt
	var zancada := 1.25 + Jugador.vel * 0.1
	if Jugador.vel < 0.4:
		_andado = minf(_andado, zancada * 0.6)
	elif _andado > zancada:
		_andado = 0.0
		_pie = not _pie
		var r := Mapa.region_en(Jugador.x, Jugador.z)
		var duro: bool = not r.is_empty() and r.id in ["patio", "cantera", "cueva"]
		toca("paso", { "v": 0.2 + 0.05 * randf(), "tono": _vario(0.09), "cual": (4 if duro else 0) + randi() % 4 })

## Los bichos cercanos: un bucle por oficio, con la suma de los que haya.
static func _de_bichos(viva: bool) -> void:
	var o := { "segador": Vector2.ZERO, "recogedor": Vector2.ZERO, "cargador": Vector2.ZERO }
	var cerca: Dictionary = {}
	var md := 13.0
	if viva:
		for r in Bichos.lista:
			var d := Vector2(r.x - Jugador.x, r.z - Jugador.z).length()
			if not r.bien or d > 24.0:
				continue
			var k := _sitio(r.x, r.z, 4.5)
			var v := k.x * (1.0 - d / 24.0) * (1.0 if r.trabaja > 0.0 or r.vel > 0.2 else 0.25)
			o[r.tipo] += Vector2(v, v * k.y)
			if d < md:
				md = d
				cerca = r
	for t: Array in [["segador", "rSegador", 0.34], ["recogedor", "rRecogedor", 0.26], ["cargador", "rCargador", 0.3]]:
		var a: Vector2 = o[t[0]]
		_bucle(t[1], t[2] * minf(1.3, a.x), 1.0, a.y / a.x if a.x > 0.001 else 0.0, false, 0.12)
	_charla -= 0.1
	if not cerca.is_empty() and _charla < 0.0:
		_charla = 5.0 + randf() * 9.0
		var k := _sitio(cerca.x, cerca.z, 6.0)
		toca("robot", { "v": 0.3 * k.x, "tono": { "segador": 1.0, "recogedor": 0.75, "cargador": 1.25 }[cerca.tipo] * _vario(), "p": k.y, "eco": 0.1 })

static func _campo(viva: bool) -> void:
	var r := Mapa.region_en(Jugador.x, Jugador.z)
	var e := Eco.vuelta() % 4
	var c := CALMA[e]
	if not r.is_empty() and ZONAS.has(r.id):
		_zona = r.id
	var q: Dictionary = ZONAS[_zona]
	for id: String in ["viento", "hojas", "grillos", "chicharras", "cascada", "cueva"]:
		var v: float = q.get(id, 0.0)
		if id == "chicharras":
			v = 0.0 if e >= 2 else maxf(v, c.get("chicharras", 0.0))
		else:
			v *= c.get(id, 1.0)
		_bucle(id, v * (1.0 if viva else 0.6), 1.0, 0.0, true, 1.4)
	var agua := Vector2.ZERO
	for f in Cosas.fuentes:
		if f.espera <= 0.0 and Vector2(f.x - Jugador.x, f.z - Jugador.z).length() < 26.0:
			var k := _sitio(f.x, f.z, 4.0)
			if k.x > agua.x:
				agua = k
	_bucle("agua", 0.55 * agua.x if viva else 0.0, 1.0, agua.y, false, 0.2)
	var w := Clima.remolino
	var kw := _sitio(w.x, w.z, 6.0) if w.vivo and viva else Vector2.ZERO
	_bucle("remolino", 0.5 * kw.x, 0.9 + 0.25 * kw.x, kw.y, false, 0.3)
	# el molino más cercano suena según lo deprisa que giren sus aspas
	var fm := Vector2.ZERO
	var giro := 0.0
	for m in Cosas.molinos:
		if m.abierto and m.rueda > 0.1 and Vector2(m.x - Jugador.x, m.z - Jugador.z).length() < 30.0:
			var k := _sitio(m.x, m.z, 6.0)
			if k.x > fm.x:
				fm = k
				giro = m.rueda
	_bucle("molino", fm.x * minf(0.38, 0.03 + giro * 0.05) if viva else 0.0, clampf(giro * 0.21, 0.35, 1.7), fm.y, false, 0.15)

static func _aves(dt: float) -> void:
	_trino -= dt
	if _trino > 0.0:
		return
	var q: Dictionary = ZONAS[_zona]
	var e := Eco.vuelta() % 4
	_trino = randf_range(q.cada[0], q.cada[1]) * CALMA[e].get("aves", 1.0)
	var id: String = q.aves.pick_random()
	if id == "gota":
		toca("gota", { "v": 0.12 + 0.22 * randf(), "tono": _vario(0.2), "bus": "Natura", "eco": 1.0 })
	elif id != "abeja" or e < 2:
		var lejos := 0.35 + 0.65 * randf()
		toca(id, { "v": VOZ.get(id, 0.26) * lejos, "tono": _vario(0.05), "bus": "Natura", "eco": 0.55 * (1.2 - lejos) })

# ------------------------------------------------------------------- música

## Baja la música un momento, para que se oiga lo importante.
static func agacha(k: float, s: float) -> void:
	_agacha = minf(_agacha, k)
	_agacha_fin = maxf(_agacha_fin, _t + s)

static func _musica(dt: float) -> void:
	if _agacha < 1.0 and _t > _agacha_fin:
		_agacha = minf(1.0, _agacha + dt * 0.8)
	_nivel("Musica", 0.62 * pow(musica / 0.5, 1.6) * _agacha)
	for p in _viejas.duplicate():
		p.volume_linear -= dt / 2.4
		if p.volume_linear < 0.01:
			p.queue_free()
			_viejas.erase(p)
	var quiere := _zona if Juego.empezado else "menu"
	if not _suena.is_empty() and _suena.id != quiere: # se espera un poco, por si solo se está de paso
		_otra += dt
		if _otra > (0.2 if _suena.id == "menu" else 5.0):
			_viejas.append(_suena.p)
			_suena = {}
			_espera = 2.0
			_otra = 0.0
	else:
		_otra = 0.0
	if not _suena.is_empty():
		if not _suena.p.playing:
			_suena.p.queue_free()
			_suena = {}
			_espera = 12.0 + randf() * 14.0
		return
	_espera -= dt
	if _espera > 0.0:
		return
	var p := AudioStreamPlayer.new()
	p.stream = load("res://sonido/canciones/%s.ogg" % quiere)
	p.bus = "Musica"
	_padre.add_child(p)
	p.play()
	_suena = { "id": quiere, "p": p }
	_tono = _canciones[quiere]

## Cada fotograma. viva: se está jugando, sin panel ni pausa.
static func anda(dt: float, viva: bool) -> void:
	_t += dt
	_calla += dt
	if _calla > 1.1:
		_paso = 0
	for i in range(_cola.size() - 1, -1, -1):
		if _cola[i][0] <= _t:
			var q: Array = _cola[i]
			_cola.remove_at(i)
			toca(q[1], q[2])
	for i in _voces.size():
		if _fines[i] > 0.0 and _t > _fines[i] and _voces[i].playing:
			_voces[i].volume_linear *= exp(-dt / 0.12)
			if _voces[i].volume_linear < 0.004:
				_voces[i].stop()
	if viva:
		_piernas(dt)
		if _util != "" and _util != Jugador.util.id:
			toca("coge", { "v": 0.4, "tono": _vario() })
		_util = Jugador.util.id
		_aves(dt)
	elif not Juego.jugando:
		_aves(dt)
	_tapa.cutoff_hz = Datos.sigue(_tapa.cutoff_hz, 18000.0 if Juego.jugando or not Juego.empezado else 900.0, 6.0, dt)
	_maquinas(dt, viva)
	_musica(dt)
	_mira -= dt
	if _mira <= 0.0:
		_mira = 0.1
		_campo(viva)
		_de_bichos(viva)
	_anda_bucles(dt)
