class_name Words
## What everything says. `cars` is for people who can't look at a slug: the same game, about toy cars.

const NUMBERS: Array[String] = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"]

const THINGS: Dictionary[StringName, Array] = {
	&"beer": ["Beer", "They climb in. Holds seven."],
	&"copper": ["Copper", "Goes round one plant. Most of them turn back."],
	&"shells": ["Eggshells", "Free. Everyone swears by them."],
	&"lettuce": ["Lettuce", "They'll eat this first."],
	&"catfood": ["Cat food", "The hedgehog likes it here."],
	&"worms": ["Tiny worms", "Water them in. Slugs here go off their food."],
	&"grapefruit": ["Grapefruit", "They hide under it. You get them all in the morning."],
	&"wool": ["Wool pellets", "Better than eggshells, it says on the bag."],
	&"pond": ["Pond", "A washing-up bowl. Stays for good. Something might move in."],
	&"ducks": ["Two ducks", "Borrowed for the night. They eat everything."],
}

const WHO: Dictionary[StringName, Array] = {
	&"grey": ["The usual", "Quick, small and always first."],
	&"black": ["The big black one", "Slow. Eats twice as much."],
	&"leopard": ["Leopard slug", "Eats other slugs. Leave him be."],
	&"snail": ["Snail", "Doesn't drink. Comes home."],
	&"baby": ["Little ones", "There's never just one."],
	&"digger": ["The one underground", "Comes up right beside the plant. Copper's no good."],
	&"orange": ["The enormous orange one", "Takes both hands and goes half as far."],
	&"hedgehog": ["The hedgehog", "Eats anything. He doesn't know who's who."],
}
const WHO_CARS: Dictionary[StringName, Array] = {
	&"grey": ["The usual", "Quick, small and always first."],
	&"black": ["The big black one", "Slow. Does twice the damage."],
	&"leopard": ["Breakdown truck", "Takes the others away. Leave him be."],
	&"snail": ["Car with a caravan", "Doesn't drink. Comes home."],
	&"baby": ["Little ones", "There's never just one."],
	&"digger": ["The one underground", "Comes up right beside the plant. Copper's no good."],
	&"orange": ["The enormous orange one", "Takes both hands and goes half as far."],
	&"hedgehog": ["The hedgehog", "Eats anything. Even that."],
}

const NEWS: Dictionary[StringName, String] = {
	&"hedgehog": "Somebody's come through the hole in the fence",
	&"leopard": "The leopard slug's on your side. Leave him be",
	&"ate_leopard": "He's eaten the leopard slug. He doesn't know",
	&"friend": "That one was on your side",
	&"greenhouse": "That was a greenhouse. 50p",
	&"slimy": "Your hands are too slimy",
	&"two_hands": "You'll need both hands for him",
	&"frog": "Something's moved into the washing-up bowl",
	&"ducks": "One of the ducks is having a bit of the plant",
}

const RANKS: Array[String] = ["Thank you for coming", "Highly commended", "Third", "Second", "First"]

const VILLAGE: Array[String] = [
	"They let you help with the chairs.",
	"That's a card, not a rosette. You've put it on the fridge anyway.",
	"A card, a rosette and a cup of tea.",
	"Beaten by Number 8. You've seen what's gone over her fence, so fair enough.",
	"The judge asked what your secret was. You said eggshells.",
]
const OPEN: Array[String] = [
	"One of them was lost. He had some cake anyway.",
	"Somebody asked if it had been a hard winter.",
	"Three people asked what the bowl was for. You said drainage.",
	"There was a queue at the gate, and somebody asked about the eggshells.",
	"They ran out of cake by two. A man from the paper took a picture of Stripy.",
]
const BIG: Array[String] = [
	"You carried the chairs. It was a very big marquee.",
	"A card, in the big marquee. It won't fit on the fridge.",
	"A rosette from the big show. You wore it home on the bus.",
	"Second in the county. The judge had a very good look for holes.",
	"Best in the county. Nobody's asked whose garden it came out of.",
]
const NEXT_DOOR: Array[String] = [
	"Number 8 came home on the Sunday. She's not said anything. She's just stood there.",
	"Number 8 came home on the Sunday. She said it was kind of you to try.",
	"Number 8 came home on the Sunday. She's brought you some fudge.",
	"Number 8 came home on the Sunday. She says it's never looked better, and has she got more slugs than usual?",
]


static func money(pence: int) -> String:
	return "£%d.%02d" % [pence / 100, pence % 100] if pence >= 100 else "%dp" % pence


static func number(many: int) -> String:
	if many < NUMBERS.size():
		return NUMBERS[many] if many > 0 else "nought"
	return "thirty" if many == 30 else "twenty-" + NUMBERS[many - 20]


static func night(many: int) -> String:
	return "Night " + number(many)


## May's bed is nights one to ten, June and July's is eleven to twenty, and August's the rest.
static func month(night_number: int) -> String:
	return "May" if night_number <= 10 else "June" if night_number <= 15 else "July" if night_number <= 20 else "August"


static func slugs(many: int, cars: bool) -> String:
	return "%d %s%s" % [many, "car" if cars else "slug", "" if many == 1 else "s"]


## The line under the night's name, in the dark.
static func about(night_now: Night, cars: bool) -> String:
	var many := night_now.about()
	var rest := "More coming" if night_now.more_coming() else "%d on the way back" % night_now.on_the_way_back() if night_now.on_the_way_back() else "That's the lot"
	return "%s. %s" % [slugs(many, cars), rest]


static func news(what: StringName, cars: bool) -> String:
	var line: String = NEWS.get(what, "")
	return line.replace("leopard slug", "breakdown truck") if cars else line


static func thing(what: StringName, cars: bool) -> String:
	var line: String = THINGS[what][1]
	return line.replace("Slugs here go off their food", "Cars here go off their food") if cars else line


static func why_not(why: StringName) -> String:
	return {&"poor": "You can't afford it", &"none_left": "That's all the eggs you've had", &"got_one": "One's enough"}.get(why, "Not there")


## What the label over a flying slug says.
static func threw(metres: float, how: Night.Threw) -> String:
	return "%d m. %s" % [metres, ["Gone", "He'll be back", "Oh no", "Oh"][how]]


static func who(kind: StringName, cars: bool) -> Array:
	return (WHO_CARS if cars else WHO)[kind]


## One sentence each for you and whoever helped.
static func tally(night_before: Tally, cars: bool) -> String:
	var said: Array[String] = []
	if night_before.flung:
		var back := "%d won't be back" % night_before.gone if night_before.gone else "they'll all be back"
		if night_before.flung == 1:
			said.append("You flung one, %d m." % night_before.furthest)
		else:
			said.append("You flung %d and %s. Furthest, %d m." % [night_before.flung, back, night_before.furthest])
	for one: Array in [["drunk", "The beer got %d."], ["hidden", "There were %d under the grapefruit."], ["hedgehog", "The hedgehog had %d."], ["leopard", "The leopard slug had %d."], ["frog", "The frog had %d."], ["ducks", "The ducks had %d."]]:
		if night_before.get(one[0]):
			said.append((one[1] % night_before.get(one[0])).replace("There were 1 under", "There was one under"))
	if night_before.greenhouses:
		said.append("Greenhouse, 50p." if night_before.greenhouses == 1 else "Greenhouse, %s." % money(night_before.greenhouses * Night.FINE))
	if not said:
		return "You slept right through it."
	var all := " ".join(said)
	return all.replace("The leopard slug", "The breakdown truck") if cars else all


## What the show says about what you brought.
static func show(ends: StringName, leaves: int, heads: int) -> String:
	match ends:
		&"open":
			return "You opened the garden for charity. %d people came, at a pound a head." % heads
		&"big":
			return "Class 3, three hostas in pots, in the marquee. Yours had %d%% of their leaves." % leaves
	return "Class 47, three hostas in pots. Yours had %d%% of their leaves." % leaves


static func remark(ends: StringName, rank: int) -> String:
	return {&"open": OPEN, &"big": BIG}.get(ends, VILLAGE)[rank]


static func neighbour(left: float, cars := false) -> String:
	var said := NEXT_DOOR[0 if left < 0.25 else 1 if left < 0.5 else 2 if left < 0.75 else 3]
	return said.replace("slugs", "cars") if cars else said


## The note on the greenhouse, on the night you find out where they've all been going.
static func note(gone: int, cars: bool) -> String:
	var them := "cars" if cars else "slugs"
	if gone < 40:
		return "Lovely of you to water. Hardly seen a %s all year! x" % them.trim_suffix("s")
	if gone < 180:
		return "Lovely of you to water. There seem to be a few %s about this year. x" % them
	return "Lovely of you to water. I don't know WHERE all these %s have come from. x" % them


static func confession(gone: int) -> String:
	if gone < 1:
		return "You haven't thrown a single one over here. She'd be touched."
	return "You've thrown %d over here since May." % gone
