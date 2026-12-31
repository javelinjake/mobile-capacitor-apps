class_name Catalogue
## Everything there is to find, in the order the shelf shows it. Just facts: nothing here knows about the screen.
##
## id, name, what he says about it, how deep it starts and stops turning up, how big it is in the wall (metres
## from its middle), what it's worth against an ordinary find, and what it's a bit of.

const ALL: Array = [
	["teapot", "Teapot", "No lid. No tea either.", 1.0, 16.0, 0.27, 1.0, "kitchen"],
	["boot", "A boot. Left", "Size nine. The right one's about somewhere.", 1.6, 14.0, 0.22, 0.9, "clothes"],
	["coins", "Nine coins", "Nine. You counted twice.", 2.0, 34.0, 0.21, 1.4, "money"],
	["gnome", "Gnome", "He was fishing. He's not now.", 1.2, 11.0, 0.27, 1.1, "garden"],
	["marbles", "Three marbles", "So that's where they went.", 1.0, 10.0, 0.17, 0.8, "toys"],
	["toy_car", "Toy car", "Full service history.", 1.0, 12.0, 0.23, 1.0, "toys"],
	["bone", "A bone", "Somebody's dog is going to be livid.", 1.0, 13.0, 0.23, 0.7, "bones"],
	["jam_jar", "Jam jar", "Strawberry, 1974. Still sealed. Leave it that way.", 1.4, 12.0, 0.18, 0.8, "kitchen"],
	["horseshoe", "Horseshoe", "Lucky. Not for the horse.", 2.4, 26.0, 0.17, 1.1, "metal"],
	["cricket_ball", "Cricket ball", "Somebody hit that a long way.", 1.2, 14.0, 0.14, 0.9, "toys"],
	["trowel", "Somebody's trowel", "They had the same idea.", 2.0, 18.0, 0.23, 0.9, "garden"],
	["specs", "Glasses", "You look very clever.", 1.8, 16.0, 0.19, 1.0, "clothes"],
	["clock", "Alarm clock", "Goes off at six. Nobody knows why.", 3.0, 24.0, 0.21, 1.2, "clocks"],
	["milk_bottle", "Milk bottle", "Note inside says two pints please.", 1.0, 15.0, 0.22, 0.8, "kitchen"],
	["duck", "Rubber duck", "Floats. Not much call for it down here.", 2.6, 22.0, 0.20, 1.1, "toys"],
	["pipe", "Clay pipe", "You don't smoke. It suits you though.", 3.0, 28.0, 0.20, 1.1, "old"],
	["key", "A key", "There'll be a door somewhere.", 4.0, 60.0, 0.20, 1.3, "metal"],
	["jug", "Roman jug", "1,900 years old and it still pours.", 9.0, 48.0, 0.28, 1.6, "roman"],
	["bath", "Bath", "With the plug in. Somebody cared.", 11.0, 60.0, 0.50, 1.9, "kitchen"],
	["car", "Small car", "One careful owner.", 13.0, 90.0, 0.48, 2.2, "wheels"],
	["phone_box", "Phone box", "It rang. Wrong number.", 16.0, 95.0, 0.50, 2.2, "street"],
	["post_box", "Post box", "Last collection half five. Doesn't say which day.", 15.0, 80.0, 0.41, 1.8, "street"],
	["ammonite", "Ammonite", "180 million years old. Doesn't look it.", 7.0, 70.0, 0.21, 1.3, "bones"],
	["shark_tooth", "Shark's tooth", "Best not think about the rest of it.", 6.0, 60.0, 0.20, 1.2, "bones"],
	["umbrella", "Umbrella", "Works perfectly. It's dry down here.", 8.0, 50.0, 0.29, 1.1, "clothes"],
	["suitcase", "Suitcase", "Packed for two weeks in Spain.", 9.0, 70.0, 0.29, 1.3, "clothes"],
	["telly", "Telly", "Only gets the one channel. It's snooker.", 10.0, 75.0, 0.31, 1.5, "wires"],
	["wireless", "Wireless", "Still on. The cricket's not going well.", 8.0, 60.0, 0.24, 1.4, "wires"],
	["cone", "Traffic cone", "Even down here.", 5.0, 400.0, 0.26, 0.8, "street"],
	["bicycle", "Bicycle", "Could do with some air in it. Couldn't we all.", 14.0, 85.0, 0.38, 1.6, "wheels"],
	["anchor", "Anchor", "Forty miles from the sea.", 20.0, 130.0, 0.30, 1.6, "boats"],
	["loo", "Toilet", "Engaged.", 18.0, 110.0, 0.38, 1.6, "kitchen"],
	["helmet", "Roman helmet", "Bit big. He had a big head.", 22.0, 70.0, 0.27, 2.0, "roman"],
	["roman_coin", "Roman coin", "He looks fed up. You would.", 10.0, 60.0, 0.16, 1.7, "roman"],
	["kettle", "Kettle", "You'd only just sat down.", 12.0, 90.0, 0.24, 1.1, "kitchen"],
	["trumpet", "Trumpet", "You had a go. Dave banged on the wall.", 24.0, 120.0, 0.27, 1.6, "music"],
	["viking", "Viking helmet", "They never had horns, actually. This one does.", 28.0, 110.0, 0.27, 2.0, "old"],
	["sword", "Sword", "Came out easily. You're not king, though.", 30.0, 140.0, 0.36, 2.1, "old"],
	["lamp", "Lamp. Still lit", "Who's been topping it up?", 50.0, 200.0, 0.23, 1.8, "wires"],
	["pickaxe", "Pickaxe", "Somebody went home early.", 46.0, 210.0, 0.29, 1.4, "metal"],
	["cage", "Bird cage. Empty", "He got out. Good for him.", 52.0, 180.0, 0.25, 1.5, "old"],
	["chest", "Chest. Empty", "Somebody beat you to it. Dave, probably.", 55.0, 260.0, 0.31, 1.7, "boats"],
	["egg", "An egg", "It's warm. Put it back. No, keep it.", 60.0, 240.0, 0.20, 2.0, "bones"],
	["skull", "Dinosaur's head", "Lovely smile.", 58.0, 260.0, 0.32, 2.4, "bones"],
	["daves_bucket", "Dave's bucket", "It's got his name on. Say nothing.", 100.0, 300.0, 0.27, 1.8, "dave"],
	["door", "A door", "The key fits. There's a wall behind it.", 110.0, 330.0, 0.46, 2.1, "street"],
	["oar", "An oar", "Just the one. That explains the circles.", 105.0, 300.0, 0.44, 1.4, "boats"],
	["bottle", "Message in a bottle", "It says hello. That's it.", 120.0, 380.0, 0.23, 1.8, "boats"],
	["diver", "Diving helmet", "Deep, but not that sort of deep.", 130.0, 360.0, 0.26, 2.1, "boats"],
	["grandfather", "Grandfather clock", "Right twice a day.", 140.0, 400.0, 0.50, 2.2, "clocks"],
	["piano", "Piano", "Flat.", 150.0, 450.0, 0.40, 2.6, "music"],
	["bust", "Marble head", "It's Dave. It can't be Dave.", 165.0, 420.0, 0.29, 2.4, "dave"],
	["right_boot", "The right boot", "Finally. They don't match.", 250.0, 520.0, 0.22, 2.2, "clothes"],
	["crystal", "Big crystal", "Your nan would love it.", 250.0, 1.0e9, 0.25, 2.3, "odd"],
	["ice_cream", "Ice cream", "Still frozen. Somebody's had the flake.", 270.0, 1.0e9, 0.25, 2.0, "odd"],
	["golden_gnome", "Golden gnome", "This is what he was fishing for.", 300.0, 1.0e9, 0.27, 3.0, "garden"],
	["disco", "Disco ball", "There was a party. Nobody said.", 320.0, 1.0e9, 0.21, 2.4, "music"],
	["crown", "Crown", "It's only plastic. It's not plastic.", 350.0, 1.0e9, 0.22, 3.0, "old"],
	["robot", "Small robot", "It said good morning. You said good morning.", 380.0, 1.0e9, 0.26, 2.7, "wires"],
	["saucer", "Flying saucer", "Parked. There's a ticket on it.", 420.0, 1.0e9, 0.33, 3.2, "odd"],
]

## What the museum and the rest ask for, and how they'd say it.
const WANTED := {
	"roman": ["The museum wants", "anything Roman"],
	"toys": ["The school wants", "any old toys"],
	"kitchen": ["The tea room wants", "anything for the kitchen"],
	"garden": ["The allotments want", "anything for the garden"],
	"bones": ["The museum wants", "bones, teeth and shells"],
	"clothes": ["The theatre wants", "anything you can wear"],
	"metal": ["The scrap man wants", "keys, horseshoes and picks"],
	"street": ["The council wants", "its street furniture back"],
	"old": ["The museum wants", "anything properly old"],
	"wheels": ["The garage wants", "anything with wheels"],
	"wires": ["The repair shop wants", "anything that plugs in"],
	"music": ["The band wants", "anything that makes a noise"],
	"boats": ["The sailing club wants", "anything off a boat"],
	"clocks": ["The clock man wants", "clocks"],
	"money": ["The bank wants", "old coins"],
	"dave": ["Dave's wife wants", "anything of Dave's"],
	"odd": ["The university wants", "anything it can't explain"],
}

static var _by_id := {}


static func count() -> int:
	return ALL.size()


static func row(id: String) -> Array:
	if _by_id.is_empty():
		for found: Array in ALL:
			_by_id[found[0]] = found
	return _by_id.get(id, ALL[0])


static func title(id: String) -> String:
	return row(id)[1]


static func line(id: String) -> String:
	return row(id)[2]


static func from(id: String) -> float:
	return row(id)[3]


static func size(id: String) -> float:
	return row(id)[5]


static func worth(id: String) -> float:
	return row(id)[6]


static func family(id: String) -> String:
	return row(id)[7]


static func place(id: String) -> int:
	return ALL.find(row(id))
