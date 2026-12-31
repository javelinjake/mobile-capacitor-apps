class_name WallBits
extends Node3D
## Bones, pipes and pots in the face. They crumble when they're hit.

const LOOK := 10.0

var ground: Ground
var game: Game
var clods: Clods
var _shapes := {}
var _next := 0.0


func watch(deep: float, _from: Vector2, _reach: float) -> void:
	if absf(deep - _next) < 1.0 and not _shapes.is_empty():
		return
	_next = deep
	var near := {}
	for bit in Scenery.between(game.seed_, deep - LOOK, deep + LOOK):
		if game.taken.has(-1 - bit.n):
			continue
		near[bit.n] = true
		if _shapes.has(bit.n):
			continue
		if _dug(bit):
			game.taken[-1 - bit.n] = 1
			continue
		var shape := Lamplight.shape("wall_" + bit.what)
		shape.position = Vector3(bit.spot.x, bit.spot.y, Ground.FACE)
		shape.rotation.z = bit.turn
		shape.set_meta("bit", bit)
		add_child(shape)
		_shapes[bit.n] = shape
	for n: int in _shapes.keys():
		if not near.has(n):
			(_shapes[n] as Node3D).queue_free()
			_shapes.erase(n)


func _dug(bit: Scenery.Bit) -> bool:
	for x: float in [-0.7, 0.0, 0.7]:
		if ground.at(Vector3(bit.spot.x + x * bit.half.x, bit.spot.y, Feel.LINE)) < 0.02:
			return true
	return false


func knock(spot: Vector2, wide: float) -> void:
	for n: int in _shapes.keys():
		var shape: MeshInstance3D = _shapes[n]
		var bit: Scenery.Bit = shape.get_meta("bit")
		var off := (spot - bit.spot).rotated(-bit.turn).abs() - bit.half * 0.85
		if off.x > wide * 0.7 or off.y > wide * 0.7:
			continue
		var tone := Color("#d9854a") if bit.what in ["water_pipe", "pots"] else Color("#c9a06a") if bit.what == "roots" else Color("#fbf3de")
		for k in 6:
			var at := bit.spot + Vector2(randf_range(-1, 1), randf_range(-0.6, 0.6)) * bit.half * 0.8
			clods.throw(Vector3(at.x, at.y, 0.05), Vector3(randf_range(-1, 1), 0.6, 0.6), tone, 3, 1.0)
			clods.puff(Vector3(at.x, at.y, 0.1), tone, 0.8)
		game.taken[-1 - n] = 1
		shape.queue_free()
		_shapes.erase(n)
