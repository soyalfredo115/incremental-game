class_name GrassLibrary
extends RefCounted
## Baldosas de césped que se comparten por todo el mapa.
##
## Solo se guardan unas pocas baldosas distintas en memoria y cada una se
## repite cientos de veces. Cada baldosa tiene varios niveles de detalle: de
## lejos hay menos briznas, pero más anchas, para que se vea igual de tupido.

const TILE := 4.0
const CELL := 0.08
const CELLS_PER_TILE := 50
const VARIANTS := 4
const BLADES_PER_TUFT := 7
const TUFTS_PER_M2 := 110.0
const BLADES_PER_M2 := TUFTS_PER_M2 * BLADES_PER_TUFT
const BLADE_HEIGHT := 0.5
## Distancia hasta la que se usa cada nivel, en metros.
const LOD_DISTANCES: Array[float] = [11.0, 26.0, 60.0, INF]
## Matas por m², briznas por mata, anchura relativa y si la brizna se curva.
const LODS: Array[Dictionary] = [
	{"density": TUFTS_PER_M2, "blades": BLADES_PER_TUFT, "width": 1.0, "curved": true},
	{"density": 55.0, "blades": 6, "width": 2.2, "curved": true},
	{"density": 16.0, "blades": 5, "width": 6.5, "curved": false},
	{"density": 5.0, "blades": 5, "width": 14.0, "curved": false},
]

## tiles[variante][nivel] -> MultiMesh
var tiles: Array[Array] = []
## Briznas en cada celda de corte, por variante.
var patterns: Array[PackedByteArray] = []
var blades_per_tile := 0


func _init() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	var tufts: Array[ArrayMesh] = []
	for lod in LODS:
		tufts.append(_make_tuft(rng, lod))
	blades_per_tile = roundi(TILE * TILE * TUFTS_PER_M2) * BLADES_PER_TUFT
	for variant in VARIANTS:
		var pattern := PackedByteArray()
		pattern.resize(CELLS_PER_TILE * CELLS_PER_TILE)
		var levels: Array[MultiMesh] = []
		for level in LODS.size():
			var count := roundi(TILE * TILE * LODS[level]["density"])
			var points := PackedVector2Array()
			for i in count:
				points.append(Vector2(rng.randf(), rng.randf()) * TILE)
			levels.append(scatter(tufts[level], points, rng))
			if level == 0:
				for p in points:
					var col := mini(floori(p.x / CELL), CELLS_PER_TILE - 1)
					var row := mini(floori(p.y / CELL), CELLS_PER_TILE - 1)
					pattern[row * CELLS_PER_TILE + col] += BLADES_PER_TUFT
		tiles.append(levels)
		patterns.append(pattern)


static func level_for(distance: float) -> int:
	for level in LOD_DISTANCES.size():
		if distance < LOD_DISTANCES[level]:
			return level
	return LOD_DISTANCES.size() - 1


static func scatter(mesh: Mesh, points: PackedVector2Array, rng: RandomNumberGenerator) -> MultiMesh:
	var multimesh := MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = mesh
	multimesh.instance_count = points.size()
	for i in points.size():
		var size := rng.randf_range(0.75, 1.2)
		var turned := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * size)
		multimesh.set_instance_transform(i, Transform3D(turned, Vector3(points[i].x, 0, points[i].y)))
	return multimesh


## Una mata: varias briznas que nacen casi del mismo punto.
func _make_tuft(rng: RandomNumberGenerator, lod: Dictionary) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var blades: int = lod["blades"]
	var width: float = lod["width"]
	for i in blades:
		var angle := TAU * i / blades + rng.randf_range(-0.4, 0.4)
		var out := Vector3(cos(angle), 0, sin(angle))
		var side := Vector3(-out.z, 0, out.x) * rng.randf_range(0.013, 0.02) * width
		var root := out * rng.randf_range(0.01, 0.07) * sqrt(width)
		var height := BLADE_HEIGHT * rng.randf_range(0.65, 1.0)
		var middle := root + out * height * 0.12 + Vector3.UP * height * 0.55
		var tip := root + out * height * rng.randf_range(0.3, 0.55) + Vector3.UP * height
		if lod["curved"]:
			triangle(st, [root - side, root + side, middle + side * 0.8], [0.0, 0.0, 0.55])
			triangle(st, [root - side, middle + side * 0.8, middle - side * 0.8], [0.0, 0.55, 0.55])
			triangle(st, [middle - side * 0.8, middle + side * 0.8, tip], [0.55, 0.55, 1.0])
		else:
			triangle(st, [root - side, root + side, tip], [0.0, 0.0, 1.0])
	st.index()
	return st.commit()


static func make_flower() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var top := Vector3(0.02, BLADE_HEIGHT * 1.08, 0)
	st.set_color(Color(0.12, 0.3, 0.06))
	triangle(st, [Vector3(-0.012, 0, 0), Vector3(0.012, 0, 0), top], [0.0, 0.0, 1.0])
	for i in 6:
		var angle := TAU * i / 6.0
		var a := Vector3(cos(angle - 0.4), 0.25, sin(angle - 0.4)) * 0.085
		var b := Vector3(cos(angle + 0.4), 0.25, sin(angle + 0.4)) * 0.085
		st.set_color(Color(1, 0.97, 0.92))
		triangle(st, [top, top + a, top + b], [1.0, 1.0, 1.0])
		st.set_color(Color(1, 0.72, 0.08))
		var lift := Vector3.UP * 0.018
		triangle(st, [top + lift, top + a * 0.4 + lift, top + b * 0.4 + lift], [1.0, 1.0, 1.0])
	return st.commit()


static func triangle(st: SurfaceTool, points: Array[Vector3], heights: Array[float]) -> void:
	for i in 3:
		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(0, heights[i]))
		st.add_vertex(points[i])
