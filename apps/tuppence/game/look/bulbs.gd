class_name Bulbs
extends Node3D
## The bulbs round the frame. They chase each other slowly, race on a big fall, and hold still when
## the lights are calm.

enum Mood { IDLE, WINNING, FAILING, OFF }

const EACH := 0.13

var calm := false
var mood := Mood.IDLE

var _clock := 0.0
var _bulbs := MultiMesh.new()
var _halos := MultiMesh.new()
var _count := 0


func _init(places: Array) -> void:
	_count = places.size()
	var ball := SphereMesh.new()
	ball.radius = EACH
	ball.height = EACH * 2.0
	ball.radial_segments = 14
	ball.rings = 8
	_show(_bulbs, ball, preload("res://look/bulb.gdshader"), places, 0.0)
	var card := QuadMesh.new()
	card.size = Vector2(1.5, 1.5)
	_show(_halos, card, preload("res://look/halo.gdshader"), places, 0.12)


func _show(many: MultiMesh, mesh: Mesh, shader: Shader, places: Array, forward: float) -> void:
	many.transform_format = MultiMesh.TRANSFORM_3D
	many.use_custom_data = true
	many.mesh = mesh
	many.instance_count = places.size()
	for i in places.size():
		var at := Vector3(places[i][0], places[i][1], places[i][2]) + Vector3(0, 1, 1).normalized() * forward
		many.set_instance_transform(i, Transform3D(Basis.IDENTITY, at))
		many.set_instance_custom_data(i, Color(1, 0, 0))
	var material := ShaderMaterial.new()
	material.shader = shader
	var shown := MultiMeshInstance3D.new()
	shown.multimesh = many
	shown.material_override = material
	add_child(shown)


func _process(delta: float) -> void:
	_clock += delta
	for i in _count:
		var light := Color(_brightness(i), 0, 0)
		_bulbs.set_instance_custom_data(i, light)
		_halos.set_instance_custom_data(i, light)


func _brightness(i: int) -> float:
	if mood == Mood.OFF:
		return 0.7 if i % 9 == 4 else 0.04
	if mood == Mood.FAILING and not calm:
		return 1.0 if sin(_clock * 31.0 + i * 12.9898) * sin(_clock * 17.0 + i * 4.1) > 0.1 else 0.08
	if calm:
		return 0.85
	if mood == Mood.WINNING:
		return 1.25 if posmod(i - int(_clock * 16.0), 3) == 0 else 0.35
	var wave := 0.5 + 0.5 * cos((i - _clock * 5.0) * TAU / 6.0)
	return lerpf(0.42, 1.0, wave)
