class_name Summer
extends RefCounted
## One whole summer, between the nights: what's in the tin, what's left of each plant, and what's out in the
## bed. No pictures, no sound and no clock of its own. `Night` is what happens after dark.

enum Phase { EVENING, NIGHT, MORNING, SHOW, OVER }

const START := 220
## Cuttings go for a bit less than they're worth, and half a plant sells for a quarter as much.
const CUTTINGS := 0.92
## How much grows back in a day, and how much if there's hardly anything left.
const GROWS := 0.13
const GROWS_FROM_STALKS := 0.24
const HARDLY := 0.35
## With hardly a leaf in the garden, this much of the usual number still bother to come.
const STILL_COME := 0.4

## Decides everything that's down to luck, so the same one gives the same summer.
var luck := 1
var night := 1
var pennies := START
var phase := Phase.EVENING
## How much of each plant in this bed is left, from 1 to nothing.
var leaf: Array[float] = []
## The beds you've finished with, as you left them.
var beds_behind: Array[Array] = []
var out: Array[Placed] = []
var shells_left := Things.SHELLS
var slime := Slime.new()
## Since May: how many you've flung, and how many of those are next door for good.
var flung := 0
var gone := 0
var tally := Tally.new()

## Where this bed's plants are, how big and how tasty, copied from Beds because they're read so often.
var _spots: Array[Vector2] = []
var _sizes: Array[float] = []
var _tastes: Array[float] = []


func _init(new_luck := 1) -> void:
	luck = new_luck
	_new_bed()


func _new_bed() -> void:
	leaf.clear()
	_spots.clear()
	_sizes.clear()
	_tastes.clear()
	for plant: Dictionary in plants():
		leaf.append(1.0)
		_spots.append(plant.at)
		_sizes.append(plant.size)
		_tastes.append(plant.taste)
	out.clear()
	slime = Slime.new()
	shells_left = Things.SHELLS


func bed() -> int:
	return Beds.of(night)


func plants() -> Array:
	return Beds.ALL[bed()].plants


func plant_at(i: int) -> Vector2:
	return _spots[i]


func plant_size(i: int) -> float:
	return _sizes[i]


func plant_taste(i: int) -> float:
	return _tastes[i]


## How many slugs will come tonight. Fewer bother when there's less to eat, which is what lets you come back
## from a bad night.
func how_many() -> int:
	var fed := 0.0
	for left in leaf:
		fed += left / leaf.size()
	return int(Beds.full(night, gone) * lerpf(STILL_COME, 1.0, fed))


func known(what: StringName) -> bool:
	return night >= Things.ALL[what].from


func has_out(what: StringName) -> bool:
	return out.any(func(placed: Placed) -> bool: return placed.what == what)


## Why you can't have one of these, or "" if you can.
func why_not(what: StringName) -> StringName:
	if not known(what):
		return &"not_yet"
	if what == &"shells" and shells_left < 1:
		return &"none_left"
	if what in [&"pond", &"ducks"] and has_out(what):
		return &"got_one"
	if pennies < Things.ALL[what].cost:
		return &"poor"
	return &""


func ring_round(plant: int) -> Placed:
	for placed in out:
		if placed.what == &"copper" and placed.plant == plant:
			return placed
	return null


## The plant a copper ring dropped here would go round, or -1.
func plant_for_ring(at: Vector2) -> int:
	var nearest := 1.5
	var found := -1
	for i in leaf.size():
		var away := at.distance_to(plant_at(i))
		if away < nearest and not ring_round(i):
			nearest = away
			found = i
	return found


## Whether there's room for one here.
func fits(what: StringName, at: Vector2) -> bool:
	if absf(at.x) > Beds.X or at.y < Beds.TOP or at.y > Beds.LOW:
		return false
	if what == &"copper":
		return plant_for_ring(at) >= 0
	var wide := room(what)
	for i in leaf.size():
		if at.distance_to(plant_at(i)) < _sizes[i] * 0.62 + wide:
			return false
	for placed in out:
		if placed.what != &"copper" and placed.at.distance_to(at) < 0.55 + wide + room(placed.what):
			return false
	return true


## The pond's a washing-up bowl. Everything else is the size of a saucer.
static func room(what: StringName) -> float:
	return 0.3 if what == &"pond" else 0.0


## Puts something out. False if you can't, or there isn't room.
func place(what: StringName, at: Vector2) -> bool:
	if phase != Phase.EVENING or why_not(what) or not fits(what, at):
		return false
	var plant := plant_for_ring(at) if what == &"copper" else -1
	pennies -= Things.ALL[what].cost
	if what == &"shells":
		shells_left -= 1
	out.append(Placed.new(what, plant_at(plant) if plant >= 0 else at, plant))
	return true


## Changes your mind. You get all of it back, until it's dark.
func take_back(placed: Placed) -> bool:
	if phase != Phase.EVENING or not placed.fresh or placed not in out:
		return false
	pennies += Things.ALL[placed.what].cost
	if placed.what == &"shells":
		shells_left += 1
	out.erase(placed)
	return true


## What you put out this evening that's under your finger, or null.
func fresh_at(at: Vector2) -> Placed:
	for placed in out:
		if placed.fresh and placed.what != &"copper" and placed.at.distance_to(at) < 0.5 + room(placed.what):
			return placed
	for placed in out:
		if placed.fresh and placed.what == &"copper" and placed.at.distance_to(at) < 1.0:
			return placed
	return null


func lights_out() -> Night:
	phase = Phase.NIGHT
	tally = Tally.new()
	for placed in out:
		placed.fresh = false
	return Night.new(self)


## The night's over. You sell what cuttings you can.
func morning() -> void:
	phase = Phase.MORNING
	var worth := 0.0
	for i in leaf.size():
		worth += plants()[i].worth * leaf[i] * leaf[i]
	tally.took = int(worth * CUTTINGS)
	pennies += tally.took
	flung += tally.flung
	gone += tally.gone


## Tidies up, and it's the next evening. After the last night in a bed there's a show instead.
func dawn() -> void:
	if phase != Phase.MORNING:
		return
	if Beds.is_last(night):
		phase = Phase.SHOW
		return
	night += 1
	phase = Phase.EVENING
	shells_left = Things.SHELLS
	for i in leaf.size():
		leaf[i] = minf(1.0, leaf[i] + (GROWS if leaf[i] > HARDLY else GROWS_FROM_STALKS))
	for i in range(out.size() - 1, -1, -1):
		var placed := out[i]
		placed.nights_in += 1
		if placed.left != Things.ALWAYS:
			placed.left -= 1
		if placed.left <= 0 or placed.what == &"copper" and placed.used > Things.COPPER_TURNS:
			out.remove_at(i)
	slime.next_day()


## After the show: on to the next bed, or it's September.
func move_on() -> void:
	if phase != Phase.SHOW:
		return
	beds_behind.append(leaf.duplicate())
	if night >= Beds.NIGHTS:
		phase = Phase.OVER
		return
	night += 1
	phase = Phase.EVENING
	_new_bed()


func to_save() -> Dictionary:
	return {
		"luck": luck, "night": night, "pennies": pennies, "phase": phase, "leaf": leaf.duplicate(),
		"beds_behind": beds_behind.duplicate(true), "shells_left": shells_left,
		"out": out.map(func(placed: Placed) -> Dictionary: return placed.to_save()),
		"slime": Marshalls.raw_to_base64(slime.bytes()), "flung": flung, "gone": gone, "tally": tally.to_save(),
	}


static func from_save(kept: Dictionary) -> Summer:
	var made := Summer.new(int(Kept.number(kept, "luck", 1)))
	made.night = clampi(int(Kept.number(kept, "night", 1)), 1, Beds.NIGHTS)
	made._new_bed()
	made.pennies = maxi(0, int(Kept.number(kept, "pennies", START)))
	made.phase = clampi(int(Kept.number(kept, "phase")), 0, Phase.OVER) as Phase
	# Nights aren't kept part way through. Close it in the dark and you're back at that evening.
	if made.phase == Phase.NIGHT:
		made.phase = Phase.EVENING
	_read_leaves(Kept.list(kept, "leaf"), made.leaf)
	for bed_before: Variant in Kept.list(kept, "beds_behind").slice(0, Beds.ALL.size()):
		var left: Array[float] = []
		for plant: Dictionary in Beds.ALL[made.beds_behind.size()].plants:
			left.append(0.0)
		_read_leaves(bed_before if bed_before is Array else [], left)
		made.beds_behind.append(left)
	made.shells_left = clampi(int(Kept.number(kept, "shells_left", Things.SHELLS)), 0, Things.SHELLS)
	for one: Variant in Kept.list(kept, "out"):
		var placed := Placed.from_save(one) if one is Dictionary else null
		if placed and placed.plant < made.leaf.size():
			made.out.append(placed)
	if kept.get("slime") is String and kept.slime.length() == 4 * Slime.WIDE * Slime.HIGH / 3:
		made.slime.open(Marshalls.base64_to_raw(kept.slime))
	made.flung = maxi(0, int(Kept.number(kept, "flung")))
	made.gone = maxi(0, int(Kept.number(kept, "gone")))
	made.tally = Tally.from_save(Kept.book(kept, "tally"))
	return made


static func _read_leaves(kept: Array, into: Array[float]) -> void:
	for i in mini(kept.size(), into.size()):
		if kept[i] is float or kept[i] is int:
			into[i] = clampf(kept[i], 0.0, 1.0)
