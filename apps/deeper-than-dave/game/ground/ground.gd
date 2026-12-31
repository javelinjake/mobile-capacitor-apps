class_name Ground
extends Node3D
## The earth, and everything dug out of it. Blocks turn up as he reaches them and are packed away behind him,
## so the last metre costs the same as the first.
##
## x runs along the garden, y is up (so depth is -y) and z comes towards you. He digs along z = 0.

## Where the cut face stands, and where the lawn is.
const FACE := -0.1
const LAWN := -0.1
## How far either side he may dig, and how far in and out.
const SIDE := 5.5
const DEEP := 1.7
## Blocks further from him than this are packed away.
const NEAR := 15.0
const WIDE := 3

var blocks := {}
var focus := 0.0
## How deep the middle of the picture is, when that's somewhere else: on a fast ride, the ground at the far end is
## got ready while a plain shaft goes past.
var shown := 0.0
var rushing := false: set = _set_rushing
## Through his eyes, the ground isn't cut.
var eyes := false: set = _set_eyes
## Milliseconds the last frame spent on the ground, for the tests.
var work_time := 0.0

var stuff: ShaderMaterial
## For the timing test.
var mesh_times := PackedFloat32Array()

var _flats: Array[MeshInstance3D] = []
var changes := 0
var _flat: ArrayMesh
var _shaft: Array[MeshInstance3D] = []
var _waiting := {}
var _done: Array = []
var _lock := Mutex.new()
var _tasks: Array[int] = []
var _pool: Array[MeshInstance3D] = []


func _ready() -> void:
	_flat = _flat_mesh()
	shown = focus


func _exit_tree() -> void:
	for task in _tasks:
		WorkerThreadPool.wait_for_task_completion(task)


static func key_of(spot: Vector3) -> Vector3i:
	return Vector3i((spot / Block.SIZE).floor())


## How far inside the ground a spot is. Below nought is air.
func at(spot: Vector3) -> float:
	var block: Block = blocks.get(key_of(spot))
	if not block:
		return minf(Block.FULL, LAWN - spot.y)
	if not block.awake():
		block.wake()
	return block.at(spot)


## Which way is out of the ground here.
func out_of(spot: Vector3) -> Vector3:
	const E := 0.12
	return -Vector3(
		at(spot + Vector3(E, 0, 0)) - at(spot - Vector3(E, 0, 0)),
		at(spot + Vector3(0, E, 0)) - at(spot - Vector3(0, E, 0)),
		at(spot + Vector3(0, 0, E)) - at(spot - Vector3(0, 0, E))
	).normalized()


## Take a spadeful. Returns how much went, in points of the grid.
func bite(middle: Vector3, radius: float, keep := PackedVector4Array(), back := 1.0) -> int:
	middle.x = clampf(middle.x, -SIDE, SIDE)
	middle.z = clampf(middle.z, -DEEP, DEEP)
	var out := 0
	changes += 1
	var reach := radius + Block.FULL
	for block in _touching(middle, Vector3(reach, reach, reach / back)):
		out += block.bite(middle, radius, keep, back)
		block.cut_stale = true
		block.whole_stale = true
	return out


## Open up a room that was there all along.
func hollow(middle: Vector3, half: Vector3, corner := 0.4) -> void:
	changes += 1
	for block in _touching(middle, half + Vector3.ONE * Block.FULL):
		block.hollow(middle, half, corner)
		block.cut_stale = true
		block.whole_stale = true


func _touching(middle: Vector3, reach: Vector3) -> Array[Block]:
	var found: Array[Block] = []
	var low := key_of(middle - reach - Vector3.ONE * Block.CELL)
	var high := key_of(middle + reach + Vector3.ONE * Block.CELL)
	for bz in range(low.z, high.z + 1):
		for by in range(low.y, mini(high.y, -1) + 1):
			for bx in range(low.x, high.x + 1):
				var key := Vector3i(bx, by, bz)
				var block: Block = blocks.get(key)
				if not block:
					block = Block.new(key)
					block.fill_untouched()
					blocks[key] = block
				block.wake()
				found.append(block)
	return found


func _process(_delta: float) -> void:
	var start := Time.get_ticks_usec()
	_collect()
	_tidy()
	_start_jobs()
	_place_flats()
	work_time = (Time.get_ticks_usec() - start) / 1000.0


## Wait for every surface to be finished. For tests, pictures and the first moment of a scene.
func settle() -> void:
	for turn in 4:
		_tidy()
		_start_jobs()
		for task in _tasks:
			WorkerThreadPool.wait_for_task_completion(task)
		_tasks.clear()
		_collect()
	_place_flats()


func _is_near(block: Block) -> bool:
	return absf((block.key.y + 0.5) * Block.SIZE + focus) < NEAR


func _tidy() -> void:
	for key: Vector3i in blocks:
		var block: Block = blocks[key]
		if block.busy:
			continue
		if _is_near(block):
			block.wake()
		elif block.awake():
			block.sleep()
			_drop(block, true)
			_drop(block, false)


func _drop(block: Block, cut: bool) -> void:
	var shape := block.cut if cut else block.whole
	if shape:
		shape.mesh = null
		shape.visible = false
		_pool.append(shape)
	if cut:
		block.cut = null
		block.cut_stale = true
	else:
		block.whole = null
		block.whole_stale = true


func _set_eyes(now: bool) -> void:
	eyes = now
	_show_right_ones()


func _set_rushing(now: bool) -> void:
	if rushing == now:
		return
	rushing = now
	_show_right_ones()


func _show_right_ones() -> void:
	for key: Vector3i in blocks:
		var block: Block = blocks[key]
		if block.cut:
			block.cut.visible = not eyes and not rushing
		if block.whole:
			block.whole.visible = eyes and not rushing


## A new set of surfaces only starts when the last has been put up, so neighbours never disagree.
func _start_jobs() -> void:
	if not _waiting.is_empty():
		return
	for key: Vector3i in blocks:
		var block: Block = blocks[key]
		if not block.awake() or not _is_near(block):
			continue
		if not eyes and (key.z != -1 or not block.cut_stale):
			continue
		if eyes and not block.whole_stale:
			continue
		block.busy = true
		if eyes:
			block.whole_stale = false
		else:
			block.cut_stale = false
		var around: Array[PackedFloat32Array] = []
		for bz in range(-1, 2):
			for by in range(-1, 2):
				for bx in range(-1, 2):
					var next: Block = blocks.get(key + Vector3i(bx, by, bz))
					around.append(next.depths.duplicate() if next and next.awake() else PackedFloat32Array())
		_waiting[key] = true
		_tasks.append(WorkerThreadPool.add_task(_job.bind(key, around[13], block.origin(), not eyes, around)))


func _job(key: Vector3i, raw: PackedFloat32Array, origin: Vector3, open: bool, around: Array[PackedFloat32Array]) -> void:
	var began := Time.get_ticks_usec()
	var made := Mesher.build(raw, origin, open, around)
	_lock.lock()
	_done.append([key, open, made, (Time.get_ticks_usec() - began) / 1000.0])
	_lock.unlock()


func _collect() -> void:
	_lock.lock()
	var ready := _done.size() >= _waiting.size() and not _waiting.is_empty()
	var done := _done if ready else []
	if ready:
		_done = []
	_lock.unlock()
	if not ready:
		return
	for task in _tasks:
		WorkerThreadPool.wait_for_task_completion(task)
	_tasks.clear()
	_waiting.clear()
	for made: Array in done:
		var block: Block = blocks[made[0]]
		var open: bool = made[1]
		mesh_times.append(made[3])
		block.busy = false
		var shape := block.cut if open else block.whole
		if not shape:
			shape = _shape()
			if open:
				block.cut = shape
			else:
				block.whole = shape
		var mesh: ArrayMesh = null
		if not (made[2] as Array).is_empty():
			mesh = ArrayMesh.new()
			mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, made[2])
		shape.mesh = mesh
		shape.visible = open != eyes and not rushing


func _shape() -> MeshInstance3D:
	if not _pool.is_empty():
		return _pool.pop_back()
	var shape := MeshInstance3D.new()
	shape.material_override = stuff
	add_child(shape)
	return shape


## Ground nobody has touched is a flat face, the same for every block.
func _place_flats() -> void:
	var used := 0
	for shape in _shaft:
		shape.visible = rushing
	if not eyes:
		var top := ceili((-shown + 9.0) / Block.SIZE)
		for by in range(top - 8, mini(top, -1) + 1):
			for bx in range(-WIDE - 1, WIDE + 1):
				var key := Vector3i(bx, by, -1)
				var block: Block = blocks.get(key)
				if rushing and (bx == -1 or bx == 0):
					_shaft_at(top - by, bx + 1).position = Vector3(0, by * Block.SIZE, 0)
					continue
				if not rushing and block and block.cut:
					continue
				if used == _flats.size():
					var made := MeshInstance3D.new()
					made.mesh = _flat
					made.material_override = stuff
					add_child(made)
					_flats.append(made)
				# A drawn block starts and ends in the middle of a cell, so these have to as well.
				_flats[used].position = Vector3(bx * Block.SIZE - Block.CELL * 0.5, by * Block.SIZE - Block.CELL * 0.5, 0)
				_flats[used].visible = true
				used += 1
	for n in range(used, _flats.size()):
		_flats[n].visible = false


## A plain bit of shaft to go past at speed. Every one's the same; the ground's colours come from where it's put.
func _shaft_at(row: int, side: int) -> MeshInstance3D:
	while _shaft.size() <= row * 2 + side:
		var which := _shaft.size() % 2
		var key := Vector3i(which - 1, -40, -1)
		var around: Array[PackedFloat32Array] = []
		for bz in range(-1, 2):
			for by in range(-1, 2):
				for bx in range(-1, 2):
					var block := Block.new(key + Vector3i(bx, by, bz))
					block.fill_untouched()
					for n in 14:
						var wide := 0.80 + 0.10 * sin(n * TAU / 7.0)
						block.bite(Vector3(0.12 * cos(n * TAU / 7.0), (n - 3) * Block.SIZE / 7.0 + key.y * Block.SIZE, Feel.LINE), wide, PackedVector4Array(), Feel.BACK)
					around.append(block.depths)
		var made := Mesher.build(around[13], Vector3((which - 1) * Block.SIZE, 0, -Block.SIZE), true, around)
		var shape := MeshInstance3D.new()
		shape.mesh = ArrayMesh.new()
		(shape.mesh as ArrayMesh).add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, made)
		shape.material_override = stuff
		add_child(shape)
		_shaft.append(shape)
	return _shaft[row * 2 + side]


func _flat_mesh() -> ArrayMesh:
	var made := []
	made.resize(Mesh.ARRAY_MAX)
	var s := Block.SIZE
	made[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(0, 0, FACE), Vector3(s, 0, FACE), Vector3(s, s, FACE), Vector3(0, s, FACE)])
	made[Mesh.ARRAY_NORMAL] = PackedVector3Array([Vector3.BACK, Vector3.BACK, Vector3.BACK, Vector3.BACK])
	made[Mesh.ARRAY_COLOR] = PackedColorArray([Color(1, 1, 1), Color(1, 1, 1), Color(1, 1, 1), Color(1, 1, 1)])
	made[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 2, 1, 0, 3, 2])
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, made)
	return mesh


## Everything dug, small enough to save.
func to_save() -> Dictionary:
	var kept := {}
	for key: Vector3i in blocks:
		kept[key] = (blocks[key] as Block).to_bytes()
	return kept


func from_save(kept: Dictionary) -> void:
	for key: Vector3i in kept:
		var block := Block.new(key)
		block.packed = kept[key]
		blocks[key] = block


func awake_count() -> int:
	var count := 0
	for key: Vector3i in blocks:
		if (blocks[key] as Block).awake():
			count += 1
	return count
