class_name Ride
extends RefCounted
## Up the rope and back down it. Quick rides go past the real hole; long ones speed through a plain bit of shaft in
## the middle, while the ground at the other end is got ready.

const RUSH := 11.0
const TOP := 1.2

var hole: Hole
var on := false
var up := true
var fast := false

var _from := 0.0
var _to := 0.0
var _long := 1.0
var _gone := 0.0
var _speed := 0.0


func start(going_up: bool) -> void:
	up = going_up
	on = true
	fast = false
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
	_see_to_ground(y)
	hole.view.shake(0.004 + minf(_speed, 30.0) * 0.0005)
	if t >= 1.0:
		_finish()


func _see_to_ground(y: float) -> void:
	var ground := hole.ground
	var total := absf(_to - _from)
	var there := absf(_to - y)
	var was := fast
	fast = total > 40.0 and _speed > RUSH and there > 8.0 and absf(y - _from) > 5.0
	if fast:
		hole.walker.at.x = move_toward(hole.walker.at.x, 0.0, 1.0)
		ground.focus = -_to if up else -_to
	else:
		ground.focus = -y
	ground.shown = -y
	ground.rushing = fast
	if was and not fast:
		ground.settle()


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
	fast = false
	hole.ground.rushing = false
	hole.walker.place(hole.walker.at)
	if up:
		hole.at_top.emit()
	else:
		hole.at_bottom.emit()
