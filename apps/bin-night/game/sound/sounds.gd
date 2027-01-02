class_name Sounds
extends Node
## Every noise. Nothing's only ever heard: whatever makes one shows you as well.

const VOICES := 14
const MANY: Array[String] = ["paw", "grass", "gravel", "wood"]
const ONES: Array[String] = ["plastic", "tin", "glass", "cloth", "splash", "boing", "lid", "creak", "bone", "shoe", "leap", "push", "brick", "click", "tap", "stamp", "cat", "hen", "stir", "snore", "pigeons", "away", "seen", "oi_low", "oi_high", "bark", "woof"]
const LOOPS: Dictionary[String, float] = {"night": -14.0, "rain": -15.0, "party": -11.0, "hum": -25.0}
const SILENT := -60.0
## What each thing sounds like underfoot.
const UNDERFOOT: Dictionary[StringName, String] = {
	&"grass": "grass", &"planter": "grass", &"bale": "grass", &"sofa": "cloth", &"parasol": "cloth", &"gazebo": "cloth",
	&"path": "paw", &"stone": "paw", &"step": "paw", &"rock": "paw", &"roof": "paw",
	&"gravel": "gravel", &"water": "splash", &"puddle": "splash", &"trampoline": "boing", &"greenhouse": "glass",
	&"cans": "tin", &"skip": "tin", &"mixer": "tin", &"bath": "tin", &"car": "tin", &"barbecue": "tin", &"birdtable": "wood",
	&"bin": "plastic", &"butt": "plastic", &"tub": "plastic", &"playhouse": "plastic", &"speaker": "plastic",
}
## Somebody with a deep voice lives here.
const LOW: Array[int] = [2, 6, 10, 14, 16, 30, 34, 36]

var settings: Settings
## Which of the ones that go round and round should be going.
var around: Dictionary[String, bool] = {}

var _voices: Array[AudioStreamPlayer] = []
var _next := 0
var _breath := 0.0
var _files: Dictionary[String, AudioStream] = {}
var _loops: Dictionary[String, AudioStreamPlayer] = {}


func _init(new_settings: Settings) -> void:
	settings = new_settings


func _ready() -> void:
	for i in VOICES:
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		_voices.append(voice)
	for name in ONES:
		_files[name] = _sound(name)
	for name in MANY:
		for k in 3:
			_files["%s_%d" % [name, k]] = _sound("%s_%d" % [name, k])
	for name in LOOPS:
		var player := AudioStreamPlayer.new()
		var stream: AudioStreamWAV = _sound(name)
		stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
		stream.loop_begin = 0
		stream.loop_end = int(stream.get_length() * stream.mix_rate)
		player.stream = stream
		player.volume_db = SILENT
		add_child(player)
		_loops[name] = player


func _sound(name: String) -> AudioStream:
	return load("res://sound/files/%s.wav" % name)


func play(name: String, loud := -6.0, pitch := 1.0) -> void:
	if not settings.sound:
		return
	var voice := _voices[_next]
	_next = (_next + 1) % VOICES
	voice.stream = _files["%s_%d" % [name, randi() % 3] if name in MANY else name]
	voice.volume_db = loud
	voice.pitch_scale = pitch
	voice.play()


## Landing on something, or a few steps along it. `how` is how loud the rules say it was.
func foot(ground: StringName, how: float) -> void:
	var name: String = UNDERFOOT.get(ground, "wood")
	play(name, clampf(-27.0 + 7.5 * log(1.0 + how), -26.0, -2.0), randf_range(0.92, 1.08))


## What's just happened in the garden, by the name the rules have for it.
func event(what: StringName, how: float, no: int) -> void:
	if String(what).ends_with(" step"):
		foot(StringName(String(what).trim_suffix(" step")), how)
	elif Loud.LAND.has(what):
		foot(what, how)
	match what:
		&"leap":
			play("leap", -19.0, randf_range(0.95, 1.1))
		&"lid":
			play("lid", 0.0)
		&"bone":
			play("bone", -7.0)
		&"shoe":
			play("shoe", -7.0)
		&"push":
			play("push", -8.0)
		&"brick":
			play("brick", -2.0)
		&"cat":
			play("cat", -3.0)
		&"hen":
			play("hen", -4.0)
		&"click":
			play("click", -2.0)
		&"bark":
			play("bark", -5.0)
		&"woof":
			play("woof", -7.0, randf_range(0.94, 1.08))
		&"stir":
			play("stir", -7.0)
		&"pigeons":
			play("pigeons", -2.0)
		&"oi":
			play("oi_low" if no in LOW else "oi_high", 0.0)


## Somebody asleep in a deckchair, this far away. You hear her before you see her.
func snoring(far: float, delta: float) -> void:
	_breath -= delta
	if _breath <= 0.0 and far < 9.0:
		_breath = 3.6
		play("snore", -6.0 - far * 2.2)


func _process(delta: float) -> void:
	for name in _loops:
		var loop := _loops[name]
		var wanted: float = LOOPS[name] if around.get(name, false) and settings.sound else SILENT
		loop.volume_db = move_toward(loop.volume_db, wanted, delta * (110.0 if not settings.sound or name == "hum" else 40.0))
		if loop.volume_db > SILENT + 1.0 and not loop.playing:
			loop.play()
		elif loop.volume_db <= SILENT + 1.0 and loop.playing:
			loop.stop()
