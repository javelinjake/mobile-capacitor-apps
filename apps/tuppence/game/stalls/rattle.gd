class_name Rattle
extends MachineGo
## The last surprise, for finding every prize there is. The Big Tuppence has been keeping something at the
## bottom all this time, and it isn't yours.

const BANGS := 3
## What Nan scratched on hers, on the day the pier opened.
const HERS: Array[PackedVector2Array] = [
	[Vector2(-0.56, -0.34), Vector2(-0.57, 0.10), Vector2(-0.40, 0.08), Vector2(-0.27, -0.03), Vector2(-0.26, -0.18), Vector2(-0.37, -0.31), Vector2(-0.58, -0.33)],
	[Vector2(0.02, -0.34), Vector2(-0.11, -0.26), Vector2(-0.14, -0.10), Vector2(-0.07, 0.05), Vector2(0.05, 0.08), Vector2(0.16, -0.02), Vector2(0.17, -0.20), Vector2(0.09, -0.32), Vector2(0.0, -0.34)],
	[Vector2(0.28, -0.32), Vector2(0.60, -0.35)],
	[Vector2(0.44, -0.33), Vector2(0.42, 0.10)],
	[Vector2(-0.38, 0.27), Vector2(-0.33, 0.22), Vector2(-0.34, 0.50)],
	[Vector2(-0.06, 0.30), Vector2(-0.15, 0.23), Vector2(-0.20, 0.32), Vector2(-0.12, 0.38), Vector2(-0.05, 0.30), Vector2(-0.08, 0.50)],
	[Vector2(0.06, 0.24), Vector2(0.21, 0.22), Vector2(0.11, 0.50)],
	[Vector2(0.31, 0.27), Vector2(0.36, 0.22), Vector2(0.35, 0.51)],
]

var _own: Play
var _bangs := 0
var _to_rain: Array[int] = []
var _rain_in := 0.0
var _ends_in := -1.0
var _coin := ScratchPage.Face.new()
var _story := Sheet.new()
var _words := Style.label("", Style.plain, 24, Style.INK, true)
var _button: Button
var _told := 0


func own_play() -> Play:
	if _own == null:
		_own = Play.new(_random)
		_own.start_machine(Play.LAST)
		_own.owned.assign([&"guards"])
	return _own


func about() -> Dictionary:
	return {
		"name": "Something’s rattling", "go": "BANG THE GLASS", "one": "", "many": "",
		"how": "That’s all thirty prizes, and nobody’s ever done that. Now there’s a noise coming from the bottom of The Big Tuppence.",
	}


func _ready() -> void:
	_to_rain.assign(range(Prizes.how_many()))
	super()
	_bar.modulate.a = 0.0
	_fingers.tapped.connect(func(_spot: Vector2) -> void: _bang())
	_over.add_child(_story)
	_coin.lines = HERS.duplicate()
	_coin.modulate = Color(0.86, 0.76, 0.68)
	_coin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_coin.custom_minimum_size = Vector2(300, 300)
	_coin.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_words.text = "One 2p, worn nearly flat, with somebody’s initials on it. They’re not yours."
	_button = Style.button("WHOSE ARE THEY?")
	_button.pressed.connect(_tell_more)
	for piece: Control in [Style.gap(2), _coin, _words, _button, Style.gap(4)]:
		_story.stack.add_child(piece)
	Route.set_out(self)


func begin() -> void:
	super()
	_bang()


func _bang() -> void:
	if _bangs >= BANGS or part != Part.GOING:
		return
	_bangs += 1
	_sounds.once("bang", -4.0, 1.06 - _bangs * 0.05)
	_sounds.once("rattle", -5.0)
	_haptics.bang()
	_stage.eye.shake = 0.5 + _bangs * 0.15
	for coin in _table.machine.coins:
		_table.machine.push(coin, Vector3(randf_range(-0.6, 0.6), 2.0, 1.4))
	_pops.shout(["", "AGAIN", "ONE MORE", "HERE IT COMES"][_bangs], "")
	if _bangs == BANGS:
		_ends_in = 3.4


func _physics_process(delta: float) -> void:
	_rain_in -= delta
	# Ten prizes come down for each bang.
	if part == Part.GOING and _rain_in <= 0.0 and _to_rain.size() > Prizes.how_many() * (BANGS - _bangs) / BANGS:
		_rain_in = 0.12
		var prize: int = _to_rain.pop_at(randi_range(0, _to_rain.size() - 1))
		var turn := Basis.from_euler(Vector3(randf() * TAU, randf() * TAU, 0))
		var coin := _table.machine.add_coin(Tuning.Kind.PRIZE, Transform3D(turn, Vector3(randf_range(-4.0, 4.0), 7.0, randf_range(0.6, 3.0))), 0.0, false)
		coin.prize = prize
		_sounds.once(Sounds.of_prize(coin), -12.0, randf_range(0.9, 1.2))
	if _ends_in >= 0.0:
		_ends_in -= delta
		if _ends_in < 0.0:
			_let_go()


## Out it all goes, and the last thing out is hers.
func _let_go() -> void:
	_sounds.once("spill", -2.0)
	_haptics.spill(2.4)
	_stage.bulbs.mood = Bulbs.Mood.PARTY
	_table.machine.spill(Ending.new(0))
	await get_tree().create_timer(3.6).timeout
	_table.machine.stop_spilling()
	_table.machine.clear()
	_table.machine.add_coin(Tuning.Kind.LUCKY, Transform3D(Basis(Vector3.RIGHT, PI / 2.0), Vector3(0.2, Tuning.DROP_Y, Tuning.DROP_Z)), 2.0)
	_sounds.once("slot", -5.0, 0.8)
	_stage.bulbs.mood = Bulbs.Mood.IDLE
	await get_tree().create_timer(2.6).timeout
	part = Part.OVER
	_sounds.once("nan", -5.0)
	_story.rise()


func _tell_more() -> void:
	_told += 1
	_sounds.once("tap", -10.0)
	match _told:
		1:
			_words.text = "They’re Nan’s. She dropped it in on the day the pier opened, in 1971, and she’s been trying to win it back ever since. It’s why Dad learnt to mend machines. It’s why there’s an arcade."
			_button.text = "GIVE IT BACK"
		2:
			_words.text = "She’s put it in her purse and done the clasp up. She says you can keep the arcade. She says the doughnuts are on you."
			_button.text = "THAT’S FAIR"
			_coin.visible = false
			_play.seen_all = true
			_save()
		_:
			_go_on()


func _coin_won(coin: Coin, _first: bool) -> void:
	_sounds.win(coin)
