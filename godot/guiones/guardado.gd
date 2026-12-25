class_name Guardado
## La partida: el estado de cada mata, dónde está cada suelta y lo que lleva cada uno. Lo vendido de un campo es lo que falta.
## Campos, puertas, molinos, bichos y cofres solo se añaden al final de sus listas, o las partidas viejas se descolocan.

const VERSION := 1
const CLAVE := "partida"
static var _reloj := 0.0

static func guarda() -> bool:
	_reloj = 0.0
	var saca := func(l: Array, k: String) -> Array: return l.map(func(q: Dictionary) -> Variant: return q[k])
	return Plataforma.escribe(CLAVE, var_to_bytes({ "v": VERSION, "matas": Matas.lee(), "cortadas": Matas.cortadas,
		"monedas": Eco.monedas, "ganadas": Eco.ganadas, "semillas": Eco.semillas, "temporada": Eco.temporada, "fuente": Eco.fuente, "nivel": Eco.nivel, "raiz": Eco.raiz, "tiene": Eco.tiene, "cuenta": Eco.cuenta,
		"lleva": Jugador.util.id, "x": Jugador.x, "z": Jugador.z, "giro": Jugador.giro, "carga": Jugador.carga.lista(),
		"campos": Mapa.campos.map(func(q: Dictionary) -> Array: return [q.hecho, q.premiado, q.llave]), "puertas": saca.call(Mapa.puertas, "abierta"),
		"molinos": saca.call(Cosas.molinos, "abierto"), "cofres": saca.call(Cosas.cofres, "abierto"), "fuentes": saca.call(Cosas.fuentes, "espera"),
		"balas": Cosas.balas.map(func(b: Dictionary) -> Array: return [b.x, b.z, b.carga.lista()]),
		"bichos": Bichos.lista.map(func(r: Dictionary) -> Array: return [r.bien, r.x, r.z, r.carga.lista(), r.balas.map(func(c: Eco.Carga) -> Array: return c.lista())]) }))

## Pone la partida guardada. false si no hay, o si no se entiende.
static func carga() -> bool:
	var b := Plataforma.lee(CLAVE)
	if b.is_empty():
		return false
	var v: Variant = bytes_to_var(b)
	if not v is Dictionary or v.get("v", 0) != VERSION:
		return false
	var d: Dictionary = v
	Matas.pone(d.matas)
	Matas.cortadas = d.cortadas
	Eco.monedas = d.monedas
	Eco.ganadas = d.ganadas
	Eco.semillas = d.semillas
	Eco.temporada = d.temporada
	Eco.fuente = d.fuente
	for q: Array in [[Eco.nivel, d.nivel], [Eco.raiz, d.raiz], [Eco.tiene, d.tiene], [Eco.cuenta, d.cuenta]]:
		q[0].merge(q[1], true)
	Eco.pide()
	for i in d.campos.size():
		var q: Dictionary = Mapa.campos[i]
		q.hecho = d.campos[i][0]
		q.premiado = d.campos[i][1]
		q.llave = d.campos[i][2]
	for i in d.puertas.size():
		Mapa.puertas[i].abierta = d.puertas[i]
		Mapa.puertas[i].giro = 1.0 if d.puertas[i] else 0.0
	for i in d.molinos.size():
		Cosas.molinos[i].abierto = d.molinos[i]
	for i in d.cofres.size():
		Cosas.cofres[i].abierto = d.cofres[i]
		Cosas.cofres[i].t = 1.0 if d.cofres[i] else 0.0
	for i in d.fuentes.size():
		Cosas.fuentes[i].espera = d.fuentes[i]
	var llevan := Eco.Carga.new()
	var suma := func(l: Array) -> Eco.Carga:
		var c := Eco.Carga.de(l)
		for i in c.por.size():
			llevan.por[i] += c.por[i]
		return c
	Jugador.carga = suma.call(d.carga)
	Cosas.balas.clear()
	for q in d.balas:
		Cosas.haz_bala(q[0], q[1], suma.call(q[2]), -9.0)
	for i in d.bichos.size():
		var r := Bichos.lista[i]
		var q: Array = d.bichos[i]
		r.bien = q[0]
		r.x = q[1]
		r.z = q[2]
		r.carga = suma.call(q[3])
		r.balas = q[4].map(suma)
	for q in Mapa.campos: # lo que falta del campo y no lo lleva nadie está vendido
		q.vendidas = q.llevan - llevan.por[q.i]
		q.llevan = llevan.por[q.i]
	Jugador.x = d.x
	Jugador.z = d.z
	Jugador.giro = d.giro
	Jugador.empuna(d.lleva)
	return true

static func hay() -> bool:
	return not Plataforma.lee(CLAVE).is_empty()

## Empieza otra partida desde el principio.
static func borra() -> void:
	Plataforma.borra(CLAVE)
	Matas.replanta()
	Matas.cortadas = 0
	Eco.monedas = 0.0
	Eco.ganadas = 0.0
	Eco.semillas = 0
	Eco.temporada = 1
	Eco.fuente = 0.0
	Eco.tiene = { "mano": true }
	for k in Eco.nivel:
		Eco.nivel[k] = 0
	for k in Eco.raiz:
		Eco.raiz[k] = 0
	Eco.cuenta = Eco.cuenta_nueva()
	Eco.pide()
	for q in Mapa.campos:
		q.premiado = false
		q.llave = 0
	for p in Mapa.puertas:
		p.abierta = p.llave < 0
	Cosas.replanta()
	Bichos.replanta()
	Gigantes.replanta()
	Sorpresas.replanta()
	Clima.quita()
	for o in Hallazgos.lista:
		o.asoma = false
		o.vuela = false
	Jugador.empieza()

static func anda(dt: float) -> void:
	_reloj += dt
	if _reloj > 30.0:
		guarda()
