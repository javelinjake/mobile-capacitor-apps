class_name Patch
extends Node3D
## The bit of garden somebody, or something, is watching. A dashed line on the ground that fills up as it makes
## its mind up, and then the light itself. It's drawn up to where the light can see, so you can tell it's got
## you on top of the fence as well.

const DEEP := 2.9

var feel := 0.0
var on := 0.0
## It's only there while it's lit: a bedroom light, or a torch.
var quiet := false

var _ground: ShaderMaterial
var _wall: ShaderMaterial


func _init(wide: float, high: float, tone := Color("fff0c4")) -> void:
	var sheet := PlaneMesh.new()
	sheet.size = Vector2(wide, DEEP)
	_ground = Models.paint("pool", {"size": sheet.size, "tone": tone})
	var flat := Models.piece(sheet, _ground, false)
	flat.position = Vector3(0.0, 0.035, Yard.FRONT - DEEP * 0.5 - 0.05)
	add_child(flat)
	var card := QuadMesh.new()
	card.size = Vector2(wide, high)
	_wall = Models.paint("beam", {"size": card.size, "tone": tone})
	var upright := Models.piece(card, _wall, false)
	upright.position = Vector3(0.0, high * 0.5, -1.58)
	add_child(upright)


func _process(_delta: float) -> void:
	visible = not quiet or on > 0.01
	for paint in [_ground, _wall]:
		paint.set_shader_parameter(&"feel", feel)
		paint.set_shader_parameter(&"on", on)
