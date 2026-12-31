class_name Paths
## The way through the holes he's dug. Spreads out from where he is over a grid of open spots until it gets as near
## as it can to where he's wanted.

const GRID := 0.4
const MOST := 1400
## How far he keeps from the walls.
const ROOM := 0.10


## Spots to go through, nearest first. Empty if he's as near as he'll get.
static func find(ground: Ground, from: Vector2, to: Vector2) -> PackedVector2Array:
	var start := _cell(from)
	var goal := _cell(to)
	var came := {start: start}
	var spots := {start: _middle(start)}
	var line: Array[Vector2i] = [start]
	var best := start
	var best_far := _far(start, to)
	var here_far := from.distance_to(to)
	var n := 0
	var high := maxi(goal.y, start.y) + 6
	var low := mini(goal.y, start.y) - 6
	while n < line.size() and n < MOST:
		var cell := line[n]
		n += 1
		if cell == goal:
			best = cell
			break
		for step: Vector2i in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1), Vector2i(1, 1), Vector2i(-1, 1), Vector2i(1, -1), Vector2i(-1, -1)]:
			var next := cell + step
			if came.has(next) or next.y > high or next.y < low:
				continue
			if not _open(ground, next, spots):
				continue
			# No cutting corners.
			if step.x != 0 and step.y != 0 and not (_open(ground, cell + Vector2i(step.x, 0), spots) and _open(ground, cell + Vector2i(0, step.y), spots)):
				continue
			came[next] = cell
			line.append(next)
			var far := _far(next, to)
			if far < best_far - 0.01:
				best_far = far
				best = next
	if best == start or best_far > here_far - 0.15:
		return PackedVector2Array()
	var path := PackedVector2Array()
	var at := best
	while at != start:
		path.append(spots[at])
		at = came[at]
	path.reverse()
	if best == goal and ground.at(Vector3(to.x, to.y, Feel.LINE)) < -ROOM:
		path.append(to)
	return path


static func _cell(spot: Vector2) -> Vector2i:
	return Vector2i(roundi(spot.x / GRID), roundi(spot.y / GRID))


static func _middle(cell: Vector2i) -> Vector2:
	return Vector2(cell) * GRID


static func _far(cell: Vector2i, to: Vector2) -> float:
	return _middle(cell).distance_to(to)


## Whether there's room for him about here. A gap doesn't always line up with the grid, so if the middle of the square
## is too near the edge, shuffle along and try again. `spots` remembers where that left him.
static func _open(ground: Ground, cell: Vector2i, spots: Dictionary) -> bool:
	if spots.has(cell):
		return spots[cell] != Vector2.INF
	spots[cell] = Vector2.INF
	var spot := Vector3(cell.x * GRID, cell.y * GRID, Feel.LINE)
	if absf(spot.x) > Ground.SIDE:
		return false
	var in_ := ground.at(spot)
	if in_ > -ROOM and in_ < GRID * 0.5:
		var out := ground.out_of(spot)
		var by := Vector2(out.x, out.y) * (in_ + ROOM + 0.03)
		spot += Vector3(by.x, by.y, 0).limit_length(GRID * 0.6)
		in_ = ground.at(spot)
	if in_ > -ROOM or absf(spot.x) > Ground.SIDE:
		return false
	spots[cell] = Vector2(spot.x, spot.y)
	return true
