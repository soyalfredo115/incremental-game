extends Node3D
## Une el mapa, la podadora, la cámara y el marcador.

const REACH := 3.0

@export var overhead_offset := Vector3(0, 7.2, 5.6)

## Césped disponible para abrir zonas.
var bank := 0

var _overhead := false
var _pitch := -0.36
## 0 = primera persona, 1 = cámara aérea; se mueve suavemente entre las dos.
var _blend := 0.0
var _zoom := 1.0
var _view_size := 1.0
var _overhead_focus := Vector3.ZERO
var _cursor := Vector2.ZERO
var _shown_bank := 0.0
var _message_time := 0.0

@onready var _field: Field = $Field
@onready var _mower: Mower = $Mower
@onready var _camera: Camera3D = $Camera
@onready var _count: Label = %Count
@onready var _bar: ProgressBar = %Bar
@onready var _zone_name: Label = %ZoneName
@onready var _prompt: Label = %Prompt
@onready var _message: Label = %Message
@onready var _stats: Label = %Stats


func _ready() -> void:
	_cursor = get_viewport().get_visible_rect().size * Vector2(0.5, 0.4)
	_field.blades_cut.connect(func(amount: int) -> void: bank += amount)
	_field.zone_finished.connect(
		func(zone: Zone) -> void: _say("¡%s terminado!\nPulsa R para que vuelva a crecer" % zone.data.name))
	_field.zone_unlocked.connect(func(zone: Zone) -> void: _say("Zona abierta: %s" % zone.data.name))
	_message.hide()
	_overhead_focus = _mower.global_position
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		if _overhead:
			_cursor = event.position
		elif Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
			_pitch = clampf(_pitch - event.relative.y * _mower.mouse_sensitivity, -1.2, 0.5)
	elif event is InputEventMouseButton and event.pressed:
		match event.button_index:
			MOUSE_BUTTON_WHEEL_UP:
				_mower.resize(1.1)
			MOUSE_BUTTON_WHEEL_DOWN:
				_mower.resize(1.0 / 1.1)
			MOUSE_BUTTON_LEFT when not _overhead:
				Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif event is InputEventKey and event.pressed and not event.echo:
		match event.physical_keycode:
			KEY_C:
				_set_overhead(not _overhead)
			KEY_E:
				_try_unlock()
			KEY_R:
				_regrow_here()
			KEY_ESCAPE:
				Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func _process(delta: float) -> void:
	if _overhead:
		_aim_mower()
	_update_camera(delta)
	_update_hud(delta)


func _aim_mower() -> void:
	var ray := _camera.project_ray_normal(_cursor)
	var hit: Variant = Plane(Vector3.UP, 0.0).intersects_ray(_camera.project_ray_origin(_cursor), ray)
	if hit != null:
		_mower.target = hit


func _update_camera(delta: float) -> void:
	var weight := 1.0 - exp(-4.5 * delta)
	_view_size = lerpf(_view_size, _mower.size, weight)
	var here := _mower.global_position

	# En primera persona la vista va fija a la podadora: sin retardo al girar.
	var eye := here - _mower.forward() * 1.45 * _view_size + Vector3.UP * 1.65 * _view_size
	var first := Transform3D(Basis.from_euler(Vector3(_pitch, _mower.rotation.y, 0)), eye)

	_zoom = lerpf(_zoom, sqrt(_view_size), weight)
	_overhead_focus = _overhead_focus.lerp(here, weight)
	var above := Transform3D(Basis.looking_at(-overhead_offset), _overhead_focus + overhead_offset * _zoom)

	_blend = move_toward(_blend, float(_overhead), delta / 0.6)
	_camera.global_transform = first.interpolate_with(above, smoothstep(0.0, 1.0, _blend))


func _update_hud(delta: float) -> void:
	_shown_bank = lerpf(_shown_bank, bank, 1.0 - exp(-14.0 * delta))
	if absf(bank - _shown_bank) < 1.0:
		_shown_bank = bank
	_count.text = Format.number(roundi(_shown_bank))
	# El número late mientras se corta.
	_count.pivot_offset = _count.size * 0.5
	var pulse := 1.0 + 0.14 * _mower.load_amount
	_count.scale = _count.scale.lerp(Vector2.ONE * pulse, 1.0 - exp(-18.0 * delta))

	var here := _mower_point()
	var zone := _field.zone_at(here)
	if zone:
		_bar.value = zone.progress() * 100.0
		_zone_name.text = "%s  ·  %.1f %%" % [zone.data.name, zone.progress() * 100.0]

	var locked := _field.locked_zone_near(here, REACH)
	_prompt.visible = locked != null
	if locked:
		var cost := _field.next_cost()
		if bank >= cost:
			_prompt.text = "E: abrir %s por %s" % [locked.data.name, Format.number(cost)]
		else:
			_prompt.text = "%s: te faltan %s" % [locked.data.name, Format.number(cost - bank)]

	_message_time -= delta
	_message.visible = _message_time > 0.0
	_stats.text = "%d FPS  ·  %s briznas en el mapa" % [
		Engine.get_frames_per_second(), Format.number(_field.total_blades())]


func _mower_point() -> Vector2:
	return Vector2(_mower.global_position.x, _mower.global_position.z)


func _set_overhead(value: bool) -> void:
	_overhead = value
	_mower.first_person = not value
	_mower.target = _mower.global_position
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if value else Input.MOUSE_MODE_CAPTURED


func _try_unlock() -> void:
	var zone := _field.locked_zone_near(_mower_point(), REACH)
	var cost := _field.next_cost()
	if zone and bank >= cost:
		bank -= cost
		_field.unlock(zone)


func _regrow_here() -> void:
	var zone := _field.zone_at(_mower_point())
	if zone:
		zone.regrow()


func _say(text: String) -> void:
	_message.text = text
	_message_time = 4.0
