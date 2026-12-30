class_name StreetView
extends WayView
## The Golden Mile: neon in the gaps between the pins, and bulbs coming on along the front.

const COLOURS: Array[Color] = [Color("#FF5FB4"), Color("#FFD23E"), Color("#5FE6FF"), Color("#8CFF8A")]
const SIZE := Vector2(1.5, 1.2)

var _way: Street
var _signs: Array[ShaderMaterial] = []


func _init(way: Street) -> void:
	_way = way


func begin() -> void:
	var card := QuadMesh.new()
	card.size = SIZE
	for i in _way.gaps.size():
		var paint := ShaderMaterial.new()
		paint.shader = preload("res://look/ways/neon.gdshader")
		paint.set_shader_parameter("colour", COLOURS[i % COLOURS.size()])
		_signs.append(paint)
		var sign_of := MeshInstance3D.new()
		sign_of.mesh = card
		sign_of.material_override = paint
		sign_of.position = Vector3(_way.gaps[i].at.x, _way.gaps[i].at.y - 0.1, Tuning.BOARD_Z + 0.03)
		add_child(sign_of)


func _process(_delta: float) -> void:
	for i in _signs.size():
		var gap := _way.gaps[i]
		# It flickers on like a proper one, and goes out in a flash.
		var on := (1.0 if stage.show_of.calm or gap.age > 0.5 or fmod(gap.age * 11.0, 1.0) > 0.45 else 0.2) if gap.lit else 0.0
		_signs[i].set_shader_parameter("on", on)
		_signs[i].set_shader_parameter("flash", 0.0 if gap.lit else maxf(1.0 - gap.age * 3.0, 0.0))
	stage.bulbs.front = _way.lit_up()
