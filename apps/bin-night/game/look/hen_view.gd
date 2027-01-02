class_name HenView
extends Node3D
## Pecking about. Louder than the bins, if you're in a hurry.

const TINTS: Array[String] = ["ffffff", "8c6a5e", "8f8a9a"]

var puppet := Puppet.new("hen", "hen")
var fox := Vector3.ZERO
var cross := 0.0

var _time := randf() * 20.0
var _peck := 0.0
var _next := randf_range(0.5, 2.5)
var _home := 0.0
var _off := 0.0
var _to := 0.0
var _yaw := 0.0


func _init(tint := 0) -> void:
	puppet.paint.set_shader_parameter(&"tint", Color(TINTS[tint % TINTS.size()]))
	puppet.scale = Vector3.ONE * 1.12
	add_child(puppet)


func _process(delta: float) -> void:
	_time += delta
	cross = maxf(0.0, cross - delta)
	var flap := clampf(cross - 1.2, 0.0, 1.0)
	_next -= delta
	if _next < 0.0:
		_next = randf_range(1.2, 3.4)
		if randf() < 0.55:
			_peck = 1.0
		else:
			_to = randf_range(-0.28, 0.28)
	_peck = maxf(0.0, _peck - delta * 1.1)
	var walking := absf(_to - _off) > 0.01
	var was := _off
	_off = move_toward(_off, _to, delta * 0.35)
	if walking:
		_yaw = 0.0 if _off > was else PI
	puppet.rotation.y = lerp_angle(puppet.rotation.y, _yaw - 0.25, 1.0 - exp(-delta * 9.0))
	puppet.position = Vector3(_off, flap * (0.22 * absf(sin(_time * 9.0))), 0.0)
	var dip := sin(clampf(_peck * 1.5, 0.0, 1.0) * PI) * (1.0 - flap)
	var jab := dip * (0.82 + 0.18 * sin(_time * 22.0))
	puppet.root = Transform3D(Basis(Vector3.BACK, -0.42 * jab + 0.25 * flap), Vector3(0.06 * jab, 0.05 * jab, 0.0))
	puppet.bend(&"neck", -1.15 * jab + 0.06 * sin(_time * 2.0) + 0.3 * flap)
	puppet.bend(&"head", -0.35 * jab + 0.10 * sin(_time * 3.1), 0.35 * sin(floorf(_time * 1.4) * 2.3) * (1.0 - jab))
	puppet.bend(&"tail", 0.12 * sin(_time * 1.7) + 0.3 * flap)
	for side in 2:
		var way := 1.0 if side == 0 else -1.0
		var end := "r" if side == 0 else "l"
		puppet.turn("wing_" + end, Basis(Vector3.RIGHT, -way * flap * (0.9 + 0.8 * sin(_time * 38.0))))
		puppet.bend("leg_" + end, sin(_time * 12.0 + side * PI) * 0.5 * float(walking))
	puppet.solve()
	puppet.show_pose()
