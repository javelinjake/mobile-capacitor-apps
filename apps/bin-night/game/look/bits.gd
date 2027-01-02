class_name Bits
extends Node3D
## Things that fly off other things: grass, gravel, splashes, feathers and crumbs. There's a fixed number of
## them, each its own piece, and the oldest gets used again. (The engine's own way of drawing lots of small
## things at once has frozen a phone, so it isn't used anywhere.)

const MANY := 56

const SORTS: Dictionary[StringName, Dictionary] = {
	&"grass": {"tint": "7fae74", "size": 0.040, "up": 1.5, "out": 0.9, "life": 0.5},
	&"gravel": {"tint": "b6b1b8", "size": 0.038, "up": 1.9, "out": 1.2, "life": 0.5},
	&"dust": {"tint": "9aa0c0", "size": 0.030, "up": 0.9, "out": 0.9, "life": 0.45},
	&"splash": {"tint": "bcd6f2", "size": 0.050, "up": 3.2, "out": 1.3, "life": 0.7},
	&"rain": {"tint": "bcd6f2", "size": 0.022, "up": 1.1, "out": 0.5, "life": 0.25},
	&"feather": {"tint": "f4ece0", "size": 0.060, "up": 2.0, "out": 1.3, "life": 1.3},
	&"crumb": {"tint": "d9a765", "size": 0.034, "up": 1.9, "out": 1.0, "life": 0.6},
	&"spark": {"tint": "ffe9a8", "size": 0.040, "up": 1.9, "out": 1.3, "life": 0.55},
	&"brick": {"tint": "b0605a", "size": 0.060, "up": 2.4, "out": 1.5, "life": 0.7},
}

var _pieces: Array[MeshInstance3D] = []
var _speeds := PackedVector3Array()
var _lives := PackedFloat32Array()
var _sizes := PackedFloat32Array()
var _falls := PackedFloat32Array()
var _next := 0
var _rng := RandomNumberGenerator.new()
var _paints: Dictionary[StringName, StandardMaterial3D] = {}


func _ready() -> void:
	var shape := PrismMesh.new()
	shape.size = Vector3(1.0, 0.8, 0.25)
	for i in MANY:
		var piece := Models.piece(shape, null, false)
		piece.visible = false
		add_child(piece)
		_pieces.append(piece)
	_speeds.resize(MANY)
	_lives.resize(MANY)
	_sizes.resize(MANY)
	_falls.resize(MANY)
	for sort in SORTS:
		var paint := StandardMaterial3D.new()
		paint.albedo_color = Color(SORTS[sort].tint)
		paint.roughness = 0.5
		paint.emission_enabled = true
		paint.emission = Color(SORTS[sort].tint) * 0.25
		_paints[sort] = paint


func throw(sort: StringName, at: Vector3, many: int) -> void:
	var how: Dictionary = SORTS[sort]
	for i in many:
		var piece := _pieces[_next]
		var way: Vector2 = Vector2.from_angle(_rng.randf() * TAU) * _rng.randf_range(0.2, 1.0) * how.out
		_speeds[_next] = Vector3(way.x, how.up * _rng.randf_range(0.5, 1.1), way.y)
		_lives[_next] = how.life * _rng.randf_range(0.7, 1.2)
		_sizes[_next] = how.size * _rng.randf_range(0.6, 1.3)
		_falls[_next] = 1.6 if sort == &"feather" else 7.0
		piece.material_override = _paints[sort]
		piece.position = at + Vector3(way.x, 0.0, way.y) * 0.06
		piece.rotation = Vector3(_rng.randf(), _rng.randf(), _rng.randf()) * TAU
		piece.visible = true
		_next = (_next + 1) % MANY


func _process(delta: float) -> void:
	for i in MANY:
		if _lives[i] <= 0.0:
			continue
		_lives[i] -= delta
		_speeds[i].y -= _falls[i] * delta
		var piece := _pieces[i]
		piece.position += _speeds[i] * delta
		piece.position.y = maxf(piece.position.y, 0.0)
		piece.rotation += Vector3(6.0, 4.0, 5.0) * delta
		piece.scale = Vector3.ONE * _sizes[i] * clampf(_lives[i] * 6.0, 0.01, 1.0)
		piece.visible = _lives[i] > 0.0
