class_name Clods
extends Node3D
## Bits of earth in the air, and the dust. Each is its own node: batching them up has frozen a phone before.

const MANY := 40
const PUFFS := 9

var ground: Ground
var few := false

var _shapes: Array[MeshInstance3D] = []
var _ways := PackedVector3Array()
var _spins := PackedVector3Array()
var _lives := PackedFloat32Array()
var _sizes := PackedFloat32Array()
var _next := 0
var _stuff := {}
var _puffs: Array[MeshInstance3D] = []
var _puff_lives := PackedFloat32Array()
var _puff_sizes := PackedFloat32Array()
var _next_puff := 0


func _ready() -> void:
	for n in MANY:
		var shape := Lamplight.shape("clod%d" % (n % 5))
		shape.visible = false
		shape.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(shape)
		_shapes.append(shape)
	_ways.resize(MANY)
	_spins.resize(MANY)
	_lives.resize(MANY)
	_sizes.resize(MANY)
	for n in PUFFS:
		var puff := MeshInstance3D.new()
		var quad := QuadMesh.new()
		quad.size = Vector2.ONE
		puff.mesh = quad
		var stuff := ShaderMaterial.new()
		stuff.shader = preload("res://look/puff.gdshader")
		puff.material_override = stuff
		puff.visible = false
		puff.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(puff)
		_puffs.append(puff)
	_puff_lives.resize(PUFFS)
	_puff_sizes.resize(PUFFS)


func _paint(colour: Color) -> ShaderMaterial:
	var key := colour.to_rgba32()
	if not _stuff.has(key):
		if _stuff.size() > 24:
			for old: int in _stuff:
				Lamplight.forget(_stuff[old])
			_stuff.clear()
		var made := Lamplight.add(Lamplight.fresh())
		made.set_shader_parameter("tint", colour)
		_stuff[key] = made
	return _stuff[key]


## Earth off the spade: it comes back towards him and out of the hole.
func throw(spot: Vector3, way: Vector3, colour: Color, count: int, hard := 1.0, spread := 0.16) -> void:
	var paint := _paint(colour)
	for n in (count / 2 if few else count):
		var shape := _shapes[_next]
		shape.material_override = paint
		shape.position = spot + Vector3(randf_range(-spread, spread), randf_range(-spread, spread) * 0.8, randf_range(0.0, 0.25))
		shape.rotation = Vector3(randf(), randf(), randf()) * TAU
		_sizes[_next] = randf_range(0.022, 0.072) * hard
		shape.scale = Vector3.ONE * _sizes[_next]
		shape.visible = true
		_ways[_next] = -way * randf_range(0.6, 2.3) + Vector3(randf_range(-1.1, 1.1), randf_range(1.4, 3.6), randf_range(0.1, 1.3))
		_spins[_next] = Vector3(randf_range(-9, 9), randf_range(-9, 9), randf_range(-9, 9))
		_lives[_next] = randf_range(0.7, 1.35)
		_next = (_next + 1) % MANY


func puff(spot: Vector3, colour: Color, size := 0.7) -> void:
	var cloud := _puffs[_next_puff]
	cloud.position = spot + Vector3(0, 0, 0.35)
	cloud.visible = true
	(cloud.material_override as ShaderMaterial).set_shader_parameter("tint", colour.lightened(0.25))
	(cloud.material_override as ShaderMaterial).set_shader_parameter("turn", randf() * TAU)
	_puff_lives[_next_puff] = 1.0
	_puff_sizes[_next_puff] = size
	_next_puff = (_next_puff + 1) % PUFFS


func _process(delta: float) -> void:
	delta = minf(delta, 0.05)
	for n in MANY:
		if _lives[n] <= 0.0:
			continue
		_lives[n] -= delta
		var shape := _shapes[n]
		if _lives[n] <= 0.0:
			shape.visible = false
			continue
		_ways[n].y -= 12.5 * delta
		var next := shape.position + _ways[n] * delta
		# Bounce off the floor of the hole.
		if ground and _ways[n].y < 0.0 and ground.at(Vector2(next.x, next.y)) > 0.0:
			if absf(_ways[n].y) > 1.2:
				_ways[n] = Vector3(_ways[n].x * 0.5, -_ways[n].y * 0.28, _ways[n].z * 0.4)
			else:
				_ways[n] = Vector3.ZERO
				_spins[n] = Vector3.ZERO
			next = shape.position
		shape.position = next
		shape.rotation += _spins[n] * delta
		shape.scale = Vector3.ONE * _sizes[n] * clampf(_lives[n] * 4.0, 0.0, 1.0)
	for n in PUFFS:
		if _puff_lives[n] <= 0.0:
			continue
		_puff_lives[n] -= delta * 1.7
		var cloud := _puffs[n]
		var left := maxf(_puff_lives[n], 0.0)
		cloud.visible = left > 0.0
		cloud.scale = Vector3.ONE * _puff_sizes[n] * (1.5 - left * left)
		cloud.position.y += delta * 0.18
		(cloud.material_override as ShaderMaterial).set_shader_parameter("left", left)
