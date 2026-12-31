class_name Things
## Everything you can put out. `nights` is how long one lasts and `from` the first night you can have it.

## Things that are there for good.
const ALWAYS := 999
## How many eggshells you've saved up each day.
const SHELLS := 3
## How many climb into a beer, and how many hide under a grapefruit.
const BEER_HOLDS := 7
const GRAPEFRUIT_HOLDS := 8
## How many copper turns away before it's too scuffed to use again, and how often it works.
const COPPER_TURNS := 14
const COPPER_WORKS := 0.88
## The frog moves in after this many nights, and eats this many a night.
const FROG_AFTER := 3
const FROG_EATS := 4

const ALL: Dictionary[StringName, Dictionary] = {
	&"beer": {"cost": 60, "from": 1, "nights": 1},
	&"copper": {"cost": 110, "from": 2, "nights": 4},
	&"shells": {"cost": 0, "from": 1, "nights": 1},
	&"lettuce": {"cost": 45, "from": 2, "nights": 1},
	&"catfood": {"cost": 45, "from": 3, "nights": 1},
	&"worms": {"cost": 250, "from": 5, "nights": 3},
	&"grapefruit": {"cost": 20, "from": 11, "nights": 1},
	&"wool": {"cost": 300, "from": 12, "nights": 3},
	&"pond": {"cost": 600, "from": 14, "nights": ALWAYS},
	&"ducks": {"cost": 400, "from": 22, "nights": 1},
}


## How far out a copper ring goes round a plant this big.
static func ring(size: float) -> float:
	return size * 0.5 + 0.5


## What's new in the shed tonight.
static func new_on(night: int) -> Array[StringName]:
	var found: Array[StringName] = []
	for what in ALL:
		if ALL[what].from == night:
			found.append(what)
	return found
