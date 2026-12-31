class_name Frog
extends RefCounted
## He lives in the washing-up bowl. He sits on the edge until one comes near enough, and he's full after four.

const REACH := 2.3
const HOP := 0.45
const REST := 5.0

var at: Vector2
var before: Vector2
var dir := Vector2.DOWN
## From 0 to 1 through a hop, or less than nothing when he's sat still.
var hop := -1.0
var eaten := 0

var _home: Vector2
var _from: Vector2
var _to: Vector2
var _wait := 4.0
var _prey: Slug


func _init(pond: Placed) -> void:
	_home = pond.at + Vector2(0.1, 0.42)
	at = _home
	before = at


func _leap(to: Vector2) -> void:
	_from = at
	_to = to
	dir = (to - at).normalized()
	hop = 0.0


func step(night: Night) -> void:
	before = at
	if hop >= 0.0:
		hop += Night.STEP / HOP
		at = _from.lerp(_to, minf(hop, 1.0))
		if hop >= 1.0:
			hop = -1.0
			_land(night)
		return
	_wait -= Night.STEP
	if _wait > 0.0:
		return
	if at.distance_to(_home) > 0.05:
		_leap(_home)
		_wait = REST
		return
	if eaten >= Things.FROG_EATS:
		return
	_prey = night.nearest(at, REACH, func(slug: Slug) -> bool: return slug.kind not in [&"snail", &"orange", &"leopard"])
	if _prey:
		_leap(_prey.at)


func _land(night: Night) -> void:
	_wait = 1.0
	if _prey and _prey in night.slugs and _prey.can_be_caught() and _prey.at.distance_to(at) < 0.6:
		night.lose(_prey)
		night.eaten_by(&"frog")
		eaten += 1
		night.happen(&"croak", at)
		if eaten == 1:
			night.tell(&"frog")
	_prey = null
