class_name Ambiente
## Lo menudo que da vida: polen, mariposas, las briznas que saltan al cortar, las hojas y la nieve, y la luz de la cueva.
## Todo se mueve en la tarjeta a partir del reloj; aquí solo se apuntan los datos.

const BRIZNAS := 360
static var _briznas: MultiMesh
static var _n := 0
static var _caen: Node3D
static var _cueva: Array[Node3D] = []

static func material(sombra: String) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://sombras/%s.gdshader" % sombra)
	return m

static func malla(padre: Node3D, m: Mesh, sombra: String) -> MeshInstance3D:
	var o := MeshInstance3D.new()
	o.mesh = m
	o.material_override = material(sombra)
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	padre.add_child(o)
	return o

## Muchas iguales que se colocan solas en el sombreador: se dibujan siempre.
static func racimo(padre: Node3D, mm: MultiMesh, sombra: String) -> MultiMeshInstance3D:
	var o := MultiMeshInstance3D.new()
	o.multimesh = mm
	o.material_override = material(sombra)
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.custom_aabb = AABB(Vector3(-400, -100, -400), Vector3(800, 300, 800))
	padre.add_child(o)
	return o

static func copias(m: Mesh, n: int, dato: Callable, sitio := Callable()) -> MultiMesh:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.mesh = m
	mm.instance_count = n
	for i in n:
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, sitio.call(i) if sitio.is_valid() else Vector3.ZERO))
		mm.set_instance_custom_data(i, dato.call(i))
	return mm

static func _tri(p: Array) -> ArrayMesh:
	var v := PackedVector3Array()
	for i in range(0, p.size(), 3):
		v.append(Vector3(p[i], p[i + 1], p[i + 2]))
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = v
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m

static func _cuadro() -> ArrayMesh:
	return _tri([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0])

static func hoja() -> ArrayMesh:
	return _tri([-1, 0, 0, 0, 0.55, 0.25, 0, -0.55, 0.25, 1, 0, 0, 0, -0.55, 0.25, 0, 0.55, 0.25])

static func monta(padre: Node3D) -> void:
	var r := RandomNumberGenerator.new()
	r.seed = 5
	var azar := func(_i: int) -> Color: return Color(r.randf(), r.randf(), r.randf(), r.randf())
	racimo(padre, copias(_cuadro(), 220, azar), "polen")
	racimo(padre, copias(_tri([0, 0, -0.5, 1, 0, -0.75, 0.75, 0, 0.55, 0, 0, -0.5, 0.75, 0, 0.55, 0, 0, 0.35, 0, 0, -0.5, -1, 0, -0.75, -0.75, 0, 0.55, 0, 0, -0.5, -0.75, 0, 0.55, 0, 0, 0.35]), 70, azar, func(_i: int) -> Vector3:
		var q: Dictionary = Mapa.regiones[r.randi() % 6]
		var x := r.randf_range(q.x0 + 2.0, q.x1 - 2.0)
		var z := r.randf_range(q.z0 + 2.0, q.z1 - 2.0)
		return Vector3(x, Mapa.alto(x, z) + 1.0, z)), "mariposa")
	_caen = racimo(padre, copias(hoja(), 520, azar), "caen")
	_briznas = MultiMesh.new()
	_briznas.transform_format = MultiMesh.TRANSFORM_3D
	_briznas.mesh = _tri([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0])
	_briznas.instance_count = BRIZNAS
	for i in BRIZNAS:
		_briznas.set_instance_transform(i, Transform3D(Vector3.ZERO, Vector3.ZERO, Vector3(-99, 0, 0), Vector3.ZERO))
	racimo(padre, _briznas, "brizna")
	# la cueva: motas que flotan y charcos de luz bajo las setas y los cristales
	_cueva.append(racimo(padre, copias(_cuadro(), 150, azar, func(_i: int) -> Vector3:
		var x := r.randf_range(-92.0, -32.0)
		var z := r.randf_range(53.0, 104.0)
		return Vector3(x, Mapa.alto(x, z) + r.randf_range(0.6, 5.0), z)), "mota"))
	var l: Array = Datos.d.charcos
	var p := PlaneMesh.new()
	p.size = Vector2(2, 2)
	_cueva.append(racimo(padre, copias(p, l.size(), func(i: int) -> Color: return Color(l[i][2], l[i][3], 0, 0), func(i: int) -> Vector3: return Vector3(l[i][0], Mapa.alto(l[i][0], l[i][1]) + 0.05, l[i][1])), "charco"))

## Salta un puñado de briznas del color del campo c, según cuántas matas se han cortado.
static func trozos(x: float, z: float, matas: int, c: int) -> void:
	var k := mini(36, 3 + roundi(2.0 * sqrt(matas)))
	var radio := 0.1 + 0.1 * sqrt(matas)
	var y := Mapa.alto(x, z) + 0.42
	for i in k:
		var a := randf() * TAU
		var d := sqrt(randf()) * radio
		var v := 0.5 + randf() * 1.3
		_briznas.set_instance_transform(_n, Transform3D(Vector3(x + cos(a) * d, y, z + sin(a) * d), Vector3(cos(a) * v, 1.7 + randf() * 1.9, sin(a) * v), Vector3(Luz.t + randf() * 0.06, c, randf()), Vector3.ZERO))
		_n = (_n + 1) % BRIZNAS

static func dibuja(cam: Vector3) -> void:
	var cerca := Vector2(cam.x + 62.0, cam.z - 78.0).length() < 60.0
	for o in _cueva:
		o.visible = cerca
	_caen.visible = Luz.oscuro < 0.3
