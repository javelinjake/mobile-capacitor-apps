class_name Worms
extends Node3D
## Now and then a worm puts its head out of the wall a bit above him, has a look round and goes back in.

const SOFT: Array[int] = [Layers.Kind.TOPSOIL, Layers.Kind.CLAY, Layers.Kind.BLUECLAY, Layers.Kind.MARL, Layers.Kind.BROWNCLAY]
const LONG := 0.32
const STAYS := 4.2
const ONE_IN := 7

var ground: Ground
var _shape: MeshInstance3D
var _stuff: ShaderMaterial
var _left := 0.0
var _out := Vector2.RIGHT
var _root := Vector2.ZERO
var _time := 0.0


func _ready() -> void:
	_stuff = Lamplight.add(Lamplight.fresh(preload("res://look/limb.gdshader")))
	_shape = Lamplight.shape("worm", _stuff)
	_shape.visible = false
	# It's bent into place as it's drawn, so its own size says nothing about where it is.
	_shape.custom_aabb = AABB(Vector3(-1, -1, -1), Vector3(2, 2, 2))
	add_child(_shape)


func _exit_tree() -> void:
	Lamplight.forget(_stuff)


func out() -> bool:
	return _left > 0.0


## A piece has just come out near `him`, in this kind of ground. Somebody may want to know what the noise is.
func maybe(him: Vector2, kind: int, sure := false) -> void:
	if out() or kind not in SOFT or (not sure and randi() % ONE_IN > 0):
		return
	for n in 8:
		var from := him + Vector2(randf_range(-0.9, 0.9), randf_range(0.7, 2.3))
		if from.y > Ground.LAWN - 0.35 or ground.at(from) > 0.0:
			continue
		var way := 1.0 if randf() < 0.5 else -1.0
		var far := 0.0
		while far < 1.4:
			if ground.at(from + Vector2(way * far, 0)) > 0.0:
				_root = from + Vector2(way * (far + 0.04), 0)
				_out = Vector2(-way, 0)
				_left = STAYS
				_time = randf() * 9.0
				return
			far += 0.05


func _process(delta: float) -> void:
	_shape.visible = out()
	if not out():
		return
	_left -= delta
	_time += delta
	if ground.at(_root) < 0.0:
		# Its wall's gone.
		_left = minf(_left, 0.25)
	var length_ := LONG * smoothstep(0.0, 0.7, STAYS - _left) * smoothstep(0.0, 0.6, _left)
	var side := _out.orthogonal()
	var sway := sin(_time * 2.6) * 0.55 + sin(_time * 1.1) * 0.3
	var tip := (_out + side * sway + Vector2(0, 0.25)).normalized() * length_
	var bend := (_out * 0.8 - side * sway * 0.5) * length_ * 0.62
	_shape.position = Vector3(_root.x, _root.y, -0.16)
	_stuff.set_shader_parameter("top", Vector3.ZERO)
	_stuff.set_shader_parameter("bend", Vector3(bend.x, bend.y, 0.03))
	_stuff.set_shader_parameter("end", Vector3(tip.x, tip.y, 0.06 + 0.03 * sin(_time * 3.1)))
