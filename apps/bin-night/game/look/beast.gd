class_name Beast
extends Node3D
## Anything on four legs: the fox, and the dogs. Trotting, creeping, jumping, hanging off things, lying down and
## looking over a shoulder. Nothing's played back from a recording: each foot's told where to be, and the rest
## follows.

const LEGS: Array[StringName] = [&"arm_r", &"thigh_l", &"arm_l", &"thigh_r"]
const PARTS: Dictionary[StringName, Array] = {
	&"arm_r": [&"fore_r", &"paw_r"], &"arm_l": [&"fore_l", &"paw_l"], &"thigh_r": [&"shin_r", &"foot_r"], &"thigh_l": [&"shin_l", &"foot_l"],
}
## When each foot comes down, going at a trot and going quietly.
const TROT := [0.0, 0.0, 0.5, 0.5]
const CREEP := [0.0, 0.75, 0.5, 0.25]
const TAIL := 5

## What the game tells him, every frame.
var going := Vector2.ZERO
var facing := 1
var sneaking := false
var flying := false
var climbing := -1.0
var busy := false
var hidden := false
## Somebody's noticed.
var scared := 0.0
## Something worth looking at, in the garden's own space.
var look_at_this := Vector3.INF
var bone_in_mouth := false

## Flat out asleep's 1.
var lying := 0.0
## Mouth open and letting you know about it.
var barking := 0.0
## How fast flat out is, and where the middle of the body comes, standing up.
var quickest := 4.1
var middle := Vector3(-0.04, 0.38, 0.0)
## How far the body comes down to lie on the ground.
var belly := 0.27
## How much the tail goes from side to side.
var waggy := 1.0

var puppet: Puppet

var _feet := 0.0
var _creep := 0.0
var _speed := 0.0
var _air := 0.0
var _rise := 0.0
var _squash := 0.0
var _squash_speed := 0.0
var _yaw := 0.0
var _hang := 0.0
var _idle := 0.0
var _time := 0.0
var _ears := 0.0
var _flick := 0.0
var _turn_head := 0.0
var _nod := 0.0
var _tail := PackedFloat32Array()
var _tail_speed := PackedFloat32Array()
var _wag := 0.0
var _was := Vector2.ZERO
var _carried: MeshInstance3D


func _init(shape: String) -> void:
	puppet = Puppet.new(shape, shape)


func _ready() -> void:
	add_child(puppet)
	_tail.resize(TAIL)
	_tail_speed.resize(TAIL)
	_yaw = 0.0 if facing > 0 else PI


## He's come down this hard.
func land(how: float) -> void:
	_squash_speed -= clampf(how * 0.42, 0.4, 4.2)


## Something from `bits`, in his mouth.
func carry(shape: String) -> void:
	if _carried:
		_carried.queue_free()
	_carried = Paints.piece("bits", shape)
	_carried.scale = Vector3.ONE * (1.0 if shape == "bone" else 0.95)
	puppet.add_child(_carried)
	bone_in_mouth = true


func _process(delta: float) -> void:
	delta = minf(delta, 0.05)
	_time += delta
	_settle(delta)
	_body()
	_legs(delta)
	_tail_follows(delta)
	puppet.solve()
	_put_feet()
	puppet.show_pose()
	_hold()
	puppet.paint.set_shader_parameter(&"hidden", move_toward(puppet.paint.get_shader_parameter(&"hidden") if puppet.paint.get_shader_parameter(&"hidden") != null else 0.0, 1.0 if hidden else 0.0, delta * 4.0))


func _settle(delta: float) -> void:
	_speed = lerpf(_speed, absf(going.x), 1.0 - exp(-delta * 16.0))
	_creep = move_toward(_creep, 1.0 if sneaking else 0.0, delta * 6.0)
	_air = move_toward(_air, 1.0 if flying and climbing < 0.0 else 0.0, delta * 9.0)
	_rise = lerpf(_rise, going.y, 1.0 - exp(-delta * 14.0))
	_hang = move_toward(_hang, 1.0 if climbing >= 0.0 else 0.0, delta * (16.0 if climbing >= 0.0 else 7.0))
	_squash_speed += (-_squash * 190.0 - _squash_speed * 17.0) * delta
	_squash += _squash_speed * delta
	var to := 0.0 if facing > 0 else PI
	# He turns round by way of looking at you.
	_yaw = move_toward(_yaw, to, delta * 13.0)
	rotation.y = -_yaw + lerpf(-0.16, 0.16, _yaw / PI)
	_idle = 0.0 if _speed > 0.3 or flying or climbing >= 0.0 else _idle + delta
	_flick -= delta
	if _flick < -0.16:
		_flick = randf_range(1.2, 4.5)
	_ears = lerpf(_ears, 1.0 if scared > 0.0 else 0.0, 1.0 - exp(-delta * 10.0))


func _body() -> void:
	var still := clampf(1.0 - _speed * 1.5, 0.0, 1.0) * (1.0 - _air)
	var trot := clampf(_speed / quickest, 0.0, 1.0) * (1.0 - _creep) * (1.0 - _air)
	var breath := sin(_time * 2.6)
	var bounce := absf(sin(_feet * TAU)) * 0.055 * trot
	var low := 0.105 * _creep + 0.05 * _ears * still - _squash * 0.22 + belly * lying
	var tilt := 0.0
	# Up off the ground he points the way he's going.
	tilt += clampf(_rise * 0.075, -0.52, 0.55) * _air
	tilt += 0.95 * _hang * (1.0 - clampf((climbing - 0.5) * 2.5, 0.0, 1.0) if climbing >= 0.0 else 0.0)
	puppet.root = Transform3D(Basis(Vector3.BACK, tilt), middle + Vector3(0.0, bounce - low + breath * (0.003 + 0.006 * lying) * still, 0.0)) * Transform3D(Basis.IDENTITY, -middle)
	var gallop := sin(_feet * TAU * 2.0 + 0.6) * 0.10 * trot
	puppet.bend(&"hips", -gallop * 0.5 - 0.05 * _creep + _squash * 0.5)
	puppet.bend(&"back", gallop - 0.16 * _air * signf(_rise) + 0.05 * _creep, sin(_feet * TAU) * 0.07 * _creep)
	puppet.bend(&"chest", gallop * 0.5 - _squash * 0.8 - 0.02 * _creep, sin(_feet * TAU) * 0.08 * _creep)
	# His head stays level whatever the rest of him's doing.
	var turn := 0.0
	var nod := 0.0
	if look_at_this != Vector3.INF:
		var to := to_local(look_at_this) - Vector3(0.37, 0.55, 0.0)
		turn = clampf(atan2(-to.z, to.x), -1.25, 1.25)
		nod = clampf(atan2(to.y, Vector2(to.x, to.z).length()), -0.5, 0.9)
	elif _idle > 2.2:
		# Anybody about?
		var glance := sin(_idle * 0.55) + sin(_idle * 0.37 + 1.0)
		turn = clampf(glance * 1.3, -0.9, 0.9)
		nod = sin(_idle * 0.43) * 0.12
	turn *= 1.0 - lying
	nod = nod * (1.0 - lying) + barking * 0.35
	_turn_head = lerpf(_turn_head, turn, 0.14)
	_nod = lerpf(_nod, nod, 0.14)
	var level := -tilt * 0.75 - gallop
	puppet.bend(&"neck", level * 0.5 - 0.50 * _creep + 0.05 * sin(_feet * TAU * 2.0) * trot - 0.12 * trot + _squash * 0.6 - 0.95 * lying, _turn_head * 0.35)
	puppet.bend(&"head", level * 0.5 + 0.42 * _creep + _nod + 0.06 * trot + 0.62 * lying, _turn_head * 0.65, _turn_head * 0.1)
	puppet.bend(&"jaw", -0.10 if bone_in_mouth else -0.04 * trot - 0.55 * barking)
	var back := 0.35 * trot + 0.55 * _creep * 0.5 + 0.9 * _ears + clampf(-_rise * 0.05, -0.2, 0.5) * _air
	var flick := 0.35 if _flick < 0.0 else 0.0
	puppet.turn(&"ear_r", Basis(Vector3.BACK, back + flick) * Basis(Vector3.RIGHT, 0.25 * back))
	puppet.turn(&"ear_l", Basis(Vector3.BACK, back) * Basis(Vector3.RIGHT, -0.25 * back))


func _legs(delta: float) -> void:
	var stride := lerpf(lerpf(0.55, 1.12, clampf(_speed / quickest, 0.0, 1.0)), 0.44, _creep)
	if not flying and climbing < 0.0:
		_feet = fposmod(_feet + _speed / stride * delta, 1.0)


func _tail_follows(delta: float) -> void:
	# It lags behind whatever he's doing, each bit chasing the one in front.
	var push := (going - _was) * 0.02
	_was = going
	var wants := -0.10 + 0.16 * clampf(_speed / quickest, 0.0, 1.0) - 0.30 * _creep - clampf(_rise * 0.05, -0.38, 0.38) * _air + 0.10 * _ears
	_wag += delta * (1.6 + _speed * 0.8) * (1.0 + maxf(0.0, waggy - 1.0) * 2.0)
	for i in TAIL:
		var ahead := wants if i == 0 else _tail[i - 1] * 0.92
		_tail_speed[i] += ((ahead - _tail[i]) * (150.0 - i * 16.0) - _tail_speed[i] * (11.0 - i)) * delta
		_tail_speed[i] += push.y * (1.0 + i * 0.4) * 0.9
		_tail[i] = clampf(_tail[i] + _tail_speed[i] * delta, -0.8, 0.8)
		var sway := sin(_wag - i * 0.7) * (0.05 + i * 0.030) * waggy * (1.0 - 0.9 * lying) * (1.0 - 0.6 * clampf(_speed / quickest, 0.0, 1.0))
		# Up at the end, like they are.
		puppet.bend("tail_%d" % i, -_tail[i] * 0.55 - (0.05 if i < 3 else 0.12), sway)


func _put_feet() -> void:
	var when: Array = CREEP if _creep > 0.5 else TROT
	var stance := lerpf(0.34, 0.68, _creep)
	var long := lerpf(clampf(_speed / quickest, 0.0, 1.0) * 0.36, 0.44 * stance * clampf(_speed / 0.8, 0.0, 1.0), _creep)
	var lift := lerpf(0.13, 0.065, _creep) * clampf(_speed, 0.0, 1.0)
	for i in LEGS.size():
		var leg := LEGS[i]
		var front := i % 2 == 0
		var lower: StringName = PARTS[leg][0]
		var last: StringName = PARTS[leg][1]
		var at := puppet.at[puppet.number[last]]
		var t := fposmod(_feet + when[i], 1.0)
		var along := 0.0
		var up := 0.0
		var toe := 0.0
		if t < stance:
			along = lerpf(long * 0.5, -long * 0.5, t / stance)
			toe = -maxf(0.0, t / stance - 0.6) * 1.3 * clampf(_speed, 0.0, 1.0)
		else:
			var k := (t - stance) / (1.0 - stance)
			along = lerpf(-long * 0.5, long * 0.5, smoothstep(0.0, 1.0, k))
			up = sin(k * PI) * lift
			toe = lerpf(-0.9, 0.25, k) * clampf(_speed, 0.0, 1.0)
		var foot := at + Vector3(along, up, 0.0)
		# Creeping, his feet go one in front of the other.
		foot.z *= 1.0 - 0.45 * _creep
		if _air > 0.0:
			foot = foot.lerp(_in_the_air(front, i < 2, at), _air)
			toe = lerpf(toe, -0.7 if front and _rise > 0.0 else (-1.1 if _rise > 0.0 else 0.2), _air)
		if _hang > 0.0:
			foot = foot.lerp(_hanging(front, i < 2, at), _hang)
			toe = lerpf(toe, 0.3 if front else -0.5, _hang)
		if lying > 0.0:
			foot = foot.lerp(Vector3(at.x + (0.17 if front else 0.20), at.y * 0.9, at.z * (1.0 if front else 1.5)), lying)
			toe = lerpf(toe, 0.0, lying)
		if busy and front:
			foot += Vector3(0.10 + 0.03 * sin(_time * 24.0 + i * 2.0), 0.02 + 0.03 * sin(_time * 24.0 + i * 2.0), 0.0)
		# The ankle's up off the ground, and goes forward as his toes do.
		var high := at.y if front else at.y
		var ankle := foot + Vector3(high * sin(toe) * -0.6, (cos(toe) - 1.0) * high * 0.5, 0.0)
		puppet.reach(leg, lower, last, ankle, 1.0 if not front else -1.0, toe * 0.8)


func _in_the_air(front: bool, near: bool, at: Vector3) -> Vector3:
	var side := 0.05 if near else -0.05
	var away: Vector3
	if _rise > 0.0:
		# Front paws up and out, back legs trailing.
		away = Vector3(0.15 + side, 0.16, 0.0) if front else Vector3(-0.16 + side, 0.06, 0.0)
	else:
		away = Vector3(0.12 + side, 0.02, 0.0) if front else Vector3(0.07 + side, 0.10, 0.0)
	return puppet.root * (at + away)


func _hanging(front: bool, near: bool, at: Vector3) -> Vector3:
	var side := 0.03 if near else -0.03
	var k := clampf(climbing, 0.0, 1.0)
	if front:
		# On the edge, and then pushing down on it.
		return puppet.root * Vector3(at.x + 0.14 + side - k * 0.1, lerpf(0.42, 0.08, k), at.z)
	# Scrabbling.
	return puppet.root * Vector3(at.x + 0.10 + side + 0.07 * sin(_time * 34.0 + (0.0 if near else PI)), 0.14 + 0.06 * cos(_time * 34.0 + (0.0 if near else PI)), at.z)


func _hold() -> void:
	if not _carried:
		return
	var head := puppet.end(&"head")
	# Across his mouth, hanging from one end.
	_carried.transform = Transform3D((head.basis * Basis(Vector3.UP, 1.35)).scaled_local(_carried.scale), puppet.follow(&"head", Vector3(0.548, 0.480, 0.0)))
