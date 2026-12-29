class_name Machines
## The five machines: what each coin is worth, what each one sells and how it ends. Plain data, in the order
## you play them. Money is in pence. `gives` is what an upgrade changes: see START in config.gd.
##
## The names and lines are the build spec's. The prices are set by `robot/prices.tscn`, which plays each
## machine and finds what makes the waits the length it asks for.

const ALL: Array[Dictionary] = [
	{
		"id": &"falls", "name": "Penny Falls", "coin": 2.0, "gold": "Gold coin",
		"party": {"name": "Tide’s in", "line": "The sea has a go", "takes": 110},
		"hint": "Dad keeps eyeing up the third shelf.",
		"broke": "The third shelf went in. Then it all came out.",
		"upgrades": [
			{"id": &"hopper", "name": "Oil the hopper", "line": "Fills up twice as fast", "cost": 14, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish the coins", "line": "Each one’s worth double", "cost": 24, "gives": {"value": 2.0}},
			{"id": &"heavy", "name": "Heavier tuppences", "line": "They shove harder", "cost": 60, "gives": {"weight": 1.8}},
			{"id": &"dad", "name": "Dad helps", "line": "He drops one when you don’t", "cost": 90, "gives": {"dad": 0.5}},
			{"id": &"duck", "name": "A rubber duck", "line": "Prizes land on the shelf", "cost": 150, "gives": {"prize_every": 40.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 280, "gives": {"handful": 2.0}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 650, "gives": {"stroke": 60.0}},
			{"id": &"tens", "name": "Tenpences", "line": "One in ten pays five times", "cost": 1000, "gives": {"tens": 0.1}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 1100, "gives": {"guards": 1.0}},
			{"id": &"magnet", "name": "Magnet under the shelf", "line": "Highly against the rules", "cost": 1550, "gives": {"magnet": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 1750, "gives": {"value": 4.0}},
			{"id": &"third_shelf", "name": "Third shelf", "line": "Dad says it won’t fit", "cost": 3200, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"mile", "name": "Golden Mile", "coin": 10.0, "gold": "Gold coin",
		"party": {"name": "Switch-on", "line": "Everything pays double", "takes": 120},
		"hint": "Dad’s asking what voltage a tram is.",
		"broke": "The lights went off as far as the lifeboat station.",
		"upgrades": [
			{"id": &"hopper", "name": "New hopper", "line": "Fills up twice as fast", "cost": 100, "gives": {"refill": 2.4}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 260, "gives": {"weight": 1.8}},
			{"id": &"dad", "name": "Dad again", "line": "He’s brought a stool", "cost": 450, "gives": {"dad": 0.6}},
			{"id": &"rock", "name": "Sticks of rock", "line": "New prizes on the shelf", "cost": 900, "gives": {"prize_every": 36.0}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 1400, "gives": {"value": 2.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 2800, "gives": {"handful": 2.0}},
			{"id": &"quick", "name": "Quicker shelf", "line": "More shoves a minute", "cost": 8000, "gives": {"speed": 1.35}},
			{"id": &"gold", "name": "Gold coins", "line": "One in twenty pays 20 times over", "cost": 17000, "gives": {"gold": 0.05}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 35000, "gives": {"guards": 1.0}},
			{"id": &"magnet", "name": "Bigger magnet", "line": "The lights go dim", "cost": 65000, "gives": {"magnet": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 95000, "gives": {"value": 4.0}},
			{"id": &"tram_line", "name": "Run it off the tram line", "line": "What could go wrong", "cost": 250000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"cove", "name": "Treasure Cove", "coin": 50.0, "gold": "Doubloon",
		"party": {"name": "Fire the cannon", "line": "Mind your heads", "takes": 125},
		"hint": "Keith’s gone to find a hosepipe.",
		"broke": "It’s a very small swimming pool now.",
		"upgrades": [
			{"id": &"hopper", "name": "Pirate hopper", "line": "Fills up twice as fast", "cost": 500, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 1300, "gives": {"value": 2.0}},
			{"id": &"dad", "name": "Dad’s mate Keith", "line": "Drops faster than Dad", "cost": 3000, "gives": {"dad": 0.8}},
			{"id": &"parrot", "name": "Plastic parrots", "line": "New prizes", "cost": 8000, "gives": {"prize_every": 32.0}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 18000, "gives": {"weight": 2.0}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 30000, "gives": {"stroke": 64.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 55000, "gives": {"handful": 2.0}},
			{"id": &"gold", "name": "Doubloons", "line": "One in fifteen pays 20 times over", "cost": 135000, "gives": {"gold": 0.07}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 380000, "gives": {"guards": 1.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 680000, "gives": {"handful": 3.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 1450000, "gives": {"value": 4.0}},
			{"id": &"sea_water", "name": "Fill it with sea water", "line": "For the atmosphere", "cost": 4200000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"space", "name": "Space Race", "coin": 200.0, "gold": "Moon money",
		"party": {"name": "Meteor", "line": "It was coming anyway", "takes": 130},
		"hint": "Dad’s found the switch for the gravity.",
		"broke": "Nobody’s sure where the ceiling went.",
		"upgrades": [
			{"id": &"hopper", "name": "Rocket hopper", "line": "Fills up twice as fast", "cost": 1500, "gives": {"refill": 2.4}},
			{"id": &"dad", "name": "Dad in a helmet", "line": "He won’t take it off", "cost": 6000, "gives": {"dad": 1.0}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 16000, "gives": {"value": 2.0}},
			{"id": &"quick", "name": "Quicker shelf", "line": "More shoves a minute", "cost": 35000, "gives": {"speed": 1.35}},
			{"id": &"alien", "name": "Wobbly aliens", "line": "New prizes", "cost": 85000, "gives": {"prize_every": 28.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 180000, "gives": {"handful": 2.0}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 450000, "gives": {"weight": 2.0}},
			{"id": &"gold", "name": "Moon money", "line": "One in twelve pays 20 times over", "cost": 800000, "gives": {"gold": 0.085}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 2400000, "gives": {"guards": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 5000000, "gives": {"value": 4.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 13000000, "gives": {"handful": 3.0}},
			{"id": &"gravity", "name": "Turn off gravity", "line": "Then turn it back on", "cost": 32000000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"big", "name": "The Big Tuppence", "coin": 800.0, "gold": "Lucky sixpence",
		"party": {"name": "Nan’s handbag", "line": "There’s all sorts in there", "takes": 135},
		"hint": "The man from the council’s here with a pen.",
		"broke": "",
		"upgrades": [
			{"id": &"hopper", "name": "The town’s old hopper", "line": "Fills up twice as fast", "cost": 8000, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 26000, "gives": {"value": 2.0}},
			{"id": &"dad", "name": "The whole family", "line": "Everyone drops", "cost": 60000, "gives": {"dad": 1.4}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 200000, "gives": {"handful": 2.0}},
			{"id": &"dog", "name": "Nan’s ornaments", "line": "She wants them back", "cost": 800000, "gives": {"prize_every": 24.0}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 1700000, "gives": {"weight": 2.2}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 3000000, "gives": {"stroke": 70.0}},
			{"id": &"gold", "name": "Lucky sixpences", "line": "One in ten pays 20 times over", "cost": 4500000, "gives": {"gold": 0.1}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 15000000, "gives": {"guards": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 32000000, "gives": {"value": 4.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 90000000, "gives": {"handful": 3.0}},
			{"id": &"arcade", "name": "The arcade", "line": "Deeds, pier and all", "cost": 200000000, "gives": {"end": 1.0}},
		],
	},
]


## The upgrade called `id` on machine number `machine`.
static func find(machine: int, id: StringName) -> Dictionary:
	for upgrade: Dictionary in ALL[machine].upgrades:
		if upgrade.id == id:
			return upgrade
	return {}
