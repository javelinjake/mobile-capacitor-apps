class_name Train
extends Way
## Ghost Train. Every so often a little train goes across, where the coins come out from behind the glass.
## Whatever lands in it goes with it and pays out at the far end: the more there are aboard, the more every
## one of them is worth. Then the ghost throws them all back on the pile. So you save them up, wait for it,
## and tip the lot in.

## How long each carriage is, and the engine, and how much of a carriage a coin can fall into.
const LONG := 1.9
const OPENING := 1.72
## Where the coins get on.
const DOOR_HIGH := 2.9
const DOOR_LOW := 1.9
const DOOR_BACK := -0.35
const DOOR_FRONT := 1.3

## Where the engine is, across the machine. It goes from left to right.
var x := -99.0
var is_running := false
var carriages := Config.CARRIAGES
## How many coins are in each carriage, and what they came to on their own.
var aboard: Array[int] = []
var worth := 0.0
## What the last one paid, how many were on it and how many times over.
var paid := 0.0
var paid_for := 0
var paid_times := 1.0

## How quickly they're thrown back.
const THROWS_EVERY := 0.07

var _next := Config.TRAIN_EVERY * 0.45
var _to_throw := 0
var _throw_in := 0.0


func tick(delta: float) -> void:
	_throw_back(delta)
	if not is_running:
		_next -= delta
		if _next <= 0.0:
			_set_off()
		return
	x += Config.TRAIN_SPEED * delta
	for coin: Coin in table.machine.coins.duplicate():
		var at := coin.now.origin
		if coin.kind != Tuning.Kind.PRIZE and coin.age < 4.0 and at.y < DOOR_HIGH and at.y > DOOR_LOW and at.z > DOOR_BACK and at.z < DOOR_FRONT:
			var carriage := carriage_at(at.x)
			if carriage >= 0:
				_board(coin, carriage)
	if x - LONG * (carriages + 0.5) > Tuning.WIDTH / 2.0:
		_pay()


func _set_off() -> void:
	is_running = true
	x = -Tuning.WIDTH / 2.0 - LONG
	carriages = int(trick(Config.CARRIAGES))
	aboard.clear()
	aboard.resize(carriages)
	aboard.fill(0)
	worth = 0.0
	happened.emit(&"train_came", Vector3(x, 2.4, 0.4))


## Where a carriage is. 0 is the one behind the engine.
func middle_of(carriage: int) -> float:
	return x - LONG * (carriage + 1)


## The carriage over this spot, or -1.
func carriage_at(across: float) -> int:
	for i in carriages:
		if absf(across - middle_of(i)) < OPENING / 2.0:
			return i
	return -1


func how_many_aboard() -> int:
	return aboard.reduce(func(sum: int, many: int) -> int: return sum + many, 0)


## How many times over this many coins pay.
func times(many: int) -> float:
	return pays(minf(1.0 + many * Config.ABOARD_ADDS, Config.ABOARD_MOST)) if many > 1 else 1.0


func _board(coin: Coin, carriage: int) -> void:
	aboard[carriage] += 1
	worth += coin.worth
	var at := coin.now.origin
	if coin.kind == Tuning.Kind.LUCKY:
		table.hand_back()
	table.machine.take_out(coin)
	happened.emit(&"aboard", at)


func _pay() -> void:
	is_running = false
	_next = Config.TRAIN_EVERY
	paid_for = how_many_aboard()
	paid_times = times(paid_for)
	paid = 0.0
	if paid_for > 0:
		paid = table.earn_lots(worth * paid_times, paid_for)
		_to_throw = paid_for
		happened.emit(&"train_paid", Vector3(3.4, 2.6, 0.4))


func _throw_back(delta: float) -> void:
	_throw_in -= delta
	if _to_throw > 0 and _throw_in <= 0.0:
		_to_throw -= 1
		_throw_in = THROWS_EVERY
		var turn := Basis.from_euler(Vector3(random.randf() * TAU, random.randf() * TAU, 0))
		var at := Vector3(random.randf_range(-4.3, 4.3), 3.4, 0.9)
		var coin := table.machine.add_coin(Tuning.Kind.TUPPENCE, Transform3D(turn, at), table.play.coin_worth(), false)
		table.machine.throw(coin, Vector3(0, -2.0, random.randf_range(0.0, 3.0)))


func stop() -> void:
	is_running = false
	_to_throw = 0
	x = -99.0
