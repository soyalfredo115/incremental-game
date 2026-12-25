extends Node
## Saca capturas del juego en unos cuantos momentos, sin jugar de verdad.
##   godot --path . res://pruebas/fotos.tscn -- <carpeta> [momento…]
## Con LAWN_PRUEBA=1 no se pausa al perder el foco ni cambia el tamaño de la ventana. No toca la partida guardada.

const MOMENTOS := {
	"menu": [], "ajustes": [], "logros": [],
	"inicio": [0.0, 37.4, 0.0, -0.32], "manos": [0.0, 33.6, 0.0, -0.5],
	"guadana": [66.0, 10.0, -0.9, -0.3], "rastrillo": [30.0, 8.0, -1.2, -0.35], "aspiradora": [-10.0, -80.0, 0.4, -0.25], "petardos": [150.0, -130.0, 0.6, -0.12], "cortacesped": [140.0, -120.0, 0.3, -0.3],
	"granero": [0.0, -9.5, 0.0, -0.05], "venta": [6.6, 32.4, -0.85, 0.05], "bichos": [57.5, 13.0, 0.25, -0.18], "gigante": [13.5, 19.0, 0.0, -0.1], "dientes": [44.0, 21.0, -1.0, -0.1], "topo": [66.0, 12.0, 0.0, -0.4],
	"cueva": [-60.0, 66.0, 2.6, -0.08], "laberinto": [-70.0, -60.0, 0.6, -0.1], "verano": [66.0, 16.0, -0.6, -0.12], "otono": [66.0, 16.0, -0.6, -0.12], "invierno": [66.0, 16.0, -0.6, -0.2],
	"mejoras": [0.0, 30.0, 0.0, -0.3], "plano": [0.0, 30.0, 0.0, -0.3], "vitrina": [0.0, 30.0, 0.0, -0.3], "final": [0.0, 30.0, 0.0, -0.3],
}
var j: Juego

func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	Plataforma.monta()
	Plataforma._raiz = "user://fotos/"
	DirAccess.make_dir_recursive_absolute(Plataforma._raiz)
	for f in DirAccess.get_files_at(Plataforma._raiz):
		DirAccess.remove_absolute(Plataforma._raiz + f)
	j = load("res://juego.tscn").instantiate()
	add_child(j)
	j.set_process(false)
	seed(7)
	var l: Array = a.slice(1) if a.size() > 1 else MOMENTOS.keys()
	for m: String in l:
		await _momento(m)
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(a[0].path_join(m + ".png"))
		print("foto ", m)
	get_tree().quit()

func _anda(s: float, usa := false) -> void:
	var n := int(s * 30.0)
	for i in n:
		if usa:
			Input.action_press("cortar")
		else:
			Input.action_release("cortar")
		j.paso(1.0 / 30.0)
	j.dibuja(1.0 / 30.0)

func _momento(m: String) -> void:
	Juego.mejoras(false)
	if m in ["menu", "ajustes", "logros"]:
		if m != "menu":
			j.menu._alterna(m)
		_anda(2.0)
		for i in 3:
			await get_tree().process_frame
		return
	if j.menu.visible:
		Juego.juega()
	var p: Array = MOMENTOS[m]
	Jugador.x = p[0]
	Jugador.z = p[1]
	Jugador.giro = p[2]
	Jugador.cabeceo = p[3]
	Eco.monedas = 12345.0
	for h in Datos.d.herramientas:
		if m != "inicio" and m != "manos":
			Eco.tiene[h.id] = true
	var util: String = m if m in ["guadana", "rastrillo", "aspiradora", "petardos", "cortacesped"] else "mano" if m in ["inicio", "manos", "granero"] else "guadana"
	Jugador.empuna(util)
	Eco.temporada = { "verano": 2, "otono": 4, "invierno": 8 }.get(m, 1)
	Luz.estacion(Eco.vuelta() % 4, true)
	match m:
		"granero":
			Eco.tiene = { "mano": true, "guadana": true }
			Eco.cuenta.figuras = [0, 1, 2, 3, 5, 9, 12, 24, 30, 31]
		"venta":
			Cosas.molinos[0].abierto = true
			Jugador.carga.por[0] = 900
			Jugador.carga.n = 900
			Jugador.echa = Cosas.molinos[0]
		"bichos":
			for i in 3:
				Bichos.lista[i].bien = i != 1
				Bichos.lista[i].x = 55.0 + i * 1.6
				Bichos.lista[i].z = 9.0
		"gigante":
			Gigantes.lista[0].dano = 9.0
			Gigantes.lista[0].golpe = 1.0
	if m in ["rastrillo", "aspiradora"]:
		for k in 5:
			Jugador.explota(Jugador.x - sin(p[2]) * (1.5 + k), Jugador.z - cos(p[2]) * (1.5 + k), 1.4, 250.0, true)
	if m == "topo":
		Sorpresas.suelta_topo()
		_anda(2.2)
		Jugador.giro = atan2(Jugador.x - Sorpresas.topo.x, Jugador.z - Sorpresas.topo.z)
		Jugador.x = Sorpresas.topo.x + sin(Jugador.giro) * 2.2
		Jugador.z = Sorpresas.topo.z + cos(Jugador.giro) * 2.2
	if m in ["verano", "otono", "invierno"]:
		Clima.quita()
		print("clima ", Clima.suelta(Eco.vuelta()))
		_anda(3.0)
	_anda({ "inicio": 0.3, "manos": 1.7, "petardos": 1.1, "gigante": 0.05, "venta": 0.5, "bichos": 0.6 }.get(m, 1.9), m in ["manos", "guadana", "rastrillo", "aspiradora", "petardos", "cortacesped"])
	match m:
		"mejoras": Juego.mejoras(true)
		"plano", "vitrina":
			Juego.mejoras(true)
			j.tablero._abre_ficha("campos" if m == "plano" else "hallazgos")
		"final": Juego.final()
	j.dibuja(0.0)
	for i in 3:
		await get_tree().process_frame
