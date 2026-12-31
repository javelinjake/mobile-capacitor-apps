class_name BuriedThings
extends Node3D
## The finds in the wall around him. Each keeps out of sight until his lamp gets near, then shows half out of the
## face, and comes loose once he's dug half of what's round it. Hitting one only knocks it.

signal showed(it: Garden.Buried)

const LOOK := 9.0

class Thing:
	var it: Garden.Buried
	var shape: MeshInstance3D
	var size: float
	var out := 0.0
	var showing := false
	var wobble := 0.0

	func middle() -> Vector2:
		return it.spot


var ground: Ground
var game: Game
var things := {}

var _look := 0.0


func forget() -> void:
	for slot: int in things:
		(things[slot] as Thing).shape.queue_free()
	things.clear()
	_look = 0.0


## `from` is his chest; `reach` how far the lamp gets.
func watch(from: Vector2, reach: float, delta: float) -> void:
	_look -= delta
	if _look <= 0.0:
		_look = 0.4
		_restock(-from.y)
	for slot: int in things:
		var thing: Thing = things[slot]
		if not thing.showing and thing.middle().distance_to(from) - thing.size < reach:
			thing.showing = true
			thing.shape.visible = true
			showed.emit(thing.it)
		if thing.showing and thing.out < 1.0:
			thing.out = minf(1.0, thing.out + delta * 1.6)
		thing.wobble = move_toward(thing.wobble, 0.0, delta * 2.2)
		if thing.showing:
			_put(thing)


func _put(thing: Thing) -> void:
	var out := thing.out * thing.out * (3.0 - 2.0 * thing.out)
	var deep := minf(thing.size, 0.30)
	thing.shape.position = Vector3(thing.it.spot.x, thing.it.spot.y, Ground.FACE - deep * 1.5 + out * deep * 1.62)
	thing.shape.rotation = Vector3(0.10, 0.22, thing.it.turn + sin(thing.wobble * 26.0) * thing.wobble * 0.16)


func _restock(deep: float) -> void:
	for slot: int in things.keys():
		var thing: Thing = things[slot]
		if absf(thing.it.deep - deep) > LOOK + 3.0:
			thing.shape.queue_free()
			things.erase(slot)
	for it in Garden.between(game.seed_, deep - LOOK, deep + LOOK):
		if things.has(it.slot) or game.taken.has(it.slot) or it.lamp > game.levels.lamp:
			continue
		if Rooms.in_the_way(it.spot, Catalogue.size(it.id)):
			continue
		# If he'd already dug here before the lamp was good enough, he'd have had it by now.
		if ground.at(it.spot) < 0.0:
			game.taken[it.slot] = 1
			continue
		var thing := Thing.new()
		thing.it = it
		thing.size = Catalogue.size(it.id)
		thing.shape = Lamplight.shape("find_" + it.id, Lamplight.in_wall())
		thing.shape.visible = false
		add_child(thing.shape)
		things[it.slot] = thing


## The find under a spot, if there's one showing.
func near(spot: Vector2, slack := 0.16) -> Thing:
	var best: Thing = null
	var best_far := INF
	for slot: int in things:
		var thing: Thing = things[slot]
		var far := thing.middle().distance_to(spot) - thing.size
		if thing.showing and far < slack and far < best_far:
			best = thing
			best_far = far
	return best


## How much of the ground round it has gone.
func clear_round(thing: Thing) -> float:
	var gone := 0
	for n in 16:
		if ground.at(thing.it.spot + Vector2.from_angle(n * TAU / 16.0) * thing.size * 0.95) < 0.0:
			gone += 1
	return gone / 16.0


## A piece came out here, or was hit. Returns the ones that have come loose.
func knock(spot: Vector2, size: float) -> Array[Thing]:
	var loose: Array[Thing] = []
	for slot: int in things:
		var thing: Thing = things[slot]
		var far := thing.middle().distance_to(spot) - size
		if far > thing.size + 0.1:
			continue
		if thing.showing:
			thing.wobble = maxf(thing.wobble, 0.6)
		if clear_round(thing) >= Feel.FREE or ground.at(thing.it.spot) < 0.0:
			loose.append(thing)
	return loose


func take(thing: Thing) -> MeshInstance3D:
	things.erase(thing.it.slot)
	thing.shape.material_override = Lamplight.toy()
	return thing.shape
