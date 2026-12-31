class_name Hedgehog
extends RefCounted
## He comes through the hole in the fence every night, stays a bit, and eats anything he finds.

const STAYS := 26.0
const SPEED := 1.05

var at := Vector2(-Beds.X - 1.0, 3.2)
var before := at
var dir := Vector2.RIGHT
## Seconds left on what he's eating.
var busy := 0.0

var _stay := STAYS
var _bowl: Placed


func _init(bowl: Placed) -> void:
	_bowl = bowl


## True once he's gone home.
func step(night: Night) -> bool:
	before = at
	_stay -= Night.STEP
	busy = maxf(0.0, busy - Night.STEP)
	if busy > 0.0:
		return false
	var to := Vector2(sin(night.time * 0.31) * 3.0, 1.2 + cos(night.time * 0.23) * 3.0)
	var nose := 1.1
	if _bowl:
		to = _bowl.at + Vector2.from_angle(night.time * 0.5) * 1.1
		nose = 1.5
	var prey := night.nearest(at, nose, func(_slug: Slug) -> bool: return true)
	if prey:
		to = prey.at
	if _stay < 0.0:
		to = Vector2(Beds.X + 2.0, 2.0)
		if at.x > Beds.X + 1.0:
			return true
	dir = dir.lerp((to - at).normalized(), 1.0 - exp(-Night.STEP * 3.0)).normalized()
	at += dir * SPEED * Night.STEP
	if prey and prey.at.distance_to(at) < 0.42:
		night.lose(prey)
		night.eaten_by(&"hedgehog")
		busy = 1.3
		night.happen(&"munch", at)
		if prey.kind == &"leopard":
			night.tell(&"ate_leopard")
	return false
