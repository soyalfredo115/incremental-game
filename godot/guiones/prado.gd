class_name Prado
## La hierba corta que cubre el suelo alrededor de la cámara. No se corta: es paisaje. Son baldosas de 6 m que se van
## moviendo con el jugador; cada brizna saca su sitio de una cuenta fija (sombras/prado.gdshader), así que no salta.

const L := 6.0
static var _baldosas: Array[MultiMeshInstance3D] = []
static var _cerca: MultiMesh
static var _lejos: MultiMesh
static var _mat: ShaderMaterial
static var _padre: Node3D
static var _r := 32.0
static var _donde := Vector2i(99999, 0)

static func monta(padre: Node3D) -> void:
	_padre = padre
	_mat = ShaderMaterial.new()
	_mat.shader = load("res://sombras/prado.gdshader")
	_mat.set_shader_parameter("uPrado", load("res://datos/prado.png"))
	_cerca = _racimo("prado0")
	_lejos = _racimo("prado1")

static func _racimo(forma: String) -> MultiMesh:
	var m := MultiMesh.new()
	m.transform_format = MultiMesh.TRANSFORM_3D
	m.mesh = Modelos.forma(forma)
	m.instance_count = 400
	for i in 400:
		m.set_instance_transform(i, Transform3D.IDENTITY)
	return m

static func radio(r: float) -> void:
	_r = r
	_mat.set_shader_parameter("uRadio", r)
	var k := int(ceil((r + 4.0) / L)) * 2 + 1
	for b in _baldosas:
		b.queue_free()
	_baldosas.clear()
	for i in k * k:
		var o := MultiMeshInstance3D.new()
		o.multimesh = _lejos
		o.material_override = _mat
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		o.custom_aabb = AABB(Vector3(0, -4, 0), Vector3(L, 9, L))
		_padre.add_child(o)
		_baldosas.append(o)
	_donde = Vector2i(99999, 0)

static func dibuja(cam: Vector3) -> void:
	var a := Vector2i(floori(cam.x / L), floori(cam.z / L))
	var lado := int(sqrt(_baldosas.size()))
	if a != _donde:
		_donde = a
		for j in lado:
			for i in lado:
				var o := _baldosas[j * lado + i]
				var px := (a.x + i - lado / 2) * L
				var pz := (a.y + j - lado / 2) * L
				var y := Mapa.alto(px + 3.0, pz + 3.0)
				o.position = Vector3(px, 0.0, pz)
				o.custom_aabb = AABB(Vector3(0, y - 3.0, 0), Vector3(L, 7, L))
	for o in _baldosas:
		var d := Vector2(o.position.x + 3.0 - cam.x, o.position.z + 3.0 - cam.z).length()
		o.visible = d < _r + 4.3
		o.multimesh = _cerca if d < 11.0 else _lejos
