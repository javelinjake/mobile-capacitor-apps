class_name Machines
## The six machines: what each coin is worth, what each one sells and how it ends. Plain data, in the order
## you play them. Money is in pence. `gives` is what an upgrade changes: see START in config.gd. `way` is how
## it plays: see coins/way.gd. `by` is there when the party piece is earned some other way than by winning coins.
##
## The first five's names and lines are mostly the build spec's. The prices are set by `robot/prices.tscn`, which plays each
## machine and finds what makes the waits the length it asks for.

const ALL: Array[Dictionary] = [
	{
		"id": &"falls", "name": "Penny Falls", "way": &"plain", "coin": 2.0, "gold": "Gold coin",
		"party": {"name": "Tide’s in", "line": "The sea has a go", "takes": 110},
		"hint": "Dad keeps eyeing up the third shelf.",
		"broke": "The third shelf went in. Then it all came out.",
		"upgrades": [
			{"id": &"hopper", "name": "Oil the hopper", "line": "Fills up twice as fast", "cost": 20, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish the coins", "line": "Each one’s worth double", "cost": 28, "gives": {"value": 2.0}},
			{"id": &"heavy", "name": "Heavier tuppences", "line": "They shove harder", "cost": 75, "gives": {"weight": 1.8}},
			{"id": &"dad", "name": "Dad helps", "line": "He drops one when you don’t", "cost": 150, "gives": {"dad": 0.5}},
			{"id": &"duck", "name": "A rubber duck", "line": "Prizes land on the shelf", "cost": 240, "gives": {"prize_every": 40.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 550, "gives": {"handful": 2.0}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 1000, "gives": {"stroke": 60.0}},
			{"id": &"tens", "name": "Tenpences", "line": "One in ten pays five times", "cost": 1400, "gives": {"tens": 0.1}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 1800, "gives": {"guards": 1.0}},
			{"id": &"magnet", "name": "Magnet under the shelf", "line": "Highly against the rules", "cost": 2000, "gives": {"magnet": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 2300, "gives": {"value": 4.0}},
			{"id": &"third_shelf", "name": "Third shelf", "line": "Dad says it won’t fit", "cost": 4500, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"mile", "name": "Golden Mile", "way": &"street", "coin": 10.0, "gold": "Gold coin",
		"party": {"name": "Switch-on", "line": "Everything pays double", "takes": 30, "by": "lamps"},
		"hint": "Dad’s asking what voltage a tram is.",
		"broke": "The lights went off as far as the lifeboat station.",
		"upgrades": [
			{"id": &"hopper", "name": "New hopper", "line": "Fills up twice as fast", "cost": 300, "gives": {"refill": 2.4}},
			{"id": &"lamps", "name": "More lamps", "line": "Three gaps lit, not two", "cost": 650, "gives": {"trick": 3.0}},
			{"id": &"dad", "name": "Dad again", "line": "He’s brought a stool", "cost": 1000, "gives": {"dad": 0.6}},
			{"id": &"rock", "name": "Sticks of rock", "line": "New prizes on the shelf", "cost": 3000, "gives": {"prize_every": 36.0}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 6500, "gives": {"value": 2.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 9500, "gives": {"handful": 2.0}},
			{"id": &"quick", "name": "Quicker shelf", "line": "More shoves a minute", "cost": 30000, "gives": {"speed": 1.35}},
			{"id": &"gold", "name": "Gold coins", "line": "One in twenty pays 20 times over", "cost": 40000, "gives": {"gold": 0.05}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 70000, "gives": {"guards": 1.0}},
			{"id": &"magnet", "name": "Bigger magnet", "line": "The lights go dim", "cost": 70000, "gives": {"magnet": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 85000, "gives": {"value": 4.0}},
			{"id": &"tram_line", "name": "Run it off the tram line", "line": "What could go wrong", "cost": 190000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"cove", "name": "Treasure Cove", "way": &"chest", "coin": 50.0, "gold": "Doubloon",
		"party": {"name": "Fire the cannon", "line": "Mind your heads", "takes": 125},
		"hint": "Keith’s gone to find a hosepipe.",
		"broke": "It’s a very small swimming pool now.",
		"upgrades": [
			{"id": &"hopper", "name": "Pirate hopper", "line": "Fills up twice as fast", "cost": 2100, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 6500, "gives": {"value": 2.0}},
			{"id": &"dad", "name": "Dad’s mate Keith", "line": "Drops faster than Dad", "cost": 7000, "gives": {"dad": 0.8}},
			{"id": &"parrot", "name": "Plastic parrots", "line": "New prizes", "cost": 50000, "gives": {"prize_every": 32.0}},
			{"id": &"chest", "name": "Bigger chests", "line": "They hold twice as much", "cost": 75000, "gives": {"trick": 2.0}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 110000, "gives": {"stroke": 64.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 190000, "gives": {"handful": 2.0}},
			{"id": &"gold", "name": "Doubloons", "line": "One in fifteen pays 20 times over", "cost": 300000, "gives": {"gold": 0.07}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 450000, "gives": {"guards": 1.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 650000, "gives": {"handful": 3.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 850000, "gives": {"value": 4.0}},
			{"id": &"sea_water", "name": "Fill it with sea water", "line": "For the atmosphere", "cost": 2200000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"space", "name": "Space Race", "way": &"float", "coin": 200.0, "gold": "Moon money",
		"party": {"name": "Meteor", "line": "It was coming anyway", "takes": 130},
		"hint": "Dad’s found the switch for the gravity.",
		"broke": "Nobody’s sure where the ceiling went.",
		"upgrades": [
			{"id": &"hopper", "name": "Rocket hopper", "line": "Fills up twice as fast", "cost": 17000, "gives": {"refill": 2.4}},
			{"id": &"dad", "name": "Dad in a helmet", "line": "He won’t take it off", "cost": 45000, "gives": {"dad": 1.0}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 150000, "gives": {"value": 2.0}},
			{"id": &"quick", "name": "Quicker shelf", "line": "More shoves a minute", "cost": 300000, "gives": {"speed": 1.35}},
			{"id": &"alien", "name": "Wobbly aliens", "line": "New prizes", "cost": 400000, "gives": {"prize_every": 28.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 900000, "gives": {"handful": 2.0}},
			{"id": &"stars", "name": "More stars", "line": "Five to catch, not three", "cost": 1700000, "gives": {"trick": 5.0}},
			{"id": &"gold", "name": "Moon money", "line": "One in twelve pays 20 times over", "cost": 2300000, "gives": {"gold": 0.085}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 4000000, "gives": {"guards": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 4000000, "gives": {"value": 4.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 10000000, "gives": {"handful": 3.0}},
			{"id": &"gravity", "name": "Turn off gravity", "line": "Then turn it back on", "cost": 20000000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"big", "name": "The Big Tuppence", "way": &"shelves", "coin": 800.0, "gold": "Lucky sixpence",
		"party": {"name": "Nan’s handbag", "line": "There’s all sorts in there", "takes": 135},
		"hint": "The man from the council’s here with a pen.",
		"broke": "",
		"upgrades": [
			{"id": &"hopper", "name": "The town’s old hopper", "line": "Fills up twice as fast", "cost": 55000, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 160000, "gives": {"value": 2.0}},
			{"id": &"dad", "name": "The whole family", "line": "Everyone drops", "cost": 350000, "gives": {"dad": 1.4}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 2000000, "gives": {"handful": 2.0}},
			{"id": &"dog", "name": "Nan’s ornaments", "line": "She wants them back", "cost": 4500000, "gives": {"prize_every": 24.0}},
			{"id": &"moment", "name": "A bit of give", "line": "Each side stays lit for longer", "cost": 5500000, "gives": {"trick": 1.5}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 11000000, "gives": {"stroke": 70.0}},
			{"id": &"gold", "name": "Lucky sixpences", "line": "One in ten pays 20 times over", "cost": 11000000, "gives": {"gold": 0.1}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 18000000, "gives": {"guards": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 22000000, "gives": {"value": 4.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 40000000, "gives": {"handful": 3.0}},
			{"id": &"arcade", "name": "The arcade", "line": "Deeds, pier and all", "cost": 85000000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"ghost", "name": "Ghost Train", "way": &"train", "coin": 2000.0, "gold": "Old sovereign",
		"party": {"name": "Boo", "line": "Everything jumps", "takes": 130},
		"hint": "Keith’s asked what this lever does.",
		"broke": "The train’s in the sea. The ghost got off first.",
		"upgrades": [
			{"id": &"hopper", "name": "Creaky hopper", "line": "Fills up twice as fast", "cost": 170000, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Dust the coins", "line": "Worth double", "cost": 340000, "gives": {"value": 2.0}},
			{"id": &"dad", "name": "Dad in a sheet", "line": "He’s cut eye holes. In the good one", "cost": 500000, "gives": {"dad": 1.4}},
			{"id": &"ghost", "name": "Little ghosts", "line": "New prizes. They glow", "cost": 2800000, "gives": {"prize_every": 24.0}},
			{"id": &"carriage", "name": "Another carriage", "line": "More room on the train", "cost": 5000000, "gives": {"trick": 3.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 6000000, "gives": {"handful": 2.0}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 14000000, "gives": {"weight": 2.2, "stroke": 70.0}},
			{"id": &"gold", "name": "Old sovereigns", "line": "One in ten pays 20 times over", "cost": 16000000, "gives": {"gold": 0.1}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 25000000, "gives": {"guards": 1.0}},
			{"id": &"polish_again", "name": "Dust them again", "line": "Double again", "cost": 28000000, "gives": {"value": 4.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 80000000, "gives": {"handful": 3.0}},
			{"id": &"brakes", "name": "Take the brakes off", "line": "They only slow it down", "cost": 200000000, "gives": {"end": 1.0}},
		],
	},
]


## The upgrade called `id` on machine number `machine`.
static func find(machine: int, id: StringName) -> Dictionary:
	for upgrade: Dictionary in ALL[machine].upgrades:
		if upgrade.id == id:
			return upgrade
	return {}
