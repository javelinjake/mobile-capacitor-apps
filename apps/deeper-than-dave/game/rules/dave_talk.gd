class_name DaveTalk
## What Dave's got to say for himself.

const AHEAD: Array[String] = [
	"Morning! Found a nice bit of clay.", "Morning. You want to bend your knees.", "Still going, are you?",
	"I'm only doing it for the exercise.", "It's the left-hand side you want to watch.", "My wife says one of us should stop.",
	"Lovely and cool down there.", "Is that your bucket or a cup?", "Don't rush on my account.",
]
const BEHIND: Array[String] = [
	"I was having a rest.", "I've been waiting for a part.", "Oh. Are you still at it?", "I'm going for width.",
	"It's not a race. If it was, I'd be winning.", "I had my cousin round.",
]


class Near:
	var far := 0.0
	var says := ""


static func pick(game: Game, news: String) -> String:
	var dave := game.dave
	if news == "digger":
		return "Morning! I've hired a digger. Just the one."
	if dave.did >= 0.5:
		var did := dave.did
		dave.did = 0.0
		return "Morning! Did %s while you were out." % _about(did)
	if game.trips == 0:
		return ""
	if game.trips == 1:
		return "Digging, are you? Funny. So am I."
	if game.trips == 2:
		return "I'm at %s. Just so you know." % Style.metres(dave.deep)
	var says := AHEAD if dave.deep > game.deepest else BEHIND
	return says[hash(Vector2i(game.seed_, game.trips)) % says.size()]


static func _about(metres: float) -> String:
	const WORDS: Array[String] = ["half a metre", "a metre", "two metres", "three metres"]
	return WORDS[clampi(roundi(metres), 0, 3)]


## Where he can be heard from: his own hole, a good way over to the right, or a place where the two nearly meet.
static func whereabouts(game: Game, from: Vector2) -> Near:
	var made := Near.new()
	for place in Rooms.between(-from.y - 9.0, -from.y + 9.0):
		if place.id == "dave" and not game.rooms.has(place.key):
			made.far = place.middle.distance_to(from + Vector2(0, 0.8))
			var down := from.y - place.middle.y
			made.says = "He's close. Dig right." if absf(down) < 2.0 else "He's close. Down a bit." if down > 0.0 else "He's close. Up a bit."
			return made
	var below := game.dave.deep + from.y
	made.far = 4.5 + absf(below) * 0.6
	var far := maxi(1, roundi(absf(below)))
	made.says = "He's humming. About %s %s you." % ["a metre" if far == 1 else "%d metres" % far, "below" if below > 0.0 else "above"]
	return made
