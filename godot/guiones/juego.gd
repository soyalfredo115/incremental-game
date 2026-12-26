class_name Juego
extends Node3D
## Monta el mundo, lleva la cámara y el bucle, y reparte los avisos: cada cosa que pasa (una venta, una llave, un topo)
## llega aquí en una línea y sale en sonido, números, vibración y partida guardada.

static var yo: Juego
static var jugando := false ## se está en el campo, no en el menú
static var empezado := false ## ya se ha jugado algo desde que se abrió
static var sigue := false   ## hay partida que continuar
static var panel := false   ## el panel de mejoras o el final de la estación están abiertos
static var _tiembla := 0.0
var cam := Camera3D.new()
var hud := Marcador.new()
var tablero := Tablero.new()
var menu := Menu.new()
var _paseo := 0.0

func _ready() -> void:
	yo = self
	get_tree().auto_accept_quit = false
	process_mode = Node.PROCESS_MODE_ALWAYS
	Plataforma.monta()
	Datos.carga()
	Entrada.monta()
	Mapa.carga()
	Matas.carga()
	Eco.carga()
	Eco.pide()
	Cosas.carga()
	Bichos.carga()
	Gigantes.carga()
	Sorpresas.carga()
	Hallazgos.carga()
	Jugador.empieza()
	cam.near = 0.06
	cam.far = 1100.0
	add_child(cam)
	cam.make_current()
	Modelos.monta(self)
	Luz.monta(self, cam)
	Matas.monta(self)
	Prado.monta(self)
	Suelo.pinta()
	Utiles.monta(self, cam)
	Cosas.monta(self)
	Bichos.monta()
	Gigantes.monta()
	Ambiente.monta(self)
	Sorpresas.monta(self)
	Hallazgos.monta(self)
	Clima.monta(self)
	Faros.monta(self)
	Sonido.monta(self)
	Ajustes.carga()
	Entrada.aplica()
	Ajustes.aplica(get_viewport())
	get_viewport().size_changed.connect(func() -> void: Calidad.mide(get_viewport()))
	sigue = Guardado.carga()
	Logros.carga()
	Luz.estacion(Eco.vuelta() % 4, true)
	Matas.sube()
	Estilo.monta()
	var capa := CanvasLayer.new()
	add_child(capa)
	for o: Control in [hud, tablero, menu]:
		o.theme = Estilo.tema
		capa.add_child(o)
	hud.hide()
	menu.abre()
	Input.joy_connection_changed.connect(func(id: int, si: bool) -> void:
		if not si and id == Entrada.aparato and Entrada.mando:
			pausa())

# ------------------------------------------------------------------ menús

static func juega() -> void:
	empezado = true
	sigue = true
	jugando = true
	yo.menu.hide()
	yo.hud.show()
	Entrada.limpia()
	yo._raton()

static func pausa() -> void:
	if not jugando:
		return
	mejoras(false)
	jugando = false
	Entrada.limpia()
	yo.hud.hide()
	yo.menu.abre()
	yo._raton()
	Guardado.guarda()

static func mejoras(si: bool) -> void:
	if not jugando or panel == si:
		return
	panel = si
	Entrada.limpia()
	Sonido.papel(si)
	if si:
		yo.tablero.abre()
	else:
		yo.tablero.cierra()
	yo._raton()

## La tarjeta que cierra la estación.
static func final() -> void:
	panel = true
	Entrada.limpia()
	yo.tablero.acaba()
	yo._raton()

static func temporada() -> void:
	mejoras(false)
	if Eco.nueva_temporada():
		Luz.estacion(Eco.vuelta() % 4)
		Sonido.fiesta("temporada")
		yo.hud.di("%s · ×%d" % [Idioma.tr_(estacion(Eco.vuelta())), Eco.temporada], 5.0)
		Guardado.guarda()

static func sal() -> void:
	Guardado.guarda()
	yo.get_tree().quit()

static func estacion(n: int) -> String:
	return Datos.d.estaciones[n % 4].nombre

func _raton() -> void:
	if DisplayServer.get_name() != "headless":
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if jugando and not panel else Input.MOUSE_MODE_HIDDEN if Entrada.mando else Input.MOUSE_MODE_VISIBLE

func _notification(que: int) -> void:
	match que:
		NOTIFICATION_WM_CLOSE_REQUEST:
			if empezado:
				Guardado.guarda()
			get_tree().quit()
		NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED: # en consola, al abrir su menú o al entrar en reposo
			if yo and not OS.has_environment("LAWN_PRUEBA"):
				pausa()

func _input(e: InputEvent) -> void:
	var antes := Entrada.mando
	Entrada.oye(e)
	if antes != Entrada.mando and not (jugando and not panel):
		_raton()

func _unhandled_input(e: InputEvent) -> void:
	if not jugando:
		if e.is_action_pressed("ui_cancel"):
			menu.vuelve()
		return
	if panel:
		if e.is_action_pressed("ui_cancel") or e.is_action_pressed("pausa") or e.is_action_pressed("mejoras"):
			mejoras(false)
		elif e.is_action_pressed("mas"):
			tablero.pasa(1)
		elif e.is_action_pressed("menos"):
			tablero.pasa(-1)
		return
	if e.is_action_pressed("pausa"):
		pausa()
	elif e.is_action_pressed("mejoras"):
		mejoras(true)
	elif e.is_action_pressed("mas"):
		Jugador.cambia(1)
	elif e.is_action_pressed("menos"):
		Jugador.cambia(-1)
	elif e.is_action_pressed("usar"):
		_usa()
	else:
		for h in Datos.d.herramientas:
			if e.is_action_pressed("util%d" % h.tecla):
				Jugador.empuna(h.id)

func _usa() -> void:
	var c := Cosas.cercana(Jugador.x, Jugador.z)
	if not c.is_empty():
		if not c.usa.call():
			Sonido.toca("niega", { "v": 0.5 })
		return
	var b := Jugador.bala()
	if not b.is_empty():
		Jugador.coge_bala(b)
		Sonido.suelto("coge", 0.55)

# ------------------------------------------------------------------ bucle

func _process(real: float) -> void:
	paso(minf(real, 0.05))
	dibuja(minf(real, 0.05))
	Calidad.vigila(real, get_viewport())

func paso(dt: float) -> void:
	Luz.anda(dt)
	if jugando:
		if panel:
			Entrada.mueve = Vector2.ZERO
			Entrada.gira = Vector2.ZERO
			Entrada.usa = false
			Entrada.clic = false
		else:
			Entrada.lee(dt)
			var r := Entrada.rueda()
			if r:
				Jugador.cambia(-r)
		Jugador.anda(dt)
		Bichos.anda(dt)
		Eco.anda(dt)
		Cosas.anda(dt)
		Sorpresas.anda(dt)
		Hallazgos.anda(dt)
		Gigantes.anda(dt)
		Clima.anda(dt)
		Faros.anda(dt)
		Guardado.anda(dt)
		Logros.anda(dt)
		hud.anda(dt)
	else:
		Cosas.anda(dt)
	Sonido.anda(dt, jugando and not panel)

## Tirón de la cámara: un muelle que cabecea (x) y ladea (y) un poco con cada golpe que corta.
static var _tira := Vector2.ZERO
static var _tira_v := Vector2.ZERO

static func _muelle(dt: float) -> void:
	while dt > 0.0:
		var h := minf(dt, 0.01)
		_tira_v += (-190.0 * _tira - 17.0 * _tira_v) * h
		_tira += _tira_v * h
		dt -= 0.01

static func _golpe(n: int) -> void:
	var k := minf(1.0, 0.45 + n / 90.0)
	match Jugador.util.id:
		"mano": _tira_v += Vector2(0.34, 0.16 if Jugador.turno else -0.16) * k
		"guadana": _tira_v += Vector2(-0.1, 0.42) * k
		"rastrillo": _tira_v.x += 0.22 * k

func _camara(dt: float) -> void:
	if not empezado:
		var a := Luz.t * 0.02 + 0.55
		var m := Modelos.nodo("molinoGrande").position
		var y := Mapa.alto(m.x, m.z)
		cam.fov = 68.0
		cam.look_at_from_position(Vector3(m.x + 13.0 + sin(a) * 0.6, y + 1.5, m.z + 14.5), Vector3(m.x + 3.6 + sin(a) * 0.2, y + 6.6, m.z))
		return
	cam.fov = Ajustes.a.fov
	var pie := minf(1.4, Jugador.vel / 3.5) if jugando else 0.0
	_paseo += dt * 5.2 * pie
	_tiembla = maxf(0.0, _tiembla - dt)
	var s := 1.0 if Ajustes.a.sacude else 0.0
	var k := _tiembla * 0.12 * s
	_muelle(dt)
	var balanceo := 0.0 if Jugador.y > 0.0 else absf(sin(_paseo)) * 0.035 * minf(1.0, pie)
	cam.position = Vector3(Jugador.x + (randf() - 0.5) * k, Mapa.alto(Jugador.x, Jugador.z) + Jugador.OJO + Jugador.y + balanceo + (randf() - 0.5) * k, Jugador.z)
	cam.rotation = Vector3(Jugador.cabeceo + _tira.x * s, Jugador.giro, _tira.y * s)

func dibuja(dt: float) -> void:
	_camara(dt)
	var p := cam.position
	Utiles.fuera = not empezado
	Utiles.dibuja(cam, dt)
	Luz.dibuja(cam)
	Cosas.dibuja(p)
	Bichos.dibuja(p, dt)
	Gigantes.dibuja(p)
	Hallazgos.dibuja(cam)
	Sorpresas.dibuja()
	Clima.dibuja()
	Ambiente.dibuja(p)
	Prado.dibuja(p)
	Matas.dibuja(p)
	hud.visible = jugando and not panel
	if hud.visible:
		hud.carteles(cam)

# ------------------------------------------------------------------ avisos

static func _sitio(x: float, z: float, h := 0.8) -> Vector3:
	return Vector3(x, Mapa.alto(x, z) + h, z)

static func _vibra(f: float, ms: float) -> void:
	if Ajustes.a.vibra:
		Plataforma.vibra(f, ms)

static func arranca(n: int, x: float, z: float, suelta := false) -> void:
	Sonido.mata(n)
	_golpe(n)
	if Jugador.util.id != "guadana":
		Ambiente.trozos(x, z, n, Jugador.campo_de(x, z))
	if Jugador.util.id == "mano" or suelta:
		yo.hud.numero(("" if suelta else "+") + Datos.puntos(n), _sitio(x, z), "suelta" if suelta else "")
	if not Jugador.util.has("carro") and Jugador.util.id != "aspiradora":
		_vibra(minf(0.6, 0.12 + 0.05 * sqrt(n)), 45.0)

## Lo que va cayendo al paso de la guadaña.
static func cae(n: int, x: float, z: float) -> void:
	Ambiente.trozos(x, z, n, Jugador.campo_de(x, z))

static func resiste(x: float, z: float) -> void:
	Sonido.suelto("resiste", 0.6, 0.1)
	Ambiente.trozos(x, z, 2, Jugador.campo_de(x, z))

static func lleno() -> void:
	Sonido.toca("lleno", { "v": 0.7 })
	_vibra(0.35, 90.0)
	yo.hud.sacude()

static func oro(g: float, x: float, z: float) -> void:
	Sonido.fiesta("oro")
	yo.hud.gana(g)
	yo.hud.numero("+" + Datos.monedas(g), _sitio(x, z, 1.3), "oro")

static func estalla(x: float, z: float) -> void:
	Sonido.bum(x, z)
	_tiembla = 0.35
	_vibra(0.8, 180.0)

static func vende(g: float) -> void:
	yo.hud.gana(g)
	Sonido.moneda()

static func vende_bicho(g: float, q: Dictionary) -> void:
	yo.hud.gana(g)
	if Vector2(q.x - Jugador.x, q.z - Jugador.z).length() < 30.0:
		Sonido.moneda_lejos(q.x, q.z)
		yo.hud.numero("+" + Datos.monedas(g), _sitio(q.x, q.z, 2.0), "oro")

static func compra() -> void:
	Sonido.compra()
	Guardado.guarda()

## Un campo se ha quedado vacío; nuevo: es la primera vez, y trae premio.
static func campo(q: Dictionary, nuevo: bool) -> void:
	Sonido.fiesta("campo")
	_vibra(0.5, 300.0)
	yo.hud.di(Idioma.tr_(q.nombre) + ("\n" + Eco.di_premio(q.premio[0], q.premio[1]) if nuevo else ""), 4.5)

## Se ha abierto, arreglado o cogido algo: puerta, embudo, llave, fuente o repara.
static func abre(que: String) -> void:
	Sonido.fiesta(que)
	_vibra(0.4, 120.0)
	Guardado.guarda()

static func cofre(c: Dictionary, g: float) -> void:
	abre("cofre")
	yo.hud.gana(g)
	yo.hud.numero("+" + Datos.monedas(g), _sitio(c.x, c.z, 1.2), "oro")

static func util(h: Dictionary) -> void:
	abre("util")
	yo.hud.di(Idioma.tr_(h.nombre))

static func hallazgo(o: Dictionary, g: float) -> void:
	abre("hallazgo")
	yo.hud.gana(g)
	yo.hud.hallazgo(o.i)

static func revienta(d: Dictionary, n: int) -> void:
	Sonido.estallido(n, d.x, d.z)
	_vibra(0.4, 80.0)
	if n > 1:
		yo.hud.numero("×%d" % n, _sitio(d.x, d.z, 2.4), "oro")

static func topo(t: Dictionary, g: float) -> void:
	Sonido.topo("pillado", t.x, t.z)
	_vibra(0.7, 140.0)
	yo.hud.gana(g)
	yo.hud.numero("+" + Datos.monedas(g), _sitio(t.x, t.z, 1.4), "oro")

static func tiron(g: Dictionary, k: float) -> void:
	Sonido.gigante(k, g.x, g.z)
	Ambiente.trozos(g.x, g.z, 6, g.c)
	_tiembla = maxf(_tiembla, 0.12)
	_vibra(0.3 + 0.5 * k, 90.0)

## Ha salido una mata gigante.
static func sale(g: Dictionary, n: float) -> void:
	Sonido.gigante_sale()
	_tiembla = 0.6
	_vibra(1.0, 450.0)
	Ambiente.trozos(g.x, g.z, 300, g.c)
	Utiles.estalla(_sitio(g.x, g.z, 0.0), 1.8 * g.talla)
	yo.hud.gana(n)
	yo.hud.numero("+" + Datos.monedas(n), _sitio(g.x, g.z, 3.0), "oro")
	yo.get_tree().create_timer(0.45).timeout.connect(func() -> void: yo.hud.numero("+" + Idioma.tr_("{0} semillas", 2), _sitio(g.x, g.z, 2.2), "suelta"))
	Guardado.guarda()

static func sol(que: String, g := 0.0) -> void:
	if que == "sale":
		Sonido.fiesta("sol")
		return
	Sonido.paga_sol()
	yo.hud.gana(g)
	yo.hud.numero("+" + Datos.monedas(g), _sitio(Clima.sol.x + randf() * 2.0 - 1.0, Clima.sol.z + randf() * 2.0 - 1.0, 1.2), "oro")

static func siega(o: Dictionary, n: int) -> void:
	Sonido.siega(o.x, o.z)
	Ambiente.trozos(o.x, o.z, mini(n, 40), Jugador.campo_de(o.x, o.z))

static func rompe(h: Dictionary, n: int) -> void:
	Sonido.hielo("rompe", h.x, h.z, n)
	_tiembla = maxf(_tiembla, 0.15)
	_vibra(0.5, 100.0)
	if n > 1:
		yo.hud.numero("×%d" % n, _sitio(h.x, h.z, 1.6), "suelta")

static func logro(l: Dictionary) -> void:
	Sonido.fiesta("logro")
	yo.hud.logro(l)
