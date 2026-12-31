class_name Spadework
extends RefCounted
## Decides where the next spadeful goes. Near him, it's wherever the thumb is. Further off, he cuts himself a way
## there, wide enough to stand in.

var ground: Ground
var walker: Walker
var things: BuriedThings
## Counts spadefuls, so he works across the hole rather than in one spot.
var count := 0


## Where to dig to get to the thumb, and how far away it is: {spot, way} or nothing if there's no earth in reach.
func aim(thumb: Vector2) -> Dictionary:
	var chest := walker.chest()
	var to := thumb - chest
	var far := to.length()
	if far < Feel.REACH:
		var found := _along(chest, to.normalized(), minf(far + 0.05, Feel.REACH))
		if not found.is_empty():
			return found
		if walker.inside(thumb.x, thumb.y) < -0.02:
			return {}
	var cleared := _clear_way(to.normalized())
	# Nothing by him wants digging: lean over and take whatever's next on the line.
	return cleared if not cleared.is_empty() else _along(chest, to.normalized(), Feel.REACH + 0.9)


## He's wanted somewhere he doesn't fit yet.
func make_room(thumb: Vector2) -> Dictionary:
	var to := thumb - walker.chest()
	return _clear_way(to.normalized()) if to.length() > 0.30 else {}


## Where a man's edges are from his chest, and how much room each needs.
const EDGES: Array = [
	[Vector2(0, -0.45), 0.15], [Vector2(0, 0), 0.15], [Vector2(0, 0.40), 0.15], [Vector2(0, 0.66), 0.02],
	[Vector2(0, -0.78), 0.0], [Vector2(-0.17, -0.78), 0.0], [Vector2(0.17, -0.78), 0.0],
]


## The way's open but he can't get along it, so something's catching on him. Go along `line` (where his chest would
## be) as far as he can reach, and take a bit off the first thing that's in the way of any of him.
func squeeze(line: PackedVector2Array) -> Dictionary:
	var here := walker.chest()
	var gone := 0.0
	for next in line:
		var far := here.distance_to(next)
		var way := here.direction_to(next)
		var step := 0.0
		while step < far:
			for edge: Array in EDGES:
				var spot := here + way * step + (edge[0] as Vector2)
				var in_ := walker.inside(spot.x, spot.y)
				if in_ < -(edge[1] as float) or spot.y > Ground.LAWN or absf(spot.x) > Ground.SIDE or things.guards(spot):
					continue
				var out := ground.out_of(Vector3(spot.x, spot.y, Feel.LINE))
				var on := -Vector2(out.x, out.y).normalized()
				if in_ > 0.0 or on == Vector2.ZERO:
					return {"spot": spot, "way": way}
				if not things.guards(spot + on * -in_):
					return {"spot": spot + on * -in_, "way": on}
			step += 0.14
			gone += 0.14
			if gone > 1.3:
				return {}
		here = next
	return {}


## The first earth on a line from his chest.
func _along(from: Vector2, way: Vector2, reach: float) -> Dictionary:
	var gone := 0.12
	while gone < reach:
		var spot := from + way * gone
		var gap := -walker.inside(spot.x, spot.y)
		if gap <= 0.015:
			return {"spot": spot, "way": way}
		gone += maxf(gap * 0.8, 0.03)
	return {}


## Room for him to get a bit further that way: of the spots he'd take up, dig out the one with most earth in it.
func _clear_way(way: Vector2) -> Dictionary:
	var spots: Array[Vector2] = []
	var feet := walker.at
	if way.y < -0.72:
		# Down: a floor as wide as he is, and a bit of a lean the way the thumb is.
		for off: float in [-0.30, 0.30, 0.0]:
			spots.append(feet + Vector2(off + way.x * 0.35, 0.05))
	elif way.y > 0.80:
		for off: float in [-0.26, 0.26, 0.0]:
			spots.append(feet + Vector2(off + way.x * 0.35, 1.45))
	else:
		# Along, or on a slope: his height, from the ankles up.
		var on := signf(way.x) if absf(way.x) > 0.05 else walker.side
		var slope := clampf(way.y, -0.7, 0.8)
		for high: float in [0.28, 0.72, 1.12, 1.48]:
			spots.append(feet + Vector2(on * 0.30, high + slope * 0.32))
		if slope < -0.35:
			spots.append(feet + Vector2(on * 0.42, -0.05))
	var best := {}
	var best_earth := -INF
	for n in spots.size():
		var spot := spots[(n + count) % spots.size()]
		var earth := _most_earth(spot, way)
		if earth.x > best_earth + 0.02:
			best_earth = earth.x
			best = {"spot": spot + way * earth.y, "way": way}
	return best if best_earth > -0.55 else {}


## How deep in the ground the edge is from here, as (how much earth, how far along).
func _most_earth(spot: Vector2, way: Vector2) -> Vector2:
	var gone := 0.0
	while gone < 0.62:
		var gap := -walker.inside(spot.x + way.x * gone, spot.y + way.y * gone)
		if gap <= 0.015:
			return Vector2(-gone, gone)
		gone += maxf(gap * 0.8, 0.03)
	return Vector2(-9.0, gone)


## Round a find rather than through it: the bit of earth by it that most needs to go, that he can get at.
func aim_round(middle: Vector2, size: float) -> Dictionary:
	var chest := walker.chest()
	var best := {}
	var best_worth := -INF
	for n in 12:
		var turn := TAU * n / 12.0
		var spot := middle + Vector2.from_angle(turn) * (size + 0.13)
		if absf(spot.x) > Ground.SIDE or spot.y > Ground.LAWN - 0.05:
			continue
		var earth := walker.inside(spot.x, spot.y)
		if earth < 0.02:
			continue
		var far := chest.distance_to(spot)
		if far > Feel.REACH + 0.35:
			continue
		var worth := -far + (0.15 if (n + count) % 3 == 0 else 0.0)
		if worth > best_worth:
			best_worth = worth
			best = {"spot": spot, "way": (spot - chest).normalized()}
	return best


## How much of the ground round a find has gone, 0 to 1.
func clear_round(middle: Vector2, size: float) -> float:
	var gone := 0.0
	for n in 12:
		var spot := middle + Vector2.from_angle(TAU * n / 12.0) * (size + 0.10)
		if spot.y > Ground.LAWN - 0.05 or absf(spot.x) > Ground.SIDE or walker.inside(spot.x, spot.y) < 0.02:
			gone += 1.0
	return gone / 12.0
