class_name Pieces
extends RefCounted
## Which bit of ground comes out next. He clears a way as tall and as wide as himself, straight ahead in the
## direction he's pointed, a piece at a time and nearest first. A piece is always about the same amount of earth,
## and he never picks one anywhere else.

## The shape of the way he clears: himself, with a bit of room. Half of it standing up, and how round it is.
const SPINE := 0.47
const ROUND := 0.37
const MIDDLE := SPINE + ROUND
## How far beyond himself he can get at.
const REACH := 0.55
## How much of the round piece has earth in it.
const SHARE := 0.5
## A tunnel's floor is cut this much below his boots, so the ripples in it don't lift him.
const UNDERFOOT := 0.04
## Room for his head and his boots gets cleared while it's still ahead of him, not once he's level with it. 0 is a hole
## just his shape, 1 is one with a flat end.
const FLAT := 0.85

class Piece:
	var spot: Vector2
	var size: float
	## How much earth there is, in square metres, and how much digging it's had.
	var earth: float
	var needs: float
	var done := 0.0
	## Not in the way he's clearing, but it's stopping him.
	var lump := false
	## How far ahead of him it was when he started on it.
	var ahead := 0.0

	func cracked() -> float:
		return clampf(done / maxf(needs, 0.0001), 0.0, 1.0)


var ground: Ground
## Digging straight down or straight along keeps to one line, or the way would wander.
var column := INF
var level := INF

static var _dots := _spread()


## Dots evenly over a circle, to see how much of it's earth.
static func _spread() -> PackedVector2Array:
	var made := PackedVector2Array()
	for n in 31:
		made.append(Vector2.from_angle(n * 2.39996) * sqrt((n + 0.5) / 31.0))
	return made


func earth_in(spot: Vector2, size: float) -> float:
	var full := 0
	for dot in _dots:
		if ground.at(spot + dot * size) > 0.0:
			full += 1
	return full / float(_dots.size())


## How far it is from the middle of him to his front edge, along a line `off` to the side of his middle. On a slope
## it can be under nought, where only his head sticks out that far. He's a row of circles up his spine.
static func skin(aim: Vector2, across: Vector2, off: float) -> float:
	var most := -INF
	for n in 9:
		var up := lerpf(-SPINE, SPINE, n / 8.0)
		var side := off - up * across.y
		if absf(side) <= ROUND:
			most = maxf(most, up * aim.y + sqrt(ROUND * ROUND - side * side))
	return most if most > -INF else 0.0


## Where the end of the way he's clearing should be, `off` to the side of his middle, if he's right up against it.
static func front(aim: Vector2, across: Vector2, off: float) -> float:
	return lerpf(skin(aim, across, off), SPINE * absf(aim.y) + ROUND, FLAT)


## The middle of the way he's clearing, with his boots at `at`.
func middle(at: Vector2, aim: Vector2) -> Vector2:
	var here := at + Vector2(0, MIDDLE - UNDERFOOT * absf(aim.x))
	if aim.y < -0.9:
		if absf(column - at.x) > 0.30:
			column = at.x
		here.x = column
	else:
		column = INF
	if absf(aim.y) < 0.01:
		if absf(level - here.y) > 0.25:
			level = here.y
		here.y = level
	else:
		level = INF
	return here


## The next piece that way, or null if there's nothing there to dig. `side` is the way he's facing, so he starts at
## the front.
func next(at: Vector2, aim: Vector2, size: float, side: float) -> Piece:
	var across := Vector2(-aim.y, aim.x)
	# From the top down when he's going along, and from the front to the back when he's going up or down.
	if across.y < -0.3 or (absf(across.y) <= 0.3 and across.x * side < 0.0):
		across = -across
	var slanted := absf(aim.x) > 0.3 and absf(aim.y) > 0.3
	var from := middle(at, aim)
	var half := SPINE * absf(aim.x) + ROUND
	var room := maxf(half - size, 0.0)
	# Right out to the edges, so there's nothing left sticking in to catch him.
	var wide := half - 0.05
	var lines := maxi(2, ceili(wide * 2.0 / minf(size * 0.6, 0.14))) + 1
	var best := INF
	var hit := Vector2.INF
	var middle_of := Vector2.ZERO
	for n in lines:
		var off := lerpf(wide, -wide, n / float(lines - 1))
		var edge := front(aim, across, off)
		var line := from + across * off
		var far := skin(aim, across, off) - 0.02
		while far < edge + REACH and far - edge < best:
			if ground.at(line + aim * far) > 0.0:
				break
			far += 0.04
		if far >= edge + REACH:
			continue
		# A row at a time: a bit further on but earlier in the row still comes first. At a slant that's from where he's
		# pointed outwards. (Any more weight on that than this and he digs himself a pilot hole he can't get into.)
		var late := absf(off) / wide if slanted else n / float(lines)
		var turn := far - edge + size * 0.7 * late
		if turn < best:
			best = turn
			hit = line + aim * far
			# The piece itself stays inside the way he's clearing.
			middle_of = hit - across * (off - clampf(off, -room, room))
	if hit == Vector2.INF:
		return null
	var made := _fill(hit, middle_of, aim, size)
	made.ahead = gap(made, at, aim)
	return made


## A lump that's caught him, as long as it's not behind him.
func lump(at: Vector2, aim: Vector2, size: float, where: Vector2) -> Piece:
	if (where - middle(at, aim)).dot(aim) < -0.45:
		return null
	var made := _fill(where, where, aim, size)
	if made:
		made.lump = true
	return made


## Lean into it until there's a proper piece's worth, without letting go of `hit`.
func _fill(hit: Vector2, from: Vector2, aim: Vector2, size: float) -> Piece:
	var made := Piece.new()
	made.size = size
	made.spot = from
	var most := 0.0
	# A bit off the edge of the way isn't worth leaning back for.
	for n in range(0 if from == hit else 3, 9):
		var spot := from + aim * size * (n * 0.2 - 0.7)
		spot.x = clampf(spot.x, -Ground.SIDE, Ground.SIDE)
		if spot.distance_to(hit) > size * 0.88:
			continue
		var share := earth_in(spot, size)
		if share > most:
			most = share
			made.spot = spot
		if share >= SHARE:
			break
	made.earth = maxf(most, 0.02) * PI * size * size
	return made


## Whether he can still get at a piece he's started, from where he is and pointed this way.
func still(piece: Piece, at: Vector2, aim: Vector2) -> bool:
	var off := piece.spot - middle(at, aim)
	if piece.lump:
		return off.length() < MIDDLE + piece.size
	var across := Vector2(-aim.y, aim.x)
	var side := off.dot(across)
	if absf(side) > SPINE * absf(aim.x) + ROUND + 0.12:
		return false
	var ahead := off.dot(aim) - front(aim, across, side)
	return ahead > piece.ahead - 0.15 and ahead < REACH + piece.size


## How far there is between him and a piece.
func gap(piece: Piece, at: Vector2, aim: Vector2) -> float:
	var off := piece.spot - middle(at, aim)
	var across := Vector2(-aim.y, aim.x)
	return off.dot(aim) - front(aim, across, off.dot(across))


## How far off the way he's pointed a spot is, in radians, from the nearest bit of him. For the tests.
static func off_aim(at: Vector2, aim: Vector2, spot: Vector2) -> float:
	var near := Vector2(at.x, clampf(spot.y, at.y + ROUND, at.y + ROUND + SPINE * 2.0))
	return absf(aim.angle_to(spot - near))
