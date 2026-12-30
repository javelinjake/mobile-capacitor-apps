class_name Config
## Every number in the rules that isn't a price. Money is in pence, time in seconds.

const TENPENCE_PAYS := 5.0
const GOLD_PAYS := 20.0
const PRIZE_PAYS := 25.0
const LUCKY_PAYS := 10.0
## Each new kind of prize makes every coin worth this much more, for good.
const PRIZE_BONUS := 0.01
## How many prizes can stand on top of the machine, each doing its own small thing.
const ROOM_ON_TOP := 3

## What a new machine starts with. Upgrades raise these. The stroke is how far the shelf slides, in the
## build spec's own measure; `gold` and `tens` are how many in one are special. `trick` is the machine's own:
## lit gaps, what a chest holds, stars, how long a side stays lit, or carriages.
const START := {
	"hopper": 12.0, "refill": 1.2, "handful": 1.0, "value": 1.0, "weight": 1.0, "dad": 0.0,
	"prize_every": 0.0, "stroke": 46.0, "speed": 1.0, "tens": 0.0, "gold": 0.0, "guards": 0.0, "magnet": 0.0, "trick": 0.0, "end": 0.0,
}
const MAGNET_EVERY := 9.0

## This many coins over the front within a second is a big fall.
const BIG_FALL := 20
const BIG_FALL_WITHIN := 1.0
## To be cheered as the biggest yet, it has to beat the last one by this many, or an eighth if that's more.
const BEATS_BY := 3

## The shop shows this many at once.
const OFFERS := 3
## When this many upgrades are left, somebody starts dropping hints about the last one.
const HINTS_AT := 3

## Tapping is tiring, so holding is offered after this much play.
const OFFER_HOLD_AFTER := 300.0
## Holding drops this many a second.
const HOLD_RATE := 4.0

## Dad minds the machine while you're out: from ten minutes, up to four hours, at half the usual rate.
const AWAY_LEAST := 600.0
const AWAY_MOST := 14400.0
const AWAY_SHARE := 0.5

## The party piece turns up with this many upgrades bought. Its "takes" is how many coins charge it, for
## each coin you drop at a time, so it comes round about as often all game.
const PARTY_AT := 2
const DOUBLED_FOR := 15.0

## Banging the glass. Each bang costs it this much temper, and it calms down this much a second.
const BANG := 0.34
const CALMS := 0.045
const SULKS_FOR := 8.0

## The gull: how long between visits, and how long it stays if nobody shoos it.
const GULL_AT := 3
const GULL_EVERY := Vector2(70, 120)
const GULL_STAYS := 14.0
## What it drops when it's shooed, in seconds of what you've been making.
const GULL_PAYS := 14.0

## Dad's dares: how long between them, how long he waits for an answer, and what he pays, in seconds of
## what you've been making. Losing one costs nothing.
const DARE_AT := 4
const DARE_EVERY := Vector2(80, 130)
const DARE_WAITS := 22.0
const DARE_PAYS := 30.0
const DARE_COINS := 6

## Each machine's own way of playing: see coins/way.gd and coins/ways/. `PAYS` is how many times over.
## The Golden Mile: gaps lit at once.
const LAMPS_LIT := 2.0
const LAMP_PAYS := 2.0
## Treasure Cove: what a chest holds, in plain coins, and how many drops until the next one turns up.
const CHEST_PAYS := 60.0
const CHEST_AFTER := 25
## Space Race: how much gravity there is, how hard you can steer, and how long a caught star is gone for.
const SPACE_PULL := 0.08
const SPACE_STEER := 14.0
const STARS := 3.0
const STAR_PAYS := 5.0
const STAR_BACK_IN := 7.0
## The Big Tuppence: how long a coin takes to come down, and how much of the shelf's way out counts as right out.
const COMES_DOWN_IN := 1.7
const MOMENT := 0.22
const ON_TIME_PAYS := 2.0
## The Ghost Train: seconds between trains, how fast it goes, and what each coin aboard adds, up to a limit.
## A coin takes a bit less long to get down to the train than to the shelf.
const TRAIN_EVERY := 11.0
const TRAIN_SPEED := 2.3
const CARRIAGES := 2.0
const GETS_ON_IN := 1.5
const ABOARD_ADDS := 0.1
const ABOARD_MOST := 3.0
