class_name Garden
## Where everything's buried. The same garden always has the same things in the same places, so all that's ever saved
## is which of them have gone.

## Two things just under the grass in every garden, so there's something to sell in the first minute. The second one
## keeps to the side the teapot isn't.
const UNDER_GRASS: Array = [[1_000_000, "marbles", 0.80, 0.42], [1_000_001, "toy_car", -0.95, 0.80]]

static var _firsts := {}
static var _firsts_from := -1


class Buried:
	var slot: int
	var id: String
	var spot: Vector2
	var deep: float
	## Needs a lamp at least this good to show.
	var lamp: int
	var turn: float


## How deep slot `n` starts. Slots are further apart the deeper you go.
static func slot_top(n: int) -> float:
	var bend := Config.GAP_DEEP_AT / (Config.GAP_DEEP + Config.GAP_TOP) * 2.0
	if n < bend:
		return 0.9 + n * Config.GAP_TOP + n * n * (Config.GAP_DEEP - Config.GAP_TOP) / (2.0 * bend)
	return 0.9 + Config.GAP_DEEP_AT + (n - bend) * Config.GAP_DEEP


static func slot_at(deep: float) -> int:
	var low := 0
	var high := 1
	while slot_top(high) <= deep:
		low = high
		high *= 2
	while high - low > 1:
		var middle := (low + high) / 2
		if slot_top(middle) <= deep:
			low = middle
		else:
			high = middle
	return low


static func _chance(from: int, n: int, salt: int) -> float:
	return (hash(Vector3i(from, n, salt)) & 0xffffff) / 16777216.0


## What's in this slot, or null.
static func buried(from: int, n: int) -> Buried:
	if n < 0 or shut(from, n):
		return null
	var made := Buried.new()
	made.slot = n
	var top := slot_top(n)
	made.deep = top + _chance(from, n, 1) * (slot_top(n + 1) - top) * 0.7
	made.id = _which(from, n, made.deep)
	var size := Catalogue.size(made.id)
	var across := _across(from, n)
	made.spot = Vector2(signf(across) * minf(absf(across) + size * 0.4, 4.7 - size), -made.deep)
	made.turn = (_chance(from, n, 4) - 0.5) * 0.9
	var hidden := _chance(from, n, 5)
	made.lamp = 0
	var showing := Config.SHOWING
	while hidden >= showing and made.lamp < 12:
		made.lamp += 1
		showing *= Config.LAMP_MORE
	if n < 4 or _is_first(from, n, made.id):
		made.lamp = 0
	return made


static func _is_first(from: int, n: int, id: String) -> bool:
	return _owed(from, n) == id


## Nothing's buried where there's a room already.
static func shut(from: int, n: int) -> bool:
	var top := slot_top(n)
	var spot := Vector2(_across(from, n), -(top + _chance(from, n, 1) * (slot_top(n + 1) - top) * 0.7))
	return Rooms.in_the_way(spot, 0.55)


## How far to the side slot `n` is. They go left and right by turns, not too near the middle, so there's always a
## reason to go sideways.
static func _across(from: int, n: int) -> float:
	var side := 1.0 if (n + from) % 2 == 0 else -1.0
	if _chance(from, n, 2) < 0.22:
		side = -side
	return side * (lerpf(0.55, 1.5, _chance(from, n, 3)) if n < 3 else lerpf(0.5, 3.9, pow(_chance(from, n, 3), 1.25)))


static func _which(from: int, n: int, deep: float) -> String:
	if n == 0:
		return "teapot"
	# Nothing gets left out of the garden: a thing's first time comes before anything picked by chance.
	var owed := _owed(from, n)
	if owed != "":
		return owed
	var total := 0.0
	var could: Array = []
	for row: Array in Catalogue.ALL:
		if deep < row[3] or deep > row[4]:
			continue
		var fresh := 1.0 / (1.0 + (deep - float(row[3])) / (20.0 + float(row[3])))
		var weight := (0.25 + fresh) / float(row[6])
		could.append([row[0], weight])
		total += weight
	var pick := _chance(from, n, 6) * total
	for each: Array in could:
		pick -= each[1]
		if pick <= 0.0:
			return each[0]
	return could[-1][0] if not could.is_empty() else "cone"


## First times queue up: each slot takes the one that's waited longest. Worked out once for each garden.
static func _owed(from: int, n: int) -> String:
	if _firsts_from != from:
		_firsts_from = from
		_firsts.clear()
		var starts: Array = []
		for place in range(1, Catalogue.count()):
			starts.append([slot_at(float(Catalogue.ALL[place][3]) + _chance(from, place, 9) * 1.6), place])
		starts.sort()
		var slot := 1
		for each: Array in starts:
			slot = maxi(slot, each[0])
			while shut(from, slot):
				slot += 1
			_firsts[slot] = Catalogue.ALL[each[1]][0]
			slot += 1
	return _firsts.get(n, "")


static func _under_grass(from: int, row: Array) -> Buried:
	var made := Buried.new()
	made.slot = row[0]
	made.id = row[1]
	made.deep = row[3]
	made.spot = Vector2(row[2], -made.deep)
	if made.spot.x < 0.0 and _across(from, 0) < 0.0:
		made.spot = Vector2(1.20, -made.deep)
	made.turn = 0.2
	return made


## Everything buried between two depths.
static func between(from: int, top: float, bottom: float) -> Array[Buried]:
	var found: Array[Buried] = []
	for row: Array in UNDER_GRASS:
		if row[3] >= top and row[3] <= bottom:
			found.append(_under_grass(from, row))
	for n in range(slot_at(maxf(top, 0.0)) - 1, slot_at(maxf(bottom, 0.0)) + 1):
		var one := buried(from, n)
		if one and one.deep >= top and one.deep <= bottom:
			found.append(one)
	return found
