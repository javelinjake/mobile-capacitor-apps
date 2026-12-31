class_name Scenery
## Bits of the past sticking out of the walls. Nobody wants them, and they fall to pieces if they're dug.

## What it is, half its width and height, and how deep it starts and stops.
const KINDS: Array = [
	["roots", 0.45, 0.50, 0.0, 4.0], ["water_pipe", 0.95, 0.22, 2.5, 14.0], ["moles", 0.45, 0.28, 3.0, 12.0],
	["pots", 0.65, 0.42, 12.0, 60.0], ["ribs", 1.05, 0.48, 7.0, 400.0], ["spiral", 0.65, 0.42, 10.0, 900.0],
	["dinosaur", 2.95, 1.05, 22.0, 99999.0],
]
const EVERY := 3.4


class Bit:
	var n: int
	var what: String
	var spot: Vector2
	var half: Vector2
	var turn: float


static func _chance(from: int, n: int, salt: int) -> float:
	return (hash(Vector3i(from, n, salt + 7000)) & 0xffff) / 65536.0


static func at(from: int, n: int) -> Bit:
	var deep := 0.75 + n * EVERY + _chance(from, n, 1) * EVERY * 0.7
	var could := []
	for kind: Array in KINDS:
		if deep >= kind[3] and deep <= kind[4]:
			could.append(kind)
	var kind: Array = could[floori(_chance(from, n, 2) * could.size())]
	# One big one is enough for anybody.
	if kind[0] == "dinosaur" and n % 5 != 2:
		kind = could[0]
	var made := Bit.new()
	made.n = n
	made.what = kind[0]
	made.half = Vector2(kind[1], kind[2])
	var side := 1.0 if _chance(from, n, 3) > 0.5 else -1.0
	made.spot = Vector2(side * lerpf(1.2, 3.4, _chance(from, n, 4)), -deep)
	made.turn = (_chance(from, n, 5) - 0.5) * (0.12 if kind[0] in ["roots", "dinosaur", "moles"] else 0.7)
	return made


static func between(from: int, top: float, bottom: float) -> Array[Bit]:
	var found: Array[Bit] = []
	for n in range(maxi(0, floori(top / EVERY) - 1), maxi(0, ceili(bottom / EVERY) + 1)):
		var bit := at(from, n)
		if -bit.spot.y > top and -bit.spot.y < bottom and not _in_the_way(from, bit):
			found.append(bit)
	return found


static func _in_the_way(from: int, bit: Bit) -> bool:
	for place in Rooms.between(-bit.spot.y - 4.0, -bit.spot.y + 4.0):
		var off := (place.middle - bit.spot).abs() - place.half - bit.half
		if off.x < 0.2 and off.y < 0.25:
			return true
	for it in Garden.between(from, -bit.spot.y - 2.5, -bit.spot.y + 2.5):
		var off := (it.spot - bit.spot).abs() - bit.half
		if maxf(off.x, off.y) < Catalogue.size(it.id) + 0.1:
			return true
	return false
