class_name Hallazgos
## Tres figuritas por campo, en cobre, plata y oro, tapadas por la hierba. Al cortar la que las tapa asoman; al pasar por
## encima se recogen, dan monedas para siempre y quedan expuestas en las baldas del granero.

static var lista: Array[Dictionary] = []
static var _haz: MeshInstance3D
static var _destello: MeshInstance3D
static var _reloj := 0.0

static func carga() -> void:
	lista.clear()
	for l in Datos.d.hallazgos:
		lista.append({ "i": lista.size(), "x": l[0], "z": l[1], "campo": int(l[2]), "asoma": false, "vuela": false, "t": 0.0 })

static func tiene(i: int) -> bool:
	return Eco.cuenta.figuras.has(i)

static func monta(padre: Node3D) -> void:
	for o in lista:
		o.n = Modelos.nodo("figura%d" % o.i)
		o.n.visible = false
	var c := CylinderMesh.new()
	c.top_radius = 0.16
	c.bottom_radius = 0.3
	c.height = 3.4
	c.radial_segments = 20
	c.rings = 1
	c.cap_top = false
	c.cap_bottom = false
	_haz = Ambiente.malla(padre, c, "haz")
	_haz.material_override.set_shader_parameter("uColor", Vector4(1.0, 0.9, 0.55, 0.42))
	var q := QuadMesh.new()
	q.size = Vector2(0.36, 0.36)
	_destello = Ambiente.malla(padre, q, "destello")

static func anda(dt: float) -> void:
	_reloj += dt
	var mira := _reloj > 0.4
	if mira:
		_reloj = 0.0
	for o in lista:
		if o.vuela:
			o.t += dt
			if o.t > 0.7:
				o.vuela = false
			continue
		if absf(o.x - Jugador.x) > 40.0 or tiene(o.i):
			continue
		var d := Vector2(o.x - Jugador.x, o.z - Jugador.z).length()
		if d > 40.0:
			continue
		if o.asoma:
			o.t += dt
			if d < 1.35 and o.t > 0.5:
				Eco.cuenta.figuras.append(o.i)
				o.vuela = true
				o.t = 0.0
				var g := roundf(150.0 * Mapa.campos[o.campo].vale * Eco.por_mata())
				Eco.gana(g)
				Juego.hallazgo(o, g)
		elif mira and Matas.quedan(o.x, o.z, 0.45) == 0:
			o.asoma = true
			o.t = 0.0

## Su sitio en las baldas del granero: posición y hacia qué lado mira.
static func _balda(i: int) -> Transform3D:
	var c := i / 3
	var lado := -1.0 if c < 8 else 1.0
	var fila := -0.72 if c > 15 else float((c % 8) >> 2)
	return Transform3D(Basis(Vector3.UP, -lado * PI / 2.0).scaled(Vector3.ONE * 1.1), Vector3(lado * 7.45, 1.05 + fila * 1.05, -15.9 + (c % 4) * 2.02 + (i % 3) * 0.55))

static func dibuja(cam: Camera3D) -> void:
	var t := Luz.t
	var c := cam.global_position
	var dentro := Vector2(c.x, c.z + 12.0).length() < 24.0
	var cerca: Dictionary = {}
	var md := 11.0
	var luz: Dictionary = {}
	var ml := 1e9
	for o in lista:
		var n: Node3D = o.n
		if tiene(o.i):
			n.visible = dentro
			if dentro:
				n.transform = _balda(o.i)
			continue
		var d := Vector2(o.x - c.x, o.z - c.z).length()
		n.visible = o.asoma and d < 40.0
		if n.visible:
			var k := minf(1.0, o.t / 0.5)
			n.transform = Transform3D(Basis(Vector3.UP, t * 1.5).scaled(Vector3.ONE * (0.4 + 0.85 * k)), Vector3(o.x, Mapa.alto(o.x, o.z) + 0.12 + 0.35 * k + sin(t * 2.4) * 0.05, o.z))
			if d < ml:
				ml = d
				luz = o
		elif d < md:
			md = d
			cerca = o
	_haz.visible = not luz.is_empty()
	if _haz.visible:
		_haz.position = Vector3(luz.x, Mapa.alto(luz.x, luz.z) + 1.7, luz.z)
	# un destello de vez en cuando delata a la que sigue tapada
	var f := sin(t * 2.1)
	_destello.visible = not cerca.is_empty() and f > 0.25
	if _destello.visible:
		var k := (f - 0.25) / 0.75
		_destello.global_transform = Transform3D(cam.global_basis * Basis(Vector3.BACK, t * 0.9).scaled(Vector3.ONE * (0.5 + k)), Vector3(cerca.x, Mapa.alto(cerca.x, cerca.z) + 0.72, cerca.z))
		_destello.set_instance_shader_parameter("uK", k * smoothstep(11.0, 7.0, md))
