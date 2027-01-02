class_name Words
## Everything it says to you while you're playing and straight after. Screens that always say the same thing keep
## their own words.

const DEN: Dictionary[int, String] = {
	2: "Blue slipper", 4: "Baby’s bootee", 6: "Garden clog", 8: "Football boot", 10: "Steel toe-cap", 12: "Plant pot",
	14: "Old wellie", 16: "Good heel", 18: "Left trainer", 20: "Flip-flop", 22: "Duck wellie", 24: "Soaked slipper",
	26: "Walking boot", 28: "Sandal", 30: "Flipper", 32: "Tap shoe", 34: "Bowling shoe", 36: "Other slipper",
}
const COUNT: Array[String] = ["None", "One", "Two", "Three", "Four", "Five"]


static func name_of(place: int) -> String:
	return "Number %d" % Street.no(place)


static func so_far(night: Night) -> String:
	return "%d of %d chicken bones%s" % [night.got, night.five(), ", and a shoe" if night.shoe else ""]


## The shoe, the way you'd say it in the middle of something.
static func shoe(garden: Garden) -> String:
	var said: String = garden.list.shoe[2]
	return said.left(1).to_lower() + said.substr(1)


static func away(night: Night) -> Array[String]:
	var said: Array[String] = []
	var bones := "%d of %d bones" % [night.got, night.five()]
	if night.got == 0:
		bones = "No bones"
	said.append("%s and %s." % [bones, shoe(night.garden)] if night.shoe else "%s, but you left the shoe." % bones)
	if night.nobody_knew():
		said.append("Nobody knew you were there.")
	elif night.woken and not night.garden.dogs.is_empty():
		said.append("The whole street heard the dog.")
	else:
		said.append("They know something’s been in.")
	if night.paws() == 0:
		said.append("It’s three bones for a paw print.")
	return said


static func oi(night: Night) -> String:
	var mouth := ", with a bone in your mouth." if night.got else "."
	match night.seen_by:
		Night.By.DOG:
			return "She only wanted to play. You weren’t to know that."
		Night.By.GUEST:
			return "Seen by somebody holding a drink. They’ll be telling that one all night."
		Night.By.CHAIR:
			return "Seen from a deckchair. She wasn’t all that asleep."
		Night.By.BRICK:
			return "Seen in the torch, next to the brick. That’s what the brick’s for."
	if night.garden.sat_up:
		return "Seen from the bedroom. He’s been sat there since nine" + mouth
	return "Seen from the bedroom, in the light" + mouth


## What you need to know this second, or nothing.
static func urgent(night: Night) -> String:
	for left in night.dog_awake:
		if left > 0.0:
			if night.garden.dogs.size() > 1:
				return "They’re awake. Get off the ground"
			return "%s awake. Get off the ground" % ("Susan’s" if night.garden.no == 8 else "The dog’s")
	if night.stirred > 0.0:
		return "She’s awake. Keep still" if night.hidden else "She’s awake. Get behind something"
	if night.peering > 0.0:
		return "He’s got a torch out. Keep still" if night.hidden else "He’s got a torch out. Get away from the bins"
	for left in night.rocking:
		if left > 0.0:
			return "It’s going to fall. Get away from here"
	for i in night.lit.size():
		if night.lit[i] > 0.0:
			if night.hidden:
				return "Keep still until it goes off"
			return "The bedroom light’s on. Hide" if night.garden.lamps[i].hears else "The light’s come on. Hide"
	return ""


## Something's just happened that's worth a few words.
static func about(what: StringName) -> String:
	return {
		&"cat": "The cat won’t move. She never does",
		&"hen": "That’s the chickens off",
		&"pigeons": "There go the pigeons. Everybody’ll have heard that",
		&"puddle": "That was a puddle",
	}.get(what, "")
