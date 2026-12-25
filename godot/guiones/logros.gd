class_name Logros
## Cada uno se gana una vez y se queda aunque se empiece otra partida. Nombres, textos y metas vienen de js/logros.js; el id no
## cambia nunca: es el nombre con el que se dan de alta en Steam o como trofeo.

static var ya: Dictionary = {}
static var _reloj := 0.0

static func carga() -> void:
	var b := Plataforma.lee("logros")
	if b.size():
		var d: Variant = bytes_to_var(b)
		if d is Dictionary:
			ya = d
	for id in ya: # por si se ganaron sin conexión
		Plataforma.logro(id)

static func _region(id: String) -> bool:
	return Mapa.region(id).campos.all(func(q: Dictionary) -> bool: return q.premiado)

static func _cuenta(l: Array, que: String) -> int:
	return l.filter(func(q: Dictionary) -> bool: return q[que]).size()

## Cuánto se lleva. Los que no tienen meta valen 1 cuando están hechos.
static func lleva(id: String) -> float:
	var q := Eco.cuenta
	match id:
		"PRIMER_TIRON": return float(Matas.cortadas > 0)
		"PRIMERA_VENTA": return float(Eco.ganadas > 0.0)
		"MATAS_1000", "MATAS_100000", "MATAS_1000000": return Matas.cortadas
		"JARDIN", "HUERTO", "CLARO", "CANTERA", "PRADERA", "LABERINTO", "CUEVA": return float(_region(id.to_lower()))
		"GIGANTE": return float(q.arrancadas > 0)
		"GIGANTES_7": return q.gigantes.size()
		"GUADANA": return float(Eco.tiene.has("guadana"))
		"TALLER": return Datos.d.herramientas.filter(func(h: Dictionary) -> bool: return Eco.tiene.has(h.id)).size()
		"BICHO": return float(_cuenta(Bichos.lista, "bien") > 0)
		"BICHOS_10", "BICHOS_TODOS": return _cuenta(Bichos.lista, "bien")
		"MOLINOS": return _cuenta(Cosas.molinos, "abierto")
		"COFRES": return _cuenta(Cosas.cofres, "abierto")
		"ORO_100": return q.oro
		"TOPO": return float(q.topos > 0)
		"TOPO_25": return q.topos
		"DIENTE": return float(q.dientes > 0)
		"CADENA_4": return q.cadena
		"FIGURA": return float(q.figuras.size() > 0)
		"FIGURAS_20", "FIGURAS_TODAS": return q.figuras.size()
		"MEJORA_TOPE": return float(Datos.d.mejoras.any(func(m: Dictionary) -> bool: return m.tope > 1 and Eco.nivel[m.id] >= m.tope))
		"MONEDAS_1M", "MONEDAS_1B": return Eco.ganadas
		"ESTACION": return float(Eco.vuelta() >= 1)
		"ANIO": return Eco.vuelta()
	push_error("Logro sin regla: " + id)
	return 0.0

static func mira() -> void:
	var hay := false
	for l in Datos.d.logros:
		if not ya.has(l.id) and lleva(l.id) >= maxf(1.0, l.meta):
			ya[l.id] = 1
			hay = true
			Plataforma.logro(l.id)
			Juego.logro(l)
	if hay:
		Plataforma.escribe("logros", var_to_bytes(ya))

static func anda(dt: float) -> void:
	_reloj += dt
	if _reloj > 1.0:
		_reloj = 0.0
		mira()
