class_name OldGround
## Reads the ground as the first playtest build saved it, in 3.2 m cubes with a point every 20 cm, so nobody loses
## the hole they've dug. He dug along one line through the cubes; that line is all the ground there is now.

const CELL := 0.2
const PTS := 18
const COUNT := PTS * PTS * PTS
const SIZE := 3.2
const FULL := 0.6
const LINE := -0.34


static func read(kept: Dictionary) -> Dictionary:
	var strips := {}
	for key: Vector3i in kept:
		if key.z == -1:
			_cube(key, kept[key], strips)
	var packed := {}
	for row: int in strips:
		packed[row] = (strips[row] as PackedByteArray).compress(FileAccess.COMPRESSION_ZSTD)
	return packed


static func _cube(key: Vector3i, squashed: PackedByteArray, strips: Dictionary) -> void:
	var raw := squashed.decompress(COUNT, FileAccess.COMPRESSION_ZSTD)
	if raw.size() != COUNT:
		return
	# The slice he dug in, as it was between two layers of points.
	var z := (LINE + SIZE) / CELL + 1.0
	var k := floori(z)
	z -= k
	var slice := PackedFloat32Array()
	slice.resize(PTS * PTS)
	for n in PTS * PTS:
		slice[n] = (lerpf(raw[n + PTS * PTS * k], raw[n + PTS * PTS * (k + 1)], z) - 128) / 120.0 * FULL
	var side := roundi(SIZE / Strip.CELL)
	for b in side:
		# From the top of the cube down.
		var y := SIZE - (b + 0.5) * Strip.CELL
		var line := -(key.y + 1) * side + b
		if line < 0:
			continue
		var row := line / Strip.ROWS
		if not strips.has(row):
			strips[row] = Strip.untouched(row)
		var squares: PackedByteArray = strips[row]
		var v := y / CELL + 1.0
		var j := floori(v)
		v -= j
		for a in side:
			var i := roundi((key.x * SIZE - Strip.LEFT) / Strip.CELL) + a
			if i < 0 or i >= Strip.ACROSS:
				continue
			var u := (a + 0.5) * Strip.CELL / CELL + 1.0
			var h := floori(u)
			u -= h
			var n := h + PTS * j
			var inside := lerpf(lerpf(slice[n], slice[n + 1], u), lerpf(slice[n + PTS], slice[n + PTS + 1], u), v)
			var at := (line - row * Strip.ROWS) * Strip.ACROSS + i
			squares[at] = mini(squares[at], Strip.byte(inside))
		strips[row] = squares
