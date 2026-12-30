class_name Thumb
extends RefCounted
## A pretend player. It taps about as often as a person does, uses the party piece when it notices it, shoos
## most gulls, takes most dares on and bangs the glass now and then. It has a go at each machine's own trick
## too, and gets it right about as often as somebody who's half concentrating.

## Seconds between taps, at least. A person isn't a metronome, so each wait is up to half as long again.
var every := 1.2
## How often it bothers with the machine's own trick.
var tries := 0.6
## Leaves everything but the coins alone.
var only_coins := false

var _table: Table
var _random: RandomNumberGenerator
var _next_drop := 0.0
var _next_look := 0.0
var _next_bang := 20.0


func _init(table: Table, random: RandomNumberGenerator) -> void:
	_table = table
	_random = random


## Sets a game up as somebody would arrive at a machine: about four of each earlier one's five prizes, three
## of the last lot standing on top, and a lucky 2p.
static func arrive(play_of: Play, machine: int) -> void:
	play_of.start_machine(machine)
	for prize in machine * Prizes.EACH:
		if prize % Prizes.EACH:
			play_of.collect(prize)
	if machine:
		for place in [1, 2, 3]:
			play_of.stand(Prizes.number(machine - 1, place))
	play_of.lucky.asked = true
	play_of.lucky.mark_with_a_cross()


func play() -> void:
	var now := _table.play.seconds
	var dares := _table.extras.dares
	var hands_off := dares.state == Dares.State.RUNNING and dares.kind == Dares.Kind.HANDS_OFF
	if _table.way is Floating:
		_steer(_table.way)
	if now >= _next_drop and not hands_off and not _is_waiting():
		_next_drop = now + _wait()
		var x := _aim()
		if dares.state == Dares.State.RUNNING and dares.kind == Dares.Kind.SIDE:
			x = absf(x) * dares.side
		_table.drop_at(x)
	if only_coins or now < _next_look:
		return
	# It looks up from the coins every four seconds or so.
	_next_look = now + _random.randf_range(3.0, 5.0)
	_table.extras.start_party()
	if _random.randf() < 0.75:
		_table.extras.shoo()
	if _random.randf() < 0.4:
		dares.accept()
	if now > _next_bang and _table.play.owned.size() >= Hud.FIST_AT:
		_next_bang = now + _random.randf_range(25.0, 60.0)
		_table.extras.bang()


## Where to drop the next one: somewhere, unless the machine's own trick wants it somewhere in particular.
func _aim() -> float:
	var anywhere := _random.randf_range(-Tuning.DROP_REACH, Tuning.DROP_REACH)
	var way := _table.way
	if way is Train and _is_boarding(way):
		return clampf(_door(way) + _random.randf_range(-0.6, 0.6), -Tuning.DROP_REACH, Tuning.DROP_REACH)
	if _random.randf() > tries:
		return anywhere
	if way is Street:
		var lit: Array = way.gaps.filter(func(gap: Street.Gap) -> bool: return gap.lit)
		return lit[0].at.x + _random.randf_range(-0.4, 0.4)
	if way is TwoShelves:
		for side in 2:
			if way.is_moment(side):
				return absf(anywhere) * (side * 2 - 1)
	return anywhere


## Tilts the phone towards the nearest star, for whichever coin is lowest.
func _steer(way: Floating) -> void:
	var lowest: Coin = null
	for coin in _table.machine.coins:
		if not coin.landed and not coin.done and coin.now.origin.y > Floating.LOW and (lowest == null or coin.now.origin.y < lowest.now.origin.y):
			lowest = coin
	var wanted := 0.0
	if lowest:
		var near := 99.0
		for star in way.stars:
			var off := star.at.x - lowest.now.origin.x
			if star.away <= 0.0 and star.at.y < lowest.now.origin.y and absf(off) < absf(near):
				near = off
		wanted = clampf(near, -1.0, 1.0) * tries if near < 99.0 else 0.0
	way.steering = lerpf(way.steering, wanted, 0.06)


## Saves a few up for the train.
func _is_waiting() -> bool:
	return _table.way is Train and not _is_boarding(_table.way) and _table.play.ready < _table.play.hopper_holds() * tries


func _wait() -> float:
	return 0.32 if _table.way is Train and _is_boarding(_table.way) else every * _random.randf_range(1.0, 1.5)


## Where the middle of the train will be by the time a coin gets down to it.
func _door(way: Train) -> float:
	return way.x - Train.LONG * (way.carriages + 1) / 2.0 + Config.TRAIN_SPEED * Config.GETS_ON_IN


func _is_boarding(way: Train) -> bool:
	return way.is_running and absf(_door(way)) < Tuning.DROP_REACH
