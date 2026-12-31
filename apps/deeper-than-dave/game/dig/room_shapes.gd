class_name RoomShapes
extends Node3D
## Puts the rooms he's found into the hole, notices when he breaks into a new one, and lets a little light out of the
## ones he hasn't found yet.

signal opened(place: Rooms.Place)

const LOOK := 11.0
## The middle of the room, front to back, and how deep it goes.
const FRONT := -0.95
const DEEP := 0.98

var ground: Ground
var game: Game
var dave: Body
var _shapes := {}
var _glows := {}
var _time := 0.0
var _daves := Pose.new()


func watch(deep: float) -> void:
	var near := {}
	for place in Rooms.between(deep - LOOK, deep + LOOK):
		near[place.key] = true
		if game.rooms.has(place.key):
			if not _shapes.has(place.key):
				_shapes[place.key] = _build(place)
			_put_out(place.key)
		elif not _glows.has(place.key):
			_glows[place.key] = _glow(place)
	for key: String in _shapes.keys():
		if not near.has(key):
			(_shapes[key] as Node3D).queue_free()
			_shapes.erase(key)
	for key: String in _glows.keys():
		if not near.has(key):
			_put_out(key)


func _put_out(key: String) -> void:
	if _glows.has(key):
		(_glows[key] as Node3D).queue_free()
		_glows.erase(key)


## A spadeful's gone in here. If there's a room on the other side, that's him through.
func knock(spot: Vector2, wide: float) -> void:
	for place in Rooms.between(-spot.y - 3.0, -spot.y + 3.0):
		if game.rooms.has(place.key) or not place.holds(spot, wide * 0.6 - 0.05):
			continue
		game.rooms[place.key] = 1
		ground.hollow(Vector3(place.middle.x, place.middle.y, FRONT), Vector3(place.half.x, place.half.y, DEEP), 0.30)
		opened.emit(place)


func _build(place: Rooms.Place) -> Node3D:
	var made := Node3D.new()
	made.position = Vector3(place.middle.x, place.middle.y, 0)
	made.set_meta("place", place)
	made.set_meta("since", _time)
	add_child(made)
	made.add_child(Lamplight.shape("room_" + place.id, _lit(place.id)))
	match place.id:
		"railway":
			var train := Lamplight.shape("room_train", _lit("train"))
			train.name = "train"
			train.position.x = -12.0
			made.add_child(train)
		"cave":
			var cloud := Lamplight.shape("room_cloud", _lit("cave"))
			cloud.name = "cloud"
			cloud.position = Vector3(0.15, 1.15, -0.95)
			made.add_child(cloud)
			for n in 14:
				var drop := MeshInstance3D.new()
				drop.mesh = preload("res://art/models/clod0.res")
				drop.material_override = _water()
				drop.scale = Vector3(0.010, 0.055, 0.010)
				drop.set_meta("n", n)
				made.add_child(drop)
		"dave":
			dave = Body.make("dave")
			dave.position = Vector3(0.38, -place.half.y + 0.06, -0.75)
			dave.name = "dave"
			made.add_child(dave)
			dave.set_spade(1)
	return made


static var _water_stuff: StandardMaterial3D
static func _water() -> StandardMaterial3D:
	if not _water_stuff:
		_water_stuff = StandardMaterial3D.new()
		_water_stuff.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		_water_stuff.albedo_color = Color("#a8dcf5")
	return _water_stuff


static var _lit_stuff := {}
## Rooms have lights of their own, so they're brighter than the hole.
static func _lit(id: String) -> ShaderMaterial:
	if not _lit_stuff.has(id):
		var made := Lamplight.add(Lamplight.fresh())
		made.set_shader_parameter("bright", 1.0)
		_lit_stuff[id] = made
	return _lit_stuff[id]


## Something's on the other side of this bit.
func _glow(place: Rooms.Place) -> MeshInstance3D:
	var made := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = place.half * 2.0 + Vector2(0.5, 0.5)
	quad.size.x = minf(quad.size.x, 11.5)
	made.mesh = quad
	var stuff := ShaderMaterial.new()
	stuff.shader = preload("res://look/chink.gdshader")
	stuff.set_shader_parameter("wide", quad.size)
	stuff.set_shader_parameter("colour", Color("#bfa8ff") if place.id == "cave" else Color("#a8e4ff") if place.id == "lake" else Color("#ffdf8a"))
	made.material_override = stuff
	made.position = Vector3(place.middle.x, place.middle.y, Ground.FACE + 0.012)
	made.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(made)
	return made


## The train pulls in, the cloud rains and Dave has his tea.
func move(delta: float) -> void:
	_time += delta
	for key: String in _shapes:
		var room: Node3D = _shapes[key]
		var place: Rooms.Place = room.get_meta("place")
		var gone: float = _time - float(room.get_meta("since"))
		match place.id:
			"railway":
				var come := 1.0 - pow(1.0 - clampf(gone / 2.6, 0.0, 1.0), 3.0)
				(room.get_node("train") as Node3D).position.x = lerpf(-12.0, -0.95, come) + 0.004 * sin(_time * 23.0)
			"cave":
				var cloud: Node3D = room.get_node("cloud")
				cloud.position.x = 0.15 + 0.12 * sin(_time * 0.5)
				for drop in room.get_children():
					if drop.has_meta("n"):
						var n: int = drop.get_meta("n")
						var fall := fmod(_time * 1.5 + n * 0.37, 1.0)
						(drop as Node3D).position = Vector3(cloud.position.x + (fmod(n * 0.618, 1.0) - 0.5) * 1.25, lerpf(0.95, -1.95, fall * fall * 0.6 + fall * 0.4), -0.95 + 0.3 * sin(n * 2.0))
			"dave":
				var who: Body = room.get_node("dave")
				if gone < 2.4:
					Moves.hail(_daves, gone, 1.0)
				else:
					Moves.stand(_daves, _time, 1.0)
				who.turned.rotation.y = -0.45
				who.pose.ease(_daves, 1.0 - exp(-delta * 12.0))
				who.set_pose(delta)
