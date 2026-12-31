class_name Mesher
## Turns a block's numbers into a surface, by the method called surface nets. Runs on a worker thread, so it
## only touches the copies it's given.
##
## Cut open, the ground is also ended by a flat face just in front of him, with a soft edge where the hole meets it.

const CELL := Block.CELL
const PTS := Block.PTS
const LAST := PTS - 1
const FULL := Block.FULL
## How round the edge of the cut is, in metres.
const ROUND := 0.26
## The closed-in-ness of a spot is felt this far out from it.
const FEEL: Array[float] = [0.22, 0.5, 0.95]

const CORNERS: Array[Vector3i] = [
	Vector3i(0, 0, 0), Vector3i(1, 0, 0), Vector3i(0, 1, 0), Vector3i(1, 1, 0),
	Vector3i(0, 0, 1), Vector3i(1, 0, 1), Vector3i(0, 1, 1), Vector3i(1, 1, 1),
]
const EDGES: PackedInt32Array = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7]


## `around` is the 3 by 3 by 3 of neighbours' numbers, each empty if that ground is untouched.
static func build(raw: PackedFloat32Array, origin: Vector3, open: bool, around: Array[PackedFloat32Array]) -> Array:
	var solid := raw
	if open:
		solid = _cut(raw, origin.z)

	var spots := PackedVector3Array()
	var ways := PackedVector3Array()
	var marks := PackedColorArray()
	var which := PackedInt32Array()
	which.resize(LAST * LAST * LAST)
	which.fill(-1)

	var c := PackedFloat32Array()
	c.resize(8)
	var up := PTS
	var back := PTS * PTS
	for k in LAST:
		for j in LAST:
			var n := PTS * (j + PTS * k) - 1
			for i in LAST:
				n += 1
				var a0 := solid[n]
				var a1 := solid[n + 1]
				var a2 := solid[n + up]
				var a3 := solid[n + up + 1]
				var a4 := solid[n + back]
				var a5 := solid[n + back + 1]
				var a6 := solid[n + back + up]
				var a7 := solid[n + back + up + 1]
				if a0 > 0.0:
					if a1 > 0.0 and a2 > 0.0 and a3 > 0.0 and a4 > 0.0 and a5 > 0.0 and a6 > 0.0 and a7 > 0.0:
						continue
				elif a1 <= 0.0 and a2 <= 0.0 and a3 <= 0.0 and a4 <= 0.0 and a5 <= 0.0 and a6 <= 0.0 and a7 <= 0.0:
					continue
				c[0] = a0; c[1] = a1; c[2] = a2; c[3] = a3; c[4] = a4; c[5] = a5; c[6] = a6; c[7] = a7
				var sum := Vector3.ZERO
				var hits := 0
				for e in range(0, 24, 2):
					var from := EDGES[e]
					var to := EDGES[e + 1]
					var one := c[from]
					var two := c[to]
					if (one > 0.0) != (two > 0.0):
						sum += Vector3(CORNERS[from]).lerp(Vector3(CORNERS[to]), one / (one - two))
						hits += 1
				var f := sum / hits
				var way := -Vector3(
					lerpf(lerpf(a1 - a0, a3 - a2, f.y), lerpf(a5 - a4, a7 - a6, f.y), f.z),
					lerpf(lerpf(a2 - a0, a3 - a1, f.x), lerpf(a6 - a4, a7 - a5, f.x), f.z),
					lerpf(lerpf(a4 - a0, a5 - a1, f.x), lerpf(a6 - a2, a7 - a3, f.x), f.y)
				).normalized()
				var spot := origin + (Vector3(i, j, k) + f - Vector3.ONE) * CELL
				var inside := 0.0
				var on_face := 0.0
				if open:
					inside = _within(raw, n, f)
					on_face = smoothstep(-0.07, 0.10, inside - (Ground.FACE - spot.z)) if spot.z > Ground.FACE - 0.4 else 0.0
				var clear := 1.0
				if on_face < 0.99:
					clear = _openness(around, origin, spot, way, open)
				which[i + LAST * (j + LAST * k)] = spots.size()
				spots.append(spot)
				ways.append(way)
				marks.append(Color(clear, clampf(inside / FULL, 0.0, 1.0), on_face))

	var order := PackedInt32Array()
	for k in range(1, LAST):
		for j in range(1, LAST):
			var n := PTS * (j + PTS * k)
			for i in range(1, LAST):
				var here := solid[n + i] > 0.0
				var cell := i + LAST * (j + LAST * k)
				if here != (solid[n + i + 1] > 0.0):
					_quad(order, which, cell, cell - LAST, cell - LAST - LAST * LAST, cell - LAST * LAST, here)
				if here != (solid[n + i + up] > 0.0):
					_quad(order, which, cell, cell - LAST * LAST, cell - LAST * LAST - 1, cell - 1, here)
				if here != (solid[n + i + back] > 0.0):
					_quad(order, which, cell, cell - 1, cell - 1 - LAST, cell - LAST, here)
	if order.is_empty():
		return []
	var made := []
	made.resize(Mesh.ARRAY_MAX)
	made[Mesh.ARRAY_VERTEX] = spots
	made[Mesh.ARRAY_NORMAL] = ways
	made[Mesh.ARRAY_COLOR] = marks
	made[Mesh.ARRAY_INDEX] = order
	return made


static func _quad(order: PackedInt32Array, which: PackedInt32Array, a: int, b: int, c: int, d: int, out: bool) -> void:
	var p := which[a]
	var q := which[b]
	var r := which[c]
	var s := which[d]
	if out:
		order.append_array([p, r, q, p, s, r])
	else:
		order.append_array([p, q, r, p, r, s])


## Ends the ground at the flat face, with a soft corner.
static func _cut(raw: PackedFloat32Array, low: float) -> PackedFloat32Array:
	var made := raw.duplicate()
	for k in PTS:
		var plane := Ground.FACE - (low + (k - 1) * CELL)
		if plane > FULL + ROUND:
			continue
		var n := PTS * PTS * k
		for m in range(n, n + PTS * PTS):
			var was := raw[m]
			var near := maxf(ROUND - absf(was - plane), 0.0) / ROUND
			made[m] = minf(was, plane) - near * near * ROUND * 0.25
	return made


static func _within(raw: PackedFloat32Array, n: int, f: Vector3) -> float:
	var back := PTS * PTS
	var near := lerpf(lerpf(raw[n], raw[n + 1], f.x), lerpf(raw[n + PTS], raw[n + PTS + 1], f.x), f.y)
	n += back
	var far := lerpf(lerpf(raw[n], raw[n + 1], f.x), lerpf(raw[n + PTS], raw[n + PTS + 1], f.x), f.y)
	return lerpf(near, far, f.z)


## 1 out in the open, 0 in a tight corner.
static func _openness(around: Array[PackedFloat32Array], origin: Vector3, spot: Vector3, way: Vector3, open: bool) -> float:
	var sum := 0.0
	for far in FEEL:
		var p := spot + way * far
		if open and p.z > Ground.FACE:
			sum += 1.0
			continue
		var q := (p - origin) / CELL
		var bx := floori(q.x / Block.CELLS)
		var by := floori(q.y / Block.CELLS)
		var bz := floori(q.z / Block.CELLS)
		var home := around[clampi(bx + 1, 0, 2) + 3 * (clampi(by + 1, 0, 2) + 3 * clampi(bz + 1, 0, 2))]
		var inside := FULL
		if not home.is_empty():
			var i := roundi(q.x) - bx * Block.CELLS + 1
			var j := roundi(q.y) - by * Block.CELLS + 1
			var k := roundi(q.z) - bz * Block.CELLS + 1
			inside = home[i + PTS * (j + PTS * k)]
		elif p.y > Ground.LAWN:
			inside = -FULL
		sum += clampf(0.5 - inside / 0.5, 0.0, 1.0)
	return sum / FEEL.size()
