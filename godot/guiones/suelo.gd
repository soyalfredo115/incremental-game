class_name Suelo
## Le da al sombreador del terreno los campos, los caminos y los mosaicos.

static func pinta() -> void:
	var m: ShaderMaterial
	for i in Datos.mundo.materiales.size():
		if Datos.mundo.materiales[i].t == "suelo":
			m = Modelos.material(i)
	var campo: Array[Vector4] = []
	var hoja: Array[Vector4] = []
	for q in Mapa.campos:
		campo.append(Vector4(q.cx, q.cz, (q.x1 - q.x0) / 2.0 + 0.45, (q.z1 - q.z0) / 2.0 + 0.45))
		var d: Dictionary = Datos.d.mosaicos[q.i]
		hoja.append(Vector4(d.x, d.y, d.nx, d.nz))
	var cam: Array[Vector4] = []
	var an := PackedFloat32Array()
	for c in Datos.d.caminos:
		cam.append(Vector4(c[0], c[1], c[2], c[3]))
		an.append(c[4])
	assert(campo.size() == 17 and cam.size() == 29, "Han cambiado los campos o los caminos: pon CAMPOS y CAMINOS iguales en sombras/suelo.gdshader")
	m.set_shader_parameter("uCampo", campo)
	m.set_shader_parameter("uHoja", hoja)
	m.set_shader_parameter("uCam", cam)
	m.set_shader_parameter("uAncho", an)
	m.set_shader_parameter("uMosaicos", load("res://datos/mosaicos.png"))
	m.set_shader_parameter("uPies", Matas.pies())
