class_name Config
## Every number in the rules that isn't a price. Money is in pence, time in seconds.

const COIN_WORTH := 2.0
const TENPENCE_PAYS := 5.0
const GOLD_PAYS := 20.0
const PRIZE_PAYS := 25.0
## Each new kind of prize makes every coin worth this much more, for good.
const PRIZE_BONUS := 0.01

## What a new machine starts with. Upgrades raise these.
const START := {
	"hopper": 12.0, "refill": 0.8, "handful": 1.0, "value": 1.0, "weight": 1.0, "dad": 0.0,
	"prize_every": 0.0, "long_shelf": 0.0, "tens": 0.0, "guards": 0.0, "magnet": 0.0, "end": 0.0,
}
const MAGNET_EVERY := 9.0

## This many coins over the front within a second is a big fall.
const BIG_FALL := 20
const BIG_FALL_WITHIN := 1.0
## How far back the "a minute" figure looks.
const RATE_OVER := 60.0

## The shop shows this many at once.
const OFFERS := 3
## When this many upgrades are left, Dad starts talking about the third shelf.
const DAD_HINTS_AT := 3

## How much of the spec's price each upgrade costs in this playtest. The full Penny Falls takes 15 to
## 20 minutes; this gets the whole machine into about 10. All ones is the real game.
## `robot/play_through.tscn` prints how long each wait is.
const PACE: Array[float] = [1, 1, 1, 0.72, 0.64, 0.57, 0.52, 0.53, 0.38, 0.33, 0.27, 0.25]

## Tapping is tiring, so holding is offered after this much play. The spec says five minutes, which
## would be half of this playtest.
const OFFER_HOLD_AFTER := 120.0
## Holding drops this many a second.
const HOLD_RATE := 4.0
