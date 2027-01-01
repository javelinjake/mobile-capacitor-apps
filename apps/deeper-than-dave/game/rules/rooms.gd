class_name Rooms
## The places that were already down there. Each is solid ground until he breaks into it.

## id, how deep the middle is, how far across it is, half its width and height, and what it says when he falls in.
const FIRST: Array = [
	["shelter", 8.6, 2.75, 1.95, 1.15],
	["railway", 40.0, 0.0, 9.0, 1.55],
	["dave", 52.0, 4.15, 1.35, 1.45],
	["ship", 58.5, -0.7, 2.9, 1.75],
	["cave", 67.0, -2.4, 2.9, 2.0],
	["dave", 103.0, 4.15, 1.35, 1.45],
	["lake", 118.0, 0.9, 4.1, 1.9],
	["dave", 153.0, 4.15, 1.35, 1.45],
	["dave", 203.0, 4.15, 1.35, 1.45],
	["cafe", 255.0, -1.6, 2.7, 1.5],
]
## Below these, there's another every so often.
const MORE_FROM := 315.0
const MORE_EVERY := 60.0
const MORE: Array[String] = ["cave", "dave", "lake", "ship", "dave", "shelter", "cafe", "dave"]


class Place:
	var key: String
	var id: String
	var middle: Vector2
	var half: Vector2

	func holds(spot: Vector2, slack := 0.0) -> bool:
		var off := (spot - middle).abs() - half
		return off.x < slack and off.y < slack


static func at(n: int) -> Place:
	if n < 0:
		return null
	var row: Array
	var deep: float
	if n < FIRST.size():
		row = FIRST[n]
		deep = row[1]
	else:
		var past := n - FIRST.size()
		var id := MORE[past % MORE.size()]
		for each: Array in FIRST:
			if each[0] == id:
				row = each
		deep = MORE_FROM + past * MORE_EVERY
	var made := Place.new()
	made.key = "%s%d" % [row[0], roundi(deep)]
	made.id = row[0]
	made.middle = Vector2(row[2], -deep)
	made.half = Vector2(row[3], row[4])
	return made


static func between(top: float, bottom: float) -> Array[Place]:
	var found: Array[Place] = []
	var n := 0
	if top > MORE_FROM:
		n = FIRST.size() + maxi(0, floori((top - MORE_FROM) / MORE_EVERY) - 1)
	while true:
		var place := at(n)
		if -place.middle.y - place.half.y > bottom:
			break
		if -place.middle.y + place.half.y > top:
			found.append(place)
		n += 1
	return found


static func in_the_way(spot: Vector2, size: float) -> bool:
	for place in between(-spot.y - 3.0, -spot.y + 3.0):
		if place.holds(spot, size + 0.35):
			return true
	return false
