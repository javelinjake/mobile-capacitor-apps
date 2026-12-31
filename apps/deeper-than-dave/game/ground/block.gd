class_name Block
extends RefCounted
## One 3.2 m cube of earth. `depths` says how far inside the ground each point is, in metres:
## above nought is earth, below is air. It only exists once somebody has dug near it.

const CELL := 0.2
const CELLS := 16
const SIZE := CELL * CELLS
## One extra point on the low side and one on the high, so neighbours agree about the join.
const PTS := CELLS + 2
const COUNT := PTS * PTS * PTS
## Nothing is recorded as deeper inside than this, so a spadeful only touches what's near it.
const FULL := 0.6

var key: Vector3i
var depths: PackedFloat32Array
var packed: PackedByteArray

## The mesh cut open for the view from outside, and the whole one for the view through his eyes.
var cut: MeshInstance3D
var whole: MeshInstance3D
var cut_stale := true
var whole_stale := true
var busy := false


func _init(at: Vector3i) -> void:
	key = at


func origin() -> Vector3:
	return Vector3(key) * SIZE


func awake() -> bool:
	return not depths.is_empty()


## Untouched ground: solid all the way through, with the lawn on top.
func fill_untouched() -> void:
	depths = PackedFloat32Array()
	depths.resize(COUNT)
	depths.fill(FULL)
	var top := origin().y + SIZE + CELL
	if top < -FULL:
		return
	for j in PTS:
		var y := origin().y + (j - 1) * CELL
		var inside := minf(FULL, Ground.LAWN - y)
		if inside >= FULL:
			continue
		for k in PTS:
			for i in PTS:
				depths[i + PTS * (j + PTS * k)] = maxf(-FULL, inside)


## Squash it to about a kilobyte. This is also what gets saved.
func sleep() -> void:
	if not awake():
		return
	packed = to_bytes()
	depths = PackedFloat32Array()


func wake() -> void:
	if awake():
		return
	from_bytes(packed)
	packed = PackedByteArray()


func to_bytes() -> PackedByteArray:
	if not awake():
		return packed
	var raw := PackedByteArray()
	raw.resize(COUNT)
	for n in COUNT:
		raw[n] = clampi(roundi(depths[n] / FULL * 120.0) + 128, 0, 255)
	return raw.compress(FileAccess.COMPRESSION_ZSTD)


func from_bytes(squashed: PackedByteArray) -> void:
	var raw := squashed.decompress(COUNT, FileAccess.COMPRESSION_ZSTD)
	depths = PackedFloat32Array()
	depths.resize(COUNT)
	for n in COUNT:
		depths[n] = (raw[n] - 128) / 120.0 * FULL


## Take a ball out of it, leaving `keep` (an x, y, z and radius each) alone. `back` under 1 makes it longer front to
## back. Returns how many points turned to air.
func bite(middle: Vector3, radius: float, keep: PackedVector4Array, back := 1.0) -> int:
	var at := (middle - origin()) / CELL + Vector3.ONE
	var reach := (radius + FULL) / CELL
	var low := Vector3i(maxi(0, ceili(at.x - reach)), maxi(0, ceili(at.y - reach)), maxi(0, ceili(at.z - reach / back)))
	var high := Vector3i(mini(PTS - 1, floori(at.x + reach)), mini(PTS - 1, floori(at.y + reach)), mini(PTS - 1, floori(at.z + reach / back)))
	var out := 0
	var base := origin()
	var limit := (radius + FULL) * (radius + FULL)
	for k in range(low.z, high.z + 1):
		var dz := (k - at.z) * CELL * back
		for j in range(low.y, high.y + 1):
			var dy := (j - at.y) * CELL
			var flat := dz * dz + dy * dy
			if flat > limit:
				continue
			var row := PTS * (j + PTS * k)
			for i in range(low.x, high.x + 1):
				var dx := (i - at.x) * CELL
				var far := flat + dx * dx
				if far > limit:
					continue
				var now := sqrt(far) - radius
				var was := depths[row + i]
				if now >= was:
					continue
				for ball in keep:
					var spot := base + Vector3(i - 1, j - 1, k - 1) * CELL
					now = maxf(now, ball.w - spot.distance_to(Vector3(ball.x, ball.y, ball.z)))
				if now < was:
					depths[row + i] = maxf(now, -FULL)
					if was > 0.0 and now <= 0.0:
						out += 1
	return out


## Take out a box with round corners: the shape of a room.
func hollow(middle: Vector3, half: Vector3, corner: float) -> void:
	var base := origin()
	for k in PTS:
		for j in PTS:
			for i in PTS:
				var spot := base + Vector3(i - 1, j - 1, k - 1) * CELL
				var off := (spot - middle).abs() - half + Vector3.ONE * corner
				var now := off.max(Vector3.ZERO).length() + minf(maxf(off.x, maxf(off.y, off.z)), 0.0) - corner
				var n := i + PTS * (j + PTS * k)
				if now < depths[n]:
					depths[n] = maxf(now, -FULL)


## How far inside the ground a spot in this block is.
func at(spot: Vector3) -> float:
	var p := (spot - origin()) / CELL + Vector3.ONE
	var i := clampi(floori(p.x), 0, PTS - 2)
	var j := clampi(floori(p.y), 0, PTS - 2)
	var k := clampi(floori(p.z), 0, PTS - 2)
	var f := p - Vector3(i, j, k)
	var n := i + PTS * (j + PTS * k)
	var near := lerpf(lerpf(depths[n], depths[n + 1], f.x), lerpf(depths[n + PTS], depths[n + PTS + 1], f.x), f.y)
	n += PTS * PTS
	var far := lerpf(lerpf(depths[n], depths[n + 1], f.x), lerpf(depths[n + PTS], depths[n + PTS + 1], f.x), f.y)
	return lerpf(near, far, f.z)
