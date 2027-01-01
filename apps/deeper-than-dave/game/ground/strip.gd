class_name Strip
extends RefCounted
## 1.6 metres of the hole, top to bottom, all the way across. Every 5 cm square remembers how far it is from the
## nearest dug edge: above NOUGHT is earth, below is air. One byte each, which is also how it's saved and drawn.

const CELL := 0.05
const ACROSS := 256
const ROWS := 32
const COUNT := ACROSS * ROWS
const TALL := ROWS * CELL
const WIDE := ACROSS * CELL
const LEFT := -WIDE * 0.5
## Nothing's recorded as further from an edge than this, so a bite only touches what's near it.
const FULL := 0.4
const NOUGHT := 128
const STEPS := 120.0 / FULL

## How many of these down it is. The lawn's in the first.
var row: int
var squares: PackedByteArray
var packed: PackedByteArray


func _init(at: int) -> void:
	row = at


func top() -> float:
	return -row * TALL


func awake() -> bool:
	return not squares.is_empty()


## What a depth inside the ground is as a byte.
static func byte(inside: float) -> int:
	return clampi(roundi(inside * STEPS) + NOUGHT, 8, 248)


## Nobody's dug here: solid, with the lawn on top.
static func untouched(row_: int) -> PackedByteArray:
	var made := PackedByteArray()
	made.resize(COUNT)
	made.fill(byte(FULL))
	for j in ROWS:
		var inside := Ground.LAWN - (-row_ * TALL - (j + 0.5) * CELL)
		if inside >= FULL:
			break
		var is_ := byte(inside)
		for i in ACROSS:
			made[j * ACROSS + i] = is_
	return made


func sleep() -> void:
	if awake():
		packed = squares.compress(FileAccess.COMPRESSION_ZSTD)
		squares = PackedByteArray()


func wake() -> void:
	if awake():
		return
	squares = packed.decompress(COUNT, FileAccess.COMPRESSION_ZSTD)
	packed = PackedByteArray()
	# A spoilt one is better solid than missing.
	if squares.size() != COUNT:
		squares = untouched(row)


func to_bytes() -> PackedByteArray:
	return squares.compress(FileAccess.COMPRESSION_ZSTD) if awake() else packed


## Take a round piece out. Returns how many squares turned to air.
func bite(middle: Vector2, radius: float) -> int:
	var reach := radius + FULL
	var up := top()
	var low_i := maxi(0, floori((middle.x - reach - LEFT) / CELL))
	var high_i := mini(ACROSS - 1, ceili((middle.x + reach - LEFT) / CELL))
	var low_j := maxi(0, floori((up - middle.y - reach) / CELL))
	var high_j := mini(ROWS - 1, ceili((up - middle.y + reach) / CELL))
	var limit := reach * reach
	var out := 0
	for j in range(low_j, high_j + 1):
		var dy := up - (j + 0.5) * CELL - middle.y
		var line := j * ACROSS
		for i in range(low_i, high_i + 1):
			var dx := LEFT + (i + 0.5) * CELL - middle.x
			var far := dx * dx + dy * dy
			if far > limit:
				continue
			var now := sqrt(far) - radius
			var is_ := clampi(roundi(now * STEPS) + NOUGHT, 8, 248)
			var was := squares[line + i]
			if is_ < was:
				squares[line + i] = is_
				if was > NOUGHT and is_ <= NOUGHT:
					out += 1
	return out


## Take out a box with round corners: the shape of a room.
func hollow(middle: Vector2, half: Vector2) -> void:
	const CORNER := 0.30
	var low := maxi(0, floori((middle.x - half.x - FULL - LEFT) / CELL))
	var high := mini(ACROSS - 1, ceili((middle.x + half.x + FULL - LEFT) / CELL))
	for j in ROWS:
		var oy := absf(top() - (j + 0.5) * CELL - middle.y) - half.y + CORNER
		if oy > FULL + CORNER:
			continue
		for i in range(low, high + 1):
			var ox := absf(LEFT + (i + 0.5) * CELL - middle.x) - half.x + CORNER
			var now := Vector2(maxf(ox, 0.0), maxf(oy, 0.0)).length() + minf(maxf(ox, oy), 0.0) - CORNER
			var n := j * ACROSS + i
			squares[n] = mini(squares[n], byte(now))
