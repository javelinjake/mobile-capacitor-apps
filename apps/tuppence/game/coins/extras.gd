class_name Extras
extends RefCounted
## The fun that goes on while you play: the party piece, banging the glass, the gull and Dad's dares.
## The rules for each are in rules/; this is where they meet the coins.

signal party_started
## A cannonball, a meteor or Nan's handbag has done something at `at`.
signal party_moment(what: StringName, at: Vector3)
signal banged
signal alarm
signal sulk_over
signal gull_came
signal gull_left(shooed: bool)
signal dare(what: StringName)

enum Party { TIDE, LIGHTS, CANNON, METEOR, HANDBAG, BOO }

const BALLS := 3
const BALL_EVERY := 0.55
const TIDE_TAKES := 1.7
const BAG_COINS := 26
const BAG_EVERY := 0.055
const BOOS := 2
const BOO_EVERY := 0.9
## How long a cannonball gets to roll off by itself.
const BALL_LASTS := 7.0

var glass := Glass.new()
var gull: Gull
var dares: Dares
## How long the party piece has been going, or below 0 when it isn't.
var party_for := -1.0

var _table: Table
var _random: RandomNumberGenerator
var _sent := 0
var _balls: Array[Coin] = []


func _init(table: Table, random: RandomNumberGenerator) -> void:
	_table = table
	_random = random
	gull = Gull.new(random)
	dares = Dares.new(random)


func party() -> Party:
	return _table.play.machine as Party


func tick(delta: float) -> void:
	var play := _table.play
	if glass.tick(delta):
		_table.machine.stopped = false
		sulk_over.emit()
	match gull.tick(delta, play.owned.size() >= Config.GULL_AT and party_for < 0.0):
		&"came":
			gull_came.emit()
		&"bored":
			gull_left.emit(false)
	var a_second := play.takings.usual() / play.coin_worth()
	var happened := dares.tick(delta, play.owned.size() >= Config.DARE_AT and glass.sulking <= 0.0, a_second, _prize_about)
	if happened:
		if happened == &"won":
			_pay_up()
		dare.emit(happened)
	if party_for >= 0.0:
		_carry_on(delta)
	_tidy_balls()


func _prize_about() -> bool:
	return _table.machine.coins.any(func(coin: Coin) -> bool: return coin.kind == Tuning.Kind.PRIZE and not coin.won)


func coin_won(coin: Coin) -> void:
	dares.coin_won(_table.fall.within_a_second(), coin.kind == Tuning.Kind.PRIZE)


# The party piece.

func start_party() -> bool:
	if party_for >= 0.0 or glass.sulking > 0.0 or not _table.play.use_party():
		return false
	party_for = 0.0
	_sent = 0
	if party() == Party.LIGHTS:
		_table.play.doubled = Config.DOUBLED_FOR
	party_started.emit()
	return true


func _carry_on(delta: float) -> void:
	party_for += delta
	match party():
		Party.TIDE:
			_roll_in(delta)
			_finish_at(TIDE_TAKES)
		Party.LIGHTS:
			_finish_at(Config.DOUBLED_FOR)
		Party.CANNON:
			if _sent < BALLS and party_for > 0.35 + _sent * BALL_EVERY:
				_fire()
			_finish_at(3.0)
		Party.METEOR:
			_fall_to_earth()
			_finish_at(2.4)
		Party.HANDBAG:
			if _sent < BAG_COINS and party_for > 0.7 + _sent * BAG_EVERY:
				_tip_one_out()
			_finish_at(2.8)
		Party.BOO:
			if _sent < BOOS and party_for > 0.55 + _sent * BOO_EVERY:
				_boo()
			_finish_at(2.6)


## The machine's coming apart, so whatever was going on is over.
func stop() -> void:
	party_for = -1.0
	glass.sulking = 0.0


func _finish_at(seconds: float) -> void:
	if party_for >= seconds:
		party_for = -1.0


## How far down the machine the wave has got.
func tide_at() -> float:
	return lerpf(-0.6, Tuning.BED_END + 2.0, clampf(party_for / TIDE_TAKES, 0.0, 1.0))


func _roll_in(delta: float) -> void:
	for coin in _table.machine.coins:
		var behind := tide_at() - coin.now.origin.z
		if coin.landed and not coin.won and behind > 0.0 and behind < 1.6:
			_table.machine.push(coin, Vector3(0, 11.0, 24.0) * delta)


func _fire() -> void:
	_sent += 1
	var from := Vector3(_random.randf_range(-2.8, 2.8), 5.4, 0.6)
	var ball := _add_ball(from)
	_table.machine.throw(ball, Vector3(_random.randf_range(-1.0, 1.0), -3.0, 13.0))
	party_moment.emit(&"cannon", from)


func _add_ball(from: Vector3) -> Coin:
	var ball := _table.machine.add_coin(Tuning.Kind.BALL, Transform3D(Basis.IDENTITY, from), 0.0, false)
	_balls.append(ball)
	return ball


func _fall_to_earth() -> void:
	if _sent == 0:
		_sent = 1
		_table.machine.throw(_add_ball(Vector3(_random.randf_range(-1.8, 1.8), 13.0, 2.0)), Vector3(0, -12.0, 4.6))
	elif _sent == 1 and _balls and (_balls[-1].now.origin.y < 0.9 or party_for > 1.2):
		_sent = 2
		var middle := _balls[-1].now.origin
		_table.machine.take_out(_balls.pop_back())
		_table.machine.knock(Vector3(middle.x, 0.0, middle.z), 4.2, 5.0, 7.0, 6.0)
		party_moment.emit(&"meteor", middle)


## The meteor, while it's still on its way.
func meteor() -> Coin:
	return _balls[-1] if party() == Party.METEOR and _sent == 1 and _balls else null


## Nan's sixpences are old ones. They pay double.
func _tip_one_out() -> void:
	_sent += 1
	var at := Vector3(_random.randf_range(-1.1, 1.1), 3.6, 5.0)
	_rain(at, _table.play.coin_worth() * 2.0, Vector3(_random.randf_range(-2.4, 2.4), -2.0, _random.randf_range(1.5, 4.5)))
	party_moment.emit(&"handbag", at)


## Every coin in there gets the fright of its life, and jumps away from the back wall.
func _boo() -> void:
	_sent += 1
	for coin in _table.machine.coins:
		if coin.landed and not coin.won:
			_table.machine.push(coin, Vector3(_random.randf_range(-0.8, 0.8), 3.8, 3.4 if coin.now.origin.y < Tuning.SHELF_TOP else 2.2))
	party_moment.emit(&"boo", Vector3(0, 3.5, 2.0))


func _rain(at: Vector3, worth: float, going: Vector3) -> void:
	var turn := Basis.from_euler(Vector3(_random.randf() * TAU, _random.randf() * TAU, 0))
	var coin := _table.machine.add_coin(Tuning.Kind.GOLD, Transform3D(turn, at), maxf(worth, 1.0), false)
	_table.machine.throw(coin, going)


## A ball that hasn't found its own way out is quietly taken away.
func _tidy_balls() -> void:
	for ball: Coin in _balls.duplicate():
		if ball.age > BALL_LASTS or ball.now.origin.y < Tuning.WON_BELOW:
			_balls.erase(ball)
			if ball.age > BALL_LASTS:
				_table.machine.take_out(ball)


# Banging the glass.

func bang() -> Glass.Got:
	var got := glass.bang(_table.play.power("temper"))
	if got == Glass.Got.SHOVE:
		for coin in _table.machine.coins:
			if coin.landed and not coin.won:
				var on_bed := coin.now.origin.y < Tuning.SHELF_TOP
				_table.machine.push(coin, Vector3(_random.randf_range(-0.6, 0.6), 1.6, 2.6 if on_bed else 1.4))
		banged.emit()
	elif got == Glass.Got.ALARM:
		_table.machine.stopped = true
		alarm.emit()
	return got


# The gull.

## Where it stands: on the pile, a little way back from the edge.
func gull_place() -> Vector3:
	return Vector3(gull.x, 0.55, Tuning.BED_END - 1.9)


func shoo() -> bool:
	if not gull.shoo():
		return false
	var at := gull_place()
	_table.machine.knock(at, 2.4, 2.2, 3.4, 4.5)
	_rain(at + Vector3(0, 1.4, 0.4), _table.play.takings.usual() * Config.GULL_PAYS * _table.play.power("gull"), Vector3(0, 3.0, 2.2))
	gull_left.emit(true)
	return true


# Dad's dares.

## Dad pays in gold, straight on to the front of the bed.
func _pay_up() -> void:
	var each := maxf(_table.play.takings.usual() * Config.DARE_PAYS * _table.play.power("dares") / Config.DARE_COINS, _table.play.coin_worth())
	for i in Config.DARE_COINS:
		var at := Vector3((i - (Config.DARE_COINS - 1) / 2.0) * 1.3, 5.0 + i % 2 * 0.7, Tuning.BED_END - 2.0)
		_rain(at, each, Vector3(0, -1.0, 1.0))
