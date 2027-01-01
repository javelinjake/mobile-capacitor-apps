class_name Ground
extends Node3D
## The earth, and everything dug out of it. It's kept as strips, one under another. The ones round the camera go to
## the graphics chip as one small picture, which earth.gdshader turns into cut earth and holes. The rest are packed
## away, so the last metre costs the same as the first.
##
## x runs along the garden and y is up, so depth is -y.

## Where the cut face stands, and where the lawn is.
const FACE := -0.1
const LAWN := -0.1
## How far either side he may dig.
const SIDE := 5.5
## Strips in the picture, and how many spare either side stay unpacked.
const SHOWN := 10
const SPARE := 2

## How deep the middle of the picture is.
var focus := 0.0
var stuff: ShaderMaterial
## Goes up whenever anything's dug.
var changes := 0
## Milliseconds the last frame spent on the ground, for the tests.
var work_time := 0.0

var _strips := {}
var _awake: Array[Strip] = []
var _picture: ImageTexture
var _drawn_at := -99999
var _drawn := -1
var _shape := MeshInstance3D.new()
var _blank: PackedByteArray


func _ready() -> void:
	_blank = Strip.untouched(9)
	_shape.mesh = _sheet()
	_shape.material_override = stuff
	_shape.extra_cull_margin = 40.0
	_shape.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_shape)


func untouched() -> bool:
	return _strips.is_empty()


## How far inside the ground a spot is. Below nought is air.
func at(spot: Vector2) -> float:
	var x := (spot.x - Strip.LEFT) / Strip.CELL - 0.5
	var y := -spot.y / Strip.CELL - 0.5
	var i := floori(x)
	var j := floori(y)
	if i < 0 or i >= Strip.ACROSS - 1:
		return minf(Strip.FULL, LAWN - spot.y)
	x -= i
	y -= j
	var row := floori(j / float(Strip.ROWS))
	var strip: Strip = _strips.get(row)
	var line := j - row * Strip.ROWS
	if strip and line < Strip.ROWS - 1:
		if not strip.awake():
			_wake(strip)
		var n := line * Strip.ACROSS + i
		var squares := strip.squares
		var high := lerpf(squares[n], squares[n + 1], x)
		var low := lerpf(squares[n + Strip.ACROSS], squares[n + Strip.ACROSS + 1], x)
		return (lerpf(high, low, y) - Strip.NOUGHT) / Strip.STEPS
	if not strip and not _strips.has(row + 1):
		return clampf(LAWN - spot.y, -Strip.FULL, Strip.FULL)
	return (lerpf(lerpf(_square(i, j), _square(i + 1, j), x), lerpf(_square(i, j + 1), _square(i + 1, j + 1), x), y) - Strip.NOUGHT) / Strip.STEPS


func _square(i: int, j: int) -> int:
	var row := floori(j / float(Strip.ROWS))
	var strip: Strip = _strips.get(row)
	if not strip:
		return Strip.byte(LAWN + (j + 0.5) * Strip.CELL)
	if not strip.awake():
		_wake(strip)
	return strip.squares[(j - row * Strip.ROWS) * Strip.ACROSS + i]


## Which way is out of the ground here.
func out_of(spot: Vector2) -> Vector2:
	const E := 0.06
	return -Vector2(at(spot + Vector2(E, 0)) - at(spot - Vector2(E, 0)), at(spot + Vector2(0, E)) - at(spot - Vector2(0, E))).normalized()


## Take a round piece out. Returns how many 5 cm squares of earth went.
func bite(middle: Vector2, radius: float) -> int:
	middle.x = clampf(middle.x, -SIDE, SIDE)
	changes += 1
	var out := 0
	for strip in _touching(middle.y, radius + Strip.FULL):
		out += strip.bite(middle, radius)
	return out


## Open up a room that was there all along.
func hollow(middle: Vector2, half: Vector2) -> void:
	changes += 1
	for strip in _touching(middle.y, half.y + Strip.FULL):
		strip.hollow(middle, half)


func _touching(y: float, reach: float) -> Array[Strip]:
	var found: Array[Strip] = []
	for row in range(maxi(0, floori(-(y + reach) / Strip.TALL)), floori(-(y - reach) / Strip.TALL) + 1):
		var strip: Strip = _strips.get(row)
		if not strip:
			strip = Strip.new(row)
			strip.squares = Strip.untouched(row)
			_strips[row] = strip
			_awake.append(strip)
		elif not strip.awake():
			_wake(strip)
		found.append(strip)
	return found


func _wake(strip: Strip) -> void:
	strip.wake()
	_awake.append(strip)


func _process(_delta: float) -> void:
	show_now()


## Bring the picture up to date with where the camera is and what's been dug.
func show_now() -> void:
	var start := Time.get_ticks_usec()
	# A bit of give, so hanging about between two strips doesn't redraw it every frame.
	if absf(focus / Strip.TALL - (_drawn_at + SHOWN * 0.5)) > 0.9:
		_drawn_at = roundi(focus / Strip.TALL) - SHOWN / 2
		_drawn = -1
	if _drawn != changes:
		_draw()
	_shape.position.y = -focus
	work_time = (Time.get_ticks_usec() - start) / 1000.0


func _draw() -> void:
	_drawn = changes
	for n in range(_awake.size() - 1, -1, -1):
		var strip := _awake[n]
		if strip.row < _drawn_at - SPARE or strip.row >= _drawn_at + SHOWN + SPARE:
			strip.sleep()
			_awake.remove_at(n)
	if not stuff:
		return
	var bytes := PackedByteArray()
	for row in range(_drawn_at, _drawn_at + SHOWN):
		var strip: Strip = _strips.get(row)
		if strip:
			if not strip.awake():
				_wake(strip)
			bytes.append_array(strip.squares)
		elif row * Strip.TALL > LAWN + Strip.FULL + 1.0:
			bytes.append_array(_blank)
		else:
			bytes.append_array(Strip.untouched(row))
	var image := Image.create_from_data(Strip.ACROSS, SHOWN * Strip.ROWS, false, Image.FORMAT_R8, bytes)
	image.generate_mipmaps()
	if _picture:
		_picture.update(image)
	else:
		_picture = ImageTexture.create_from_image(image)
		stuff.set_shader_parameter("dug", _picture)
	stuff.set_shader_parameter("dug_top", -_drawn_at * Strip.TALL)


## One flat sheet, wider and taller than the screen. Everything on it's worked out dot by dot.
static func _sheet() -> ArrayMesh:
	var made := []
	made.resize(Mesh.ARRAY_MAX)
	made[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-22, 9, FACE), Vector3(22, 9, FACE), Vector3(22, -9, FACE), Vector3(-22, -9, FACE)])
	made[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, made)
	return mesh


## Everything dug, small enough to save.
func to_save() -> Dictionary:
	var kept := {}
	for row: int in _strips:
		kept[row] = (_strips[row] as Strip).to_bytes()
	return kept


func from_save(kept: Dictionary) -> void:
	_strips.clear()
	_awake.clear()
	changes += 1
	if kept.is_empty():
		return
	if kept.keys()[0] is Vector3i:
		kept = OldGround.read(kept)
	for row: int in kept:
		var strip := Strip.new(row)
		strip.packed = kept[row]
		_strips[row] = strip


func awake_count() -> int:
	return _awake.size()
