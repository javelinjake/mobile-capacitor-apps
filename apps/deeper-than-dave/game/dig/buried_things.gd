class_name BuriedThings
extends Node3D
## The finds in the wall around him. Each keeps out of sight until his lamp gets near, then shows half out of the
## face, and comes loose once he's cleared round it.

signal showed(it: Garden.Buried)

const LOOK := 9.0

class Thing:
	var it: Garden.Buried
	var shape: MeshInstance3D
	var size: float
	var out := 0.0
	var showing := false
	var knocks := 0
	var wobble := 0.0

	func middle() -> Vector2:
		return it.spot


var ground: Ground
var game: Game
var things := {}
## Seen through his eyes, they're in the wall of the hole and not in the cut.
var in_eyes := false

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
	thing.shape.position = Vector3(thing.it.spot.x, thing.it.spot.y, Feel.LINE if in_eyes else Ground.FACE - deep * 1.5 + out * deep * 1.62)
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
		if ground.at(Vector3(it.spot.x, it.spot.y, Feel.LINE)) < 0.05:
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


## Whether this bit of ground is only there because a find's holding on to it.
func guards(spot: Vector2) -> bool:
	for slot: int in things:
		var thing: Thing = things[slot]
		if thing.middle().distance_to(spot) < thing.size * 0.80 + 0.32:
			return true
	return false


## The ground round each stays put until it's meant to go.
func keep(from: Vector2) -> PackedVector4Array:
	var kept := PackedVector4Array()
	for slot: int in things:
		var thing: Thing = things[slot]
		if thing.middle().distance_to(from) < 2.2:
			kept.append(Vector4(thing.it.spot.x, thing.it.spot.y, Feel.LINE, thing.size * 0.80))
	return kept


func take(thing: Thing) -> MeshInstance3D:
	things.erase(thing.it.slot)
	thing.shape.material_override = Lamplight.toy()
	return thing.shape
