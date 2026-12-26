class_name Faros
## Cuando a un campo le queda muy poco, un rayo de luz marca cada mata que falta y cada bala por vender.

const POCAS := 60
const TOPE := 72
static var _mm: MultiMesh
static var _reloj := 0.0

static func monta(padre: Node3D) -> void:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-1, 0, 0), Vector3(1, 0, 0), Vector3(1, 1, 0), Vector3(-1, 0, 0), Vector3(1, 1, 0), Vector3(-1, 1, 0)])
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	_mm = MultiMesh.new()
	_mm.transform_format = MultiMesh.TRANSFORM_3D
	_mm.mesh = m
	_mm.instance_count = TOPE
	_mm.visible_instance_count = 0
	var o := MultiMeshInstance3D.new()
	o.multimesh = _mm
	o.material_override = ShaderMaterial.new()
	o.material_override.shader = load("res://sombras/faro.gdshader")
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.custom_aabb = AABB(Vector3(-600, -100, -600), Vector3(1200, 300, 1200))
	padre.add_child(o)

## Las matas que faltan en ese campo, si son pocas. Se buscan una vez y luego solo se van tachando.
static func faltan(q: Dictionary) -> PackedInt32Array:
	var n: int = q.plantadas + q.sueltas
	if q.hecho or n < 1 or n > POCAS:
		q.erase("faros")
		return PackedInt32Array()
	var l := PackedInt32Array()
	if q.has("faros"):
		for i: int in q.faros:
			if Matas.estado[i] != Matas.FUERA:
				l.append(i)
	else:
		for est: int in [Matas.PLANTADA, Matas.SUELTA]:
			var i := Matas.estado.find(est, q.primera)
			while i >= 0 and i < q.primera + int(q.total):
				l.append(i)
				i = Matas.estado.find(est, i + 1)
	q.faros = l
	return l

static func anda(dt: float) -> void:
	_reloj -= dt
	if _reloj > 0.0:
		return
	_reloj = 0.25
	var n := 0
	for q in Mapa.campos:
		for i in faltan(q):
			n = _pon(n, Matas.x[i], Matas.z[i], 0.0, 0.16)
	for b in Cosas.balas:
		if Bichos.apremia(b.carga):
			n = _pon(n, b.x, b.z, 0.3, 0.4)
	_mm.visible_instance_count = n

static func _pon(n: int, x: float, z: float, y: float, ancho: float) -> int:
	if n >= TOPE:
		return n
	_mm.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3.ONE * ancho), Vector3(x, Mapa.alto(x, z) + y, z)))
	return n + 1
