class_name Walker
extends RefCounted
## Gets him about: on his feet, up the rope, or down in a hurry. No physics engine, just the numbers for the ground,
## taken in steps small enough that he can't miss the floor.

enum How { STAND, WALK, CLIMB, FALL }

signal landed(drop: float)
signal stepped

const SLICE := 1.0 / 60.0

var ground: Ground
var at := Vector2.ZERO
var how := How.STAND
var speed := Vector2.ZERO
## Which way he last went: -1 or 1.
var side := 1.0
## Counts strides, or pulls on the rope.
var stride := 0.0
var way := PackedVector2Array()
## The way he was going when he gave up on it.
var tried := PackedVector2Array()
## How much longer he'll hang on to the wall he's climbed, with nothing under him.
var grip := 0.0

var _fell_from := 0.0
var _goal := Vector2.INF
var _thought := 0.0
var _stuck := 0.0
var _left := INF
var _given_up := 0.0
var _paced_from := Vector2.INF
var _pacing := 0.0
var _last_foot := 0


func place(spot: Vector2) -> void:
	at = spot
	speed = Vector2.ZERO
	way.clear()
	_goal = Vector2.INF
	_fell_from = spot.y
	how = How.STAND


func inside(x: float, y: float) -> float:
	return ground.at(Vector3(x, y, Feel.LINE))


func chest() -> Vector2:
	return at + Vector2(0, Feel.CHEST)


## The highest floor under his feet, looking down from just above them.
func floor_under(x: float, from: float, deep := 3.0) -> float:
	var best := -INF
	for off: float in [-Feel.WIDE * 0.6, 0.0, Feel.WIDE * 0.6]:
		var y := from
		# If that's in the ground already, there's no floor to be had on this side.
		if inside(x + off, y) > 0.0:
			continue
		while y > from - deep:
			var gap := -inside(x + off, y)
			if gap < 0.012:
				break
			y -= maxf(gap * 0.7, 0.012)
		best = maxf(best, y)
	return best if best > -INF else from


func fits(x: float, y: float) -> bool:
	for high: float in [0.45, 0.85, 1.25]:
		if inside(x, y + high) > -0.03:
			return false
	return true


## Head for a spot (his chest there), or stay put. True once he's as near as he can get on foot or by rope.
func go(goal: Vector2, delta: float) -> bool:
	_thought -= delta
	_given_up -= delta
	if _given_up > 0.0 and goal.distance_to(_goal) < 1.2:
		return true
	var fresh := goal.distance_to(_goal) > 0.3
	if fresh or (_thought <= 0.0 and way.is_empty()):
		tried.clear()
		_goal = goal
		_thought = 0.35
		way = Paths.find(ground, chest(), goal)
		if fresh:
			_left = INF
			_stuck = 0.0
	# If he's not getting any nearer, it's something the way through didn't know about: a tight corner, a low roof.
	# He'll have to dig.
	var left := 0.0
	var from := chest()
	for spot in way:
		left += from.distance_to(spot)
		from = spot
	_stuck += delta
	if left < _left - 0.08:
		_left = left
		_stuck = 0.0
	# The thumb's spot moves with the picture, so he can also go to and fro for ever, a bit nearer each time.
	_pacing += delta
	if at.distance_to(_paced_from) > 0.8:
		_paced_from = at
		_pacing = 0.0
	if (_stuck > 0.5 or _pacing > 1.6) and not way.is_empty():
		_pacing = 0.0
		tried = way.duplicate()
		way.clear()
		_left = INF
		_stuck = 0.0
		_given_up = 1.5
	return way.is_empty()


func stop() -> void:
	way.clear()
	tried.clear()
	_goal = Vector2.INF
	_given_up = 0.0
	_paced_from = Vector2.INF


func move(delta: float) -> void:
	var left := minf(delta, 0.25)
	grip -= delta
	while left > 0.0:
		_slice(minf(left, SLICE))
		left -= SLICE


func _slice(delta: float) -> void:
	while not way.is_empty() and way[0].distance_to(chest()) < 0.16:
		way.remove_at(0)
	var floor_ := floor_under(at.x, at.y + Feel.STEP_UP)
	var grounded := at.y - floor_ < 0.05
	if way.is_empty():
		speed.x = move_toward(speed.x, 0.0, delta * 14.0)
		if grounded:
			_land(floor_)
			how = How.STAND
			at.y = move_toward(at.y, floor_, delta * 4.0)
			_shove(delta)
			return
		if how == How.CLIMB and grip > 0.0:
			speed = Vector2.ZERO
			_fell_from = at.y
			_shove(delta)
			return
		_drop(delta, floor_)
		return
	var next := way[0] - chest()
	var up := next.y > 0.22 and next.y > absf(next.x) * 0.55
	if absf(next.x) > 0.06:
		side = signf(next.x)
	if up or (how == How.CLIMB and (next.y > 0.05 or _along_wall(floor_))):
		how = How.CLIMB
		_fell_from = at.y
		var pull := next.normalized() * Feel.CLIMB
		speed = speed.move_toward(pull, delta * 22.0)
		_step(speed * delta)
		stride += delta * 1.5
		_count_feet(2.0)
		return
	if not grounded and at.y - floor_ > 0.12:
		speed.x = move_toward(speed.x, clampf(next.x * 6.0, -Feel.WALK, Feel.WALK), delta * 16.0)
		_drop(delta, floor_)
		return
	_land(floor_)
	how = How.WALK
	var pace := clampf(next.x * 8.0, -Feel.WALK, Feel.WALK)
	speed = Vector2(move_toward(speed.x, pace, delta * 18.0), 0)
	if absf(next.x) < 0.10:
		# Straight down from here, but there's something in the way: he needs to dig, or he's there.
		way.remove_at(0)
		return
	_step(Vector2(speed.x * delta, 0))
	var under := floor_under(at.x, at.y + Feel.STEP_UP)
	if under > at.y:
		at.y = move_toward(at.y, under, delta * 3.4)
	elif at.y - under < 0.25:
		at.y = move_toward(at.y, under, delta * 5.0)
	stride += absf(speed.x) * delta / 0.95
	_count_feet(2.0)


## Along the wall, or down it a bit, with nothing under him to walk on. Anything further down than that, he jumps.
func _along_wall(floor_: float) -> bool:
	if at.y - floor_ < 0.5:
		return false
	for spot in way:
		if spot.y < chest().y - 1.6:
			return false
	return true


func _count_feet(per: float) -> void:
	var foot := floori(stride * per)
	if foot != _last_foot:
		_last_foot = foot
		stepped.emit()


func _drop(delta: float, floor_: float) -> void:
	if how != How.FALL:
		how = How.FALL
		_fell_from = at.y
		speed.y = minf(speed.y, 0.0)
	speed.y = maxf(speed.y - Feel.FALL * delta, -Feel.FALL_MOST)
	var to := at.y + speed.y * delta
	_step(Vector2(speed.x * delta, 0))
	if to <= floor_:
		at.y = floor_
		_land(floor_)
		how = How.STAND
	else:
		at.y = to


func _land(floor_: float) -> void:
	if how == How.FALL:
		landed.emit(_fell_from - floor_)
	speed.y = 0.0
	_fell_from = at.y


## Move, then get pushed out of anything solid.
func _step(by: Vector2) -> void:
	at += by.limit_length(0.12)
	_shove(1.0 / 60.0)


func _shove(delta: float) -> void:
	for high: float in [0.42, 0.85, 1.25]:
		var spot := Vector3(at.x, at.y + high, Feel.LINE)
		var over := ground.at(spot) + Feel.WIDE * 0.55
		if over <= 0.0:
			continue
		var out := ground.out_of(spot)
		at.x += clampf(out.x * over, -1.5 * delta, 1.5 * delta)
		if how == How.CLIMB:
			at.y += clampf(out.y * over, -1.5 * delta, 1.5 * delta)
	at.x = clampf(at.x, -Ground.SIDE, Ground.SIDE)
