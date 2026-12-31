class_name Hands
extends Node3D
## The spade and the hands on it, as he sees them. It's all made small and held close to the camera, so none of it
## goes through the wall in front of him.

const SMALL := 0.30
const SHOULDERS := [Vector3(0.34, -0.62, 0.16), Vector3(-0.30, -0.66, 0.16)]
const HOLDS := [0.97, 0.46]
## The lamp's right behind it all, so it'd shine out white.
const DULL := 0.74

var _spade: MeshInstance3D
var _fists: Array[MeshInstance3D] = []
var _arms: Array[ShaderMaterial] = []
var _dull: ShaderMaterial
var _held := Transform3D()
var _time := 0.0


func _ready() -> void:
	scale = Vector3.ONE * SMALL
	visible = false
	_dull = Lamplight.add(Lamplight.fresh())
	_dull.set_shader_parameter("bright", DULL)
	for n in 2:
		var stuff := Lamplight.add(Lamplight.fresh(preload("res://look/limb.gdshader")))
		stuff.set_shader_parameter("bright", DULL)
		var arm := Lamplight.shape("man_arm", stuff)
		arm.custom_aabb = AABB(Vector3(-2, -2, -2), Vector3(4, 4, 4))
		_arms.append(stuff)
		var fist := Lamplight.shape("man_hand", _dull)
		_fists.append(fist)
		for each: MeshInstance3D in [arm, fist]:
			each.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			add_child(each)
	_held = _pose(0.6, 0.0)


func _exit_tree() -> void:
	for stuff: ShaderMaterial in _arms + [_dull]:
		Lamplight.forget(stuff)


func set_spade(level: int) -> void:
	if _spade:
		_spade.queue_free()
	_spade = Lamplight.shape("spade%d" % level, _dull)
	_spade.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_spade)


## `turn` runs from one spadeful to the next, as it does in Moves.dig.
static func _pose(turn: float, much: float) -> Transform3D:
	var out := smoothstep(0.14, 0.46, turn) * (1.0 - smoothstep(0.80, 1.0, turn))
	var toss := smoothstep(0.20, 0.44, turn) * (1.0 - smoothstep(0.50, 0.80, turn))
	var prise := smoothstep(0.02, 0.22, turn) * (1.0 - smoothstep(0.40, 0.70, turn))
	var tip := Vector3(0.00, -0.02, -1.20).lerp(Vector3(-0.06, -0.10, -0.92), out) + Vector3(-0.30, 0.16, 0) * toss
	var home := Vector3(0.23, -0.40, -0.40).lerp(Vector3(0.30, -0.44, -0.26), out)
	tip = Vector3(-0.03, -0.12, -1.06).lerp(tip, much)
	home = Vector3(0.26, -0.44, -0.34).lerp(home, much)
	var shaft := (home - tip).normalized()
	var face := (Vector3(0.10, 1.0, 0.35) - shaft * Vector3(0.10, 1.0, 0.35).dot(shaft)).normalized()
	var across := shaft.cross(face)
	return Transform3D(Basis(across, -prise * 0.45 * much) * Basis(across, shaft, face), tip)


func update(delta: float, turn: float, digging: bool) -> void:
	_time += delta
	var to := _pose(turn if digging else 0.6, 1.0 if digging else 0.0)
	to.origin += Vector3(0.008 * sin(_time * 1.3), 0.010 * sin(_time * 2.1), 0)
	_held = _held.interpolate_with(to, 1.0 - exp(-delta * (30.0 if digging else 9.0)))
	_spade.transform = _held
	for n in 2:
		var hold := _held * Vector3(0, HOLDS[n], 0)
		var from: Vector3 = SHOULDERS[n]
		var arm := (hold - from).normalized()
		var x := _held.basis.x if n == 0 else _held.basis.y
		var z := (arm - x * arm.dot(x)).normalized()
		_fists[n].transform = Transform3D(Basis(x, z.cross(x), z).scaled_local(Vector3(1.0 if n == 0 else -1.0, 1, 1)), hold)
		_arms[n].set_shader_parameter("top", from)
		_arms[n].set_shader_parameter("end", hold - arm * 0.03)
		_arms[n].set_shader_parameter("bend", (from + hold) * 0.5 + Vector3(0.14 if n == 0 else -0.14, -0.10, 0.05))
