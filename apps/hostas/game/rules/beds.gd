class_name Beds
## The three beds, and who comes to each. Add a bed by adding to the list.
##
## `come` is how many slugs turn up each night when every plant's in full leaf. `ways_in` is where they come
## from: how often, and the two ends of the line they start along. `worth` is what a day's cuttings of a whole
## plant sell for, and `taste` how much they like it.

## The soil, from the middle of the bed. Up the screen is less than nothing.
const X := 3.0
const TOP := -5.4
const LOW := 4.4

const NIGHTS := 30

const _BACK := [32, Vector2(-X, TOP - 0.5), Vector2(X, TOP - 0.5)]
const _LEFT := [25, Vector2(-X - 0.5, -4.0), Vector2(-X - 0.5, 3.8)]
const _RIGHT := [25, Vector2(X + 0.5, -4.0), Vector2(X + 0.5, 3.8)]
const _FRONT := [18, Vector2(-X, LOW + 0.5), Vector2(X, LOW + 0.5)]
## Under the shed, in the top left corner of the shady side.
const _SHED := [45, Vector2(-X - 0.2, -5.2), Vector2(-X - 0.2, -3.7)]

const ALL: Array[Dictionary] = [
	{
		"name": "By the back door", "from": 1, "ends": &"village",
		"come": [7, 13, 20, 28, 25, 36, 40, 43, 45, 52],
		"ways_in": [_BACK, _LEFT, _RIGHT, _FRONT],
		"plants": [
			{"name": "Big Blue", "at": Vector2(-1.4, -2.6), "size": 1.15, "worth": 60, "taste": 1.0},
			{"name": "The one from Mum", "at": Vector2(1.35, -3.5), "size": 0.95, "worth": 45, "taste": 1.0},
			{"name": "The expensive one", "at": Vector2(0.25, -0.6), "size": 1.0, "worth": 90, "taste": 1.3},
			{"name": "Frilly", "at": Vector2(-1.7, 1.4), "size": 0.9, "worth": 45, "taste": 1.1},
			{"name": "Slightly Yellow", "at": Vector2(1.6, 2.0), "size": 1.0, "worth": 50, "taste": 0.9},
		],
	},
	{
		# The damp's in the numbers already: they're a fifth more than they would be in the dry.
		"name": "The shady side", "from": 11, "ends": &"open",
		"come": [28, 32, 37, 42, 36, 44, 47, 50, 52, 58],
		"ways_in": [_BACK, _LEFT, _RIGHT, _FRONT, _SHED],
		"plants": [
			{"name": "Elephant's Ear", "at": Vector2(1.25, -3.3), "size": 1.25, "worth": 75, "taste": 1.0},
			{"name": "The one Dad split", "at": Vector2(-1.15, -2.7), "size": 0.95, "worth": 50, "taste": 1.0},
			{"name": "The white one", "at": Vector2(0.75, -0.85), "size": 0.85, "worth": 95, "taste": 1.35},
			{"name": "Stripy", "at": Vector2(-1.75, -0.3), "size": 1.0, "worth": 60, "taste": 1.15},
			{"name": "Half Price", "at": Vector2(1.8, 1.5), "size": 0.9, "worth": 40, "taste": 0.95},
			{"name": "Label's Gone", "at": Vector2(-0.6, 2.2), "size": 1.05, "worth": 50, "taste": 0.9},
		],
	},
	{
		"name": "Next door's", "from": 21, "ends": &"big",
		"come": [26, 28, 31, 34, 29, 33, 35, 36, 38, 42],
		"ways_in": [_BACK, _LEFT, _RIGHT, _FRONT],
		"plants": [
			{"name": "The prize one", "at": Vector2(-0.1, -1.0), "size": 1.2, "worth": 110, "taste": 1.35},
			{"name": "Enormous Green", "at": Vector2(-1.55, -3.35), "size": 1.25, "worth": 65, "taste": 1.0},
			{"name": "The one she talks to", "at": Vector2(1.6, -3.0), "size": 1.0, "worth": 60, "taste": 1.05},
			{"name": "Gold Something", "at": Vector2(1.7, 1.2), "size": 0.95, "worth": 60, "taste": 0.9},
			{"name": "One of yours, that", "at": Vector2(-1.45, 1.75), "size": 0.95, "worth": 50, "taste": 1.0},
		],
	},
]

## Next door gets fewer than its share if you hardly threw any over there, and more if you threw hundreds.
const NEXT_DOOR := 2
const FEWEST := 0.7
const MOST := 1.3
const HUNDREDS := 320.0


static func of(night: int) -> int:
	return clampi((night - 1) / 10, 0, ALL.size() - 1)


## The first or last night in its bed.
static func is_first(night: int) -> bool:
	return night == ALL[of(night)].from


static func is_last(night: int) -> bool:
	return night == ALL[of(night)].from + 9


## How many would come if every plant were in full leaf. `flung` is how many you've put over the fence for good.
static func full(night: int, flung: int) -> float:
	var bed := of(night)
	var many: float = ALL[bed].come[(night - 1) % 10]
	if bed == NEXT_DOOR:
		many *= lerpf(FEWEST, MOST, minf(flung / HUNDREDS, 1.0))
	return many
