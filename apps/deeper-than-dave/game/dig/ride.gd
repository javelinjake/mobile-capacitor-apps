class_name Ride
extends RefCounted
## Up the rope and back down it, past everything he's dug.

const TOP := 1.2

var hole: Hole
var on := false
var up := true

var _from := 0.0
var _to := 0.0
var _long := 1.0
var _gone := 0.0
var _speed := 0.0


func start(going_up: bool) -> void:
	up = going_up
	on = true
	_gone = 0.0
	_from = hole.walker.at.y
	_to = TOP if up else -hole.game.deep
	_long = hole.game.ride_time() if up else minf(hole.game.ride_time() * 0.6, 9.0)
	if absf(_to - _from) < 3.0:
		_long = 1.3


## Straight to the end.
func skip() -> void:
	if on:
		_gone = maxf(_gone, _long - 0.35)


func left() -> float:
	return clampf(1.0 - _gone / _long, 0.0, 1.0)


func move(delta: float) -> void:
	_gone += delta
	var t := clampf(_gone / _long, 0.0, 1.0)
	var y := lerpf(_from, _to, _ease(t))
	var walker := hole.walker
	_speed = absf(y - walker.at.y) / maxf(delta, 0.001)
	walker.at = Vector2(hole.rope.smooth_x(y + Feel.CHEST), y)
	walker.speed = Vector2.ZERO
	hole.view.shake(0.004 + minf(_speed, 30.0) * 0.0005)
	if t >= 1.0:
		_finish()


## Off gently, quick in the middle, and in gently.
static func _ease(t: float) -> float:
	var edge := 0.28
	var top := 1.0 / (1.0 - edge)
	if t < edge:
		return top * t * t / (2.0 * edge)
	if t > 1.0 - edge:
		var back := 1.0 - t
		return 1.0 - top * back * back / (2.0 * edge)
	return top * (t - edge * 0.5)


func _finish() -> void:
	on = false
	hole.walker.place(hole.walker.at)
	if up:
		hole.at_top.emit()
	else:
		hole.at_bottom.emit()
