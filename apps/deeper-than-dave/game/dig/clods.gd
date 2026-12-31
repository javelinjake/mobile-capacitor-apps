class_name Clods
extends Node3D
## Loose earth: in the air, and lying where it lands until there's more than enough of it. Also the dust. Each bit is
## its own node: batching them up has frozen a phone before.

const MANY := 76
const PUFFS := 9
const HEAVY := 12.5

enum { AWAY, FLYING, LYING }

var ground: Ground
var few := false

var _shapes: Array[MeshInstance3D] = []
var _doing := PackedInt32Array()
var _ways := PackedVector3Array()
var _spins := PackedVector3Array()
var _sizes := PackedFloat32Array()
## Seconds left for one that's coming out towards you, which never lands. Under nought for the rest.
var _lives := PackedFloat32Array()
var _next := 0
var _turn := 0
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
	_doing.resize(MANY)
	_ways.resize(MANY)
	_spins.resize(MANY)
	_sizes.resize(MANY)
	_lives.resize(MANY)
	for n in PUFFS:
		var puff_ := MeshInstance3D.new()
		var quad := QuadMesh.new()
		quad.size = Vector2.ONE
		puff_.mesh = quad
		var stuff := ShaderMaterial.new()
		stuff.shader = preload("res://look/puff.gdshader")
		puff_.material_override = stuff
		puff_.visible = false
		puff_.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(puff_)
		_puffs.append(puff_)
	_puff_lives.resize(PUFFS)
	_puff_sizes.resize(PUFFS)


func clear() -> void:
	for n in MANY:
		_doing[n] = AWAY
		_shapes[n].visible = false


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


## Earth off the spade: it comes back towards him. Most of it stays in the hole, and some comes out towards you.
func throw(spot: Vector3, way: Vector3, colour: Color, count: int, hard := 1.0, spread := 0.16) -> void:
	var paint := _paint(colour)
	for n in (count / 2 if few else count):
		var out := randf() < 0.3
		var shape := _shapes[_next]
		shape.material_override = paint
		shape.position = spot + Vector3(randf_range(-spread, spread), randf_range(-spread, spread) * 0.8, 0.0)
		shape.position.z = randf_range(0.05, 0.25) if out else randf_range(-0.55, -0.12)
		shape.rotation = Vector3(randf(), randf(), randf()) * TAU
		_sizes[_next] = randf_range(0.024, 0.078) * hard
		shape.scale = Vector3.ONE * _sizes[_next]
		shape.visible = true
		_ways[_next] = -way * randf_range(0.6, 2.3) + Vector3(randf_range(-1.1, 1.1), randf_range(1.4, 3.6), 0)
		_ways[_next].z = randf_range(0.4, 1.4) if out else 0.0
		_spins[_next] = Vector3(randf_range(-9, 9), randf_range(-9, 9), randf_range(-9, 9))
		_lives[_next] = randf_range(0.6, 1.1) if out else -1.0
		_doing[_next] = FLYING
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
	_turn += 1
	for n in MANY:
		if _doing[n] == FLYING:
			_fly(n, delta)
		elif _doing[n] == LYING and (n + _turn) % 8 == 0 and not _held_up(n):
			# What it was lying on has been dug away.
			_doing[n] = FLYING
			_ways[n] = Vector3(randf_range(-0.2, 0.2), 0, 0)
			_spins[n] = Vector3(randf_range(-4, 4), 0, randf_range(-4, 4))
	for n in PUFFS:
		if _puff_lives[n] <= 0.0:
			continue
		_puff_lives[n] -= delta * 1.5
		var cloud := _puffs[n]
		var left := maxf(_puff_lives[n], 0.0)
		cloud.visible = left > 0.0
		cloud.scale = Vector3.ONE * _puff_sizes[n] * (1.6 - left * left)
		cloud.position.y += delta * 0.18
		(cloud.material_override as ShaderMaterial).set_shader_parameter("left", left)


func _earth(at: Vector3) -> bool:
	return ground != null and ground.at(Vector2(at.x, at.y)) > 0.0


func _fly(n: int, delta: float) -> void:
	var shape := _shapes[n]
	_ways[n].y -= HEAVY * delta
	var next := shape.position + _ways[n] * delta
	if _lives[n] > 0.0:
		_lives[n] -= delta
		if _lives[n] <= 0.0:
			_doing[n] = AWAY
			shape.visible = false
			return
		shape.scale = Vector3.ONE * _sizes[n] * clampf(_lives[n] * 4.0, 0.0, 1.0)
	elif _earth(next + Vector3(0, -_sizes[n] * 0.5, 0)):
		if _earth(shape.position) or (_ways[n].y < 0.0 and _ways[n].y > -1.2):
			_lie(n)
			return
		if _earth(Vector3(next.x, shape.position.y, 0)):
			_ways[n].x *= -0.3
		if _ways[n].y < 0.0:
			_ways[n] = Vector3(_ways[n].x * 0.5, -_ways[n].y * 0.26, 0)
		else:
			_ways[n].y = 0.0
		next = shape.position
	shape.position = next
	shape.rotation += _spins[n] * delta


## It stops here, on top of whatever's already lying about, so it heaps up.
func _lie(n: int) -> void:
	var at := _shapes[n].position
	var under := 0
	for other in MANY:
		if _doing[other] == LYING:
			var off := _shapes[other].position - at
			if absf(off.x) < 0.10 and absf(off.z) < 0.16 and absf(off.y) < 0.25:
				under += 1
	_doing[n] = LYING
	_shapes[n].position.y = at.y + minf(under * 0.018, 0.12)
	_lives[n] = -1.0 - minf(under * 0.018, 0.12)


func _held_up(n: int) -> bool:
	return _earth(_shapes[n].position + Vector3(0, -_sizes[n] * 0.5 - 0.07 + (_lives[n] + 1.0), 0))
