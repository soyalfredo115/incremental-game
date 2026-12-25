class_name Gigantes
## Una mata descomunal por región. No va a la mochila: se le da tirón tras tirón, con lo que se lleve en la mano, y si se deja
## a medias vuelve a hundirse. Al salir da monedas y dos semillas, y rebrota con la estación.

static var lista: Array[Dictionary] = []

static func carga() -> void:
	lista.clear()
	for i in Datos.d.gigantes.size():
		var g: Dictionary = Datos.d.gigantes[i]
		g.merge({ "i": i, "r": Mapa.region(g.region), "dano": 0.0, "sube": 0.0, "golpe": 0.0, "quieta": 9.0, "fuera": 0.0 })
		g.c = g.r.campos[0].i if g.r.campos.size() else 0
		lista.append(g)

static func monta() -> void:
	for g in lista:
		g.n = Modelos.nodo("gigante%d" % g.i)
		g.hojas = Modelos.parte(g.n, "hojas")
		g.hoyo = Modelos.nodo("hoyo%d" % g.i)

static func falta(g: Dictionary) -> bool:
	return not Eco.cuenta.gigantes.has(g.i)

static func vida(g: Dictionary) -> float:
	return g.vida * (1.0 + 0.9 * Eco.vuelta())

## Un golpe en (x, z) con alcance r.
static func toca(x: float, z: float, r: float) -> void:
	for g in lista:
		if absf(g.x - x) > 8.0 or g.fuera > 0.0 or not falta(g) or Vector2(g.x - x, g.z - z).length() > r + 1.5 * g.talla + 0.35:
			continue
		if Jugador.util.id == "cortacesped" and g.golpe > 0.55:
			continue
		var f := Jugador.fuerza()
		g.dano += f if f > 0.0 else 2.0
		g.golpe = 1.0
		g.quieta = 0.0
		if g.dano < vida(g):
			Juego.tiron(g, g.dano / vida(g))
			continue
		g.fuera = 0.001
		Eco.cuenta.gigantes.append(g.i)
		Eco.cuenta.arrancadas += 1
		var n := roundf(g.paga * Eco.por_mata())
		Eco.gana(n)
		Eco.semillas += 2
		Juego.sale(g, n)

static func replanta() -> void:
	Eco.cuenta.gigantes = []
	for g in lista:
		g.merge({ "dano": 0.0, "sube": 0.0, "fuera": 0.0, "golpe": 0.0 }, true)

static func anda(dt: float) -> void:
	for g in lista:
		g.quieta += dt
		g.golpe = maxf(0.0, g.golpe - dt * 3.2)
		if g.fuera > 0.0:
			g.fuera = minf(4.0, g.fuera + dt)
			continue
		if g.quieta > 3.0 and g.dano > 0.0:
			g.dano = maxf(0.0, g.dano - vida(g) * 0.12 * dt)
		g.sube = Datos.sigue(g.sube, g.dano / vida(g), 9.0, dt)

static func dibuja(cam: Vector3) -> void:
	var t := Luz.t
	for g in lista:
		var d := Vector2(g.x - cam.x, g.z - cam.z).length()
		g.hoyo.visible = d < 60.0
		var q: Node3D = g.n
		q.visible = d < 160.0 and (falta(g) or (g.fuera > 0.0 and g.fuera < 2.2))
		if not q.visible:
			continue
		var y := Mapa.alto(g.x, g.z)
		if g.fuera > 0.0:
			var k: float = g.fuera / 2.2
			g.hojas.set_instance_shader_parameter("uGolpe", 0.0)
			q.position = Vector3(g.x, y + 6.2 * k * (1.35 - k) * 1.6 + 0.8, g.z)
			q.rotation = Vector3(sin(k * 5.0) * 0.35, k * k * 26.0, 0)
			q.scale = Vector3.ONE * maxf(0.001, g.talla * (1.0 - smoothstep(0.72, 1.0, k)))
			continue
		var p: float = g.golpe * g.golpe
		g.hojas.set_instance_shader_parameter("uGolpe", p)
		q.position = Vector3(g.x + sin(t * 60.0) * 0.03 * p, y + g.talla * (g.sube * 0.85 + p * 0.16), g.z)
		q.rotation = Vector3(sin(t * 38.0) * 0.05 * p, g.i * 1.7, cos(t * 33.0) * 0.05 * p)
		q.scale = Vector3.ONE * g.talla
