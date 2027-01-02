class_name CatView
extends Node3D
## She sits on top of something and looks at you. She won't move.

const TINTS: Array[String] = ["ffffff", "6c6a78", "f4ecdc", "b9a48e", "8d93ad", "d9d4cf", "4e4a58"]

var puppet := Puppet.new("cat", "cat")
var fox := Vector3.ZERO
## Counts down after a swipe.
var cross := 0.0

var _time := randf() * 20.0
var _facing := -1.0
var _head := Vector2.ZERO


func _init(tint := 0) -> void:
	puppet.paint.set_shader_parameter(&"tint", Color(TINTS[tint % TINTS.size()]))
	puppet.paint.set_shader_parameter(&"shine", 0.9)
	puppet.scale = Vector3.ONE * 1.15
	add_child(puppet)


func _process(delta: float) -> void:
	_time += delta
	cross = maxf(0.0, cross - delta)
	var angry := clampf(cross, 0.0, 1.0)
	if absf(fox.x - global_position.x) > 0.3:
		_facing = signf(fox.x - global_position.x)
	puppet.rotation.y = lerp_angle(puppet.rotation.y, -0.35 if _facing > 0.0 else -PI + 0.35, 1.0 - exp(-delta * 3.0))
	var to := puppet.to_local(fox + Vector3(0.0, 0.4, 0.0)) - Vector3(0.1, 0.38, 0.0)
	var near := fox.distance_to(global_position) < 9.0
	var want := Vector2(clampf(atan2(-to.z, to.x), -1.3, 1.3), clampf(atan2(to.y, Vector2(to.x, to.z).length()), -0.8, 0.6)) if near else Vector2(sin(_time * 0.4) * 0.7, 0.0)
	_head = _head.lerp(want, 1.0 - exp(-delta * 6.0))
	puppet.root = Transform3D(Basis(Vector3.BACK, 0.16 * angry), Vector3(0.0, 0.03 * angry, 0.0))
	puppet.bend(&"chest", 0.02 * sin(_time * 1.9) + 0.25 * angry)
	puppet.bend(&"neck", _head.y * 0.35, _head.x * 0.4)
	puppet.bend(&"head", _head.y * 0.65 - 0.12 * angry, _head.x * 0.6)
	for ear: StringName in [&"ear_r", &"ear_l"]:
		var twitch := 0.3 if fmod(_time, 3.7) < 0.12 and ear == &"ear_r" else 0.0
		puppet.bend(ear, 0.9 * angry + twitch)
	for i in 4:
		puppet.turn("tail_%d" % i, Basis(Vector3.BACK, sin(_time * (1.3 + 7.0 * angry) - i * 0.9) * (0.05 + i * 0.07 + 0.15 * angry)) * Basis(Vector3.RIGHT, 0.10 * sin(_time * 0.9 - i)))
	puppet.solve()
	puppet.show_pose()
