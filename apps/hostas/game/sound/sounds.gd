class_name Sounds
extends Node
## Every noise. The munching gets louder and busier with how many are eating, so you can hear a bad night
## before you see it.

const VOICES := 14
const ONES: Array[String] = ["pluck", "fling", "splat", "far", "smash", "plop", "copper", "crunch", "drop", "tap", "coin", "snuffle", "croak", "quack", "up", "morning", "prize", "clap"]
const MUNCHES := 3
## How long between munches with one eating, and how many eating's as busy as it gets.
const MUNCH_EVERY := 1.05
const BUSIEST := 14.0
const SILENT := -60.0

var settings: Settings
## "night", "evening" or nothing.
var around := ""

var _voices: Array[AudioStreamPlayer] = []
var _next := 0
var _files: Dictionary[String, AudioStream] = {}
var _loops: Dictionary[String, AudioStreamPlayer] = {}
var _munch_in := 0.0
var _last_munch := 0


func _init(new_settings: Settings) -> void:
	settings = new_settings


func _ready() -> void:
	for i in VOICES:
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		_voices.append(voice)
	for name in ONES:
		_files[name] = load("res://sound/files/%s.wav" % name)
	for i in MUNCHES:
		_files["munch_%d" % i] = load("res://sound/files/munch_%d.wav" % (i + 1))
	for name: String in ["night", "evening"]:
		var player := AudioStreamPlayer.new()
		var stream: AudioStreamWAV = load("res://sound/files/%s.wav" % name)
		stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
		stream.loop_begin = 0
		stream.loop_end = int(stream.get_length() * stream.mix_rate)
		player.stream = stream
		player.volume_db = SILENT
		add_child(player)
		_loops[name] = player


func play(name: String, loud := -6.0, pitch := 1.0) -> void:
	if not settings.sound:
		return
	var voice := _voices[_next]
	_next = (_next + 1) % VOICES
	voice.stream = _files[name]
	voice.volume_db = loud
	voice.pitch_scale = pitch
	voice.play()


## Call it every frame with how many are eating.
func munching(eating: int, delta: float) -> void:
	if eating < 1:
		_munch_in = minf(_munch_in, 0.3)
		return
	var busy := minf(eating, BUSIEST)
	_munch_in -= delta
	if _munch_in > 0.0:
		return
	_munch_in = MUNCH_EVERY / (0.6 + 0.4 * busy) * randf_range(0.7, 1.3)
	_last_munch = (_last_munch + randi_range(1, MUNCHES - 1)) % MUNCHES
	play("munch_%d" % _last_munch, -21.0 + busy * 0.75, randf_range(0.82, 1.22))


func _process(delta: float) -> void:
	for name in _loops:
		var loop := _loops[name]
		var wanted := (-13.0 if name == "night" else -15.0) if name == around and settings.sound else SILENT
		loop.volume_db = move_toward(loop.volume_db, wanted, delta * (90.0 if not settings.sound else 34.0))
		if loop.volume_db > SILENT + 1.0 and not loop.playing:
			loop.play()
		elif loop.volume_db <= SILENT + 1.0 and loop.playing:
			loop.stop()
