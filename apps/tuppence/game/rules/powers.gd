class_name Powers
## What the prizes standing on top of the machine do. Each prize's own is in prizes.json, under `does` (in
## words) and `gives` (in numbers). Here is what each number means, and how three of them add up.

## These multiply. With nothing on top each is 1.
const TIMES: Array[String] = [
	"worth",       # every coin
	"refill",      # how fast the hopper fills
	"dad",         # how fast Dad drops
	"prizes",      # coins between prizes, so less than 1 is sooner
	"party",       # what the party piece takes to charge, so less is sooner
	"gull",        # what the gull drops
	"dares",       # what Dad pays
	"lucky",       # what your lucky 2p pays
	"gold_pays",   # what a gold coin pays
	"big",         # every coin in a big fall
	"away",        # what Dad makes while you're out
	"away_most",   # how long he'll stay
	"temper",      # what a bang on the glass costs
	"weight",      # how hard coins shove
	"speed",       # how fast the shelf goes
	"stroke",      # how far it goes
	"way",         # what the machine's own trick pays
	"thirteenth",  # every thirteenth coin
	"night", "early", "weekend",
]
## These add. With nothing on top each is 0.
const PLUS: Array[String] = [
	"hopper",      # more coins ready
	"gold",        # the chance of a gold one
	"found",       # the chance a coin pays double
	"spare",       # the chance of an extra coin in a drop
	"sides",       # the share of coins down the sides that still pay
	"sheet",       # coins a second from somebody in a sheet
	"party_fills", # the party piece fills the hopper
]


static func of(standing: Array[int], name: String) -> float:
	var adds := name in PLUS
	var all := 0.0 if adds else 1.0
	for prize in standing:
		var gives: Dictionary = Prizes.find(prize).gives
		if gives.has(name):
			all = all + float(gives[name]) if adds else all * float(gives[name])
	return all


## The ones that mind what time it is. `now` is the phone's date and time.
static func at_this_hour(standing: Array[int], now: Dictionary) -> float:
	if standing.is_empty():
		return 1.0
	var times := 1.0
	if now.hour >= 22 or now.hour < 6:
		times *= of(standing, "night")
	if now.hour >= 5 and now.hour < 9:
		times *= of(standing, "early")
	if now.weekday == Time.WEEKDAY_SATURDAY or now.weekday == Time.WEEKDAY_SUNDAY:
		times *= of(standing, "weekend")
	return times
