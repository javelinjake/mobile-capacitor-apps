class_name Table
extends Node3D
## Puts the rules and the machine together: a drop in the rules becomes a coin in the machine, and a
## coin over the front becomes money. The game, the robot and the tests all play through this.

signal dropped(coin: Coin, by_dad: bool)
## `first` is true the first time you win a particular prize.
signal won(coin: Coin, first: bool)
signal lost(coin: Coin)
signal prize_arrived(coin: Coin)
signal pulled
signal bought(id: StringName)
signal big_fall_started
signal big_fall_ended(coins: int, pence: float)
## This fall has just become the biggest there's ever been.
signal best_fall(coins: int)
## Your lucky 2p is back in your hand: over the front, or found down the side.
signal lucky_back(found: bool)

var play: Play
var machine: CoinMachine
var extras: Extras
## What's different about playing this one.
var way: Way
var fall := FallCounter.new()
## Where Dad will drop his next one.
var dad_aims_at := 0.0
## Playtest only: how many times over everything pays.
var pays_times := 1.0
## Set while the machine is ending.
var ending: Ending

var _random: RandomNumberGenerator
var _over := false
## The biggest fall before the one going on now, and whether this one has already been cheered for.
var _to_beat := 0
var _beaten := false


func _init(new_play: Play, random: RandomNumberGenerator) -> void:
	play = new_play
	_random = random
	machine = CoinMachine.new()
	machine.prize_kind = Prizes.kind_of(Prizes.number(play.machine, 0))
	way = Way.of(self, random)
	add_child(machine)
	machine.coin_won.connect(_on_won)
	machine.coin_lost.connect(_on_lost)
	extras = Extras.new(self, random)


func _ready() -> void:
	apply()
	fill()


## Fills the machine with the usual pile. Every coin in it is worth one plain coin.
func fill() -> void:
	machine.clear()
	for place in Pile.load_all():
		machine.add_coin(Tuning.Kind.TUPPENCE, place, play.about().coin, false)
	way.filled()


func _physics_process(delta: float) -> void:
	if _over:
		return
	if ending:
		_pour(ending.pours())
		_follow_fall()
		return
	for happened in play.tick(delta):
		if extras.glass.sulking > 0.0:
			continue
		if happened == Play.DAD:
			_drop(dad_aims_at, true)
			dad_aims_at = _random.randf_range(-Tuning.DROP_REACH, Tuning.DROP_REACH) * 0.93
		elif happened == Play.MAGNET:
			machine.pull()
			pulled.emit()
	if extras.glass.sulking <= 0.0:
		way.tick(delta)
	extras.tick(delta)
	_follow_fall()


func _follow_fall() -> void:
	var was_big := fall.big
	fall.tick(play.seconds)
	var many := fall.within_a_second()
	play.most_at_once = maxi(play.most_at_once, many)
	if fall.big and not ending:
		if not was_big:
			_to_beat = play.best_fall
			_beaten = false
		play.best_fall = maxi(play.best_fall, many)
		if not _beaten and many >= _to_beat + maxi(Config.BEATS_BY, _to_beat / 8):
			_beaten = true
			best_fall.emit(many)
	if was_big and not fall.big:
		big_fall_ended.emit(fall.coins, fall.pence)


## Drops where the player tapped. False if none were ready, or the machine isn't having it.
func drop_at(x: float) -> bool:
	if _over or ending or extras.glass.sulking > 0.0 or not _drop(x, false):
		return false
	extras.dares.coin_dropped(x)
	return true


func _drop(x: float, by_dad: bool) -> bool:
	var falling := play.drop(by_dad)
	for drop in falling:
		var reach := Tuning.DROP_REACH
		var across := clampf(x + drop.aside + _random.randf_range(-0.15, 0.15), -reach, reach)
		var standing := Basis(Vector3.RIGHT, PI / 2.0) * Basis(Vector3.UP, _random.randf_range(0.0, TAU))
		var high := Tuning.DROP_Y + absf(drop.aside) * 0.4
		var coin := machine.add_coin(drop.kind, Transform3D(standing, Vector3(across, high, Tuning.DROP_Z)), drop.worth)
		coin.by_dad = by_dad
		way.dropped(coin, across)
		dropped.emit(coin, by_dad)
	if falling:
		_offer_prize()
	return not falling.is_empty()


func _offer_prize() -> void:
	var prize := play.next_prize(machine.has_prize_on_shelf())
	if prize:
		var turn := Basis(Vector3.UP, _random.randf_range(-0.7, 0.7))
		var at := Vector3(_random.randf_range(-3.4, 3.4), Tuning.SHELF_TOP + 2.2, 1.5)
		var coin := machine.add_coin(prize.kind, Transform3D(turn, at), prize.worth, false)
		coin.prize = prize.prize
		prize_arrived.emit(coin)


## What a coin pays right now, counting double pay and the playtest's speed-up.
func pays(coin: Coin) -> float:
	return coin.worth * _just_now() * (play.power("big") if fall.big else 1.0)


## How many times over everything pays at the moment.
func _just_now() -> float:
	return pays_times * (2.0 if play.doubled > 0.0 else 1.0)


func _on_won(coin: Coin) -> void:
	if coin.kind == Tuning.Kind.BALL:
		return
	var was_big := fall.big
	if coin.kind == Tuning.Kind.CHEST:
		coin.worth = (way as Buried).holds() / 2.0
	var paid := pays(coin)
	coin.paid = paid
	play.earn(paid)
	fall.add(play.seconds, paid)
	extras.coin_won(coin)
	way.won(coin)
	if coin.kind == Tuning.Kind.LUCKY:
		hand_back()
	won.emit(coin, coin.kind == Tuning.Kind.PRIZE and play.collect(coin.prize))
	if fall.big and not was_big:
		big_fall_started.emit()


## Some of what goes down the sides still pays, if there's a prize on top that says so.
func _on_lost(coin: Coin) -> void:
	if coin.kind == Tuning.Kind.LUCKY:
		hand_back(true)
	elif coin.kind != Tuning.Kind.BALL and _random.randf() < play.power("sides"):
		play.earn(pays(coin))
	lost.emit(coin)


## Your lucky 2p always comes back. `found` is when it went down the side.
func hand_back(found := false) -> void:
	play.lucky.hand_back()
	lucky_back.emit(found)


## A lot at once that didn't go over the front, such as a trainload. Says what it came to.
func earn_lots(pence: float, coins: int) -> float:
	var paid := pence * _just_now()
	play.earn(paid)
	play.won += coins - 1
	return paid


func buy(id: StringName) -> bool:
	if not play.buy(id):
		return false
	apply()
	bought.emit(id)
	return true


## For playtests: an upgrade for nothing.
func give(id: StringName) -> void:
	if id not in play.owned:
		play.owned.append(id)
		apply()


## The last upgrade goes in and everything comes out. Nothing can be dropped after this, or earned after `stop`.
func spill() -> void:
	ending = Ending.new(play.machine)
	extras.stop()
	way.stop()
	machine.stopped = false
	machine.spill(ending)


## Everything that was stuck up inside comes down too.
func _pour(many: int) -> void:
	for i in many:
		var luck := _random.randf()
		var kind := Tuning.Kind.GOLD if luck < 0.11 or ending.kind == Ending.Kind.BOUGHT else Tuning.Kind.TENPENCE if luck < 0.33 and play.machine == 0 else Tuning.Kind.TUPPENCE
		var turn := Basis.from_euler(Vector3(_random.randf() * TAU, _random.randf() * TAU, 0))
		var at := Vector3(_random.randf_range(-4.2, 4.2), _random.randf_range(4.0, 6.0), _random.randf_range(0.8, 3.4))
		var coin := machine.add_coin(kind, Transform3D(turn, at), play.coin_worth() * Play.pays(kind), false)
		machine.throw(coin, Vector3(_random.randf_range(-2, 2), -5, _random.randf_range(3, 9)))


func stop() -> void:
	_over = true
	if fall.big:
		fall.big = false
		big_fall_ended.emit(fall.coins, fall.pence)
	machine.stop_spilling()


## The last coin of all, into an empty machine. It's yours.
func last_drop() -> void:
	machine.clear()
	machine.add_coin(Tuning.Kind.LUCKY, Transform3D(Basis(Vector3.RIGHT, PI / 2.0), Vector3(0.3, Tuning.DROP_Y, Tuning.DROP_Z)), 2.0)


## Fits what's been bought, and what the prizes on top do.
func apply() -> void:
	machine.stroke = Tuning.STROKE * play.setting("stroke") * play.power("stroke") / Tuning.SPEC_STROKE
	machine.speed = play.setting("speed") * play.power("speed")
	machine.works.shut_guards(play.setting("guards") > 0.0)
	machine.set_tuppence_weight(play.setting("weight") * play.power("weight"))
