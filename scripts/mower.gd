class_name Mower
extends Node3D
## Podadora. Con cámara aérea persigue el cursor; en primera persona se conduce
## con W/S y se gira con el ratón o A/D.

@export var speed := 4.6
@export var acceleration := 14.0
@export var turn_speed := 7.0
@export var mouse_sensitivity := 0.0035
## Radio de corte con la podadora a tamaño normal.
@export var base_radius := 0.55
@export var field: Field

var first_person := true
## Punto del suelo que persigue con la cámara aérea.
var target := Vector3.ZERO
var velocity := 0.0
## Esfuerzo del motor, 0 a 1: cuánto césped está cortando ahora mismo.
var load_amount := 0.0
var size := 1.0

var _elapsed := 0.0

@onready var _visual: Node3D = $Visual
@onready var _clippings: GPUParticles3D = $Visual/Clippings
@onready var _wheels: Array[Node] = $Visual/Wheels.get_children()


func _ready() -> void:
	target = global_position


func _unhandled_input(event: InputEvent) -> void:
	if first_person and event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		rotation.y -= event.relative.x * mouse_sensitivity


func _process(delta: float) -> void:
	_elapsed += delta
	var wanted := _steer_first_person(delta) if first_person else _steer_to_target(delta)
	# Cortar césped denso frena un poco: se nota el peso.
	wanted *= speed * (1.0 - 0.16 * load_amount)
	velocity = move_toward(velocity, wanted, acceleration * delta)

	var before := global_position
	var step := before + forward() * velocity * delta
	var free := field.slide(Vector2(before.x, before.z), Vector2(step.x, step.z))
	var after := Vector3(free.x, 0, free.y)
	global_position = after

	var fallen := field.cut_segment(before, after, radius())
	# Máximo de briznas que podría cortar en este fotograma a toda velocidad.
	var possible := GrassLibrary.BLADES_PER_M2 * radius() * 2.0 * speed * delta
	var amount := clampf(fallen / maxf(possible, 1.0), 0.0, 1.0)
	load_amount = lerpf(load_amount, amount, 1.0 - exp(-12.0 * delta))
	RenderingServer.global_shader_parameter_set("mower_position", after)
	RenderingServer.global_shader_parameter_set("push_radius", radius() * 1.9)
	_animate(delta)


func forward() -> Vector3:
	return -global_basis.z.normalized()


func radius() -> float:
	return base_radius * size


func resize(factor: float) -> void:
	size = clampf(size * factor, 0.6, 8.0)


func _steer_to_target(delta: float) -> float:
	var offset := target - global_position
	offset.y = 0.0
	var distance := offset.length()
	if distance < 0.15:
		return 0.0
	var angle := angle_difference(rotation.y, atan2(-offset.x, -offset.z))
	rotation.y += clampf(angle, -turn_speed * delta, turn_speed * delta)
	# Frena en los giros cerrados para no dar vueltas alrededor del cursor.
	return clampf(distance / 1.2, 0.0, 1.0) * clampf(cos(angle), 0.1, 1.0)


func _steer_first_person(delta: float) -> float:
	var turn := float(Input.is_physical_key_pressed(KEY_A)) - float(Input.is_physical_key_pressed(KEY_D))
	rotation.y += turn * 2.4 * delta
	return float(Input.is_physical_key_pressed(KEY_W)) - 0.6 * float(Input.is_physical_key_pressed(KEY_S))


func _animate(delta: float) -> void:
	var grown := lerpf(_visual.scale.x, size, 1.0 - exp(-10.0 * delta))
	_visual.scale = Vector3.ONE * grown
	var shake := 0.004 + 0.012 * load_amount
	_visual.position.y = sin(_elapsed * 71.0) * shake
	_visual.rotation.z = sin(_elapsed * 53.0) * shake
	_visual.rotation.x = lerpf(_visual.rotation.x, -0.05 * velocity / speed, 1.0 - exp(-8.0 * delta))
	for wheel: Node3D in _wheels:
		wheel.rotate_x(-velocity * delta / 0.14)
	_clippings.amount_ratio = clampf(load_amount * 1.3, 0.0, 1.0)
	_clippings.emitting = load_amount > 0.03
