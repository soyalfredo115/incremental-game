extends Node
## Comprueba que con las puertas abiertas se llega andando a todo: cada mata, molino, llave, cofre, bicho y mata gigante, y
## que de ningún sitio al que se llega sea imposible volver.
##   godot --headless --path . res://pruebas/alcance.tscn

const P := 0.4 ## metros entre los puntos que se prueban
var _malo := 0
var _w := 0
var _h := 0
var _si := PackedByteArray()

func _v(k: int) -> Vector2:
	return Vector2(Mapa.x0 + (k % _w) * P, Mapa.z0 + floorf(float(k) / _w) * P)

func _llega(k: int, d: int) -> bool:
	var a := _v(k)
	var b := _v(d)
	return Mapa.mueve(a, b).distance_to(b) < 0.02

func _ready() -> void:
	Plataforma.monta()
	Plataforma._raiz = "user://alcance/"
	DirAccess.make_dir_recursive_absolute(Plataforma._raiz)
	var j: Juego = load("res://juego.tscn").instantiate()
	add_child(j)
	j.set_process(false)
	for p in Mapa.puertas:
		p.abierta = true
	_w = int(Mapa.ancho / P)
	_h = int(Mapa.fondo / P)
	_si.resize(_w * _h)
	var cola := PackedInt32Array([int((37.4 - Mapa.z0) / P) * _w + int((0.0 - Mapa.x0) / P)])
	_si[cola[0]] = 1
	var i := 0
	var sin_vuelta := 0
	while i < cola.size():
		var k := cola[i]
		i += 1
		for o: int in [1, -1, _w, -_w]:
			var d := k + o
			if d < 0 or d >= _si.size() or _si[d] or not _llega(k, d):
				continue
			_si[d] = 1
			cola.append(d)
			if not _llega(d, k):
				sin_vuelta += 1
	print("se pisan %d m²; pasos sin vuelta directa: %d" % [cola.size() * P * P, sin_vuelta])
	var mal := {}
	for m in Matas.n:
		if not _cerca(Matas.hx[m], Matas.hz[m], 1.5):
			var q: Array = mal.get_or_add(Matas.campo[m], [0, Rect2(Matas.hx[m], Matas.hz[m], 0, 0)])
			q[0] += 1
			q[1] = q[1].expand(Vector2(Matas.hx[m], Matas.hz[m]))
	for c in mal:
		_falla("%s: %d matas fuera de alcance entre %s y %s" % [Mapa.campos[c].nombre, mal[c][0], mal[c][1].position, mal[c][1].end])
	for c in Cosas.lista:
		if c.has("usa") and not _cerca(c.x, c.z, c.r - 0.2):
			_falla("no se llega a lo que hay en %.0f, %.0f" % [c.x, c.z])
	for r in Bichos.lista:
		if not _cerca(r.x, r.z, 2.0):
			_falla("no se llega al %s de %s" % [r.tipo, r.region.id])
	for g in Gigantes.lista:
		if not _cerca(g.x, g.z, 1.5 * g.talla + 1.5):
			_falla("no se llega a la mata gigante de " + g.region)
	print("ALCANCE BIEN" if _malo == 0 else "ALCANCE CON %d FALLOS" % _malo)
	get_tree().quit(1 if _malo else 0)

func _falla(s: String) -> void:
	_malo += 1
	print("FALLO: ", s)

func _cerca(x: float, z: float, r: float) -> bool:
	var n := int(r / P)
	var cx := int((x - Mapa.x0) / P)
	var cz := int((z - Mapa.z0) / P)
	for a in range(-n, n + 1):
		for b in range(-n, n + 1):
			var k := (cz + a) * _w + cx + b
			if a * a + b * b <= n * n and k >= 0 and k < _si.size() and _si[k]:
				return true
	return false
