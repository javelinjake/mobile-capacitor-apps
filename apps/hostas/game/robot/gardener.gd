class_name Gardener
extends RefCounted
## A pretend gardener, for finding out how hard it is. `kind` is what they're like:
## good, beginner, tap (good at it, but taps instead of flicking), fling (never puts anything out),
## things (never flings) and nothing.

const FLINGS := ["good", "beginner", "tap", "fling"]
const PUTS_OUT := ["good", "beginner", "tap", "things"]
## What they buy in the evening, in order, round and round until the money's gone.
const SHOPPING: Array[StringName] = [&"beer", &"grapefruit", &"lettuce", &"copper", &"catfood", &"beer", &"lettuce", &"worms", &"grapefruit"]

var kind: String
var _rng := RandomNumberGenerator.new()
var _next := 1.0


func _init(new_kind: String, luck: int) -> void:
	kind = new_kind
	_rng.seed = luck * 31 + 7


## Plays from here to the end of the bed it's in. Gives how many came each night.
func play_bed(summer: Summer) -> Array[int]:
	var came: Array[int] = []
	while summer.phase != Summer.Phase.SHOW:
		came.append(summer.how_many())
		evening(summer)
		night(summer, summer.lights_out())
		summer.dawn()
	return came


func evening(summer: Summer) -> void:
	if kind not in PUTS_OUT:
		return
	var wants: Array = range(summer.leaf.size())
	wants.sort_custom(func(a: int, b: int) -> bool: return summer.plants()[a].worth * summer.leaf[a] > summer.plants()[b].worth * summer.leaf[b])
	if summer.night >= 14 and summer.night % 10 < 6 and not summer.has_out(&"pond"):
		_put(summer, &"pond", wants[0])
	if summer.night >= 24 and summer.pennies > 520:
		_put(summer, &"ducks", wants[0])
	for turn in 36:
		var what := SHOPPING[turn % SHOPPING.size()]
		if summer.pennies < 20:
			break
		if not summer.why_not(what):
			_put(summer, what, wants[turn % wants.size()])
	for i in 3:
		_put(summer, &"shells", wants[i])


func _put(summer: Summer, what: StringName, plant: int) -> void:
	var middle := summer.plant_at(plant)
	if what == &"copper":
		summer.place(what, middle)
		return
	for go in 8:
		if summer.place(what, middle + Vector2.from_angle(_rng.randf() * TAU) * (_rng.randf_range(0.9, 1.5) + Summer.room(what))):
			return


func night(_summer: Summer, dark: Night) -> void:
	_next = 1.0
	while not dark.over:
		dark.step()
		if kind in FLINGS and dark.time >= _next:
			_throw_one(dark)


func _throw_one(dark: Night) -> void:
	var slug := _worst(dark)
	_next = dark.time + 0.2
	if not slug or not dark.pick_up(slug):
		return
	dark.fling(slug, _how_far())
	_next = dark.time + _wait()


## Whoever's doing the most damage, though they don't always spot it.
func _worst(dark: Night) -> Slug:
	var found: Slug = null
	var most := 0.0
	for slug in dark.slugs:
		if slug.kind == &"leopard" or not slug.can_be_caught() or slug.throws > dark.grip:
			continue
		var harm: float = slug.bite * (2.0 if slug.doing == Slug.Doing.EAT else 1.0) / slug.throws
		if harm > most and _rng.randf() < 0.8:
			most = harm
			found = slug
	return found


func _how_far() -> float:
	if kind == "tap":
		return Flick.TAP
	var good := _rng.randf() < (0.4 if kind == "beginner" else 0.72)
	return _rng.randf_range(20.5, 31.0) if good else _rng.randf_range(8.0, 19.0)


## Tapping twice takes a bit longer than flicking once.
func _wait() -> float:
	return _rng.randf_range(0.8, 1.5) * {"beginner": 2.0, "tap": 1.6}.get(kind, 1.0)
