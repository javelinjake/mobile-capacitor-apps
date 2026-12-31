class_name Player
extends Node
## Plays the game the way a keen person would, as fast as the computer can go, and remembers when things happened. The
## rides, the choosing and the wipes are counted at what they take a person.

const STEP := 1.0 / 30.0
## Seconds between getting to the top and being at the bottom again, not counting the ride up, and for each find.
const BETWEEN := 9.0
const EACH := 3.0

var hole := Hole.new()
var game: Game
var clock := 0.0
## 1 for somebody keen, more for somebody who's got the telly on.
var slow := 1.0
var spent := {"dig": 0.0, "ride": 0.0, "top": 0.0}
## [seconds, how deep, what happened]
var events: Array = []
var _tries := {}
var _kinds := {}
var _was := 0.0
var _was_at := 0.0


## Stand him `deep` metres down with these upgrades.
func begin(seed_: int, deep := 0.0, levels := {}) -> void:
	add_child(hole)
	var y := 0.0
	while y > -deep:
		hole.ground.bite(Vector3(0, y, Feel.LINE), 0.58, PackedVector4Array(), Feel.BACK)
		hole.rope.came(Vector2(0, y))
		y -= 0.25
	game = Game.new(seed_)
	game.deepest = deep
	game.deep = deep
	for what: String in levels:
		game.levels[what] = int(levels[what])
	hole.rooms.opened.connect(func(place: Rooms.Place) -> void:
		clock += 8.0
		RoomTalk.say_yes(place.id, game, false)
		_note("broke into the %s" % place.id))
	hole.open(game)


func _note(what: String) -> void:
	events.append([clock, game.deepest, what])


func play(minutes: float) -> void:
	var finish := clock + minutes * 60.0
	while clock < finish:
		await _trip(finish)
		for what in _shop():
			_note("bought " + what)


func _trip(finish: float) -> void:
	var steps := 0
	_was_at = clock
	while game.room_left() > 0 and clock < finish:
		var best: BuriedThings.Thing = null
		for thing: BuriedThings.Thing in hole.things.things.values():
			if thing.showing and (not best or thing.middle().distance_to(hole.walker.chest()) < best.middle().distance_to(hole.walker.chest())):
				best = thing
		var slot := best.it.slot if best else -1
		var to := best.middle() if best else hole.walker.at + Vector2(-hole.walker.at.x * 0.1, -2.2)
		_tries[slot] = int(_tries.get(slot, 0)) + 1 if best else 0
		# Straight down should always get somewhere.
		if absf(hole.walker.at.y - _was) > 0.5 or best:
			_was = hole.walker.at.y
			_was_at = clock
		if clock - _was_at > 45.0:
			_was_at = clock
			_note("STUCK going down at %s" % hole.walker.at)
		if _tries[slot] == 7:
			_note("STUCK on the %s at %s, stood at %s" % [best.it.id, to, hole.walker.at])
		for n in 300 if best else 20:
			if best and not hole.things.things.has(slot):
				break
			hole.holding = true
			hole.thumb = to
			hole._round = best
			hole.update(STEP)
			hole.rooms.move(STEP)
			clock += STEP * slow
			spent.dig += STEP * slow
			steps += 1
			if steps % 20 == 0:
				await get_tree().process_frame
		var kind := Layers.kind_at(hole.walker.at.x, -hole.walker.at.y)
		if not _kinds.has(kind):
			_kinds[kind] = true
			_note("into the " + Layers.NAMES[kind])
	hole.release()
	game.deep = maxf(-hole.walker.at.y, 0.0)
	var ride := Config.ride_time(game.levels.winch, game.deep)
	var top := (BETWEEN + EACH * game.bucket.size()) * slow
	clock += ride + top
	spent.ride += ride
	spent.top += top
	game.trips += 1
	if game.dave.hire(game.deepest):
		_note("Dave hired a digger")
	for it: Game.Found in game.bucket.duplicate():
		if not game.found.has(it.id):
			_note("first " + it.id)
		if game.can_keep(it) and game.shelf.size() < game.trips / 3:
			game.keep(it)
	game.sell_all(0)
	hole.fill_pail()


## The cheapest thing, as people do.
func _shop() -> Array[String]:
	var names: Array[String] = []
	while true:
		var best := ""
		for what: String in game.levels:
			if best == "" or game.price(what) < game.price(best):
				best = what
		if not game.buy(best):
			break
		names.append(best)
	return names
