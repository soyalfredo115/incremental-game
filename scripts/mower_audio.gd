extends Node
## Sonido generado por código, sin archivos: motor, siega y notas de recompensa.

const RATE := 22050
const SCALE_STEPS: Array[int] = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]

@export var mower: Mower
@export var field: Field
## Briznas que hay que cortar para que suene la siguiente nota.
@export var blades_per_note := 2600
@export_range(-40.0, 6.0) var volume_db := -8.0

var _engine: AudioStreamPlayer
var _swish: AudioStreamPlayer
var _notes: AudioStreamPlayer
var _pending := 0
var _step := 0
var _quiet_time := 0.0


func _ready() -> void:
	_engine = _add_player(_make_engine(), 1)
	_swish = _add_player(_make_swish(), 1)
	_notes = _add_player(_make_note(), 6)
	_engine.play()
	_swish.play()
	field.blades_cut.connect(_on_blades_cut)
	field.zone_finished.connect(_play_fanfare)
	field.zone_unlocked.connect(_play_fanfare)


func _process(delta: float) -> void:
	var pace := absf(mower.velocity) / mower.speed
	var effort := mower.load_amount
	# El motor sube al acelerar y baja de tono cuando le cuesta.
	var pitch := (0.75 + 0.45 * pace - 0.14 * effort) / sqrt(mower.size)
	_engine.pitch_scale = lerpf(_engine.pitch_scale, pitch, 1.0 - exp(-8.0 * delta))
	_engine.volume_db = volume_db - 12.0 + 3.0 * pace
	_swish.volume_db = volume_db + linear_to_db(maxf(effort * 0.55, 0.0001))
	_quiet_time += delta
	if _quiet_time > 0.9:
		_step = 0
		_pending = 0


func _on_blades_cut(amount: int) -> void:
	_quiet_time = 0.0
	_pending += amount
	if _pending >= blades_per_note:
		_pending %= blades_per_note
		_play_step(_step)
		_step = mini(_step + 1, SCALE_STEPS.size() - 1)


func _play_fanfare(_zone: Zone) -> void:
	for step: int in [3, 5, 7, 10]:
		_play_step(step)
		await get_tree().create_timer(0.13).timeout


func _play_step(step: int) -> void:
	_notes.pitch_scale = pow(2.0, SCALE_STEPS[step] / 12.0)
	_notes.volume_db = volume_db - 5.0
	_notes.play()


func _add_player(stream: AudioStream, polyphony: int) -> AudioStreamPlayer:
	var player := AudioStreamPlayer.new()
	player.stream = stream
	player.max_polyphony = polyphony
	player.volume_db = -60.0
	add_child(player)
	return player


func _make_engine() -> AudioStreamWAV:
	var samples := PackedFloat32Array()
	samples.resize(RATE)
	for i in RATE:
		var t := float(i) / RATE
		var value := 0.0
		for harmonic in range(1, 8):
			value += sin(TAU * 48.0 * harmonic * t + harmonic * 0.7) / harmonic
		# Explosiones del pistón: 24 por segundo.
		value *= 0.6 + 0.4 * sin(TAU * 24.0 * t)
		samples[i] = value * 0.4
	return _to_stream(samples, true)


func _make_swish() -> AudioStreamWAV:
	var samples := PackedFloat32Array()
	samples.resize(RATE)
	var low := 0.0
	for i in RATE:
		var noise := randf_range(-1.0, 1.0)
		low = lerpf(low, noise, 0.25)
		var chop := 0.65 + 0.35 * sin(TAU * 18.0 * i / RATE)
		samples[i] = (noise - low) * 0.5 * chop
	return _to_stream(samples, true)


func _make_note() -> AudioStreamWAV:
	var samples := PackedFloat32Array()
	samples.resize(roundi(RATE * 0.45))
	for i in samples.size():
		var t := float(i) / RATE
		var envelope := minf(t * 300.0, 1.0) * exp(-t * 11.0)
		samples[i] = (sin(TAU * 523.25 * t) + 0.35 * sin(TAU * 1569.75 * t) * exp(-t * 20.0)) * envelope * 0.6
	return _to_stream(samples, false)


func _to_stream(samples: PackedFloat32Array, loop: bool) -> AudioStreamWAV:
	var bytes := PackedByteArray()
	bytes.resize(samples.size() * 2)
	for i in samples.size():
		bytes.encode_s16(i * 2, roundi(clampf(samples[i], -1.0, 1.0) * 32767.0))
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = RATE
	stream.data = bytes
	if loop:
		stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
		stream.loop_end = samples.size()
	return stream
