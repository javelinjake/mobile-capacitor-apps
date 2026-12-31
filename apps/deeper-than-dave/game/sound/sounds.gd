class_name Sounds
extends Node
## Every sound. Nothing with more than one recording plays the same one twice running.

const VOICES := 20
const MANY := {"dig_soft": 5, "dig_sand": 5, "dig_hard": 5, "dig_wet": 5, "dig_glass": 5, "patter": 3, "step": 4, "effort": 3, "morning": 3, "coin": 4, "tin": 3, "spade_far": 3, "poke": 3, "tink": 3, "scrape": 3, "clang": 3, "rattle": 4}
const ONCE: Array[String] = ["land", "oof", "till", "loose", "first", "broke", "full", "tap", "buy", "deeper", "through", "bell", "train", "wipe"]
const LOOPS: Array[String] = ["garden", "underground", "winch", "humming"]
## What digging in each kind of ground sounds like, in the order of Layers.Kind.
const GROUND: Array[String] = [
	"dig_soft", "dig_wet", "dig_sand", "dig_hard", "dig_sand", "dig_wet", "dig_hard", "dig_soft", "dig_wet", "dig_hard",
	"dig_sand", "dig_hard", "dig_glass", "dig_hard",
]

## What each tool sounds like landing, how loud, and how high.
const TOOLS: Array = [
	["poke", -13.0, 1.25], ["tink", -17.0, 1.25], ["tink", -16.0, 1.0], ["tink", -15.0, 0.72], ["scrape", -14.0, 1.2],
	["scrape", -12.0, 1.0], ["scrape", -11.0, 0.85], ["clang", -12.0, 1.0], ["scrape", -10.0, 0.7],
	["rattle", -12.0, 1.0], ["rattle", -11.5, 1.12], ["rattle", -11.0, 0.88],
]

var settings: Settings
var _voices: Array[AudioStreamPlayer] = []
var _next := 0
var _loaded := {}
var _last := {}
var _loops := {}
var _wanted := {}


func _init(from: Settings) -> void:
	settings = from


func _ready() -> void:
	for n in VOICES:
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		_voices.append(voice)
	for what: String in MANY:
		var all: Array[AudioStream] = []
		for n in MANY[what]:
			all.append(load("res://sound/files/%s_%d.wav" % [what, n + 1]))
		_loaded[what] = all
	for what in ONCE:
		_loaded[what] = [load("res://sound/files/%s.wav" % what)]
	for what in LOOPS:
		var player := AudioStreamPlayer.new()
		var stream: AudioStreamOggVorbis = load("res://sound/files/%s.ogg" % what)
		stream.loop = true
		player.stream = stream
		player.volume_db = -80.0
		add_child(player)
		_loops[what] = player
		_wanted[what] = -80.0


func play(what: String, loud := -8.0, pitch := 1.0) -> void:
	if not settings.on.sound:
		return
	var all: Array = _loaded[what]
	var n := randi() % all.size()
	if all.size() > 1 and n == _last.get(what, -1):
		n = (n + 1) % all.size()
	_last[what] = n
	var voice := _voices[_next]
	_next = (_next + 1) % VOICES
	voice.stream = all[n]
	voice.volume_db = loud
	voice.pitch_scale = pitch
	voice.play()


## A tool landing: the tool itself, and more of the ground when a piece comes out.
func dig(kind: int, look: int, gone: bool) -> void:
	var tool_: Array = TOOLS[look]
	var hard := Config.TOUGH[kind] > 1.08
	play(tool_[0], float(tool_[1]) + (2.0 if hard else 0.0), randf_range(0.94, 1.06) * float(tool_[2]))
	if gone:
		play(GROUND[kind], lerpf(-15.0, -7.0, minf(look / 8.0, 1.0)), randf_range(0.93, 1.07) * lerpf(1.5, 0.95, minf(look / 7.0, 1.0)))
		if randf() < 0.4:
			play("patter", -18.0, randf_range(0.9, 1.1))


## The same sound, `step` notes up a cheerful scale.
func note(what: String, step: int, loud := -8.0) -> void:
	const SCALE: Array[int] = [0, 2, 4, 7, 9, 12, 14, 16]
	play(what, loud, pow(2.0, SCALE[mini(step, 7)] / 12.0))


## How loud each of the ones that go on and on should be.
func want(what: String, loud: float) -> void:
	_wanted[what] = loud


func _process(delta: float) -> void:
	for what: String in _loops:
		var player: AudioStreamPlayer = _loops[what]
		var to: float = _wanted[what] if settings.on.sound else -80.0
		if to <= -70.0 and player.volume_db < -50.0:
			if player.playing:
				player.stop()
			continue
		if not player.playing:
			player.play(randf() * player.stream.get_length() if what != "humming" else 0.0)
		var now := db_to_linear(player.volume_db)
		player.volume_db = linear_to_db(maxf(lerpf(now, db_to_linear(to), 1.0 - exp(-5.0 * delta)), 0.0001))


## Nothing plays on while the phone's in a pocket.
func pause(paused: bool) -> void:
	for player: AudioStreamPlayer in _loops.values() + _voices:
		player.stream_paused = paused
