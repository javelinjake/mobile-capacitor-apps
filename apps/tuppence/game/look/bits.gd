class_name Bits
extends Node3D
## Puffs of smoke, sparks, splashes and feathers. Each is its own small card, and there are never many:
## see coin_view.gd for why they aren't drawn in one go.

const MOST := 44

class Bit:
	var card: MeshInstance3D
	var paint: ShaderMaterial
	var going := Vector3.ZERO
	var falls := 0.0
	var age := 9.0
	var lasts := 1.0
	var size := Vector2.ONE
	var colour := Color.WHITE

var _bits: Array[Bit] = []
var _next := 0
var _quad := QuadMesh.new()


func _ready() -> void:
	for i in MOST:
		var bit := Bit.new()
		bit.paint = ShaderMaterial.new()
		bit.paint.shader = preload("res://look/bit.gdshader")
		bit.card = MeshInstance3D.new()
		bit.card.mesh = _quad
		bit.card.material_override = bit.paint
		# The shader turns it to face the player, so what the engine thinks it covers is wrong.
		bit.card.extra_cull_margin = 4.0
		bit.card.visible = false
		add_child(bit.card)
		_bits.append(bit)


## `size` runs from the first number to the second over its life. `glows` for light, `hard` for solid.
func add(at: Vector3, going: Vector3, lasts: float, size: Vector2, colour: Color, falls := 0.0, glows := 0.0, hard := 0.0) -> void:
	var bit := _bits[_next]
	_next = (_next + 1) % MOST
	bit.card.position = at
	bit.going = going
	bit.lasts = lasts
	bit.size = size
	bit.colour = colour
	bit.falls = falls
	bit.age = 0.0
	bit.paint.set_shader_parameter("glows", glows)
	bit.paint.set_shader_parameter("hard", hard)
	_show(bit)


func smoke(at: Vector3, many := 8, colour := Color(0.93, 0.90, 0.88, 0.8)) -> void:
	for i in many:
		add(at + _any(0.4), _any(1.6) + Vector3(0, 0.8, 1.0), randf_range(0.7, 1.3), Vector2(0.8, 2.6), colour)


func sparks(at: Vector3, many := 10, colour := Color(1.0, 0.86, 0.45)) -> void:
	for i in many:
		add(at, _any(4.5) + Vector3(0, 3.0, 1.0), randf_range(0.35, 0.8), Vector2(0.30, 0.06), colour, 16.0, 1.0)


func splash(at: Vector3, many := 10) -> void:
	for i in many:
		add(at + Vector3(randf_range(-0.8, 0.8), 0, 0), Vector3(randf_range(-2, 2), randf_range(2, 5.5), randf_range(0, 3)), randf_range(0.5, 0.9), Vector2(0.26, 0.12), Color(0.86, 0.98, 1.0, 0.95), 14.0, 0.0, 0.6)


func flash(at: Vector3, big := 5.0, colour := Color(1.0, 0.82, 0.45)) -> void:
	add(at, Vector3.ZERO, 0.28, Vector2(big * 0.5, big), colour, 0.0, 1.0)


func _any(reach: float) -> Vector3:
	return Vector3(randf_range(-reach, reach), randf_range(-reach, reach) * 0.7, randf_range(-reach, reach) * 0.5)


func _process(delta: float) -> void:
	for bit in _bits:
		if bit.age >= bit.lasts:
			bit.card.visible = false
			continue
		bit.age += delta
		bit.going.y -= bit.falls * delta
		bit.card.position += bit.going * delta
		_show(bit)


func _show(bit: Bit) -> void:
	var t := clampf(bit.age / bit.lasts, 0.0, 1.0)
	bit.card.visible = true
	bit.card.scale = Vector3.ONE * lerpf(bit.size.x, bit.size.y, 1.0 - (1.0 - t) * (1.0 - t))
	bit.paint.set_shader_parameter("colour", Color(bit.colour, bit.colour.a * (1.0 - t * t)))
