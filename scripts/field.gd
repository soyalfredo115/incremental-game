class_name Field
extends Node3D
## El mapa completo: una cuadrícula de zonas separadas por vallas.

signal blades_cut(amount: int)
signal zone_finished(zone: Zone)
signal zone_unlocked(zone: Zone)

const FENCE_MARGIN := 0.6

@export var zone_data: Array[ZoneData] = []
@export var columns := 3
## Tamaño de cada zona en metros. Tiene que ser múltiplo de 4.
@export var zone_size := Vector2(60, 48)
@export var start_zone := 4
## Precio de la primera zona que se abre, la segunda, etc., sea cual sea.
@export var unlock_costs: Array[int] = [100_000, 400_000, 1_000_000, 2_000_000, 3_500_000]
## A partir de esta fracción cortada, lo que queda en la zona cae solo.
@export_range(0.5, 1.0) var auto_finish_at := 0.97
@export var grass_shader: Shader
@export var ground_shader: Shader
@export var wood: Material
@export var trunk: Material
@export var leaves: Material

var zones: Array[Zone] = []
var bounds: Rect2

## Cada valla: {"node": Node3D, "a": Zone, "b": Zone o null si da al exterior}.
var _fences: Array[Dictionary] = []
var _signs: Dictionary[Zone, Label3D] = {}
var _next_detail := 0


func _ready() -> void:
	var rows := ceili(float(zone_data.size()) / columns)
	bounds = Rect2(-zone_size * Vector2(columns, rows) * 0.5, zone_size * Vector2(columns, rows))
	var library := GrassLibrary.new()
	for i in zone_data.size():
		var corner := bounds.position + Vector2(i % columns, floori(float(i) / columns)) * zone_size
		var zone := Zone.new()
		zone.setup(zone_data[i], Rect2(corner, zone_size), library, grass_shader, ground_shader)
		zone.unlocked = i == start_zone
		zone.blades_cut.connect(blades_cut.emit)
		zone.finished.connect(zone_finished.emit)
		add_child(zone)
		zones.append(zone)
		_add_sign(zone)
	_build_fences()
	_plant_trees()
	_refresh_signs()
	update_detail(Vector3(zones[start_zone].rect.get_center().x, 0, zones[start_zone].rect.get_center().y))


## Una zona por fotograma: basta y no se nota.
func _process(_delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if camera:
		zones[_next_detail].update_detail(camera.global_position)
		_next_detail = (_next_detail + 1) % zones.size()


func update_detail(from: Vector3) -> void:
	for zone in zones:
		zone.update_detail(from)


func total_blades() -> int:
	return zones.reduce(func(sum: int, zone: Zone) -> int: return sum + zone.total_blades, 0)


func zone_at(point: Vector2) -> Zone:
	for zone in zones:
		if zone.rect.has_point(point):
			return zone
	return null


## Mueve de `from` a `to` resbalando por las vallas.
func slide(from: Vector2, to: Vector2) -> Vector2:
	var result := from
	if _is_free(Vector2(to.x, result.y)):
		result.x = to.x
	if _is_free(Vector2(result.x, to.y)):
		result.y = to.y
	return result


func cut_segment(from: Vector3, to: Vector3, radius: float) -> int:
	var a := Vector2(from.x, from.z)
	var b := Vector2(to.x, to.z)
	var area := Rect2(a, Vector2.ZERO).expand(b).grow(radius)
	var fallen := 0
	for zone in zones:
		if zone.unlocked and zone.rect.intersects(area):
			fallen += zone.cut_segment(a, b, radius)
			if zone.progress() >= auto_finish_at and zone.cut_blades < zone.total_blades:
				zone.finish(b)
	return fallen


## Zona cerrada que hay justo al otro lado de la valla, si la hay.
func locked_zone_near(point: Vector2, reach: float) -> Zone:
	for zone in zones:
		if zone.unlocked or not zone.rect.grow(reach).has_point(point):
			continue
		# Por la esquina no vale: tiene que compartir valla.
		var beside_x := point.x >= zone.rect.position.x and point.x <= zone.rect.end.x
		var beside_y := point.y >= zone.rect.position.y and point.y <= zone.rect.end.y
		if beside_x or beside_y:
			return zone
	return null


func next_cost() -> int:
	var opened := zones.filter(func(zone: Zone) -> bool: return zone.unlocked).size() - 1
	return unlock_costs[clampi(opened, 0, unlock_costs.size() - 1)]


func unlock(zone: Zone) -> void:
	zone.unlocked = true
	for fence in _fences:
		if fence["b"] != null and fence["a"].unlocked and fence["b"].unlocked and not fence.has("open"):
			fence["open"] = true
			var node: Node3D = fence["node"]
			var tween := create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_IN)
			tween.tween_property(node, "position:y", -1.2, 0.7)
			tween.tween_callback(node.queue_free)
	_refresh_signs()
	zone_unlocked.emit(zone)


func _is_free(point: Vector2) -> bool:
	if not bounds.grow(-FENCE_MARGIN).has_point(point):
		return false
	for zone in zones:
		if not zone.unlocked and zone.rect.grow(FENCE_MARGIN).has_point(point):
			return false
	return true


func _add_sign(zone: Zone) -> void:
	var label := Label3D.new()
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.font_size = 96
	label.outline_size = 28
	label.pixel_size = 0.022
	label.outline_modulate = Color(0.07, 0.17, 0.05, 0.9)
	var center := zone.rect.get_center()
	label.position = Vector3(center.x, 5.0, center.y)
	add_child(label)
	_signs[zone] = label


func _refresh_signs() -> void:
	for zone in _signs:
		_signs[zone].visible = not zone.unlocked
		_signs[zone].text = "%s\n%s" % [zone.data.name, Format.number(next_cost())]


func _build_fences() -> void:
	var picket := BoxMesh.new()
	picket.size = Vector3(0.16, 1.0, 0.05)
	for i in zones.size():
		var zone := zones[i]
		var r := zone.rect
		var corner := r.position + Vector2(r.size.x, 0)
		var below := r.position + Vector2(0, r.size.y)
		var right := zones[i + 1] if i % columns < columns - 1 and i + 1 < zones.size() else null
		var under := zones[i + columns] if i + columns < zones.size() else null
		_fence(corner, r.end, zone, right, picket)
		_fence(below, r.end, zone, under, picket)
		if i % columns == 0:
			_fence(r.position, below, zone, null, picket)
		if i < columns:
			_fence(r.position, corner, zone, null, picket)


func _fence(from: Vector2, to: Vector2, a: Zone, b: Zone, picket: Mesh) -> void:
	var run := to - from
	var root := Node3D.new()
	root.position = Vector3(from.x, 0, from.y)
	root.rotation.y = -run.angle()
	add_child(root)
	for height: float in [0.35, 0.75]:
		var rail := BoxMesh.new()
		rail.size = Vector3(run.length(), 0.09, 0.05)
		_add_mesh(root, rail, wood, Vector3(run.length() * 0.5, height, 0))
	var count := roundi(run.length() / 0.45)
	var places: Array[Transform3D] = []
	for i in count + 1:
		places.append(Transform3D(Basis.IDENTITY, Vector3(run.length() * i / count, 0.5, 0)))
	_add_many(root, picket, wood, places)
	_fences.append({"node": root, "a": a, "b": b})


func _plant_trees() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 11
	var ring := bounds.grow(7.0)
	var corners: Array[Vector2] = [
		ring.position, Vector2(ring.end.x, ring.position.y), ring.end, Vector2(ring.position.x, ring.end.y)]
	var trunks: Array[Transform3D] = []
	var crowns: Array[Transform3D] = []
	for side in 4:
		var from := corners[side]
		var run := corners[(side + 1) % 4] - from
		var count := roundi(run.length() / 9.0)
		for i in count:
			var outward := run.orthogonal().normalized() * rng.randf_range(0.0, 6.0)
			var at := from + run * (i + rng.randf_range(0.0, 0.7)) / count + outward
			var height := rng.randf_range(2.4, 4.2)
			var foot := Vector3(at.x, 0, at.y)
			trunks.append(Transform3D(Basis.from_scale(Vector3(1, height, 1)), foot + Vector3.UP * height * 0.5))
			for j in 4:
				var offset := Vector3(
					rng.randf_range(-1.3, 1.3), height + rng.randf_range(0.3, 2.2), rng.randf_range(-1.3, 1.3))
				var radius := rng.randf_range(1.3, 2.2)
				crowns.append(Transform3D(Basis.from_scale(Vector3(1, 0.9, 1) * radius), foot + offset))
	var stem := CylinderMesh.new()
	stem.top_radius = 0.22
	stem.bottom_radius = 0.36
	stem.height = 1.0
	var crown := SphereMesh.new()
	crown.radius = 1.0
	crown.height = 2.0
	crown.radial_segments = 14
	crown.rings = 7
	_add_many(self, stem, trunk, trunks)
	_add_many(self, crown, leaves, crowns)


## Dibuja muchas copias de una malla de una sola vez.
func _add_many(parent: Node3D, mesh: Mesh, material: Material, places: Array[Transform3D]) -> void:
	var multimesh := MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = mesh
	multimesh.instance_count = places.size()
	for i in places.size():
		multimesh.set_instance_transform(i, places[i])
	var node := MultiMeshInstance3D.new()
	node.multimesh = multimesh
	node.material_override = material
	parent.add_child(node)


func _add_mesh(parent: Node3D, mesh: Mesh, material: Material, at: Vector3) -> void:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.material_override = material
	node.position = at
	parent.add_child(node)
