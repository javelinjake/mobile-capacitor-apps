class_name Above
extends Node3D
## What's at the top of the hole when it's seen from the side: the garden, and the edge of the lawn.

const TURF := 0.36
const PATCHES := 40
const UNDER := Color("#34501a")
## How the picture was taken (see art/garden.py).
const EYE := Vector3(0, 4.6, 21.0)
const TALL := 28.0

var ground: Ground
var _turf: Array[MeshInstance3D] = []
var _picture := MeshInstance3D.new()
var _looked := -1
## The same garden stood round him on all sides, for when he looks out of the top through his own eyes.
var _round: Array[MeshInstance3D] = []


func _ready() -> void:
	var stuff := StandardMaterial3D.new()
	stuff.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	stuff.albedo_texture = preload("res://art/garden_cut.webp")
	stuff.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	_picture.mesh = _sheet()
	_picture.material_override = stuff
	_picture.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_picture)
	_picture.add_child(_underneath())
	for n in 4:
		var side := MeshInstance3D.new()
		side.mesh = _picture.mesh
		side.material_override = stuff
		side.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		side.rotation.y = n * PI * 0.5
		side.position = Vector3(0, 0, -5.4 if n % 2 == 0 else -6.4).rotated(Vector3.UP, side.rotation.y)
		add_child(side)
		_round.append(side)
	for n in PATCHES:
		var patch := Lamplight.shape("turf%d" % (n * 7 % 4))
		patch.position = Vector3((n - PATCHES * 0.5 + 0.5) * TURF, Ground.LAWN, Ground.FACE)
		patch.scale = Vector3(1.0 if n % 3 else -1.0, 0.9 + 0.2 * fmod(n * 0.37, 1.0), 1)
		if n % 3 == 0:
			patch.scale.x = 1.0
			patch.rotation.y = 0.12
		add_child(patch)
		_turf.append(patch)


## The bottom of the lawn, so he can't see sky between it and the hole. It only shows from below.
func _underneath() -> MeshInstance3D:
	var stuff := StandardMaterial3D.new()
	stuff.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	stuff.albedo_color = UNDER
	var made := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(24.0, 2.6)
	made.mesh = plane
	made.material_override = stuff
	made.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	made.rotation.x = PI
	made.position = Vector3(0, Ground.LAWN - 0.02, Ground.FACE - 0.015 - 1.3)
	return made


func _sheet() -> ArrayMesh:
	var z := Ground.FACE - 0.015
	var half := (EYE.z - z) * tan(deg_to_rad(TALL) * 0.5)
	var wide := half * 1.5
	var low := Ground.LAWN - 0.02
	var foot := 1.0 - (low - (EYE.y - half)) / (half * 2.0)
	var made := []
	made.resize(Mesh.ARRAY_MAX)
	made[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-wide, low, z), Vector3(wide, low, z), Vector3(wide, EYE.y + half, z), Vector3(-wide, EYE.y + half, z)])
	made[Mesh.ARRAY_TEX_UV] = PackedVector2Array([Vector2(0, foot), Vector2(1, foot), Vector2(1, 0), Vector2(0, 0)])
	made[Mesh.ARRAY_NORMAL] = PackedVector3Array([Vector3.BACK, Vector3.BACK, Vector3.BACK, Vector3.BACK])
	made[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 2, 1, 0, 3, 2])
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, made)
	return mesh


## `deep` is how far down the camera is. The turf goes wherever the ground under it has gone.
func watch(deep: float, eyes: bool) -> void:
	visible = deep < 9.0
	_picture.visible = not eyes
	for side in _round:
		side.visible = eyes
	if eyes:
		for patch in _turf:
			patch.visible = false
		_looked = -1
	if not visible or eyes or _looked == ground.changes:
		return
	_looked = ground.changes
	for patch in _turf:
		var x := patch.position.x
		patch.visible = ground.at(Vector3(x - 0.10, Ground.LAWN - 0.10, -0.3)) > 0.0 and ground.at(Vector3(x + 0.10, Ground.LAWN - 0.10, -0.3)) > 0.0
