class_name Config
## Every number in the game that anybody might want to change. How it feels in the hand is in dig/feel.gd.

## What each upgrade costs to start with, and how fast that grows. After the tenth it grows more gently, or there'd
## be hours between them.
const PRICES := {
	"spade": [8.0, 1.60], "bucket": [14.0, 1.70], "lamp": [25.0, 1.70], "winch": [30.0, 1.72],
}
const GENTLE_AFTER := 10
const GENTLE := 1.34
## Each looks different after this many.
const NEW_LOOK := 5

const SPADE_FASTER := 1.2
const BUCKET_START := 2
const BUCKET_MORE := 2
const LAMP_MORE := 1.10
const LAMP_REACH := 2.7
const LAMP_FURTHER := 0.22
const LAMP_FURTHEST := 5.0

## A find's price: this at the top, and this much more for every metre down.
const FIND_WORTH := 5.0
const FIND_DEEPER := 0.55
const BROKEN := 0.5
const WANTED := 2.0
## Everything kept on the shelf brings people round, and they pay a bit more for the rest.
const SHELF_DRAWS := 0.01

## The rope: never less than this long a ride, never more than that.
const RIDE_LEAST := 3.2
const RIDE_START := 4.0
const RIDE_MOST := 18.0

## How far down one spadeful in the middle of his hole gets him, at the top, and how the ground gets harder.
const BITE := 0.135
const HARDER_EVERY := 13.0
const HARDER_CURVE := 0.94
## Straight down is the slow way, since that's the score. Going along to get something is quicker.
const DOWN := 0.18
const ALONG := 2.0
const BITE_LEAST := 0.012
const BITE_MOST := 0.30

## How hard each kind of ground is, in the order of Layers.Kind.
const TOUGH: Array[float] = [0.80, 0.95, 0.82, 1.05, 1.10, 0.92, 1.18, 1.00, 0.95, 0.90, 1.10, 1.30, 1.25, 1.20]

const DAVE_AHEAD := 1.5
const DAVE_AWAY_A_DAY := 3.0
const DAVE_NEAR := 0.15
const DIGGER_AT := 50.0

const NOTICE_DAYS := 2

## Finds: about one every so many metres, further apart as he goes down, and how many of them show with the first lamp.
const GAP_TOP := 0.82
const GAP_DEEP := 1.9
const GAP_DEEP_AT := 220.0
const SHOWING := 0.62


static func price(what: String, level: int) -> int:
	var start: float = PRICES[what][0]
	var grows: float = PRICES[what][1]
	var steep := mini(level, GENTLE_AFTER)
	return roundi(start * pow(grows, steep) * pow(GENTLE, level - steep))


static func bucket_holds(level: int) -> int:
	return BUCKET_START + BUCKET_MORE * level


static func lamp_reach(level: int) -> float:
	return minf(LAMP_REACH + LAMP_FURTHER * level, LAMP_FURTHEST)


static func hard(deep: float) -> float:
	return 1.0 + pow(maxf(deep, 0.0) / HARDER_EVERY, HARDER_CURVE)


## How far in one spadeful goes, in metres. `down` is 1 for straight down and 0 or less for along or up.
static func bite(spade: int, deep: float, kind: int, down := 0.0) -> float:
	var way := lerpf(ALONG, DOWN, smoothstep(0.45, 0.85, down))
	return clampf(BITE * way * pow(SPADE_FASTER, spade) / (hard(deep) * TOUGH[kind]), BITE_LEAST, BITE_MOST)


## How long the rope takes, in seconds.
static func ride_time(winch: int, deep: float) -> float:
	var full := RIDE_START + deep * 0.16
	return clampf(full * pow(0.86, winch), RIDE_LEAST, RIDE_MOST)


static func look(level: int) -> int:
	return clampi(level / NEW_LOOK, 0, 3)
