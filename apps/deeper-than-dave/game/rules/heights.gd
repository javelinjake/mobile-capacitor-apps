class_name Heights
## Things as tall, or as deep, as the hole. All checked: see docs/products/deeper-than-dave/reference.

## How many metres, and what to say from there on. `true` for the ones worth a fanfare.
const ALL: Array = [
	[0.0, "It's a start.", false],
	[1.6, "You're in over your head.", true],
	[3.0, "You could lose a phone box in it.", false],
	[4.4, "A double-decker bus would fit. On its end, less so.", true],
	[10.0, "That's as deep as a high diving board is high.", true],
	[20.0, "The Angel of the North would fit.", true],
	[30.0, "Still no sign of Australia.", false],
	[40.0, "Deeper than most of the Underground.", false],
	[51.6, "Nelson's Column would fit.", true],
	[58.5, "As deep as the platforms at Hampstead, the deepest on the Underground.", true],
	[75.0, "You've lost sight of the daylight.", false],
	[96.0, "Big Ben's tower would fit, clock and all.", true],
	[111.0, "St Paul's would fit, up to the cross.", true],
	[135.0, "The London Eye would fit. It'd be a tight turn.", true],
	[158.0, "Blackpool Tower would fit.", true],
	[200.0, "It's getting warm.", true],
	[310.0, "The Shard would fit.", true],
	[330.0, "The Eiffel Tower would fit. They'd want it back.", true],
	[500.0, "Half a kilometre. In a back garden.", true],
	[978.0, "Scafell Pike would fit.", true],
	[1085.0, "Snowdon would fit, café and all.", true],
	[1345.0, "Ben Nevis would fit.", true],
	[8849.0, "Everest would fit.", true],
	[12262.0, "Nobody's ever dug deeper than this. Not even in Russia.", true],
	[12742000.0, "That's the other side. It's mostly sea.", true],
]


static func place(deep: float) -> int:
	var at := 0
	for n in ALL.size():
		if deep >= ALL[n][0]:
			at = n
	return at


static func caption(deep: float) -> String:
	return ALL[place(deep)][1]


## Anything to shout about between these two depths, or nothing.
static func passed(from: float, to: float) -> String:
	for each: Array in ALL:
		if each[2] and from < each[0] and to >= each[0]:
			return each[1]
	return ""
