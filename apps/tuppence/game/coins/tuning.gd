class_name Tuning
## Every measurement of the machine itself, in units where a tuppence is 1 across.
##
## The build spec's prototype drew flat circles, 26 px to a tuppence. These are real coins that pile
## up, tip and slide, and they need more room than circles do, so the shelf and bed are shallower
## here. `robot/pile.tscn` measures what that does: see docs/products/tuppence/reference/machine.md.
## `art/kit.py` holds the same measurements for the pictures, and a test checks the two agree.

const WIDTH := 10.0
const SHELF_DEPTH := 3.0
const BED_DEPTH := 4.0
## How far the shelf slides, and how far once it has been made longer (the spec's 46 to 60).
const STROKE := 1.77
const LONG_STROKE := STROKE * 60.0 / 46.0
## Where the bed stops and coins fall. It stays put when the shelf gets longer.
const BED_END := SHELF_DEPTH + STROKE + BED_DEPTH
## The gap in each side wall, measured back from the end of the bed.
const SLOT := 2.3
## How fast the shelf goes back and forth, in radians a second: there and back in about two seconds.
## Slower than this, the coins lie still for seconds at a time and it looks broken.
const SHELF_RATE := 3.0
## The pile on the bed shuffles with the shelf, this much of the shelf's own travel: drawn back as it
## goes back, and helped forward half as much, or coins would creep over the front by themselves.
const SHUFFLE_BACK := 0.07
const SHUFFLE_ON := 0.035
## With nobody dropping coins for this long, the machine slows to this much of its speed. At full
## speed it would slowly shake itself empty.
const RESTS_AFTER := 15.0
const RESTING := 0.6
## The last bit of the bed is polished, so coins go over in ones and twos and not all in a heap.
const LIP := 2.0
const LIP_FRICTION := 0.05

const SHELF_TOP := 1.5
const COIN_HEIGHT := 0.15
const GRAVITY := 30.0

enum Kind { TUPPENCE, TENPENCE, GOLD, PRIZE }
## Radius, and weight against a plain tuppence. The order matches Kind.
const RADIUS: Array[float] = [0.5, 0.462, 0.462, 0.8]
const WEIGHT: Array[float] = [1.0, 1.0, 1.6, 2.2]

const COIN_MASS := 1.0
const COIN_FRICTION := 0.24
const COIN_BOUNCE := 0.12
## A coin that has only just been dropped is damped, so it can't roll away like a wheel.
const FALL_SPIN := 6.0
const FALL_TIME := 1.6
## How much of a falling coin's sideways speed it keeps each step, so it lands near where you aimed.
const FALL_DRIFT := 0.92

## A coin past the end and below this has been won. It is only taken away once it's out of sight.
const WON_BELOW := -0.4
const GONE_BELOW := -3.4

## The pin board stands behind the wiper wall. A coin falls between it and the glass, off the pins,
## then down a little ramp on to the shelf.
const BOARD_Z := -0.62
const GLASS_Z := -0.12
const DROP_Z := -0.38
const RAMP_TOP := 3.3
const RAMP_FOOT := 2.5
## The glass stops this high, which leaves room for a coin to tip forward and slide out.
const GLASS_FOOT := 4.4
const DROP_Y := 7.5
## The furthest from the middle a coin can be dropped.
const DROP_REACH := 4.3
const PIN_RADIUS := 0.09
const PIN_BOUNCE := 0.3
const PIN_GAP := 1.7
## The top row of pins and how far below each row the next one is. Closer than this and coins jam.
const PIN_TOP := 6.6
const PIN_DROP := 1.12
const PIN_ROWS: Array[Array] = [[-2.0, -1.0, 0.0, 1.0, 2.0], [-1.5, -0.5, 0.5, 1.5], [-2.0, -1.0, 0.0, 1.0, 2.0]]

## The magnet: how long each pull lasts, and how hard it pulls a coin right at the lip.
const PULL_TIME := 0.55
const PULL := 17.0
const PULL_REACH := 3.2


## Where the pins are, seen from the front. No pin stands less than a coin and a bit from a side
## wall, or a coin would come to rest between them.
static func pins() -> Array[Vector2]:
	var found: Array[Vector2] = []
	for row in PIN_ROWS.size():
		for column: float in PIN_ROWS[row]:
			found.append(Vector2(column * PIN_GAP, PIN_TOP - row * PIN_DROP))
	return found
