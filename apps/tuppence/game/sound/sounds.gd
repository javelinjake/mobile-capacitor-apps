class_name Sounds
extends Node
## Every sound. Clinks never play the same recording twice running, and each extra coin in a fall
## plays a little higher, so a big one sounds like it's climbing.

const VOICES := 26
## Semitones a fall climbs by, at most.
const CLIMB := 14.0
const SINGLES: Array[String] = [
	"slot", "empty", "buy", "quack", "magnet", "spill", "power_down", "tap", "big_fall", "new_prize", "tada", "bang", "alarm",
	"gull", "flap", "tide", "lights", "cannon", "meteor", "bag", "dare", "dare_lost", "rock", "parrot", "alien", "dog", "ghost", "dark", "flood", "gravity", "runaway",
	"lamp", "chest_came", "chest", "star", "on_time", "train", "aboard", "train_paid", "boo", "slow", "camera", "scratch", "lucky", "rattle",
	"splash", "throw", "tin_01", "tin_02", "tin_03", "tin_04", "whistle", "nan",
]

var settings: Settings

var _voices: Array[AudioStreamPlayer] = []
var _next := 0
var _clinks := Family.new("clink", 16)
var _trays := Family.new("tray", 12)
var _pins := Family.new("pin", 8)
var _single: Dictionary[String, AudioStream] = {}
var _motor := AudioStreamPlayer.new()
var _sea := AudioStreamPlayer.new()
var _arcade := AudioStreamPlayer.new()
var _quiet_until := 0
var _in_a_row := 0
var _last_won := 0


## One kind of sound, recorded several times.
class Family:
	var _all: Array[AudioStream] = []
	var _last := -1

	func _init(name: String, many: int) -> void:
		for i in many:
			_all.append(load("res://sound/files/%s_%02d.wav" % [name, i + 1]))

	func pick() -> AudioStream:
		var choice := randi_range(0, _all.size() - 2)
		if choice >= _last and _last >= 0:
			choice += 1
		_last = choice
		return _all[choice]


func _init(new_settings: Settings) -> void:
	settings = new_settings


func _ready() -> void:
	for i in VOICES:
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		_voices.append(voice)
	for name in SINGLES:
		_single[name] = load("res://sound/files/%s.wav" % name)
	_loop(_motor, "motor", -80.0)
	_loop(_sea, "sea", -80.0)
	_loop(_arcade, "arcade", -80.0)


func _loop(player: AudioStreamPlayer, name: String, loud: float) -> void:
	var stream: AudioStreamOggVorbis = load("res://sound/files/%s.ogg" % name)
	stream.loop = true
	player.stream = stream
	player.volume_db = loud
	add_child(player)
	player.play()


func _play(stream: AudioStream, loud: float, pitch := 1.0) -> void:
	if not settings.coin_sounds:
		return
	var voice := _voices[_next]
	_next = (_next + 1) % VOICES
	voice.stream = stream
	voice.volume_db = loud
	voice.pitch_scale = pitch
	voice.play()


func once(name: String, loud := -6.0, pitch := 1.0) -> void:
	_play(_single[name], loud, pitch)


## A falling coin has hit something: a pin, the ramp or the pile.
func knock(coin: Coin, hard: float) -> void:
	if coin.kind == Tuning.Kind.CHEST:
		return
	var now := Time.get_ticks_msec()
	if now < _quiet_until:
		return
	_quiet_until = now + 28
	var loud := lerpf(-26.0, -8.0, clampf((hard - 1.6) / 9.0, 0.0, 1.0))
	var lower := 0.86 if coin.kind == Tuning.Kind.GOLD else 1.08 if coin.kind == Tuning.Kind.TENPENCE else 1.0
	if coin.now.origin.y > Tuning.RAMP_FOOT + 0.6:
		_play(_pins.pick(), loud - 6.0, randf_range(0.94, 1.06))
	else:
		_play(_clinks.pick(), loud, lower * randf_range(0.95, 1.05))


func win(coin: Coin) -> void:
	var now := Time.get_ticks_msec()
	_in_a_row = _in_a_row + 1 if now - _last_won < 420 else 0
	_last_won = now
	var up := CLIMB * (1.0 - exp(-_in_a_row / 14.0))
	_play(_trays.pick(), -7.0 if _in_a_row < 12 else -10.0, pow(2.0, up / 12.0) * randf_range(0.985, 1.015))
	if coin.kind == Tuning.Kind.PRIZE:
		once(of_prize(coin), -5.0)


## The same sound, `step` notes up a cheerful scale.
func note(name: String, step: int, loud := -8.0) -> void:
	const SCALE: Array[int] = [0, 2, 4, 7, 9]
	@warning_ignore("integer_division")
	once(name, loud, pow(2.0, (SCALE[step % 5] + 12 * mini(step / 5, 1)) / 12.0))


## The noise a prize makes.
static func of_prize(coin: Coin) -> String:
	var kind := Prizes.kind_of(coin.prize)
	return "quack" if kind == "duck" else kind


## The motor strains with the shelf, and the arcade carries on next door.
func tick(delta: float, shelf_speed: float, playing: bool) -> void:
	var noisy := settings.arcade_noise
	_ease(_motor, lerpf(-34.0, -23.0, clampf(shelf_speed / 1.5, 0.0, 1.0)) if noisy and playing else -80.0, delta)
	_motor.pitch_scale = lerpf(0.94, 1.03, clampf(shelf_speed / 1.5, 0.0, 1.0))
	_ease(_sea, (-24.0 if playing else -13.0) if noisy else -80.0, delta)
	_ease(_arcade, (-21.0 if playing else -28.0) if noisy else -80.0, delta)


func _ease(player: AudioStreamPlayer, wanted: float, delta: float) -> void:
	var now := db_to_linear(player.volume_db)
	player.volume_db = linear_to_db(maxf(lerpf(now, db_to_linear(wanted), 1.0 - exp(-4.0 * delta)), 0.00001))


## Nothing should play on while the phone is in a pocket.
func pause(paused: bool) -> void:
	for player: AudioStreamPlayer in [_motor, _sea, _arcade]:
		player.stream_paused = paused
