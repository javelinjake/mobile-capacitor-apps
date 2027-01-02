class_name WindowView
extends Node3D
## A window in the back of somebody's house, with a room behind it. The light comes on, and somebody comes and looks.

const DEEP := 1.5
## Where they come in from, and how long it takes them.
const WALKS := 2.6
const PAPERS: Array[String] = ["cfcabc", "a9b58a", "c9a0aa", "8fa9c4", "c9c29a", "b594b8"]

static var _box: ArrayMesh

var lit := 0.0
## Somebody's here.
var wanted := false
## Who lives here. Nothing if nobody's going to come to this one.
var who := ""
## Where he is, so they can follow him with their eyes.
var fox := Vector3.ZERO
var telly := false
var always_on := false

var _size: Vector2
var _room: ShaderMaterial
var _glass: ShaderMaterial
var _curtains: Array[MeshInstance3D] = []
var _person: PersonView
var _here := 0.0
var _spill: MeshInstance3D


func _init(where: Dictionary, luck: int) -> void:
	_size = Vector2(where.w, where.h)
	position = Vector3(where.x, where.y, Yard.WALL)
	var wide := _size.x + 1.0
	_room = Models.paint("room", {"paper": Color(PAPERS[luck % PAPERS.size()]), "pattern": float(luck % 2)})
	var room := Models.piece(_cube(), _room, false)
	room.scale = Vector3(wide, _size.y + 0.9, DEEP)
	room.position.z = -0.02
	add_child(room)
	_glass = Models.paint("window")
	var pane := QuadMesh.new()
	pane.size = _size
	var glass := Models.piece(pane, _glass, false)
	glass.position.z = 0.02
	add_child(glass)
	_spill = LampView.glow(Color("ffe3a0"), 1.0, 0.0)
	_spill.scale = Vector3(_size.x * 2.6, _size.y * 2.4, 1.0)
	_spill.position.z = 0.16
	_spill.visible = false
	add_child(_spill)
	for side: float in [-1.0, 1.0]:
		var curtain := Models.piece(_curtain(), Models.paint("drape", {"tone": Color(PAPERS[(luck + 2) % PAPERS.size()])}), false)
		curtain.scale = Vector3(_size.x * 0.24, _size.y + 0.1, 1.0)
		curtain.position = Vector3(side * _size.x * 0.40, 0.0, -0.07)
		add_child(curtain)
		_curtains.append(curtain)


## The inside of a box, open at the front. Nought's the middle of the front.
static func _cube() -> ArrayMesh:
	if _box:
		return _box
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for wall: Array in [[Vector3.BACK, Vector3(0, 0, -1), Vector3.RIGHT * 0.5, Vector3.UP * 0.5], [Vector3.UP, Vector3(0, -0.5, -0.5), Vector3.RIGHT * 0.5, Vector3.FORWARD * 0.5], [Vector3.DOWN, Vector3(0, 0.5, -0.5), Vector3.RIGHT * 0.5, Vector3.BACK * 0.5], [Vector3.RIGHT, Vector3(-0.5, 0, -0.5), Vector3.FORWARD * 0.5, Vector3.UP * 0.5], [Vector3.LEFT, Vector3(0.5, 0, -0.5), Vector3.BACK * 0.5, Vector3.UP * 0.5]]:
		for corner: Array in [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]:
			tool.set_normal(wall[0])
			tool.add_vertex(wall[1] + wall[2] * corner[0] + wall[3] * corner[1])
	_box = tool.commit()
	return _box


static func _curtain() -> QuadMesh:
	var made := QuadMesh.new()
	made.size = Vector2.ONE
	made.subdivide_width = 12
	return made


func _process(delta: float) -> void:
	var on := maxf(lit, 1.0 if always_on or wanted else 0.0)
	var now: float = _room.get_shader_parameter(&"lit") if _room.get_shader_parameter(&"lit") != null else 0.0
	now = move_toward(now, on, delta * (9.0 if on > now else 2.5))
	_room.set_shader_parameter(&"lit", now)
	_room.set_shader_parameter(&"telly", float(telly))
	_glass.set_shader_parameter(&"lit", maxf(now, 0.35 * float(telly)))
	_spill.visible = now > 0.0
	(_spill.material_override as ShaderMaterial).set_shader_parameter(&"much", 0.30 * now)
	for curtain in _curtains:
		(curtain.material_override as ShaderMaterial).set_shader_parameter(&"lit", now)
	_look_out(delta, now)


func _look_out(delta: float, light: float) -> void:
	_here = move_toward(_here, 1.0 if wanted else 0.0, delta * (WALKS if wanted else 1.4))
	if _here <= 0.0:
		if _person:
			_person.visible = false
		return
	if not _person:
		_person = PersonView.new(who if who else "pyjamas")
		_person.scale = Vector3.ONE * 0.94
		add_child(_person)
	_person.visible = true
	_person.glow = 0.55 * light
	_person.pose = &"peer"
	_person.look_at_this = fox
	_person.walking = _here < 1.0
	var from := _size.x * 0.75
	_person.position = Vector3(lerpf(from, 0.0, smoothstep(0.0, 1.0, _here)), -_size.y * 0.5 - 0.78, -0.42)
	_person.facing = -1.0 if _here < 1.0 else 0.0
