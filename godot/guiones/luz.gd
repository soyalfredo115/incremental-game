class_name Luz
## El reloj de los dibujos, el sol, el cielo y las estaciones. Todo son unos pocos números que leen todos los sombreadores
## (Ajustes del proyecto → Globales de sombreador). Cada vuelta al mapa lo viste de otra estación, en unos segundos.

static var t := 0.0
static var oscuro := 0.0
static var _sol: DirectionalLight3D
static var _final: ShaderMaterial
static var _cielo: MeshInstance3D
static var _es: Dictionary
static var _de: Dictionary
static var _va := 1.0
static var _meta := -1
static var _paleta: Image
static var _paleta_tex: ImageTexture
const SOL := Vector3(0.62, 0.56, 0.42)
const NIEBLA := Vector3(0.50, 0.78, 0.92)

static func pon(que: String, v: Variant) -> void:
	RenderingServer.global_shader_parameter_set(que, v)

static func _v4(v: Vector3, w := 0.0) -> Vector4:
	return Vector4(v.x, v.y, v.z, w)

static func monta(padre: Node3D, cam: Camera3D) -> void:
	_paleta = Image.create_empty(Mapa.campos.size(), 2, false, Image.FORMAT_RGBAF)
	_paleta_tex = ImageTexture.create_from_image(_paleta)
	pon("uPaleta", _paleta_tex.get_rid())
	var s := SOL.normalized()
	pon("uSol", _v4(s))
	_sol = DirectionalLight3D.new()
	_sol.basis = Basis.looking_at(-s)
	_sol.shadow_enabled = true
	_sol.shadow_bias = 0.04
	_sol.shadow_normal_bias = 1.2
	_sol.shadow_blur = 1.2
	_sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	_sol.directional_shadow_split_1 = 0.3
	_sol.directional_shadow_blend_splits = true
	_sol.directional_shadow_fade_start = 0.55
	padre.add_child(_sol)
	var e := WorldEnvironment.new()
	e.environment = Environment.new()
	e.environment.background_mode = Environment.BG_COLOR
	e.environment.background_color = Color(0.5, 0.78, 0.92)
	e.environment.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	e.environment.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	e.environment.tonemap_mode = Environment.TONE_MAPPER_LINEAR # lo hace sombras/final.gdshader
	padre.add_child(e)
	var bola := SphereMesh.new()
	bola.radius = 680.0
	bola.height = 1360.0
	bola.radial_segments = 48
	bola.rings = 24
	_cielo = _malla(bola, "cielo")
	_cielo.material_override.render_priority = 100
	padre.add_child(_cielo)
	var q := QuadMesh.new()
	var f := _malla(q, "final")
	_final = f.material_override
	_final.render_priority = -128
	f.extra_cull_margin = 16000.0
	f.position.z = -1.0
	cam.add_child(f)
	_es = Datos.d.estaciones[0].duplicate(true)
	estacion(0, true)

static func _malla(m: Mesh, sombra: String) -> MeshInstance3D:
	var o := MeshInstance3D.new()
	o.mesh = m
	o.material_override = ShaderMaterial.new()
	o.material_override.shader = load("res://sombras/%s.gdshader" % sombra)
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return o

static func calidad(cal: Dictionary) -> void:
	_sol.shadow_enabled = cal.sombra > 0.0
	_sol.directional_shadow_max_distance = maxf(cal.sombra, 10.0)
	_final.set_shader_parameter("uBrillo", cal.brillo)

## Pone la estación n (0 a 3). `ya`: sin transición.
static func estacion(n: int, ya := false) -> void:
	if n == _meta and not ya:
		return
	_meta = n
	if ya:
		_es = Datos.d.estaciones[n].duplicate(true)
		_va = 1.0
		pon("uCae", float(_es.cae))
		_aplica()
	else:
		_de = _es.duplicate(true)
		_va = 0.0

static func _entre(k: float) -> void:
	var b: Dictionary = Datos.d.estaciones[_meta]
	for c in _es:
		if _es[c] is Array:
			for i in 3:
				_es[c][i] = lerpf(_de[c][i], b[c][i], k)
		elif _es[c] is float:
			_es[c] = lerpf(_de[c], b[c], k)

static func _tine(a: Vector3, tinte: Vector3, k: float) -> Vector3:
	return a.lerp(tinte * (a.x * 0.35 + a.y * 0.55 + a.z * 0.1), k)

static func _aplica() -> void:
	var raso := Datos.rgb(_es.raso)
	var niebla := NIEBLA.lerp(raso, _es.k * 0.45)
	var sol: Vector3 = Datos.rgb(_es.sol) * _es.fuerza / PI
	var cielo: Vector3 = Datos.rgb(_es.cielo) * _es.luz / PI
	var suelo: Vector3 = Datos.rgb(_es.suelo) * _es.luz / PI
	if oscuro > 0.0: # en la cueva casi no entra luz
		sol *= 1.0 - oscuro * 0.97
		cielo = cielo.lerp(Vector3(0.24, 0.36, 0.74) * 0.42, oscuro)
		suelo = suelo.lerp(Vector3(0.05, 0.24, 0.30), oscuro)
		niebla = niebla.lerp(Vector3(0.012, 0.03, 0.085), oscuro)
	pon("uNiebla", _v4(niebla, 1.0))
	pon("uLuzSol", _v4(sol))
	pon("uLuzCielo", _v4(cielo))
	pon("uLuzSuelo", _v4(suelo))
	pon("uCenit", _v4(Datos.rgb(_es.cenit)))
	pon("uRaso", _v4(raso, _es.nubes))
	pon("uEst", _v4(Datos.rgb(_es.tinte), _es.k))
	pon("uEst2", _v4(Datos.rgb(_es.tinte2)))
	for q in Mapa.campos:
		var k: float = 0.0 if q.fijo or q.luce else _es.matak # el corazón del laberinto es siempre de oro
		var a := _tine(Datos.rgb(q.base), Datos.rgb(_es.mata0), k)
		var b := _tine(Datos.rgb(q.punta), Datos.rgb(_es.mata1), k)
		_paleta.set_pixel(q.i, 0, Color(a.x, a.y, a.z))
		_paleta.set_pixel(q.i, 1, Color(b.x, b.y, b.z, 1.0 if q.luce else 0.0))
	_paleta_tex.update(_paleta)

static func anda(dt: float) -> void:
	t += dt
	pon("uT", t)
	if _va < 1.0:
		_va = minf(1.0, _va + dt / 5.0)
		_entre(smoothstep(0.0, 1.0, _va))
		pon("uCae", float(Datos.d.estaciones[_meta].cae) if _va > 0.4 else 0.0)
		_aplica()

static func dibuja(cam: Camera3D) -> void:
	var p := cam.global_position
	_cielo.position = p
	var o := smoothstep(0.5, 9.0, p.z - 50.0) if Mapa.en_cueva(p.x, p.z) else 0.0
	if absf(o - oscuro) > 0.004 or (o == 0.0 and oscuro != 0.0):
		oscuro = o
		_aplica()
	_final.set_shader_parameter("uDentro", oscuro)
	var s := SOL.normalized()
	var de_cara := -cam.global_basis.z.dot(s)
	if de_cara > 0.02:
		var v := cam.unproject_position(p + s * 50.0) / Vector2(cam.get_viewport().get_visible_rect().size)
		_final.set_shader_parameter("uSolP", Vector3(v.x, 1.0 - v.y, smoothstep(0.02, 0.45, de_cara)))
	else:
		_final.set_shader_parameter("uSolP", Vector3(0.5, 1.5, 0.0))
