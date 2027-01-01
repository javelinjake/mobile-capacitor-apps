class_name RoomTalk
## What happens when he breaks into somewhere, and what he can do about it.

const ALL := {
	"shelter": ["An air-raid shelter", "Somebody's left it tidy. The lamp's still lit.", "Look under the bed", "Leave it tidy"],
	"railway": ["You've hit the railway", "The driver's asked if you've got a ticket.", "Ride one stop", "Dig under it"],
	"dave": ["You're in Dave's hole", "He'll swap you something, if you like.", "Swap something", "Just say hello"],
	"ship": ["There's a ship down here", "A whole one. Somebody's left the lamp on.", "Ring the bell", "Dig on"],
	"cave": ["A cave with its own weather", "It's raining in here. It's been dry at home for weeks.", "Shelter under a mushroom", "Dig on"],
	"lake": ["There's a lake", "It's got a boat on it. The name's a bit of a surprise.", "Go for a row", "Dig on"],
	"cafe": ["A café", "There's an urn on. It's shut on Mondays.", "Order a tea", "Dig on"],
}


class Outcome:
	var says: String
	var money := 0
	var sound := ""


## He's taken them up on it. `monday` matters to the café and nobody else.
static func say_yes(id: String, game: Game, monday: bool) -> Outcome:
	var made := Outcome.new()
	var much := roundi(12.0 + game.deepest * 1.1)
	match id:
		"shelter":
			made.money = much
			made.says = "A tin with %s in it, and a note saying help yourself."
		"railway":
			made.money = much
			made.says = "You got off at the next stop and walked back. Somebody gave you %s for directions."
		"ship":
			made.money = much
			made.says = "Nobody came. There was %s in the bell."
			made.sound = "bell"
		"cave":
			made.money = roundi(much * 0.7)
			made.says = "It eased off. You found %s in a puddle."
		"lake":
			made.money = much
			made.says = "Twice round and back. There was %s under the seat, and it wasn't yours, but it is now."
		"cafe":
			if monday:
				made.says = "It's Monday."
			else:
				made.money = much
				made.says = "They were so pleased to see somebody that they gave you %s and a bun."
		"dave":
			made.says = _swap(game)
	if made.money > 0:
		game.money += made.money
		made.says = made.says % Style.money(made.money)
	return made


static func say_no(id: String) -> String:
	return {
		"shelter": "Quite right. Somebody might be back.", "railway": "The driver says mind how you go.",
		"dave": "He says he was here first.", "cafe": "You've got a flask.",
	}.get(id, "")


## Dave takes whatever's worth least, and gives back something worth a good deal more. He doesn't seem to know.
static func _swap(game: Game) -> String:
	var worst: Game.Found = null
	for it in game.bucket:
		if not worst or game.worth(it, 0) < game.worth(worst, 0):
			worst = it
	if not worst:
		return "You've got nothing in the bucket, so he gave you half his sandwich."
	var best := ""
	for row: Array in Catalogue.ALL:
		if row[3] <= game.deepest + 15.0 and row[0] != worst.id and (best == "" or row[6] > Catalogue.worth(best)) and not game.found.has(row[0]):
			best = row[0]
	if best == "":
		best = "golden_gnome"
	var gave := Catalogue.title(worst.id).to_lower()
	worst.id = best
	worst.broken = false
	worst.deep = game.deepest
	return "You gave him: %s. He gave you: %s. He thinks he's done well out of it." % [gave, Catalogue.title(best).to_lower()]
