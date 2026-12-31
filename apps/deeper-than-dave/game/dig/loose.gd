class_name Loose
extends Node3D
## Finds that are out of the wall: on their way to the bucket, or lying on the floor because it's full. He picks those
## up by walking past when there's room.

signal landed(it: Game.Found)
signal picked(it: Game.Found, spot: Vector3)

const NEAR := 0.75
const LONG := 0.85

var ground: Ground
var game: Game
## Where the top of the bucket is.
var mouth := Vector3.ZERO
var _flying: Array = []
## [shape, what's kept in game.dropped, how fast it's falling]
var _lying: Array = []


func forget() -> void:
	for each: Array in _flying + _lying:
		(each[0] as Node3D).queue_free()
	_flying.clear()
	_lying.clear()


## Put back whatever was left lying about.
func open(with: Game) -> void:
	forget()
	game = with
	for kept: Array in game.dropped:
		var shape := Lamplight.shape("find_" + kept[0])
		add_child(shape)
		_lie(shape, kept)


func _lie(shape: MeshInstance3D, kept: Array) -> void:
	shape.position = Vector3(kept[2], kept[3], 0.12)
	_lying.append([shape, kept, 0.0])


## Into the bucket.
func fly(shape: MeshInstance3D, it: Game.Found, size: float) -> void:
	_flying.append([shape, shape.position, 0.0, size, it])


## The bucket's full, so it drops.
func drop(shape: MeshInstance3D, it: String, deep: float) -> void:
	var kept := [it, deep, shape.position.x, shape.position.y]
	game.dropped.append(kept)
	_lie(shape, kept)


func still_flying(it: Game.Found) -> bool:
	return _flying.any(func(each: Array) -> bool: return each[4] == it)


func update(delta: float, him: Vector2) -> void:
	for n in range(_flying.size() - 1, -1, -1):
		_fly(n, delta)
	for n in range(_lying.size() - 1, -1, -1):
		_fall(n, delta, him)


func _fall(n: int, delta: float, him: Vector2) -> void:
	var each: Array = _lying[n]
	var shape: MeshInstance3D = each[0]
	var kept: Array = each[1]
	var size := Catalogue.size(kept[0])
	var spot := Vector2(shape.position.x, shape.position.y)
	if ground.at(spot - Vector2(0, size * 0.85)) < 0.0:
		each[2] = minf(float(each[2]) + 11.0 * delta, 9.0)
		var down := minf(float(each[2]) * delta, 0.12)
		shape.position.y -= down
		shape.rotation.z += delta * 2.0
		kept[3] = shape.position.y
		return
	each[2] = 0.0
	if game.room_left() <= 0 or spot.distance_to(him) > NEAR + size:
		return
	_lying.remove_at(n)
	game.dropped.erase(kept)
	var it := game.pick_up(kept[0], kept[1])
	fly(shape, it, size)
	picked.emit(it, shape.position)


## Out towards you, a turn in the air, and in.
func _fly(n: int, delta: float) -> void:
	var each: Array = _flying[n]
	each[2] += delta / LONG
	var t: float = each[2]
	var shape: MeshInstance3D = each[0]
	var from: Vector3 = each[1]
	if t >= 1.0:
		shape.queue_free()
		_flying.remove_at(n)
		landed.emit(each[4])
		return
	var pop := smoothstep(0.0, 0.42, t)
	var go := smoothstep(0.42, 1.0, t)
	var held := from + Vector3(0, 0.35, 1.3) * pop
	var spot := held.lerp(mouth, go * go)
	spot.y += sin(go * PI) * 0.45
	shape.position = spot
	shape.scale = Vector3.ONE * lerpf(1.0 + 0.45 * sin(pop * PI * 0.5), 0.15 / float(each[3]), go * go)
	shape.rotation = Vector3(0.15, 0.3 + go * 7.0 + sin(pop * PI) * 0.5, 0)
