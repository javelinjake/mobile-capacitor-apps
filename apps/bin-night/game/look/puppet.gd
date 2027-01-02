class_name Puppet
extends MeshInstance3D
## Something with bones. You say how each one's turned, and call `show_pose`. The bones are worked out here and
## handed to the paint as plain numbers, because the engine's own skeletons send them to the graphics chip in
## a way that's stuck on some phones.

var paint: ShaderMaterial
var number: Dictionary[StringName, int] = {}
var at := PackedVector3Array()
var on := PackedInt32Array()
## How each bone's turned from where it was made, in its parent's terms.
var turned: Array[Basis] = []
## Bones somebody's put exactly where they want them.
var placed: Array[bool] = []
## Where every bone's ended up, in this thing's own space.
var ends: Array[Transform3D] = []
## Moves the whole lot, before anything else.
var root := Transform3D.IDENTITY

static var _books: Dictionary[String, Array] = {}


func _init(file: String, shape: String, bones: String = file) -> void:
	mesh = Models.mesh(file, shape)
	paint = Models.paint("furry")
	material_override = paint
	if bones not in _books:
		_books[bones] = JSON.parse_string(FileAccess.get_file_as_string("res://art/%s_bones.json" % bones))
	for bone: Dictionary in _books[bones]:
		number[StringName(bone.name)] = at.size()
		at.append(Vector3(bone.at[0], bone.at[1], bone.at[2]))
		on.append(bone.on)
	turned.resize(at.size())
	placed.resize(at.size())
	ends.resize(at.size())
	for i in at.size():
		turned[i] = Basis.IDENTITY
		ends[i] = Transform3D(Basis.IDENTITY, at[i])
	custom_aabb = AABB(Vector3(-1.6, -0.8, -1.2), Vector3(3.2, 3.4, 2.4))
	show_pose()


func turn(bone: StringName, by: Basis) -> void:
	turned[number[bone]] = by


## Turned up (or down, if it's less than nothing), round, and over.
func bend(bone: StringName, up := 0.0, round := 0.0, over := 0.0) -> void:
	turned[number[bone]] = Basis(Vector3.BACK, up) * Basis(Vector3.UP, round) * Basis(Vector3.RIGHT, over)


## Works out where every bone is. Parents come before children in the list.
func solve() -> void:
	for i in at.size():
		if placed[i]:
			continue
		if on[i] < 0:
			ends[i] = root * Transform3D(turned[i], at[i])
		else:
			var parent := ends[on[i]]
			ends[i] = Transform3D(parent.basis * turned[i], parent * (at[i] - at[on[i]]))


func end(bone: StringName) -> Transform3D:
	return ends[number[bone]]


func place(bone: StringName, where: Transform3D) -> void:
	placed[number[bone]] = true
	ends[number[bone]] = where


## A point that was here when he was made, and where it's got to.
func follow(bone: StringName, point: Vector3) -> Vector3:
	var i := number[bone]
	return ends[i] * (point - at[i])


func show_pose() -> void:
	var rows := PackedVector4Array()
	rows.resize(75)
	for i in at.size():
		var b := ends[i].basis
		var o := ends[i].origin - b * at[i]
		rows[i * 3] = Vector4(b.x.x, b.y.x, b.z.x, o.x)
		rows[i * 3 + 1] = Vector4(b.x.y, b.y.y, b.z.y, o.y)
		rows[i * 3 + 2] = Vector4(b.x.z, b.y.z, b.z.z, o.z)
	paint.set_shader_parameter(&"bone", rows)


## Bends a leg of two bones so the end of it gets to `foot`. `knee` is which way it folds: 1 forwards, -1 back.
func reach(upper: StringName, lower: StringName, last: StringName, foot: Vector3, knee: float, last_turn: float) -> void:
	var u := number[upper]
	var l := number[lower]
	var e := number[last]
	var parent := ends[on[u]]
	var hip := parent * (at[u] - at[on[u]])
	var flat := Vector2(foot.x - hip.x, foot.y - hip.y)
	var a := Vector2(at[l].x - at[u].x, at[l].y - at[u].y)
	var b := Vector2(at[e].x - at[l].x, at[e].y - at[l].y)
	var long := clampf(flat.length(), absf(a.length() - b.length()) + 0.01, (a.length() + b.length()) * 0.998)
	var way := flat.angle()
	var open := acos(clampf((a.length_squared() + long * long - b.length_squared()) / (2.0 * a.length() * long), -1.0, 1.0))
	var thigh := way + open * knee
	var joint := Vector2.from_angle(thigh) * a.length()
	var tip := Vector2.from_angle(way) * long
	# A little of the sideways reach, so the feet land where they're meant to.
	var across := (foot.z - hip.z) * 0.5
	place(upper, Transform3D(Basis(Vector3.BACK, thigh - a.angle()), hip))
	place(lower, Transform3D(Basis(Vector3.BACK, (tip - joint).angle() - b.angle()), hip + Vector3(joint.x, joint.y, across)))
	place(last, Transform3D(Basis(Vector3.BACK, last_turn), hip + Vector3(tip.x, tip.y, across * 2.0)))
