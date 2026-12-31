class_name Plant
extends MeshInstance3D
## One hosta, with as much of it left as you say. The holes are always in the same places, so a bad morning
## looks like last night's damage and not a new plant.

## Which shape each plant is, bed by bed, and its colours: the leaf, its shady side, the edge, how far in the
## edge comes, how streaky it is, and how shiny.
const LOOKS: Array[Array] = [
	[
		["big_blue", "7fa9ad", "3c6a74", "8fb9bc", 0.0, 0.0, 0.25],
		["from_mum", "6da64a", "35702f", "f1efcf", 0.20, 0.0, 0.5],
		["expensive", "dfdf8c", "a9bd5e", "2f6b58", 0.36, 0.0, 0.5],
		["frilly", "86bf4f", "417f33", "b5d873", 0.07, 0.0, 0.6],
		["yellow", "d3d650", "93a434", "e6e58a", 0.05, 0.0, 0.5],
	],
	[
		["elephant", "5b9a72", "27594a", "6aa680", 0.0, 0.0, 0.3],
		["dad_split", "79ad52", "3b7434", "f4f2dc", 0.13, 0.0, 0.5],
		["white", "f3f0d6", "cfd9a0", "3f8143", 0.30, 0.0, 0.45],
		["stripy", "5f9d4a", "2d6636", "eee9b4", 0.0, 0.42, 0.5],
		["half_price", "a7b04e", "66782f", "b8945a", 0.08, 0.05, 0.4],
		["no_label", "4f9273", "245a4a", "7fb596", 0.06, 0.0, 0.7],
	],
	[
		["prize", "4f8290", "23505f", "ead675", 0.27, 0.0, 0.35],
		["enormous", "5fa646", "2a6a2c", "78b858", 0.0, 0.0, 0.7],
		["talks_to", "b9d86c", "7aa740", "2f7440", 0.20, 0.0, 0.55],
		["gold", "e7cf4a", "b6952c", "f1e184", 0.0, 0.0, 0.5],
		["one_of_yours", "6da64a", "35702f", "f1efcf", 0.20, 0.0, 0.5],
	],
]

var _paint: ShaderMaterial
var _left := 1.0
var _nibble := 0.0


func _init(bed: int, number: int) -> void:
	var look: Array = LOOKS[bed][number]
	mesh = Models.mesh("plants", look[0])
	_paint = Models.paint("leaf", {
		"shape": load("res://art/leaf.png"), "holes": load("res://art/holes.png"),
		"main": Color(look[1]), "deep": Color(look[2]), "edge": Color(look[3]),
		"edge_width": look[4], "streaks": look[5], "shine": look[6],
	})
	material_override = _paint
	scale = Vector3.ONE * Beds.ALL[bed].plants[number].size


## `left` is how much of it there is, from 1 to nothing.
func show_left(left: float, delta: float) -> void:
	_nibble = move_toward(_nibble, 1.0 if left < _left - 0.00001 else 0.0, delta * 6.0)
	if left != _left:
		_paint.set_shader_parameter("eaten", 1.0 - left)
	_left = left
	_paint.set_shader_parameter("nibble", _nibble)
