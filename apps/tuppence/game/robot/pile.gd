extends Node3D
## Makes the pile the game opens with. It plays a machine until it's full, keeps how it looked at the
## end of each stroke, then tries every one with a few slow taps. The keeper is the one where coins
## start dropping soonest and keep dropping: a real machine always looks about to pay out.
## Each seed plays a different machine, so run a few at once and keep the file with the best score.
## godot --headless --fixed-fps 60 --path . robot/pile.tscn -- seed=1 out=/tmp/pile_1.json

const START_WITH := 200
const PLAY_FOR := 130.0
## Only strokes after this count, and only some of them. Before it, the pile is still finding its shape.
const FULL_AFTER := 70.0
const EVERY_STROKES := 3
const DROP_EVERY := 0.8
const TRY_FOR := 12.0
const TAP_EVERY := 1.4
const PLAYERS := 2

var _machine: CoinMachine
var _random := RandomNumberGenerator.new()
var _piles: Array[Array] = []
var _best: Array[Transform3D] = []
var _best_score := -1.0


func _ready() -> void:
	_random.seed = 1
	var out := Pile.PATH
	for word in OS.get_cmdline_user_args():
		if word.begins_with("seed="):
			_random.seed = int(word.substr(5))
		if word.begins_with("out="):
			out = word.substr(4)
	await _fill_up()
	for pile in _piles:
		var score := 0.0
		for player in PLAYERS:
			score += await _try(pile, player)
		if score > _best_score:
			_best_score = score
			_best.assign(pile)
	Pile.save_all(_best, out)
	print("kept %d coins, the best of %d piles, scoring %.1f" % [_best.size(), _piles.size(), _best_score])
	get_tree().quit()


func _new_machine() -> void:
	if _machine:
		_machine.free()
	_machine = CoinMachine.new()
	add_child(_machine)


func _drop() -> void:
	var at := Vector3(_random.randf_range(-Tuning.DROP_REACH, Tuning.DROP_REACH), Tuning.DROP_Y, Tuning.DROP_Z)
	_machine.add_coin(Tuning.Kind.TUPPENCE, Transform3D(Basis(Vector3.RIGHT, PI / 2.0), at), 2.0)


func _fill_up() -> void:
	_new_machine()
	for i in START_WITH:
		var top := i % 2 == 0
		var z := _random.randf_range(0.6, Tuning.SHELF_DEPTH - 0.3) if top else _random.randf_range(Tuning.SHELF_DEPTH + 2.3, Tuning.BED_END - 0.6)
		var at := Vector3(_random.randf_range(-4.4, 4.4), (1.7 if top else 0.2) + i * 0.02, z)
		_machine.add_coin(Tuning.Kind.TUPPENCE, Transform3D(Basis.IDENTITY, at), 2.0, false)
	var next_drop := 0.0
	var strokes := 0
	var was_going_back := false
	for step in int(PLAY_FOR * 60.0):
		await get_tree().physics_frame
		if step / 60.0 >= next_drop:
			next_drop += DROP_EVERY
			_drop()
		# The game starts a machine with its shelf right back, so that's when to look.
		var going_back := _machine.works.shelves[0].now < _machine.works.shelves[0].before
		if was_going_back and not going_back and step > FULL_AFTER * 60.0:
			strokes += 1
			if strokes % EVERY_STROKES == 0:
				_piles.append(_resting())
		was_going_back = going_back


## Every coin that's on the pile, leaving out the ones still falling.
func _resting() -> Array[Transform3D]:
	var places: Array[Transform3D] = []
	for coin in _machine.coins:
		if coin.landed and not coin.won and coin.now.origin.y > 0.0 and coin.now.origin.y < Tuning.RAMP_FOOT:
			places.append(coin.now)
	return places


## One point for each second something went over the front, half for each one off the shelf, and more
## for an early start. A great heap in one go is spent, not saved up, so it counts against.
func _try(pile: Array, player: int) -> float:
	_new_machine()
	_random.seed = 100 + player
	for place: Transform3D in pile:
		_machine.add_coin(Tuning.Kind.TUPPENCE, place, 2.0, false)
	var front := {}
	var shelf := {}
	var up := {}
	for step in int(TRY_FOR * 60.0):
		if step % int(TAP_EVERY * 60.0) == 60:
			_drop()
		await get_tree().physics_frame
		var second := step / 60
		for coin in _machine.coins:
			var above := coin.now.origin.y > Tuning.SHELF_TOP - 0.1
			if up.get(coin.id, false) and not above:
				shelf[second] = true
			up[coin.id] = above
			if coin.won and not up.has(-coin.id):
				up[-coin.id] = true
				front[second] = front.get(second, 0) + 1
	var score := shelf.size() * 0.5 + front.size()
	if front:
		score += clampf(6.0 - front.keys()[0], 0.0, 6.0)
		score -= maxf(front.values().max() - 5, 0.0)
	return score
