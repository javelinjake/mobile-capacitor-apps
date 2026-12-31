class_name Duck
extends RefCounted
## One of two, borrowed. They eat everything, and that includes a bit of one plant.

const SPEED := 1.25
const SEES := 2.6
const PLANT_BIT := 0.12

var at: Vector2
var before: Vector2
var dir := Vector2.UP
var busy := 0.0

var _wobble: float
## The plant this one's going to have a bit of, or -1, and when.
var _plant: int
var _plant_at: float
var _left_to_eat := PLANT_BIT


func _init(start: Vector2, number: int, plant: int) -> void:
	at = start
	before = start
	_wobble = number * 2.6
	_plant = plant
	_plant_at = 26.0


func step(night: Night, summer: Summer) -> void:
	before = at
	busy = maxf(0.0, busy - Night.STEP)
	if busy > 0.0:
		return
	var to := Vector2(sin(night.time * 0.27 + _wobble) * 2.4, sin(night.time * 0.19 + _wobble * 2.0) * 4.0 - 0.5)
	var prey := night.nearest(at, SEES, func(_slug: Slug) -> bool: return true)
	if _plant >= 0 and night.time > _plant_at:
		to = summer.plant_at(_plant)
		if at.distance_to(to) < summer.plant_size(_plant) * 0.62:
			_have_a_bit(night, summer)
			return
	elif prey:
		to = prey.at
	dir = dir.lerp((to - at).normalized(), 1.0 - exp(-Night.STEP * 4.0)).normalized()
	at += dir * SPEED * Night.STEP
	if prey and prey.at.distance_to(at) < 0.4:
		night.lose(prey)
		night.eaten_by(&"ducks")
		busy = 2.2
		night.happen(&"quack", at)


func _have_a_bit(night: Night, summer: Summer) -> void:
	if _left_to_eat == PLANT_BIT:
		night.tell(&"ducks")
		night.happen(&"quack", at)
	var bite := minf(_left_to_eat, Night.STEP * 0.04)
	_left_to_eat -= bite
	summer.leaf[_plant] = maxf(0.0, summer.leaf[_plant] - bite)
	if _left_to_eat <= 0.0:
		_plant = -1
