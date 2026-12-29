class_name Looks
## What each machine looks like where it isn't a picture: the colour of its buttons, its metals and its
## party piece. In the order of Machines.ALL. The cabinets themselves are in art/looks.py.

const COPPER: Array[Color] = [Color(0.90, 0.43, 0.185), Color(0.27, 0.120, 0.055)]
const SILVER: Array[Color] = [Color(0.80, 0.83, 0.87), Color(0.42, 0.44, 0.47)]
const GOLD: Array[Color] = [Color(1.0, 0.60, 0.13), Color(0.62, 0.33, 0.06)]
const MOON: Array[Color] = [Color(0.42, 0.80, 1.0), Color(0.14, 0.34, 0.58)]
const ROSE: Array[Color] = [Color(1.0, 0.46, 0.20), Color(0.45, 0.16, 0.07)]

## `plain` and `gold` are a bright and a worn colour. `core` is the middle of a coin made of two metals.
const ALL: Array[Dictionary] = [
	{"accent": Color("#B31F4C"), "dark": Color("#8A1238"), "pale": Color("#FF9DB2"), "sky": Color("#F7B5C2"), "plain": COPPER, "gold": GOLD, "coin": Color("#FFFFFF")},
	{"accent": Color("#27378C"), "dark": Color("#182463"), "pale": Color("#9DAAF0"), "sky": Color("#4B2A86"), "plain": SILVER, "gold": GOLD, "coin": Color("#DDE6F2")},
	{"accent": Color("#0F6B4F"), "dark": Color("#084734"), "pale": Color("#8FD6BC"), "sky": Color("#3A8FB8"), "plain": SILVER, "gold": GOLD, "coin": Color("#DDE6F2"), "shape": "fifty"},
	{"accent": Color("#5B3BC4"), "dark": Color("#3C2391"), "pale": Color("#C2AEFF"), "sky": Color("#3E37A0"), "plain": GOLD, "core": SILVER, "gold": MOON, "coin": Color("#FFE9A8")},
	{"accent": Color("#A32018"), "dark": Color("#74110B"), "pale": Color("#FFB08C"), "sky": Color("#8E4320"), "plain": ROSE, "gold": SILVER, "coin": Color("#FFFFFF")},
]
## How much of a two-metal coin is the middle.
const CORE_REACH := 0.30


## Something from this machine's own folder of pictures and shapes.
static func art(machine: int, file: String) -> Resource:
	return load("res://art/%s/%s" % [Machines.ALL[machine].id, file])


## The small picture of a machine's coin, for the hopper lights and coins that fly.
static func coin_picture(machine: int) -> Texture2D:
	return art(machine, "coin.png")
