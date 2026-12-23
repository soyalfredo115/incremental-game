class_name Zone
extends Node3D
## Una zona del mapa: su césped y qué parte está cortada.
##
## El estado "cortado" vive en una textura pequeña (cut_map) que leen los
## shaders, así que cortar cuesta lo mismo por muchas briznas que haya.

signal blades_cut(amount: int)
signal finished(zone: Zone)

const CELL := GrassLibrary.CELL
const CELLS_PER_TILE := GrassLibrary.CELLS_PER_TILE
const GROWN := 1000.0

var data: ZoneData
## Rectángulo que ocupa en el mapa (x, z).
var rect: Rect2
var unlocked := false
var total_blades := 0
var cut_blades := 0

var _library: GrassLibrary
var _tile_count: Vector2i
var _tiles: Array[MultiMeshInstance3D] = []
var _variants := PackedByteArray()
var _materials: Array[ShaderMaterial] = []
var _cols: int
var _rows: int
var _empty_pixels: PackedByteArray
var _pixels: PackedByteArray
var _image: Image
var _texture: ImageTexture
var _dirty := false
var _leftovers := PackedInt32Array()
var _finishing := false
var _grow_front := GROWN


func setup(zone_data: ZoneData, zone_rect: Rect2, library: GrassLibrary,
		grass_shader: Shader, ground_shader: Shader) -> void:
	data = zone_data
	rect = zone_rect
	_library = library
	_tile_count = Vector2i((rect.size / GrassLibrary.TILE).round())
	_cols = _tile_count.x * CELLS_PER_TILE
	_rows = _tile_count.y * CELLS_PER_TILE
	position = Vector3(rect.position.x, 0, rect.position.y)

	# Sin cortar y sin peinar: 128 equivale a dirección cero.
	_image = Image.create_empty(_cols, _rows, false, Image.FORMAT_RGBA8)
	_image.fill(Color8(0, 128, 128, 255))
	_empty_pixels = _image.get_data()
	_pixels = _empty_pixels.duplicate()
	_texture = ImageTexture.create_from_image(_image)

	var grass := _make_material(grass_shader)
	_plant(grass)
	_plant_flowers(_make_flower_material(grass_shader))
	_lay_ground(_make_material(ground_shader))


func _process(delta: float) -> void:
	if is_growing():
		_set_grow_front(_grow_front + delta * 26.0)
		if _grow_front > rect.size.length() * 0.5 + 4.0:
			_set_grow_front(GROWN)
	if _finishing:
		_drop_leftovers(delta)
	if _dirty:
		_dirty = false
		_image.set_data(_cols, _rows, false, Image.FORMAT_RGBA8, _pixels)
		_texture.update(_image)


func progress() -> float:
	return float(cut_blades) / maxi(total_blades, 1)


func is_growing() -> bool:
	return _grow_front < GROWN


## Elige el nivel de detalle de cada baldosa según lo lejos que esté la cámara.
func update_detail(camera_position: Vector3) -> void:
	var center := Vector3(GrassLibrary.TILE * 0.5, 0, GrassLibrary.TILE * 0.5)
	var local := camera_position - position - center
	for i in _tiles.size():
		var tile := _tiles[i]
		var level := GrassLibrary.level_for(tile.position.distance_to(local))
		var wanted: MultiMesh = _library.tiles[_variants[i]][level]
		if tile.multimesh != wanted:
			tile.multimesh = wanted


## Corta todo lo que hay a menos de `radius` del segmento a-b (x, z del mapa).
## Devuelve cuántas briznas cayeron.
func cut_segment(a: Vector2, b: Vector2, radius: float) -> int:
	if _finishing or is_growing() or a.distance_squared_to(b) < 0.000001:
		return 0
	a -= rect.position
	b -= rect.position
	var ab := b - a
	var dir := ab.normalized()
	var green := roundi((dir.x * 0.5 + 0.5) * 255.0)
	var blue := roundi((dir.y * 0.5 + 0.5) * 255.0)
	var length_sq := ab.length_squared()
	var radius_sq := radius * radius
	var x0 := maxi(floori((minf(a.x, b.x) - radius) / CELL), 0)
	var x1 := mini(ceili((maxf(a.x, b.x) + radius) / CELL), _cols - 1)
	var y0 := maxi(floori((minf(a.y, b.y) - radius) / CELL), 0)
	var y1 := mini(ceili((maxf(a.y, b.y) + radius) / CELL), _rows - 1)
	var fallen := 0
	for y in range(y0, y1 + 1):
		var pz := (y + 0.5) * CELL
		for x in range(x0, x1 + 1):
			var p := Vector2((x + 0.5) * CELL, pz)
			var t := clampf((p - a).dot(ab) / length_sq, 0.0, 1.0)
			if p.distance_squared_to(a + ab * t) > radius_sq:
				continue
			var pixel := (y * _cols + x) * 4
			if _pixels[pixel] == 0:
				_pixels[pixel] = 255
				fallen += _blades_at(x, y)
			# Lo ya cortado también se vuelve a peinar.
			_pixels[pixel + 1] = green
			_pixels[pixel + 2] = blue
			_dirty = true
	_register(fallen)
	return fallen


## Tira el césped que queda, empezando por lo más cercano a `from`.
func finish(from: Vector2) -> void:
	if _finishing:
		return
	_finishing = true
	var origin := (from - rect.position) / CELL
	# La distancia va en la parte alta del número para ordenar sin función propia.
	var keys := PackedInt64Array()
	for cell in _cols * _rows:
		if _pixels[cell * 4] == 0:
			var at := Vector2(cell % _cols, floori(float(cell) / _cols))
			keys.append((roundi(origin.distance_to(at)) << 32) | cell)
	keys.sort()
	keys.reverse()
	_leftovers.resize(keys.size())
	for i in keys.size():
		_leftovers[i] = keys[i] & 0xffffffff


func regrow() -> void:
	_finishing = false
	_leftovers.clear()
	cut_blades = 0
	_pixels = _empty_pixels.duplicate()
	_dirty = true
	_set_grow_front(0.0)


func _drop_leftovers(delta: float) -> void:
	var count := mini(_leftovers.size(), maxi(1, roundi(_cols * _rows * 0.025 * delta)))
	var fallen := 0
	for i in count:
		var cell := _leftovers[_leftovers.size() - 1 - i]
		_pixels[cell * 4] = 255
		fallen += _blades_at(cell % _cols, floori(float(cell) / _cols))
	_leftovers.resize(_leftovers.size() - count)
	_dirty = true
	_register(fallen)
	if _leftovers.is_empty():
		_finishing = false
		finished.emit(self)


func _register(fallen: int) -> void:
	if fallen > 0:
		cut_blades += fallen
		blades_cut.emit(fallen)


func _blades_at(x: int, y: int) -> int:
	var tile := floori(float(y) / CELLS_PER_TILE) * _tile_count.x + floori(float(x) / CELLS_PER_TILE)
	return _library.patterns[_variants[tile]][(y % CELLS_PER_TILE) * CELLS_PER_TILE + x % CELLS_PER_TILE]


func _set_grow_front(value: float) -> void:
	_grow_front = value
	for material in _materials:
		material.set_shader_parameter("grow_front", value)


func _plant(material: ShaderMaterial) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(rect.position)
	var size := GrassLibrary.TILE
	for y in _tile_count.y:
		for x in _tile_count.x:
			var variant := rng.randi() % GrassLibrary.VARIANTS
			_variants.append(variant)
			var tile := MultiMeshInstance3D.new()
			tile.multimesh = _library.tiles[variant][GrassLibrary.LODS.size() - 1]
			tile.material_override = material
			tile.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			tile.position = Vector3(x, 0, y) * size
			tile.custom_aabb = AABB(Vector3(-0.6, 0, -0.6), Vector3(size + 1.2, 1.4, size + 1.2))
			add_child(tile)
			_tiles.append(tile)
	total_blades = _tiles.size() * _library.blades_per_tile


func _plant_flowers(material: ShaderMaterial) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(rect.end)
	var points := PackedVector2Array()
	for i in data.flowers:
		points.append(Vector2(rng.randf(), rng.randf()) * rect.size)
	var node := MultiMeshInstance3D.new()
	node.multimesh = GrassLibrary.scatter(GrassLibrary.make_flower(), points, rng)
	node.material_override = material
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)


func _lay_ground(material: ShaderMaterial) -> void:
	var plane := PlaneMesh.new()
	plane.size = rect.size
	var node := MeshInstance3D.new()
	node.mesh = plane
	node.material_override = material
	node.position = Vector3(rect.size.x, 0, rect.size.y) * 0.5
	add_child(node)


func _make_flower_material(shader: Shader) -> ShaderMaterial:
	var material := _make_material(shader)
	material.set_shader_parameter("use_vertex_color", true)
	material.set_shader_parameter("stubble", 0.0)
	return material


func _make_material(shader: Shader) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = shader
	material.set_shader_parameter("cut_map", _texture)
	material.set_shader_parameter("zone_origin", rect.position)
	material.set_shader_parameter("zone_size", rect.size)
	material.set_shader_parameter("base_color", data.base_color)
	material.set_shader_parameter("tip_color", data.tip_color)
	material.set_shader_parameter("dry_color", data.dry_color)
	material.set_shader_parameter("cut_color", data.cut_color)
	material.set_shader_parameter("height_scale", data.height)
	_materials.append(material)
	return material
