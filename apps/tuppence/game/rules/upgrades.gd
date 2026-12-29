class_name Upgrades
## What Penny Falls sells, in order. Plain data: `gives` is what each one changes in the game's settings.
## Prices are the build spec's, in pence. What the shop asks for is `price()`, which a playtest can shorten.

const HOPPER := &"hopper"
const POLISH := &"polish"
const HEAVY := &"heavy"
const DAD := &"dad"
const DUCK := &"duck"
const PAIR := &"pair"
const LONG := &"long"
const TENS := &"tens"
const GUARDS := &"guards"
const MAGNET := &"magnet"
const POLISH_AGAIN := &"polish_again"
const THIRD_SHELF := &"third_shelf"

const ALL: Array[Dictionary] = [
	{"id": HOPPER, "name": "Oil the hopper", "line": "Fills up twice as fast", "cost": 14, "gives": {"refill": 1.6}},
	{"id": POLISH, "name": "Polish the coins", "line": "Each one’s worth double", "cost": 24, "gives": {"value": 2.0}},
	{"id": HEAVY, "name": "Heavier tuppences", "line": "They shove harder", "cost": 60, "gives": {"weight": 1.8}},
	{"id": DAD, "name": "Dad helps", "line": "He drops one when you don’t", "cost": 110, "gives": {"dad": 0.5}},
	{"id": DUCK, "name": "A rubber duck", "line": "Prizes land on the shelf", "cost": 200, "gives": {"prize_every": 40.0}},
	{"id": PAIR, "name": "Two at a time", "line": "Drops a pair", "cost": 400, "gives": {"handful": 2.0}},
	{"id": LONG, "name": "Longer shelf", "line": "It pushes further", "cost": 1000, "gives": {"long_shelf": 1.0}},
	{"id": TENS, "name": "Tenpences", "line": "One in ten pays five times", "cost": 1500, "gives": {"tens": 0.1}},
	{"id": GUARDS, "name": "Block the sides", "line": "Nothing gets lost", "cost": 2300, "gives": {"guards": 1.0}},
	{"id": MAGNET, "name": "Magnet under the shelf", "line": "Highly against the rules", "cost": 3700, "gives": {"magnet": 1.0}},
	{"id": POLISH_AGAIN, "name": "Polish again", "line": "Double again", "cost": 5000, "gives": {"value": 4.0}},
	{"id": THIRD_SHELF, "name": "Third shelf", "line": "Dad says it won’t fit", "cost": 10000, "gives": {"end": 1.0}},
]


static func find(id: StringName) -> Dictionary:
	for upgrade in ALL:
		if upgrade.id == id:
			return upgrade
	return {}


## What the shop asks for: the spec's price times the pace, kept to a tidy number.
static func price(upgrade: Dictionary) -> int:
	var asked: float = upgrade.cost * Config.PACE[ALL.find(upgrade)]
	var step := 2.0 if asked < 100.0 else 10.0 if asked < 500.0 else 50.0 if asked < 2000.0 else 100.0
	return int(maxf(roundf(asked / step) * step, step))
