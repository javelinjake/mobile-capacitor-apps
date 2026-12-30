class_name Bulbs
extends Node3D
## The bulbs round the frame. They chase each other slowly, race on a big fall, and hold still when
## the lights are calm. They're all one shape that never changes: `lights.gdshaderinc` works out how
## bright each is as it's drawn. A MultiMesh would freeze on some phones: see coin_view.gd.

## The numbers match lights.gdshaderinc. PARTY is the Golden Mile's switch-on.
enum Mood { IDLE, WINNING, FAILING, OFF, PARTY }

const EACH := 0.13
const HALO := 1.5

var calm := false:
	set(value):
		calm = value
		_tell()
var mood := Mood.IDLE:
	set(value):
		mood = value
		_tell()

## How much of the front is lit on the Golden Mile, from 0 to 1.
var front := -1.0:
	set(value):
		if value != front:
			front = value
			_tell()
## How much it's each side's moment on The Big Tuppence.
var sides := Vector2(-1, -1):
	set(value):
		if value != sides:
			sides = value
			_tell()

var _paints: Array[ShaderMaterial] = []


func _init(places: Array) -> void:
	var ball := SphereMesh.new()
	ball.radius = EACH
	ball.height = EACH * 2.0
	ball.radial_segments = 14
	ball.rings = 8
	_show(ball, preload("res://look/bulb.gdshader"), places, 0.0)
	var card := QuadMesh.new()
	card.size = Vector2(HALO, HALO)
	_show(card, preload("res://look/halo.gdshader"), places, 0.12)
	_tell()


## Makes one shape out of a copy of `mesh` at every place. Each corner carries the number of its bulb,
## and the middle of its bulb, which the halo needs so it can turn to face the player.
func _show(mesh: Mesh, shader: Shader, places: Array, forward: float) -> void:
	var one := mesh.surface_get_arrays(0)
	var corners: PackedVector3Array = one[Mesh.ARRAY_VERTEX]
	var all := SurfaceTool.new()
	all.begin(Mesh.PRIMITIVE_TRIANGLES)
	all.set_custom_format(0, SurfaceTool.CUSTOM_RGBA_FLOAT)
	for i in places.size():
		var middle := Vector3(places[i][0], places[i][1], places[i][2]) + Vector3(0, 1, 1).normalized() * forward
		for corner in corners.size():
			all.set_custom(0, Color(middle.x, middle.y, middle.z, i))
			all.set_normal(one[Mesh.ARRAY_NORMAL][corner])
			all.set_uv(one[Mesh.ARRAY_TEX_UV][corner])
			all.add_vertex(middle + corners[corner])
		for corner: int in one[Mesh.ARRAY_INDEX]:
			all.add_index(i * corners.size() + corner)
	var paint := ShaderMaterial.new()
	paint.shader = shader
	_paints.append(paint)
	var shown := MeshInstance3D.new()
	shown.mesh = all.commit()
	shown.material_override = paint
	add_child(shown)


func _tell() -> void:
	for paint in _paints:
		paint.set_shader_parameter("mood", mood)
		paint.set_shader_parameter("calm", calm)
		paint.set_shader_parameter("front", front)
		paint.set_shader_parameter("sides", sides)
