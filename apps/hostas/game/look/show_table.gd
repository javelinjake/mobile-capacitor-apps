class_name ShowTable
extends Node3D
## The table at the show: your best three in pots, whoever you were up against, and what got pinned to what.

## Well out of the way of the garden, so neither gets in the other's light.
const AT := Vector3(200.0, 0.0, 0.0)
## The middle of what's worth looking at, and how wide it is.
const MIDDLE := Vector3(200.0, 1.62, 0.2)
const WIDE := 4.4
const TALL := 2.4

const HIGH := 1.28
const POT := 0.42
const ROSETTES: Array[String] = ["", "", "third", "second", "first"]
const INKS := {"first": Color("9c231f"), "second": Color("285288"), "third": Color("94611c")}

var _yours: MeshInstance3D


## `best` is from `Judge.best_three`.
func _init(best: Array[Array], rank: Judge.Rank, big: bool, luck: int) -> void:
	position = AT
	var paint := Models.paint("solid", {"rough": 0.85, "gloss": 0.2})
	for name: String in ["marquee", "table"] if big else ["hall", "table"]:
		add_child(Models.piece(Models.mesh("show", name), paint))
	add_child(Models.piece(Models.mesh("show", "grass" if big else "boards"), Models.surface("grass" if big else "wood", 0.7)))
	# Best in the middle.
	var places: Array[float] = [0.0, -1.18, 1.18]
	for i in best.size():
		_pot(Vector3(places[i], HIGH, 0.12), best[i][0], best[i][1], best[i][2])
	if rank >= Judge.Rank.THIRD:
		_pin(ROSETTES[rank], Vector3(0.0, HIGH - 0.18, 1.0), 2.3)
	else:
		_stand("card", Vector3(0.0, HIGH, 0.72))
	# The other two who bothered, at the ends.
	var rng := RandomNumberGenerator.new()
	rng.seed = luck
	var left: Array[String] = ["first", "second", "third"]
	left.erase(ROSETTES[rank])
	for i in 2:
		var side := -1.0 if i else 1.0
		_pot(Vector3(side * 2.45, HIGH, -0.25), rng.randi() % 3, rng.randi() % 5, rng.randf_range(0.55, 0.8) if rank >= Judge.Rank.SECOND else 0.97)
		_stand("card", Vector3(side * 2.4, HIGH, 0.55))
		_pin(left[i], Vector3(side * 2.4, HIGH - 0.24, 0.93), 1.1)
	if big:
		var cup := _stand("cup", Vector3(0.62, HIGH, 0.62) if rank == Judge.Rank.FIRST else Vector3(2.95, HIGH, 0.45))
		cup.material_override = Models.paint("solid", {"rough": 0.18, "gloss": 0.95})


func _stand(name: String, at: Vector3) -> MeshInstance3D:
	var made := Models.piece(Models.mesh("show", name), Models.paint("solid", {"rough": 0.8, "gloss": 0.25}))
	made.position = at
	add_child(made)
	return made


func _pot(at: Vector3, bed: int, number: int, left: float) -> void:
	_stand("pot", at)
	var plant := Plant.new(bed, number)
	plant.show_left(left, 0.0)
	plant.position = at + Vector3(0.0, POT - 0.03, 0.0)
	plant.scale = Vector3(0.52, 0.66, 0.52) * lerpf(1.0, plant.scale.x, 0.6)
	add_child(plant)


func _pin(name: String, at: Vector3, size: float) -> void:
	var made := _stand(name, at)
	made.rotation_degrees = Vector3(-14, 0, 3 if at.x else -2)
	made.scale = Vector3.ONE * size
	var place := Label3D.new()
	place.text = {"first": "1st", "second": "2nd", "third": "3rd"}[name]
	place.font = Ui.title
	place.font_size = 96
	place.pixel_size = 0.00082
	place.modulate = INKS[name]
	place.outline_size = 0
	place.shaded = false
	place.position = Vector3(0.0, 0.002, 0.056)
	made.add_child(place)
	if not at.x:
		_yours = made


## Yours goes on last, once you've had a look at the table.
func _ready() -> void:
	if not _yours:
		return
	var big := _yours.scale
	_yours.scale = Vector3.ONE * 0.001
	var pop := create_tween()
	pop.tween_interval(0.6)
	pop.tween_property(_yours, "scale", big, 0.55).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
