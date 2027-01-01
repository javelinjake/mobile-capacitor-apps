class_name Walker
extends RefCounted
## Gets him about: on his feet, up a wall, or down in a hurry. He goes where the stick says and nowhere else. No
## physics engine, just the numbers for the ground, taken in steps small enough that he can't miss the floor.

enum How { STAND, WALK, CLIMB, FALL }

signal landed(drop: float)
signal stepped

const SLICE := 1.0 / 60.0
## Where he's checked for bumping into things, from his boots up.
const BODY: Array[Vector2] = [
	Vector2(0, 0.46), Vector2(-0.17, 0.62), Vector2(0.17, 0.62), Vector2(-0.18, 0.95), Vector2(0.18, 0.95),
	Vector2(-0.15, 1.28), Vector2(0.15, 1.28), Vector2(0, 1.46),
]

var ground: Ground
var at := Vector2.ZERO
var how := How.STAND
var speed := Vector2.ZERO
## Which way he last faced: -1 or 1.
var side := 1.0
## Counts strides, or pulls on the wall.
var stride := 0.0
## The way he's being told to go. As long as 1 for as fast as he can.
var go := Vector2.ZERO
## Digging: he hangs on where he is and doesn't jump down.
var steady := false
## Something solid stopped him this time, and where it is.
var blocked := false
var bump := Vector2.ZERO

var _hit := Vector2.ZERO
var _fell_from := 0.0
var _last_foot := 0


func place(spot: Vector2) -> void:
	at = spot
	speed = Vector2.ZERO
	go = Vector2.ZERO
	_fell_from = spot.y
	how = How.STAND


func inside(x: float, y: float) -> float:
	return ground.at(Vector2(x, y))


func chest() -> Vector2:
	return at + Vector2(0, Feel.CHEST)


## Whether there's room for him with his boots here.
func fits(spot: Vector2) -> bool:
	for off in BODY:
		if ground.at(spot + off) > 0.0:
			_hit = spot + off
			return false
	return absf(spot.x) <= Ground.SIDE


func _stopped(where: Vector2) -> void:
	blocked = true
	bump = where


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
			if gap < 0.004:
				break
			y -= maxf(gap * 0.7, 0.012)
		best = maxf(best, y)
	return best if best > -INF else from


func move(delta: float) -> void:
	var left := minf(delta, 0.25)
	blocked = false
	while left > 0.0:
		_slice(minf(left, SLICE))
		left -= SLICE


func _slice(delta: float) -> void:
	_unstick(delta)
	if absf(go.x) > 0.2:
		side = signf(go.x)
	var floor_ := floor_under(at.x, at.y + Feel.STEP_UP)
	var grounded := at.y - floor_ < 0.05
	var up := go.y > 0.35 and go.y > absf(go.x) * 0.6
	if how == How.CLIMB:
		if grounded and not up:
			how = How.STAND
		elif go.y < -0.55 and not steady:
			_drop(delta, floor_)
			return
		else:
			_climb(delta)
			return
	if up and at.y < Ground.LAWN - 0.3:
		_climb(delta)
		return
	if not grounded and at.y - floor_ > Feel.STEP_DOWN:
		if steady:
			_climb(delta)
			return
		# Steering a bit on the way down, and grabbing the wall if he's told to go up.
		speed.x = move_toward(speed.x, go.x * Feel.WALK * 0.7, delta * 10.0)
		_drop(delta, floor_)
		return
	_walk(delta, floor_)


func _walk(delta: float, floor_: float) -> void:
	_land(floor_)
	speed = Vector2(move_toward(speed.x, go.x * Feel.WALK, delta * 18.0), 0)
	var by := speed.x * delta
	if absf(by) > 0.0:
		var to := at.x + by
		var step := floor_under(to, at.y + Feel.STEP_UP)
		# Up a step if there's one, or along if there isn't.
		var stood := maxf(step, at.y - 0.02) if step > at.y - Feel.STEP_DOWN else at.y
		if step < at.y + Feel.STEP_UP - 0.01 and fits(Vector2(to, stood)):
			at.x = to
			floor_ = step
		else:
			speed.x = 0.0
			_stopped(_hit if step < at.y + Feel.STEP_UP - 0.01 else Vector2(to + signf(by) * 0.15, at.y + Feel.STEP_UP))
	if floor_ > at.y:
		at.y = move_toward(at.y, floor_, delta * 3.4)
	elif at.y - floor_ < Feel.STEP_DOWN:
		at.y = move_toward(at.y, floor_, delta * 3.0)
	how = How.WALK if absf(speed.x) > 0.05 else How.STAND
	stride += absf(speed.x) * delta / 0.95
	_count_feet(2.0)


func _climb(delta: float) -> void:
	how = How.CLIMB
	_fell_from = at.y
	speed = speed.move_toward(go * Feel.CLIMB, delta * 22.0)
	var by := speed * delta
	# There's nothing to hold on to above the grass.
	if at.y + by.y > Ground.LAWN - 0.12 and by.y > 0.0 and absf(go.x) < 0.2:
		by.y = 0.0
	if by.length() < 0.0001:
		return
	# Straight there if he fits, or else whichever way round the lump he does.
	var ways: Array[Vector2] = [by, Vector2(0, by.y), Vector2(by.x, 0)]
	if absf(by.y) > 0.001:
		ways.append_array([Vector2(0.03, by.y), Vector2(-0.03, by.y)])
	if absf(by.x) > 0.001:
		ways.append_array([Vector2(by.x, 0.03), Vector2(by.x, -0.03)])
	for each in ways:
		if each.length() > 0.0001 and each.dot(by) > 0.0 and fits(at + each):
			at += each
			stride += each.length() / Feel.CLIMB * 1.5
			_count_feet(2.0)
			return
	speed = Vector2.ZERO
	fits(at + by)
	_stopped(_hit)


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
	var across := Vector2(at.x + speed.x * delta, at.y)
	if fits(across):
		at.x = across.x
	else:
		speed.x = 0.0
	var to := at.y + speed.y * delta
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


## If the ground's got him by the elbow, ease him out the shortest way there is.
func _unstick(delta: float) -> void:
	if fits(at):
		return
	for far: float in [0.04, 0.08, 0.14, 0.22, 0.32, 0.45]:
		for way: Vector2 in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0.7, 0.7), Vector2(-0.7, 0.7), Vector2(0, -1)]:
			if fits(at + way * far):
				at += way * minf(far, 1.6 * delta)
				return
