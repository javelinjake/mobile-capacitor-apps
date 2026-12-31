class_name SlugBrain
extends RefCounted
## How a slug makes up its mind. It weighs up how tasty each plant is against how far away it is, adds a bit
## of luck, and heads there, wobbling and leaning towards any slime it can smell. That's why they queue.

## Less of a plant than this isn't worth the walk.
const BARE := 0.04
const STALKS := 0.03
const BEER_SMELL := 1.75
const BEER_PULL := 0.9
const GRAPEFRUIT_SMELL := 1.5
const GRAPEFRUIT_PULL := 0.45
const WORMS_REACH := 2.1
## Digging takes this long, and you can see the soil lift for the last of it.
const DIG := 3.0

var _summer: Summer
var _rng: RandomNumberGenerator


## What's out tonight that does something to a slug near it.
var _grit: Array[Placed] = []
var _worms: Array[Placed] = []
var _beers: Array[Placed] = []
var _grapefruit: Array[Placed] = []


func _init(summer: Summer, rng: RandomNumberGenerator) -> void:
	_summer = summer
	_rng = rng
	sort_out()


## Looks at what's out. It doesn't change once it's dark, except in a test.
func sort_out() -> void:
	for pile: Array[Placed] in [_grit, _worms, _beers, _grapefruit]:
		pile.clear()
	for placed in _summer.out:
		match placed.what:
			&"shells", &"wool": _grit.append(placed)
			&"worms": _worms.append(placed)
			&"beer": _beers.append(placed)
			&"grapefruit": _grapefruit.append(placed)


## Picks what to eat next. Nothing left means it goes home.
func choose(slug: Slug) -> void:
	slug.plant = -1
	slug.lettuce = null
	if slug.kind == &"leopard":
		return
	var best := 0.0
	for i in _summer.leaf.size():
		if _summer.leaf[i] < BARE or i == slug.snub:
			continue
		var wants := _summer.plant_taste(i) * (0.4 + 0.6 * _summer.leaf[i]) / (1.4 + slug.at.distance_to(_summer.plant_at(i))) * _rng.randf_range(0.6, 1.4)
		if wants > best:
			best = wants
			slug.plant = i
	for placed in _summer.out:
		if placed.what == &"lettuce" and placed.used < 1.0:
			var wants := 2.3 / (1.4 + slug.at.distance_to(placed.at)) * _rng.randf_range(0.6, 1.4)
			if wants > best:
				best = wants
				slug.plant = -1
				slug.lettuce = placed


## Goes underground, to come up right beside the plant it's after.
func dig(slug: Slug) -> void:
	if slug.plant < 0:
		slug.doing = Slug.Doing.LEAVING
		return
	var middle := _summer.plant_at(slug.plant)
	slug.at = middle + Vector2.from_angle(_rng.randf() * TAU) * _summer.plant_size(slug.plant) * 0.52
	slug.at = slug.at.clamp(Vector2(-Beds.X, Beds.TOP), Vector2(Beds.X, Beds.LOW))
	slug.before = slug.at
	slug.dir = (middle - slug.at).normalized()
	slug.doing = Slug.Doing.UNDER
	slug.wait = DIG


func _off_to_eat(slug: Slug) -> void:
	slug.doing = Slug.Doing.CRAWL
	slug.past = false
	choose(slug)
	if slug.kind == &"digger" and not slug.lettuce:
		dig(slug)


## One step for one slug. True if it's gone.
func think(slug: Slug, night: Night) -> bool:
	if slug.doing == Slug.Doing.HELD:
		return false
	if slug.kind == &"leopard":
		_leopard(slug, night)
		return false
	if slug.doing == Slug.Doing.UNDER:
		slug.wait -= Night.STEP
		if slug.wait <= 0.0:
			slug.doing = Slug.Doing.EAT
			slug.past = true
			night.happen(&"up", slug.at)
		return false
	var slow := 1.0
	var hungry := 1.0
	for placed in _grit:
		# It slows them down for a moment, which makes no odds to the plant.
		if placed.used < 9.0 and placed.at.distance_squared_to(slug.at) < 0.3025:
			slow = 0.45
			placed.used += Night.STEP * 0.8
	for placed in _worms:
		if placed.at.distance_to(slug.at) < WORMS_REACH:
			hungry = 0.4
			slow = minf(slow, 0.7)
	if _tempted(slug, night):
		return true
	var to := slug.at
	match slug.doing:
		Slug.Doing.THIRSTY, Slug.Doing.HIDING:
			if slug.after.used >= (Things.BEER_HOLDS if slug.after.what == &"beer" else Things.GRAPEFRUIT_HOLDS):
				_off_to_eat(slug)
				return false
			to = slug.after.at
		Slug.Doing.TURNED:
			slug.wait -= Night.STEP
			to = slug.at + slug.dir
			if slug.wait <= 0.0:
				_off_to_eat(slug)
		_:
			if slug.lettuce:
				to = slug.lettuce.at
				_eat_lettuce(slug, slug.bite * hungry)
			elif slug.plant >= 0:
				to = _summer.plant_at(slug.plant)
				if _met_copper(slug, night):
					return false
				_eat_plant(slug, slug.bite * hungry)
			else:
				# Nothing left to eat, so it goes home.
				slug.doing = Slug.Doing.LEAVING
				to = slug.at + (slug.at.normalized() if slug.at.length() > 0.1 else Vector2.UP)
				if absf(slug.at.x) > Beds.X + 0.4 or slug.at.y < Beds.TOP - 0.4 or slug.at.y > Beds.LOW + 0.4:
					return true
	if slug.doing != Slug.Doing.EAT and slug.doing != Slug.Doing.UNDER:
		_crawl(slug, to, slug.speed * slow, slug.big, night.time)
	return false


## Beer and grapefruit. True if it's climbed in.
func _tempted(slug: Slug, night: Night) -> bool:
	if slug.kind != &"snail":
		for beer in _beers:
			if beer.used >= Things.BEER_HOLDS:
				continue
			var away := beer.at.distance_to(slug.at)
			if away < 0.32:
				beer.used += 1.0
				_summer.tally.drunk += 1
				night.happen(&"plop", beer.at)
				return true
			if away < BEER_SMELL and (slug.doing == Slug.Doing.CRAWL or slug.doing == Slug.Doing.EAT) and _rng.randf() < Night.STEP * BEER_PULL:
				slug.doing = Slug.Doing.THIRSTY
				slug.after = beer
	for half in _grapefruit:
		if half.used >= Things.GRAPEFRUIT_HOLDS:
			continue
		var away := half.at.distance_to(slug.at)
		if away < 0.3 and slug.doing == Slug.Doing.HIDING:
			half.used += 1.0
			_summer.tally.hidden += 1
			night.happen(&"hide", half.at)
			return true
		if away < GRAPEFRUIT_SMELL and slug.doing == Slug.Doing.CRAWL and _rng.randf() < Night.STEP * GRAPEFRUIT_PULL:
			slug.doing = Slug.Doing.HIDING
			slug.after = half
	return false


func _eat_lettuce(slug: Slug, bite: float) -> void:
	if slug.at.distance_to(slug.lettuce.at) >= 0.3 and slug.doing != Slug.Doing.EAT:
		return
	slug.doing = Slug.Doing.EAT
	slug.lettuce.used += bite * Night.STEP * 2.8
	if slug.lettuce.used >= 1.0:
		_off_to_eat(slug)


## True if copper turned it round.
func _met_copper(slug: Slug, night: Night) -> bool:
	var ring := _summer.ring_round(slug.plant)
	if not ring or slug.past or slug.doing == Slug.Doing.EAT:
		return false
	if slug.at.distance_to(ring.at) >= Things.ring(_summer.plant_size(slug.plant)) + 0.12:
		return false
	ring.used += 1.0
	if _rng.randf() >= Things.COPPER_WORKS:
		slug.past = true
		return false
	slug.doing = Slug.Doing.TURNED
	slug.wait = 5.0
	slug.dir = -slug.dir.rotated(_rng.randf_range(-0.7, 0.7))
	slug.snub = slug.plant
	night.happen(&"copper", slug.at)
	return true


func _eat_plant(slug: Slug, bite: float) -> void:
	if slug.at.distance_to(_summer.plant_at(slug.plant)) >= _summer.plant_size(slug.plant) * 0.5 and slug.doing != Slug.Doing.EAT:
		return
	slug.doing = Slug.Doing.EAT
	_summer.leaf[slug.plant] = maxf(0.0, _summer.leaf[slug.plant] - bite * Night.STEP)
	if _summer.leaf[slug.plant] <= STALKS:
		_off_to_eat(slug)


func _crawl(slug: Slug, to: Vector2, speed: float, big: float, time: float) -> void:
	var want := (to - slug.at).normalized()
	var ahead := slug.at + slug.dir * 0.4
	var side := slug.dir.orthogonal() * 0.28
	var lean := clampf((_summer.slime.smell(ahead + side) - _summer.slime.smell(ahead - side)) * 2.2, -0.8, 0.8)
	want += slug.dir.orthogonal() * lean
	want += Vector2.from_angle(sin(time * 0.7 + slug.wobble) * 3.0 + slug.wobble) * 0.35
	slug.dir = slug.dir.lerp(want.normalized(), 1.0 - exp(-Night.STEP * 2.2)).normalized()
	slug.at += slug.dir * speed * Night.STEP
	_summer.slime.leave(slug.at, Night.STEP * 2.6 * big)


## He's on your side. He goes after the nearest slug, and then he's busy for a bit.
func _leopard(slug: Slug, night: Night) -> void:
	if slug.wait > 0.0:
		slug.wait -= Night.STEP
		slug.doing = Slug.Doing.EAT if slug.wait > 0.0 else Slug.Doing.CRAWL
		return
	var prey := night.nearest(slug.at, 9.0, func(other: Slug) -> bool: return other.kind not in [&"leopard", &"snail"])
	var to := prey.at if prey else Vector2(sin(night.time * 0.2 + slug.wobble) * 2.5, cos(night.time * 0.17) * 2.5)
	slug.dir = slug.dir.lerp((to - slug.at).normalized(), 1.0 - exp(-Night.STEP * 2.0)).normalized()
	slug.at += slug.dir * Kinds.ALL[&"leopard"].speed * Night.STEP
	_summer.slime.leave(slug.at, Night.STEP)
	if prey and prey.at.distance_to(slug.at) < 0.3:
		night.lose(prey)
		_summer.tally.leopard += 1
		slug.wait = 5.5
		night.happen(&"munch", slug.at)
		if _summer.tally.leopard == 1:
			night.tell(&"leopard")
