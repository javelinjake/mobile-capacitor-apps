class_name Body
extends Node3D
## The man, or Dave: the parts, and how they're hung together for a pose.

const ARM := 0.60
const LEG := 0.40
const SHOULDER := Vector3(0.205, 0.395, 0.0)
const HIP := Vector3(0.095, -0.05, 0.0)
const ANKLE := Vector3(0, 0.27, 0)

var who := "man"
## Turned to face where he's going. Everything hangs off this.
var turned := Node3D.new()
var pose := Pose.new()
var spade: MeshInstance3D
var headlamp: MeshInstance3D

var _body: Node3D
var _head: Node3D
var _hat: Node3D
var _bobble: Node3D
var _eyes: Node3D
var _brows: Node3D
var _mouths: Array[Node3D] = []
var _hands: Array[Node3D] = []
var _boots: Array[Node3D] = []
var _arms: Array[ShaderMaterial] = []
var _legs: Array[ShaderMaterial] = []
var _bob := Vector3.ZERO
var _bob_way := Vector3.ZERO
var _blink := 2.0


static func make(is_who: String) -> Body:
	var made := Body.new()
	made.who = is_who
	return made


func _ready() -> void:
	add_child(turned)
	_body = _add("body", turned)
	_head = _add("head", turned)
	_eyes = _add("eyes", _head, "")
	_brows = _add("brows", _head)
	for kind: String in ["mouth_smile", "mouth_open", "mouth_effort"]:
		_mouths.append(_add(kind, _head, ""))
	_hat = _add("hat", _head)
	_bobble = _add("bobble", _hat)
	_eyes.position = Vector3(0, 0.196, 0.186)
	_brows.position = Vector3(0, 0.243, 0.190)
	for mouth in _mouths:
		mouth.position = Vector3(0, 0.082, 0.190)
	_hat.position = Vector3(0, 0.236, -0.006)
	_hat.rotation.x = -0.10
	for n in 2:
		_arms.append(_limb("arm"))
		_legs.append(_limb("leg"))
		_hands.append(_add("hand", turned))
		_boots.append(_add("welly", turned))
	_hands[1].scale.x = -1.0
	set_tool("spade1" if who == "dave" else "tool0")
	if who == "man":
		set_lamp(0)
	set_pose()


func _exit_tree() -> void:
	for material: ShaderMaterial in _arms + _legs:
		Lamplight.forget(material)


func _add(what: String, to: Node3D, prefix := who + "_") -> MeshInstance3D:
	var made := Lamplight.shape(prefix + what)
	to.add_child(made)
	return made


func _limb(what: String) -> ShaderMaterial:
	var stuff := Lamplight.add(Lamplight.fresh(preload("res://look/limb.gdshader")))
	var made := Lamplight.shape("%s_%s" % [who, what], stuff)
	made.custom_aabb = AABB(Vector3(-1.5, -1, -1.5), Vector3(3, 3.5, 3))
	turned.add_child(made)
	return stuff


## The tool he's holding: the name of its model.
func set_tool(what: String) -> void:
	if spade:
		spade.queue_free()
	spade = _add(what, turned, "")


func set_lamp(level: int) -> void:
	if headlamp:
		headlamp.queue_free()
	headlamp = _add("headlamp%d" % level, _hat, "")


## Where the lamp is, in the world.
func lamp_spot() -> Vector3:
	return _hat.global_transform * Vector3(0, 0.05, 0.45)


func hand_spot(n: int) -> Vector3:
	return _hands[n].global_position


## Hang everything where the pose says.
func set_pose(delta := 0.0) -> void:
	var wide := 1.0 + pose.squash * 0.6
	var hang := Basis.from_euler(pose.lean)
	_body.transform = Transform3D(hang.scaled_local(Vector3(wide, 1.0 - pose.squash, wide)), pose.hip)
	_head.transform = Transform3D(Basis.from_euler(pose.lean * 0.4 + pose.head), pose.hip + hang * Vector3(0, 0.515 * (1.0 - pose.squash), 0.012))
	spade.transform = pose.spade
	for n in 2:
		var side := 1.0 - n * 2.0
		var mirror := Vector3(side, 1, 1)
		var shoulder := pose.hip + hang * (SHOULDER * mirror)
		var hold := pose.spade * Vector3(pose.spans[n], pose.holds[n], 0)
		var hand := pose.hands[n].lerp(hold, pose.grip[n])
		var reach := hand - shoulder
		if reach.length() > ARM:
			hand = shoulder + reach.normalized() * ARM
		_bend(_arms[n], shoulder, hand, ARM, hang * Vector3(side * 0.75, -0.55, -0.65))
		_hands[n].transform = Transform3D(_hand_basis(n, side, hand - shoulder), hand)
		var boot := Basis(Vector3.RIGHT, pose.toes[n])
		var ankle := pose.feet[n] + boot * ANKLE
		var hip := pose.hip + Basis.from_euler(pose.lean * Vector3(0.3, 0.6, 1.0)) * (HIP * mirror)
		_bend(_legs[n], hip, ankle, LEG, Vector3(side * 0.25, 0.0, 1.0))
		# The boot leans with the shin.
		var shin := (hip - ankle)
		var tip := clampf(atan2(shin.z, maxf(shin.y, 0.05)) * 0.35, -0.3, 0.3)
		_boots[n].transform = Transform3D(Basis(Vector3.UP, side * 0.14) * boot * Basis(Vector3.RIGHT, tip * 0.5), pose.feet[n])
	_face(delta)
	_swing_bobble(delta)


func _hand_basis(n: int, side: float, arm: Vector3) -> Basis:
	var free := Basis.looking_at(-arm.normalized() + Vector3(0, 0, 0.001), Vector3(0.05, 0.2, 1.0).normalized()) * Basis(Vector3.RIGHT, PI / 2)
	var shaft := pose.spade.basis.y
	# Round the shaft, or round the bar across the end of it.
	var bar := pose.holds[n] > 0.9 or absf(pose.spans[n]) > 0.05
	var x := pose.spade.basis.x if bar else shaft
	var z := arm - x * arm.dot(x)
	var on := Basis(x.normalized(), z.normalized().cross(x.normalized()), z.normalized())
	var made := Basis(free.get_rotation_quaternion().slerp(on.get_rotation_quaternion(), pose.grip[n]))
	return made.scaled_local(Vector3(side, 1, 1))


## Two bones between here and there, drawn as one smooth curve.
func _bend(stuff: ShaderMaterial, from: Vector3, to: Vector3, long: float, way: Vector3) -> void:
	var line := to - from
	var far := clampf(line.length(), 0.02, long)
	var half := long * 0.5
	var out := sqrt(maxf(half * half - far * far * 0.25, 0.0))
	var along := line.normalized()
	var push := (way - along * way.dot(along)).normalized()
	var middle := (from + to) * 0.5
	stuff.set_shader_parameter("top", from)
	stuff.set_shader_parameter("end", to)
	stuff.set_shader_parameter("bend", middle + push * out * 1.7)


func _face(delta: float) -> void:
	_blink -= delta
	if _blink < -0.13:
		_blink = randf_range(1.4, 4.6)
	var lid := 1.0
	if _blink < 0.0:
		lid = 0.12
	elif pose.eyes < 0.0:
		lid = 1.0 + pose.eyes * 0.85
	_eyes.scale = Vector3(1.0 + maxf(pose.eyes, 0.0) * 0.12, lid * (1.0 + maxf(pose.eyes, 0.0) * 0.22), 1.0)
	_brows.position.y = 0.243 + pose.eyes * 0.014
	for n in _mouths.size():
		_mouths[n].visible = n == pose.mouth


## The bobble has a life of its own.
func _swing_bobble(delta: float) -> void:
	var rest := Vector3(0, 0.325, 0)
	if delta <= 0.0 or not is_inside_tree():
		_bobble.position = rest
		return
	var home := _hat.global_transform * rest
	if _bob.distance_to(home) > 0.6:
		_bob = home
		_bob_way = Vector3.ZERO
	var left := minf(delta, 0.05)
	while left > 0.0:
		var step := minf(left, 0.008)
		_bob_way += ((home - _bob) * 420.0 - _bob_way * 13.0) * step
		_bob += _bob_way * step
		left -= step
	var off := (_hat.global_transform.affine_inverse() * _bob - rest).limit_length(0.075)
	_bobble.position = rest + off
