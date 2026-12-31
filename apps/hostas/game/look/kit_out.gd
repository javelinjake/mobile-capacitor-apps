class_name KitOut
extends Node3D
## One thing you've put out, and how it's getting on: how many are in the beer, what's left of the lettuce.

## How big each one is next to its shape in art/kit.glb.
const SIZES: Dictionary[StringName, float] = {&"beer": 1.0, &"shells": 1.0, &"lettuce": 1.0, &"catfood": 1.05, &"worms": 1.0, &"grapefruit": 1.35, &"wool": 1.0, &"pond": 1.12}

var placed: Placed

var _what: StringName
var _body: MeshInstance3D
var _paint: ShaderMaterial
var _swimmers: Array[MeshInstance3D] = []
var _size := 1.0
var _bounce := 0.0
var _damp: MeshInstance3D


func _init(what: StringName, plant_size := 1.0, cars := false) -> void:
	_what = what
	_paint = Models.paint("solid", {"rough": 0.6, "gloss": 0.4})
	match what:
		&"copper":
			_paint = Models.paint("solid", {"rough": 0.30, "gloss": 0.9})
			_body = Models.piece(Models.mesh("kit", "ring"), _paint)
			_size = Things.ring(plant_size)
			_body.scale = Vector3(_size, 1.25, _size)
		&"ducks":
			# They're only put down here. `Crowd` walks them about.
			_body = Models.piece(Models.mesh("helpers", "duck"), Models.paint("walker"))
			_body.position = Vector3(-0.2, 0.0, 0.0)
			var other := Models.piece(Models.mesh("helpers", "brown_duck"), Models.paint("walker"))
			other.position = Vector3(0.4, 0.0, 0.15)
			other.rotation.y = 0.7
			_body.add_child(other)
			_body.scale = Vector3.ONE * Crowd.DUCK
		_:
			_body = Models.piece(Models.mesh("kit", what), _paint)
			_size = SIZES[what]
			_body.scale = Vector3.ONE * _size
	add_child(_body)
	if what == &"pond":
		_body.add_child(Models.piece(Models.mesh("kit", "water"), Models.paint("water"), false))
	if what == &"worms":
		_water_in()
	if what == &"beer" and not cars:
		_paint.set_shader_parameter("rough", 0.25)


## The patch you've watered them into.
func _water_in() -> void:
	var sheet := PlaneMesh.new()
	sheet.size = Vector2.ONE * SlugBrain.WORMS_REACH * 2.0
	_damp = Models.piece(sheet, Models.paint("damp"), false)
	_damp.position.y = 0.012
	add_child(_damp)


## A see-through one, for under your finger. `ok` if it fits there.
func be_a_ghost(ok: bool) -> void:
	_paint.set_shader_parameter("tint", Color.WHITE if ok else Color("ff9a8a"))
	_paint.set_shader_parameter("glow", 0.35 if ok else 0.1)


func drop() -> void:
	_bounce = 1.0


func follow(delta: float, clock: float, cars: bool) -> void:
	_bounce = move_toward(_bounce, 0.0, delta * 3.2)
	var squash := 1.0 + 0.22 * sin(_bounce * 9.0) * _bounce
	if _what != &"ducks":
		scale = Vector3(1.0 / sqrt(squash), squash, 1.0 / sqrt(squash))
	if not placed:
		return
	match _what:
		&"lettuce":
			var left := clampf(1.0 - placed.used, 0.0, 1.0)
			_body.scale = Vector3.ONE * _size * lerpf(0.30, 1.0, sqrt(left))
		&"copper":
			var worn := clampf(placed.used / Things.COPPER_TURNS, 0.0, 1.0)
			_paint.set_shader_parameter("tint", Color.WHITE.lerp(Color("8f9a80"), worn))
			_paint.set_shader_parameter("rough", lerpf(0.30, 0.75, worn))
		&"beer":
			_fill(cars)
			for i in _swimmers.size():
				_swimmers[i].rotation.y += delta * (0.12 + 0.05 * (i % 3)) * (1.0 if i % 2 else -1.0)
				_swimmers[i].position.y = 0.045 + 0.008 * sin(clock * 1.7 + i * 2.0)


## Everybody who's climbed in, floating about.
func _fill(cars: bool) -> void:
	while _swimmers.size() < mini(int(placed.used), Things.BEER_HOLDS):
		var i := _swimmers.size()
		var paint := Models.paint("walker", {"rough": 0.3}) if cars else Crawler.skin(&"grey" if i % 3 else &"black")
		var one := Models.piece(Models.mesh("toys" if cars else "slugs", "grey" if i % 3 else "black"), paint, false)
		if not cars:
			one.material_override.set_shader_parameter("stalks", 0.6)
			one.material_override.set_shader_parameter("bend", 1.6 if i % 2 else -1.4)
		one.scale = Vector3.ONE * 0.36
		one.position = Vector3(cos(i * 2.4), 0.0, sin(i * 2.4)) * (0.0 if i == 6 else 0.17) + Vector3(0, 0.045, 0)
		one.rotation.y = i * 1.9
		_swimmers.append(one)
		add_child(one)
