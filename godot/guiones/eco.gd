class_name Eco
## Monedas, mejoras, semillas y premios. Los números salen de js/economia.js: val[n] es lo que usa el juego en el nivel n
## y que[idioma][n], cómo se lee.

static var monedas := 0.0
static var ganadas := 0.0
static var semillas := 0
static var temporada := 1
static var fuente := 0.0
static var nivel: Dictionary = {}
static var raiz: Dictionary = {}
static var tiene: Dictionary = { "mano": true }
static var cuenta: Dictionary = {}
static var por: Dictionary = {}
static var de_raiz: Dictionary = {}

static func carga() -> void:
	for m in Datos.d.mejoras:
		por[m.id] = m
		nivel[m.id] = 0
	for m in Datos.d.raices:
		de_raiz[m.id] = m
		raiz[m.id] = 0
	cuenta = cuenta_nueva()
	for q in Mapa.campos:
		q.dura0 = q.dura

static func cuenta_nueva() -> Dictionary:
	return { "oro": 0, "topos": 0, "dientes": 0, "cadena": 0, "figuras": [], "segundos": 0.0, "gigantes": [], "arrancadas": 0, "antes": [0, 0.0] }

static func val(id: String) -> float:
	return por[id].val[nivel[id]]

static func don(id: String) -> float:
	return de_raiz[id].val[raiz[id]]

static func que(m: Dictionary, n: int) -> String:
	return m.que[Idioma.id][n]

## Vueltas al mapa que ya se han dado: 0 en la primera primavera.
static func vuelta() -> int:
	return roundi(log(temporada) / log(2.0))

static func tope(m: Dictionary) -> int:
	return int(m.tope) + (0 if m.fijo else 2 * mini(8, vuelta()))

static func carestia() -> float:
	return pow(4.0, vuelta())

static func coste(precio: float) -> float:
	var p := precio * carestia()
	return roundf(p / 10.0) * 10.0 if vuelta() else p

static func precio(id: String) -> float:
	var m: Dictionary = por[id]
	var n: int = nivel[id]
	if n >= tope(m):
		return INF
	var p: float = m.base * pow(m.sube, n) * carestia()
	var r := 5.0 if p < 200.0 else 10.0 if p < 2000.0 else 100.0 if p < 20000.0 else 1000.0
	return roundf(p / r) * r

static func visible(m: Dictionary) -> bool:
	return m.pide == "" or tiene.has(m.pide)

static func paga(p: float) -> bool:
	if monedas + 1e-6 < p:
		return false
	monedas -= p
	return true

static func gana(g: float) -> void:
	monedas += g
	ganadas += g

static func compra(id: String) -> bool:
	if not visible(por[id]) or not paga(precio(id)):
		return false
	nivel[id] += 1
	return true

static func precio_raiz(id: String) -> float:
	return INF if raiz[id] >= de_raiz[id].tope else 2.0 + 2.0 * raiz[id]

static func planta(id: String) -> bool:
	var p := precio_raiz(id)
	if semillas < p:
		return false
	semillas -= int(p)
	raiz[id] += 1
	return true

static func semillas_siguiente() -> int:
	return 14 + 4 * vuelta() + cuenta.figuras.size() / 3

## Suma de los premios de ese tipo ganados al vaciar campos, y lo que dan figuritas y semillas.
static func premio(cual: String) -> float:
	var s := 0.0
	for q in Mapa.campos:
		if q.premiado and q.premio[0] == cual:
			s += q.premio[1]
	match cual:
		"valor": s += 0.02 * cuenta.figuras.size()
		"fuerza": s += don("raigon")
		"robots": s += don("cuerda")
		"correr": s += don("viento")
	return s

static func di_premio(cual: String, v: float) -> String:
	var t: String = { "valor": "+{0} % de monedas", "rapidez": "+{0} % de rapidez", "fuerza": "+{0} de fuerza", "correr": "+{0} % de velocidad", "robots": "Bichos +{0} %" }[cual]
	return Idioma.tr_(t, roundi(v if cual == "fuerza" else v * 100.0))

## Por cuánto se multiplica lo que vale cada mata.
static func por_mata() -> float:
	return val("valor") * (1.0 + premio("valor")) * don("abono") * (2.0 if fuente > 0.0 else 1.0) * temporada

## Lo que lleva alguien: cuántas en total y cuántas de cada campo.
class Carga:
	var n := 0
	var por := PackedInt32Array()
	func _init() -> void:
		por.resize(Mapa.campos.size())
	func primero() -> int:
		for c in por.size():
			if por[c] > 0:
				return c
		return 0
	func lista() -> Array:
		return Array(por)
	static func de(l: Array) -> Carga:
		var c := Carga.new()
		for i in mini(l.size(), c.por.size()):
			c.por[i] = int(l[i])
			c.n += int(l[i])
		return c

## Vende lo que haya en la carga, hasta `cuantas` matas. Devuelve las monedas.
static func vende(carga_: Carga, cuantas := 1 << 30) -> float:
	var n := 0
	var g := 0.0
	var pm := por_mata()
	for c in carga_.por.size():
		var k := mini(carga_.por[c], cuantas - n)
		if k <= 0:
			continue
		carga_.por[c] -= k
		n += k
		var q: Dictionary = Mapa.campos[c]
		g += k * q.vale * pm
		Matas.vende(c, k)
		if not q.hecho and q.vendidas >= q.total:
			acaba(q)
	carga_.n -= n
	gana(g)
	return g

static func acaba(q: Dictionary) -> void:
	q.hecho = true
	var nuevo: bool = not q.premiado
	q.premiado = true
	for p in Mapa.puertas:
		if p.llave == q.i and not p.abierta:
			q.llave = 1
	Juego.campo(q, nuevo)

static func llaves() -> int:
	var n := 0
	for p in Mapa.puertas:
		if p.llave >= 0 and not p.abierta and Mapa.campos[p.llave].llave == 2:
			n += 1
	return n

static func acabado() -> bool:
	return Mapa.campos.all(func(q: Dictionary) -> bool: return q.hecho)

## Con todo vacío: vuelve a crecer y cada mata vale el doble. Quedan las semillas, las herramientas, los premios de los
## campos y los hallazgos; lo demás vuelve a empezar.
static func nueva_temporada() -> bool:
	if not acabado():
		return false
	cuenta.antes = [Matas.cortadas, cuenta.segundos]
	semillas += semillas_siguiente()
	Matas.replanta()
	temporada *= 2
	monedas = 0.0
	for id in nivel:
		if id != "mantener":
			nivel[id] = 0
	for q in Mapa.campos:
		q.llave = 0
	for p in Mapa.puertas:
		p.abierta = p.llave <= 0
	Cosas.replanta()
	Bichos.replanta()
	Gigantes.replanta()
	Clima.quita()
	pide()
	return true

## Con cada estación la hierba agarra más.
static func pide() -> void:
	for q in Mapa.campos:
		q.dura = minf(250.0, ceilf(q.dura0 * (1.0 + 0.9 * vuelta())))

static func anda(dt: float) -> void:
	cuenta.segundos += dt
	fuente = maxf(0.0, fuente - dt)
