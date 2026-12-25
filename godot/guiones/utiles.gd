class_name Utiles
## Lo que se lleva en la mano, los disparos y las llamaradas. Las figuras cuelgan de la cámara, con la punta hacia -z y el
## brazo saliendo del hombro. Cómo actúa cada herramienta está en jugador.gd.

const HOMBRO: Array[Vector3] = [Vector3(0.58, -0.78, 0.0), Vector3(-0.58, -0.78, 0.0)]
const HOMBRO2 := Vector3(0.46, -0.62, 0.05)
const REPOSO := { "mano": Vector3(0.34, -0.36, -0.8), "guadana": Vector3(0.45, -0.62, -1.45), "rastrillo": Vector3(0.3, -0.62, -1.75) }
static var _fig: Dictionary = {}
static var _manos: Array[Dictionary] = []
static var _llamas: Array[Dictionary] = []
static var _tiros: Array[Node3D] = []
static var _hi := 0
static var fuera := true ## no se ve al jugador: menú

static func monta(padre: Node3D, cam: Camera3D) -> void:
	for h in Datos.d.herramientas:
		var o := Modelos.nodo("util_" + h.id)
		_fig[h.id] = o
		o.set_meta("talla", o.scale)
		o.visible = false
		if not h.has("carro"):
			o.reparent(cam, false)
			_sin_sombra(o)
	for lado in ["derecha", "izquierda"]:
		var g := _fig.mano.get_node(lado) as Node3D
		var d: Array = []
		for i in 4:
			var a := Modelos.parte(g, "dedo%d" % i)
			d.append([a, a.get_node("punta")])
		var p := Modelos.parte(g, "pulgar")
		_manos.append({ "g": g, "dedos": d, "pulgar": p, "punta": p.get_node("punta") })
	var bola := SphereMesh.new()
	bola.radius = 1.0
	bola.height = 2.0
	bola.radial_segments = 26
	bola.rings = 13
	for i in 14:
		var m := MeshInstance3D.new()
		m.mesh = bola
		m.material_override = ShaderMaterial.new()
		m.material_override.shader = load("res://sombras/llama.gdshader")
		m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		m.set_instance_shader_parameter("uS", i * 3.7)
		m.visible = false
		padre.add_child(m)
		_llamas.append({ "m": m, "t": 9.0, "d": 1.0, "p": Vector3.ZERO, "r": 1.0 })
	var tiro := Modelos.nodo("tiro")
	for i in 6:
		var o: Node3D = tiro if i == 0 else tiro.duplicate()
		if i:
			padre.add_child(o)
		o.visible = false
		_tiros.append(o)

static func _sin_sombra(o: Node) -> void:
	if o is GeometryInstance3D:
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for h in o.get_children():
		_sin_sombra(h)

static func _cierra(m: Dictionary, k: float) -> void:
	for d in m.dedos:
		d[0].rotation.x = -0.15 - 1.35 * k
		d[1].rotation.x = -0.2 - 1.5 * k
	m.pulgar.rotation = Vector3(-0.35 - 0.5 * k, 0.75 - 0.95 * k, 0)
	m.punta.rotation.y = -0.15 - 0.7 * k

## Nubes de fuego de tebeo que crecen y se deshacen.
static func estalla(p: Vector3, r: float) -> void:
	for i in 7:
		var h := _llamas[_hi]
		_hi = (_hi + 1) % _llamas.size()
		var d := r * 0.42 if i else 0.0
		h.t = 0.0
		h.d = 0.5 + (i % 3) * 0.1
		h.r = r * (0.36 if i else 0.55)
		h.p = p + Vector3(cos(i * 0.9) * d, 0.2 + (i % 2) * 0.35 if i else 0.35, sin(i * 0.9) * d)
		h.m.set_instance_shader_parameter("uC", 0.0 if i else 1.0)

## Lleva la punta de una figura a `b` (en coordenadas de cámara), con el brazo saliendo del hombro.
static func _lleva(o: Node3D, b: Vector3, hombro: Vector3, largo: float, vuelta: float) -> void:
	var d := (b - hombro).normalized()
	o.transform = Transform3D(Basis(Quaternion(Vector3.FORWARD, d) * Quaternion(Vector3.FORWARD, vuelta)).scaled_local(o.get_meta("talla", Vector3.ONE)), b - d * largo)

static func _pon(o: Node3D, p: Vector3, r: Vector3) -> void: # giros en el orden de three.js
	o.transform = Transform3D(Basis.from_euler(r, EULER_ORDER_XYZ).scaled_local(o.get_meta("talla", Vector3.ONE)), p)

static func dibuja(cam: Camera3D, dt: float) -> void:
	var J := Jugador
	var t := Luz.t
	for h in _llamas:
		if h.t > h.d:
			h.m.visible = false
			continue
		h.t += dt
		var k := clampf(h.t / h.d, 0.0, 1.0)
		h.m.visible = true
		h.m.position = h.p + Vector3(0, k * 0.7, 0)
		h.m.scale = Vector3.ONE * h.r * (0.35 + 0.95 * sqrt(k))
		h.m.set_instance_shader_parameter("uK", k)
	for i in _tiros.size():
		_tiros[i].visible = i < J.tiros.size()
		if _tiros[i].visible:
			_tiros[i].position = J.tiros[i].p
			_tiros[i].rotation = Vector3(t * 9.0 + i, 0, t * 6.0)
	var id: String = J.util.id
	var f := J.pasada
	for k in _fig:
		_fig[k].visible = k == id and not fuera
	if fuera:
		return
	var o: Node3D = _fig[id]
	var anda := minf(1.0, J.vel / 3.0)
	var vaiv := sin(t * 9.0) * 0.014 * anda
	var resp := sin(t * 1.7) * 0.005
	if J.util.has("carro"):
		var fr := J.frente()
		var x := J.x + fr.x * 1.45
		var z := J.z + fr.y * 1.45
		var y := Mapa.alto(x, z)
		o.position = Vector3(x, y + J.y + (sin(t * 70.0) * 0.004 if J.usando else 0.0), z)
		o.rotation = Vector3(atan2(y - Mapa.alto(J.x, J.z), 1.45), J.giro, 0)
		for i in 4:
			var r := Modelos.parte(o, "rueda%d" % i)
			r.rotation.x -= J.vel * dt / r.get_meta("dato").r
		return
	if id == "petardos":
		var s := 1.0 - smoothstep(0.0, 0.35, f) if J.golpeando else 0.0
		_pon(o, Vector3(0.3, -0.3 + vaiv + resp - s * 0.04, -0.78 + s * 0.1), Vector3(-0.12 + s * 0.3, 0.16, -0.2))
		return
	if id == "aspiradora":
		_pon(o, Vector3(0.36, -0.4 + vaiv + resp, -0.62 + (sin(t * 60.0) * 0.004 if J.usando else 0.0)), Vector3(0.1, 0.3, 0.05))
		return
	var punta := cam.global_transform.affine_inverse() * Vector3(J.px, Mapa.alto(J.px, J.pz) + J.util.get("alto", 0.1), J.pz)
	var r: Vector3 = REPOSO[id]
	if id == "mano":
		for i in 2:
			var lado := -1.0 if i else 1.0
			var suya := J.golpeando and J.turno == i
			var k := 0.0
			if suya:
				k = smoothstep(0.0, 0.32, f) if f < 0.32 else 1.0 - smoothstep(0.44, 0.85, f)
			var b := Vector3(r.x * lado + cos(t * 4.5) * 0.01 * anda, r.y + vaiv * lado + resp, r.z).lerp(punta, k)
			if suya and f > 0.4:
				b.y += sin(clampf((f - 0.4) / 0.5, 0.0, 1.0) * PI) * 0.12
			_lleva(_manos[i].g, b, HOMBRO[i], 0.1, lado * (0.35 - k * 0.2))
			_cierra(_manos[i], (smoothstep(0.24, 0.36, f) if f < 0.4 else 1.0 - smoothstep(0.6, 0.9, f)) if suya else 0.22 + 0.06 * sin(t * 1.7 + i))
		return
	var k := smoothstep(0.0, 0.2, f) * (1.0 - smoothstep(0.66, 1.0, f)) if J.golpeando else 0.0
	var b := Vector3(r.x + cos(t * 4.5) * 0.01 * anda, r.y + vaiv + resp, r.z).lerp(punta, k)
	_lleva(o, b, HOMBRO2, J.util.largo, lerpf(-0.5, 0.05, k) if id == "guadana" else 0.0)
