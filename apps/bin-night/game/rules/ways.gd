class_name Ways
## Routes through each garden that get every bone and the shoe with nobody any the wiser. The solver found
## them. Each one's a list of moves, and each move's held for a fifth of a second.

const PLACE := "res://rules/ways.json"
const HELD := 6
## [which way, sneak, jump]
const MOVES: Array[Array] = [
	[1.0, false, false], [1.0, false, true], [1.0, true, false], [0.0, false, false], [0.0, true, false],
	[-1.0, false, false], [-1.0, false, true], [-1.0, true, false], [0.0, false, true], [0.0, true, true],
]


static func all() -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(PLACE))


static func hold(night: Night, move: int, steps := HELD) -> void:
	var push := MOVES[move]
	for i in steps:
		night.step(push[0], push[1], push[2])


## Plays a route back with the timing slightly off, the way a thumb would be. How many of 200 goes still got
## away with three bones.
static func shaky(place: int, way: Array, many := 200) -> int:
	var luck := RandomNumberGenerator.new()
	luck.seed = 5
	var good := 0
	for go in many:
		var night := Night.new(Garden.number(place))
		for move: int in way:
			hold(night, move, 6 + roundi(luck.randf_range(-1.5, 1.5)))
		hold(night, 0, 120)
		good += int(night.over == Night.Over.AWAY and night.got >= 3)
	return good
