class_name Stance
extends RefCounted
## Works out how he's standing from what he's up to, and eases him into it.

var hole: Hole
var pose := Pose.new()
var yaw := 0.4
## Seconds left of being pleased with himself.
var cheer := 0.0
var _time := 0.0
var _since_dug := 9.0


func update(delta: float) -> void:
	_time += delta
	cheer -= delta
	var walker := hole.walker
	var digging := hole.digging
	var man := hole.man
	var side := walker.side
	var look := Tools.look(hole.game.levels.tool)
	var quick := 16.0
	var face := side * 0.5
	_since_dug = 0.0 if digging.swinging or (digging.held and digging.piece) else _since_dug + delta
	if hole.ride.on:
		Moves.ride(pose, _time, side)
		Swings.carry(pose, look, "stow", side)
		face = 0.35 * side
	elif hole.listening:
		Moves.listen(pose, _time, side)
		Swings.carry(pose, look, "stand", side)
		face = side * 0.95
	elif walker.how == Walker.How.FALL and walker.speed.y < -2.6:
		Moves.fall(pose, _time, side)
		Swings.carry(pose, look, "stow", side)
		face = side * 0.3
	elif _since_dug < 0.12:
		_dig(look, side)
		face = side * lerpf(0.40, 0.78, absf(digging.aim.x))
		if walker.how == Walker.How.CLIMB:
			Moves.brace(pose, side)
		quick = 38.0
	elif walker.how == Walker.How.CLIMB:
		Moves.climb(pose, walker.stride, side)
		Swings.carry(pose, look, "stow", side)
		face = side * 0.55
	elif walker.how == Walker.How.WALK and absf(walker.speed.x) > 0.25:
		var fast := clampf(absf(walker.speed.x) / Feel.WALK, 0.0, 1.0)
		Moves.walk(pose, walker.stride, fast, side)
		Swings.carry(pose, look, "walk", side, absf(sin(walker.stride * TAU)))
		face = side * 1.05
	elif cheer > 0.0:
		Moves.cheer(pose, 0.9 - cheer, -side)
		Swings.carry(pose, look, "stand", -side)
	else:
		Moves.stand(pose, _time, -side)
		Swings.carry(pose, look, "stand", -side)
	yaw = lerp_angle(yaw, face, 1.0 - exp(-delta * 11.0))
	man.pose.ease(pose, 1.0 - exp(-delta * quick))
	man.position = Vector3(walker.at.x, walker.at.y, 0.02)
	man.turned.rotation.y = yaw
	_feet_on_ground()
	man.set_pose(delta)


func _dig(look: int, side: float) -> void:
	var digging := hole.digging
	var at := hole.walker.at
	var to := digging.aim * 0.55 + Vector2(0, 0.85)
	if digging.piece:
		# The near edge of it.
		to = digging.piece.spot - digging.aim * digging.piece.size * 0.35 - at
	_reach = _reach.lerp(to, 0.35) if _reach.distance_to(to) < 1.2 else to
	Swings.pose(pose, look, Tools.swing(hole.game.levels.tool), digging.turn, _reach, digging.aim, yaw, side, _time)


var _reach := Vector2(0, 0.8)


## Each boot finds its own bit of floor.
func _feet_on_ground() -> void:
	var walker := hole.walker
	var man := hole.man
	if walker.how == Walker.How.CLIMB or walker.how == Walker.How.FALL or hole.ride.on:
		return
	for n in 2:
		var foot := man.pose.feet[n]
		var out := man.turned.basis * foot
		var floor_ := walker.floor_under(walker.at.x + out.x, walker.at.y + 0.3, 0.7) - walker.at.y
		man.pose.feet[n].y = maxf(foot.y, 0.0) + clampf(floor_, -0.22, 0.24)
