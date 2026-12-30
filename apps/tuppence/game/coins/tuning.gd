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
## How far the shelf slides, and what the build spec calls that. Longer shelves go up to its 70.
const STROKE := 1.77
const SPEC_STROKE := 46.0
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

## TUPPENCE is the machine's plain coin, whatever that is: a 10p on the Golden Mile, and so on. A BALL is a
## cannonball or a meteor. It isn't worth anything, but it isn't half heavy. LUCKY is your own 2p, on every
## machine, and CHEST is what's buried in Treasure Cove. The first three are drawn together.
enum Kind { TUPPENCE, TENPENCE, GOLD, PRIZE, BALL, LUCKY, CHEST }
## Radius, and weight against a plain coin. The order matches Kind.
const RADIUS: Array[float] = [0.5, 0.462, 0.462, 0.8, 0.55, 0.5, 1.0]
const WEIGHT: Array[float] = [1.0, 1.0, 1.6, 2.2, 14.0, 1.0, 20.0]
## The chest: how wide, how tall and how deep.
const CHEST := Vector3(2.1, 1.1, 1.4)
const CHEST_FRICTION := 1.0

const COIN_MASS := 1.0
const COIN_FRICTION := 0.24
const COIN_BOUNCE := 0.12
## A coin that has only just been dropped is damped, so it can't roll away like a wheel.
const FALL_SPIN := 6.0
const FALL_TIME := 1.6
## How much of a falling coin's sideways speed it keeps each step, so it lands near where you aimed.
const FALL_DRIFT := 0.92
## Where there's hardly any gravity: the air a drifting coin feels, and the longest one can take to come down.
const DRIFT_DAMP := 1.1
const DRIFTS_AT_MOST := 9.0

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


## Roughly the shape of each kind of prize: hoops of height, half width, half depth and how far forward.
## They all sit 0.42 below their middle, to match art/models.py.
const PRIZE_HOOPS := {
	"duck": [[-0.42, 0.45, 0.55, 0.0], [-0.05, 0.62, 0.78, 0.0], [0.75, 0.36, 0.36, 0.2]],
	"rock": [[-0.42, 0.92, 0.10, 0.0], [-0.15, 0.95, 0.27, 0.0], [0.12, 0.92, 0.10, 0.0]],
	"parrot": [[-0.42, 0.34, 0.36, 0.1], [0.05, 0.46, 0.46, -0.05], [0.85, 0.28, 0.30, 0.12]],
	"alien": [[-0.42, 0.52, 0.50, 0.0], [0.0, 0.60, 0.56, 0.0], [0.60, 0.30, 0.28, 0.0]],
	"dog": [[-0.42, 0.42, 0.52, 0.0], [0.0, 0.42, 0.46, 0.0], [0.80, 0.32, 0.30, 0.16]],
	"ghost": [[-0.42, 0.58, 0.50, 0.0], [0.1, 0.46, 0.42, 0.0], [0.80, 0.26, 0.26, 0.0]],
}

## Where the pins are, seen from the front. No pin stands less than a coin and a bit from a side
## wall, or a coin would come to rest between them.
static func pins() -> Array[Vector2]:
	var found: Array[Vector2] = []
	for row in PIN_ROWS.size():
		for column: float in PIN_ROWS[row]:
			found.append(Vector2(column * PIN_GAP, PIN_TOP - row * PIN_DROP))
	return found
