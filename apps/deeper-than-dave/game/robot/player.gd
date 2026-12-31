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
var _left := {}
var _kinds := {}
var _steps := 0


## Stand him `deep` metres down with these upgrades.
func begin(seed_: int, deep := 0.0, levels := {}) -> void:
	add_child(hole)
	Thumbs.shaft(hole, deep)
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
	_left.clear()
	while game.room_left() > 0 and clock < finish:
		var best := Thumbs.nearest(hole, _left)
		if best:
			await _fetch(best)
		else:
			await _down()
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
	hole.loose.open(game)


## Go for one find. If it's not his in a while he leaves it, as people do, and it's written down as stuck.
func _fetch(thing: BuriedThings.Thing) -> void:
	var slot := thing.it.slot
	var began := clock
	while hole.things.things.has(slot) and game.room_left() > 0:
		Thumbs.go_for(hole, thing.middle())
		await _step()
		if clock - began > 90.0 * slow:
			_left[slot] = true
			_note("STUCK on the %s at %s, stood at %s" % [thing.it.id, thing.middle(), hole.walker.at])
			return


## Down for a bit, keeping near the middle.
func _down() -> void:
	var from := hole.walker.at.y
	var began := clock
	while from - hole.walker.at.y < 0.35:
		Thumbs.go_for(hole, hole.walker.at + Vector2(-hole.walker.at.x * 0.12, -2.2))
		await _step()
		if Thumbs.nearest(hole, _left) and clock - began > 2.0:
			return
		if clock - began > 90.0 * slow:
			_note("STUCK going down at %s" % hole.walker.at)
			return


func _step() -> void:
	hole.update(STEP)
	clock += STEP * slow
	spent.dig += STEP * slow
	_steps += 1
	if _steps % 20 == 0:
		await get_tree().process_frame


## A better tool if it's not a lot dearer than the rest, and otherwise whatever's cheapest.
func _shop() -> Array[String]:
	var names: Array[String] = []
	while true:
		var best := ""
		for what: String in game.levels:
			if best == "" or game.price(what) < game.price(best):
				best = what
		if game.price("tool") < game.price(best) * 2.2:
			best = "tool"
		if not game.buy(best):
			break
		names.append(best if best != "tool" else Tools.title(game.levels.tool))
	hole.wear()
	return names
