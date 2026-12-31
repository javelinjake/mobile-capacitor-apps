class_name Tools
## What he digs with, worst first. After the last there's always a slightly better drill.

enum Swing { POKE, SCOOP, DIG, OVERHEAD, DRILL }

## Name, how fast it gets through ground (the spade the first playtest started with was 1), how big a piece it takes
## (metres from its middle), seconds a swing, how it's swung, and what it costs.
const ALL: Array = [
	["Toothpick", 0.25, 0.110, 0.30, Swing.POKE, 0],
	["Teaspoon", 0.40, 0.130, 0.38, Swing.SCOOP, 5],
	["Fork, from the kitchen", 0.60, 0.150, 0.34, Swing.POKE, 11],
	["Soup ladle", 0.82, 0.170, 0.44, Swing.SCOOP, 21],
	["Trowel", 1.12, 0.190, 0.42, Swing.SCOOP, 36],
	["Garden fork", 1.5, 0.215, 0.46, Swing.DIG, 62],
	["Spade", 2.0, 0.240, 0.46, Swing.DIG, 105],
	["Pickaxe", 2.8, 0.265, 0.54, Swing.OVERHEAD, 180],
	["Big shovel", 3.8, 0.290, 0.46, Swing.DIG, 320],
	["Road drill", 5.5, 0.320, 0.12, Swing.DRILL, 580],
]
const DRILLS: Array[String] = ["Road drill", "Better drill", "Quite a loud drill", "Drill off a tunnel", "Drill Dave wanted"]
const FASTER := 1.2
const DEARER := 1.36
const LOOKS := 12

## What the last lot of saves called the spade's level, as a speed: each was a fifth faster than the one before.
const OLD_FASTER := 1.2


static func _last() -> int:
	return ALL.size() - 1


static func _row(level: int) -> Array:
	return ALL[clampi(level, 0, _last())]


static func title(level: int) -> String:
	if level < _last():
		return ALL[level][0]
	return DRILLS[mini(level - _last(), DRILLS.size() - 1)]


static func speed(level: int) -> float:
	return float(_row(level)[1]) * pow(FASTER, maxi(0, level - _last()))


static func size(level: int) -> float:
	return minf(float(_row(level)[2]) + 0.006 * maxi(0, level - _last()), 0.36)


static func period(level: int) -> float:
	return _row(level)[3]


static func swing(level: int) -> Swing:
	return _row(level)[4]


static func price(level: int) -> int:
	return roundi(int(_row(level)[5]) * pow(DEARER, maxi(0, level - _last())))


## Which picture and which model.
static func look(level: int) -> int:
	return mini(level, _last()) if level <= _last() else mini(_last() + 1 + (level - _last() - 1) / 4, LOOKS - 1)


## The one that's nearest to a spade from an old save.
static func from_old(spade: int) -> int:
	var fast := pow(OLD_FASTER, spade)
	var best := 0
	for level in 60:
		if absf(log(speed(level) / fast)) < absf(log(speed(best) / fast)):
			best = level
	return best
