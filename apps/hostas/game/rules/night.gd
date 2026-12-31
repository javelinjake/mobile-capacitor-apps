class_name Night
extends RefCounted
## One night in the garden, a thirtieth of a second at a time. The same summer and the same throws give the
## same night, every time.

const LONG := 80.0
const STEP := 1.0 / 30.0
## A slug flung less than this comes home. It's what they found with snails.
const HOME := 20.0
const GREENHOUSE := 34.0
const FINE := 50
## How many you can throw before your hands are too slimy, and how long each takes to come back.
const GRIP := 4.0
const SLOW_HANDS := 4.0
const CROWDED := 90

enum Threw { GONE, BACK, SMASH, FRIEND }

var time := 0.0
var slugs: Array[Slug] = []
var grip := GRIP
## Hands dry at their own speed, so a slow night doesn't slow them as well.
var hands := 1.0
var hedgehog: Hedgehog
var frogs: Array[Frog] = []
var ducks: Array[Duck] = []
var over := false

## Things to hear and see since they were last taken: what, and where.
var events: Array[Array] = []
## Everybody who's turned up, for Who's who.
var seen: Array[StringName] = []
## Things worth telling you, by name. `Words` has what they say.
var news: Array[StringName] = []

var summer: Summer
var _rng := RandomNumberGenerator.new()
var _due: Array[Array] = []
var _away: Array[Array] = []
var _hedgehog_at := 0.0
var _hedgehog_came := false
var _brain: SlugBrain


func _init(new_summer: Summer) -> void:
	summer = new_summer
	_rng.seed = summer.luck * 1000003 + summer.night * 7919
	_brain = SlugBrain.new(summer, _rng)
	var bag := Kinds.bag(summer.night)
	for i in summer.how_many():
		# Something new's always there on the night it's new.
		var kind: StringName = bag[_rng.randi() % bag.size()]
		if i < 2 and Kinds.new_on(summer.night) and Kinds.new_on(summer.night) != &"leopard":
			kind = Kinds.new_on(summer.night)
		_due.append([pow(_rng.randf(), 0.85) * LONG * 0.72 + 1.0, kind])
	if summer.night >= Kinds.ALL[&"leopard"].from:
		_due.append([_rng.randf_range(8.0, 24.0), &"leopard"])
	_due.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	_hedgehog_at = _rng.randf_range(10.0, 30.0)
	for placed in summer.out:
		if placed.has_frog():
			frogs.append(Frog.new(placed))
		elif placed.what == &"ducks":
			var plant := _rng.randi() % summer.leaf.size()
			for i in 2:
				ducks.append(Duck.new(placed.at + Vector2(i * 0.5 - 0.25, 0.0), i, plant if i == 0 else -1))


## No slugs but the ones a test puts in.
func empty() -> void:
	_due.clear()
	_hedgehog_came = true


func more_coming() -> bool:
	return not _due.is_empty()


func on_the_way_back() -> int:
	return _away.size()


## How many there are to worry about.
func about() -> int:
	return slugs.reduce(func(many: int, slug: Slug) -> int: return many + int(slug.kind != &"leopard"), 0)


func eating() -> int:
	return slugs.reduce(func(many: int, slug: Slug) -> int: return many + int(slug.doing == Slug.Doing.EAT), 0)


func tell(what: StringName) -> void:
	news.append(what)


func happen(what: StringName, at: Vector2) -> void:
	events.append([what, at])


func step() -> void:
	if over:
		return
	time += STEP
	grip = minf(GRIP, grip + STEP * hands / SLOW_HANDS)
	while _due and _due[0][0] < time and slugs.size() < CROWDED:
		arrive(_due.pop_front()[1])
	for i in range(_away.size() - 1, -1, -1):
		_away[i][0] -= STEP
		if _away[i][0] <= 0.0:
			arrive(_away[i][1], true)
			_away.remove_at(i)
	for i in range(slugs.size() - 1, -1, -1):
		slugs[i].before = slugs[i].at
		if _brain.think(slugs[i], self):
			slugs.remove_at(i)
	_helpers()
	if int(time * 4.0) != int((time - STEP) * 4.0):
		summer.slime.fade(Slime.FADE)
	if time >= LONG:
		over = true
		summer.morning()


func _helpers() -> void:
	if hedgehog:
		if hedgehog.step(self):
			hedgehog = null
	elif not _hedgehog_came and time > _hedgehog_at:
		_hedgehog_came = true
		var bowl: Placed
		for placed in summer.out:
			if placed.what == &"catfood":
				bowl = placed
		hedgehog = Hedgehog.new(bowl)
		seen.append(&"hedgehog")
		happen(&"snuffle", hedgehog.at)
		tell(&"hedgehog")
	for frog in frogs:
		frog.step(self)
	for duck in ducks:
		duck.step(self, summer)


## Somebody comes in. `back` if you've flung them once already: they come over the fence.
func arrive(kind: StringName, back := false) -> Slug:
	var ways: Array = Beds.ALL[summer.bed()].ways_in
	var way: Array = ways[0]
	if not back:
		var all: int = ways.reduce(func(sum: int, one: Array) -> int: return sum + one[0], 0)
		var turn := _rng.randf() * all
		for one: Array in ways:
			way = one
			turn -= one[0]
			if turn < 0.0:
				break
	var start: Vector2 = way[1].lerp(way[2], _rng.randf())
	var slug := Slug.new(kind, start)
	slug.dir = (Vector2(0.0, -0.5) - start).normalized()
	slug.wobble = _rng.randf() * 9.0
	slug.back = back
	_brain.choose(slug)
	if kind not in seen:
		seen.append(kind)
	if kind == &"digger":
		_brain.dig(slug)
	slugs.append(slug)
	return slug


## The slug under your finger, or null.
func slug_at(at: Vector2, reach := 0.62) -> Slug:
	var found: Slug = null
	for slug in slugs:
		var away := slug.at.distance_to(at)
		if away < reach and slug.can_be_caught():
			reach = away
			found = slug
	return found


func pick_up(slug: Slug) -> bool:
	var takes: float = slug.throws
	if grip < takes:
		tell(&"two_hands" if grip >= 1.0 else &"slimy")
		return false
	slug.doing = Slug.Doing.HELD
	return true


func put_down(slug: Slug, at: Vector2) -> void:
	slug.at = at.clamp(Vector2(-Beds.X, Beds.TOP), Vector2(Beds.X, Beds.LOW))
	slug.before = slug.at
	slug.doing = Slug.Doing.CRAWL
	slug.past = false
	_brain.choose(slug)


## How far this one goes, with a flick that would send a small one `metres`.
static func goes(slug: Slug, metres: float) -> float:
	return metres * slug.far


func fling(slug: Slug, metres: float) -> Threw:
	metres = goes(slug, metres)
	slugs.erase(slug)
	grip -= slug.throws
	var tally := summer.tally
	tally.flung += 1
	tally.furthest = maxf(tally.furthest, metres)
	happen(&"fling", slug.at)
	if slug.kind == &"leopard":
		tell(&"friend")
		return Threw.FRIEND
	if metres >= GREENHOUSE:
		summer.pennies = maxi(0, summer.pennies - FINE)
		tally.greenhouses += 1
		tally.gone += 1
		tell(&"greenhouse")
		return Threw.SMASH
	if metres >= HOME:
		tally.gone += 1
		return Threw.GONE
	_away.append([14.0 + metres * 0.7, slug.kind])
	return Threw.BACK


## Something's eaten it, or it's climbed into something.
func lose(slug: Slug) -> void:
	slugs.erase(slug)


func eaten_by(who: StringName) -> void:
	summer.tally.set(who, summer.tally.get(who) + 1)


## The nearest one to `at` within `reach` that `eats` can get at.
func nearest(at: Vector2, reach: float, wanted: Callable) -> Slug:
	var found: Slug = null
	for slug in slugs:
		var away := slug.at.distance_to(at)
		if away < reach and slug.can_be_caught() and wanted.call(slug):
			reach = away
			found = slug
	return found
