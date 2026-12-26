class_name Utiles
## Lo que se lleva en la mano, los disparos y las llamaradas. Las figuras cuelgan de la cámara, con la punta hacia -z y el
## brazo saliendo del hombro. Cómo actúa cada herramienta está en jugador.gd.

const HOMBRO: Array[Vector3] = [Vector3(0.58, -0.78, 0.0), Vector3(-0.58, -0.78, 0.0)]
const HOMBRO2 := Vector3(0.5, -0.5, 0.05)
const REPOSO := { "mano": Vector3(0.34, -0.36, -0.8), "guadana": Vector3(0.45, -0.62, -1.45), "rastrillo": Vector3(0.3, -0.62, -1.75) }
## Por dónde se agarra cada herramienta: mano (0 la derecha), sitio y dirección del mango, en las medidas de su figura.
const AGARRE := {
	"guadana": [[0, Vector3(0.004, 0, -0.42), Vector3.BACK], [1, Vector3(-0.004, -0.012, -0.74), Vector3.BACK]],
	"rastrillo": [[0, Vector3(0, 0, -0.62), Vector3.BACK], [1, Vector3(0, 0, -1.06), Vector3.BACK]],
	"aspiradora": [[0, Vector3(0, 0.29, 0.2), Vector3.BACK]],
	"petardos": [[0, Vector3(0.002, -0.12, 0.006), Vector3.UP]],
	"cortacesped": [[0, Vector3(0.3, 0.98, 1.24), Vector3.RIGHT], [1, Vector3(-0.3, 0.98, 1.24), Vector3.RIGHT]],
}
static var _fig: Dictionary = {}
static var _manos: Array[Dictionary] = []
static var _llamas: Array[Dictionary] = []
static var _tiros: Array[Node3D] = []
static var _hi := 0
static var fuera := true ## no se ve al jugador: menú

static func monta(padre: Node3D, cam: Camera3D) -> void:
	for h in Datos.d.herramientas:
		if h.id == "mano":
			continue
		var o := Modelos.nodo("util_" + h.id)
		_fig[h.id] = o
		o.set_meta("talla", o.scale)
		o.visible = false
		if not h.has("carro"):
			o.reparent(cam, false)
			_sin_sombra(o)
	for lado in ["derecha", "izquierda"]:
		var g := Modelos.nodo("mano_" + lado)
		g.reparent(cam, false)
		_sin_sombra(g)
		var piel := Modelos.parte(g, "piel") as MeshInstance3D
		var h := Skeleton3D.new() # hueso 0, la palma; 1 a 5, las falanges de cada dedo; 6 a 10, las puntas
		for i in 11:
			h.add_bone("h%d" % i)
		piel.add_child(h)
		piel.skeleton = piel.get_path_to(h)
		piel.extra_cull_margin = 1.0
		_manos.append({ "g": g, "huesos": h, "dato": piel.get_meta("dato"), "k": -1.0, "punado": Modelos.parte(g, "punado") })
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

## Dobla los dedos: 0 abiertos, 1 puño.
static func _cierra(m: Dictionary, k: float) -> void:
	if absf(k - m.k) < 0.004:
		return
	m.k = k
	for i in 4:
		_dobla(m, i, m.dato.dedos[i], Vector3(-0.12 - 1.3 * k, (1.5 - i) * 0.07 * (1.0 - k), 0), Vector3(-0.18 - 1.55 * k, 0, 0))
	_dobla(m, 4, m.dato.pulgar, Vector3(-0.3 - 0.55 * k, 0.75 - 0.95 * k, 0), Vector3(0, -0.12 - 0.75 * k, 0))

static func _dobla(m: Dictionary, i: int, d: Dictionary, a: Vector3, b: Vector3) -> void:
	var o := Vector3(d.x, d.y, d.z)
	var r: float = d.get("giro", 0.0)
	var p := o + Vector3(-sin(r), 0, -cos(r)) * float(d.l)
	var x := Transform3D(Basis(), o) * Transform3D(Basis.from_euler(a) * Basis(Vector3.UP, -r), Vector3.ZERO) * Transform3D(Basis(), -o)
	m.huesos.set_bone_pose(1 + i, x)
	m.huesos.set_bone_pose(6 + i, x * Transform3D(Basis(), p) * Transform3D(Basis.from_euler(b), Vector3.ZERO) * Transform3D(Basis(), -p))

## Cierra los guantes alrededor del mango, con los brazos saliendo de los hombros. `x`: dónde está la figura, desde la cámara.
static func _agarra(id: String, x: Transform3D) -> void:
	for q: Array in AGARRE[id]:
		var m := _manos[q[0]]
		var p: Vector3 = x * q[1]
		var ez := (HOMBRO[q[0]] - p).normalized()
		var ex: Vector3 = x.basis * q[2]
		ex = (ex - ez * ex.dot(ez)).normalized()
		var ey := ez.cross(ex)
		if ey.y < 0.0:
			ex = -ex
			ey = -ey
		m.g.transform = Transform3D(Basis(ex, ey, ez), p + ey * 0.05 + ez * 0.085)
		m.g.visible = true
		m.punado.visible = false
		_cierra(m, 0.82)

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
	for m in _manos:
		m.g.visible = id == "mano" and not fuera
	if fuera:
		return
	var o: Node3D = _fig.get(id)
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
		_agarra(id, cam.global_transform.affine_inverse() * o.transform)
		return
	if id == "petardos":
		var s := 1.0 - smoothstep(0.0, 0.35, f) if J.golpeando else 0.0
		_pon(o, Vector3(0.3, -0.3 + vaiv + resp - s * 0.04, -0.78 + s * 0.1), Vector3(-0.12 + s * 0.3, 0.16, -0.2))
		_agarra(id, o.transform)
		return
	if id == "aspiradora":
		_pon(o, Vector3(0.36, -0.4 + vaiv + resp, -0.62 + (sin(t * 60.0) * 0.004 if J.usando else 0.0)), Vector3(0.1, 0.3, 0.05))
		_agarra(id, o.transform)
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
			_cierra(_manos[i], (0.95 * smoothstep(0.2, 0.36, f) if f < 0.4 else lerpf(0.95, 0.24, smoothstep(0.72, 0.96, f))) if suya else 0.24 + 0.06 * sin(t * 1.7 + i))
			var l := 1.0 - smoothstep(0.74, 0.92, f) if suya and f > J.util.momento and J.puno >= 0 else 0.0
			var h := _manos[i].punado as MeshInstance3D
			h.visible = l > 0.0
			if h.visible:
				h.scale = Vector3.ONE * l
				h.set_instance_shader_parameter("uCampo", float(J.puno))
		return
	var gua := id == "guadana"
	var k := smoothstep(0.0, 0.16 if gua else 0.2, f) * (1.0 - smoothstep(0.66, 1.0, f)) if J.golpeando else 0.0
	var vuelta := -0.5 if gua else 0.0
	if gua and J.golpeando: # la hoja va por donde está cortando
		var a := J.giro - J.tajo(f)
		var l := J.lejos() * 0.74
		var x := J.x - sin(a) * l
		var z := J.z - cos(a) * l
		punta = cam.global_transform.affine_inverse() * Vector3(x, Mapa.alto(x, z) + J.util.alto, z)
		vuelta = lerpf(-0.5, 0.05 + J.tajo(f) * 0.35, k)
	var b := Vector3(r.x + cos(t * 4.5) * 0.01 * anda, r.y + vaiv + resp, r.z).lerp(punta, k)
	_lleva(o, b, HOMBRO2, J.util.largo, vuelta)
	_agarra(id, o.transform)
