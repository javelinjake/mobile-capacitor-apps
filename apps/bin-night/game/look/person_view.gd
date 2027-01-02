class_name PersonView
extends Node3D
## Anybody who lives on the street. Standing about, walking, looking out of a window, pointing, or asleep.

var puppet: Puppet
## &"stand", &"peer", &"chair", &"party" or &"point".
var pose := &"stand"
## Right's 1, left's -1, and towards you's nought.
var facing := 0.0
var walking := false
var awake := 1.0
var glow := 0.0
var look_at_this := Vector3.INF

var _yaw := INF
var _step := 0.0
var _time := randf() * 10.0
var _walk := 0.0
var _head := Vector2.ZERO
var _point := 0.0


func _init(who: String) -> void:
	puppet = Puppet.new("people", who)
	puppet.paint.set_shader_parameter(&"fur", 0.12)
	puppet.paint.set_shader_parameter(&"fur_size", 1.6)
	puppet.paint.set_shader_parameter(&"rim_much", 0.35)
	puppet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(puppet)


func _process(delta: float) -> void:
	if not visible:
		return
	_time += delta
	# They're made facing right. Towards you's a quarter turn.
	var to := -PI * 0.5 + facing * PI * 0.5 if facing != 0.0 else -PI * 0.5
	if is_inf(_yaw):
		_yaw = to
	_yaw = lerp_angle(_yaw, to, 1.0 - exp(-delta * 7.0))
	puppet.rotation.y = _yaw
	_walk = move_toward(_walk, float(walking), delta * 5.0)
	_step = fposmod(_step + delta * 0.95, 1.0)
	_point = move_toward(_point, float(pose == &"point"), delta * 5.0)
	puppet.paint.set_shader_parameter(&"glow", glow)
	if pose == &"chair":
		_sit()
	else:
		_stand()
	_look(delta)
	puppet.solve()
	puppet.show_pose()


func _stand() -> void:
	var swing := sin(_step * TAU) * _walk
	var breath := sin(_time * 1.6)
	puppet.root = Transform3D(Basis.IDENTITY, Vector3(0.0, -0.012 + absf(swing) * 0.03, 0.0))
	puppet.bend(&"hips", 0.0, swing * 0.08)
	puppet.bend(&"chest", -0.03 - 0.10 * float(pose == &"peer"), -swing * 0.16, 0.015 * sin(_time * 0.7))
	puppet.bend(&"neck", 0.02 * breath)
	for side in 2:
		var way := 1.0 if side == 0 else -1.0
		var end := "r" if side == 0 else "l"
		var s := swing * way
		puppet.bend("leg_" + end, s * 0.50)
		puppet.bend("shin_" + end, -maxf(0.0, -s) * 0.55 - maxf(0.0, cos(_step * TAU) * way) * 0.35 * _walk)
		puppet.bend("foot_" + end, 0.1 * s)
		var out := Basis(Vector3.RIGHT, -way * (0.05 + 0.012 * breath))
		var arm := Basis(Vector3.BACK, -s * 0.45)
		var fore := Basis(Vector3.BACK, 0.18 + absf(s) * 0.25)
		if pose == &"peer":
			# Hands on the sill.
			arm = Basis(Vector3.BACK, 0.62)
			fore = Basis(Vector3.BACK, 0.72)
		elif pose == &"party" and side == 0:
			arm = Basis(Vector3.BACK, 0.25)
			fore = Basis(Vector3.BACK, 1.55 + 0.10 * sin(_time * 1.1) + 0.5 * maxf(0.0, sin(_time * 0.31) - 0.8))
		if _point > 0.0 and side == 0:
			arm = arm.slerp(Basis(Vector3.BACK, 1.25), _point)
			fore = fore.slerp(Basis(Vector3.BACK, 0.10), _point)
			out = Basis.IDENTITY.slerp(out, 1.0 - _point)
		puppet.turn("arm_" + end, out * arm)
		puppet.turn("fore_" + end, fore)


func _sit() -> void:
	var breath := sin(_time * (1.1 if awake < 0.5 else 2.0))
	puppet.root = Transform3D(Basis(Vector3.BACK, 0.62 - 0.12 * awake), Vector3(0.55, -0.16, 0.0))
	puppet.bend(&"hips", 0.0)
	puppet.bend(&"chest", 0.02 * breath - 0.10 * awake)
	for side in 2:
		var way := 1.0 if side == 0 else -1.0
		var end := "r" if side == 0 else "l"
		puppet.bend("leg_" + end, 0.95, 0.0, way * -0.05)
		puppet.bend("shin_" + end, -1.05 + 0.1 * side)
		puppet.bend("foot_" + end, 0.1)
		puppet.turn("arm_" + end, Basis(Vector3.RIGHT, -way * 0.22) * Basis(Vector3.BACK, -0.25 + 0.5 * awake * float(side)))
		puppet.turn("fore_" + end, Basis(Vector3.BACK, 0.9 if side else 0.35))


func _look(delta: float) -> void:
	var to := Vector2.ZERO
	if pose == &"chair" and awake < 0.5:
		to = Vector2(0.3, 0.42 + 0.02 * sin(_time * 1.1))
	elif look_at_this != Vector3.INF:
		var way := puppet.to_local(look_at_this) - Vector3(0.0, 1.55, 0.0)
		to = Vector2(clampf(atan2(-way.z, way.x), -1.15, 1.15), clampf(atan2(way.y, Vector2(way.x, way.z).length()), -0.75, 0.5))
		if pose == &"chair":
			to.y -= 0.5
	else:
		to = Vector2(sin(_time * 0.5) * 0.35, sin(_time * 0.83) * 0.06)
	_head = _head.lerp(to, 1.0 - exp(-delta * 7.0))
	puppet.bend(&"head", _head.y, _head.x)
