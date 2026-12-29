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
			{"id": &"hopper", "name": "Oil the hopper", "line": "Fills up twice as fast", "cost": 20, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish the coins", "line": "Each one’s worth double", "cost": 30, "gives": {"value": 2.0}},
			{"id": &"heavy", "name": "Heavier tuppences", "line": "They shove harder", "cost": 75, "gives": {"weight": 1.8}},
			{"id": &"dad", "name": "Dad helps", "line": "He drops one when you don’t", "cost": 160, "gives": {"dad": 0.5}},
			{"id": &"duck", "name": "A rubber duck", "line": "Prizes land on the shelf", "cost": 200, "gives": {"prize_every": 40.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 550, "gives": {"handful": 2.0}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 1200, "gives": {"stroke": 60.0}},
			{"id": &"tens", "name": "Tenpences", "line": "One in ten pays five times", "cost": 1300, "gives": {"tens": 0.1}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 1700, "gives": {"guards": 1.0}},
			{"id": &"magnet", "name": "Magnet under the shelf", "line": "Highly against the rules", "cost": 1800, "gives": {"magnet": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 2000, "gives": {"value": 4.0}},
			{"id": &"third_shelf", "name": "Third shelf", "line": "Dad says it won’t fit", "cost": 6500, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"mile", "name": "Golden Mile", "coin": 10.0, "gold": "Gold coin",
		"party": {"name": "Switch-on", "line": "Everything pays double", "takes": 120},
		"hint": "Dad’s asking what voltage a tram is.",
		"broke": "The lights went off as far as the lifeboat station.",
		"upgrades": [
			{"id": &"hopper", "name": "New hopper", "line": "Fills up twice as fast", "cost": 280, "gives": {"refill": 2.4}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 450, "gives": {"weight": 1.8}},
			{"id": &"dad", "name": "Dad again", "line": "He’s brought a stool", "cost": 600, "gives": {"dad": 0.6}},
			{"id": &"rock", "name": "Sticks of rock", "line": "New prizes on the shelf", "cost": 1500, "gives": {"prize_every": 36.0}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 3000, "gives": {"value": 2.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 6500, "gives": {"handful": 2.0}},
			{"id": &"quick", "name": "Quicker shelf", "line": "More shoves a minute", "cost": 18000, "gives": {"speed": 1.35}},
			{"id": &"gold", "name": "Gold coins", "line": "One in twenty pays 20 times over", "cost": 28000, "gives": {"gold": 0.05}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 42000, "gives": {"guards": 1.0}},
			{"id": &"magnet", "name": "Bigger magnet", "line": "The lights go dim", "cost": 48000, "gives": {"magnet": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 55000, "gives": {"value": 4.0}},
			{"id": &"tram_line", "name": "Run it off the tram line", "line": "What could go wrong", "cost": 120000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"cove", "name": "Treasure Cove", "coin": 50.0, "gold": "Doubloon",
		"party": {"name": "Fire the cannon", "line": "Mind your heads", "takes": 125},
		"hint": "Keith’s gone to find a hosepipe.",
		"broke": "It’s a very small swimming pool now.",
		"upgrades": [
			{"id": &"hopper", "name": "Pirate hopper", "line": "Fills up twice as fast", "cost": 2000, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 3500, "gives": {"value": 2.0}},
			{"id": &"dad", "name": "Dad’s mate Keith", "line": "Drops faster than Dad", "cost": 6000, "gives": {"dad": 0.8}},
			{"id": &"parrot", "name": "Plastic parrots", "line": "New prizes", "cost": 20000, "gives": {"prize_every": 32.0}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 40000, "gives": {"weight": 2.0}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 65000, "gives": {"stroke": 64.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 130000, "gives": {"handful": 2.0}},
			{"id": &"gold", "name": "Doubloons", "line": "One in fifteen pays 20 times over", "cost": 160000, "gives": {"gold": 0.07}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 300000, "gives": {"guards": 1.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 450000, "gives": {"handful": 3.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 600000, "gives": {"value": 4.0}},
			{"id": &"sea_water", "name": "Fill it with sea water", "line": "For the atmosphere", "cost": 1900000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"space", "name": "Space Race", "coin": 200.0, "gold": "Moon money",
		"party": {"name": "Meteor", "line": "It was coming anyway", "takes": 130},
		"hint": "Dad’s found the switch for the gravity.",
		"broke": "Nobody’s sure where the ceiling went.",
		"upgrades": [
			{"id": &"hopper", "name": "Rocket hopper", "line": "Fills up twice as fast", "cost": 10000, "gives": {"refill": 2.4}},
			{"id": &"dad", "name": "Dad in a helmet", "line": "He won’t take it off", "cost": 18000, "gives": {"dad": 1.0}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 55000, "gives": {"value": 2.0}},
			{"id": &"quick", "name": "Quicker shelf", "line": "More shoves a minute", "cost": 130000, "gives": {"speed": 1.35}},
			{"id": &"alien", "name": "Wobbly aliens", "line": "New prizes", "cost": 240000, "gives": {"prize_every": 28.0}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 500000, "gives": {"handful": 2.0}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 1000000, "gives": {"weight": 2.0}},
			{"id": &"gold", "name": "Moon money", "line": "One in twelve pays 20 times over", "cost": 1400000, "gives": {"gold": 0.085}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 2100000, "gives": {"guards": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 2600000, "gives": {"value": 4.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 5000000, "gives": {"handful": 3.0}},
			{"id": &"gravity", "name": "Turn off gravity", "line": "Then turn it back on", "cost": 13500000, "gives": {"end": 1.0}},
		],
	},
	{
		"id": &"big", "name": "The Big Tuppence", "coin": 800.0, "gold": "Lucky sixpence",
		"party": {"name": "Nan’s handbag", "line": "There’s all sorts in there", "takes": 135},
		"hint": "The man from the council’s here with a pen.",
		"broke": "",
		"upgrades": [
			{"id": &"hopper", "name": "The town’s old hopper", "line": "Fills up twice as fast", "cost": 50000, "gives": {"refill": 2.4}},
			{"id": &"polish", "name": "Polish", "line": "Worth double", "cost": 95000, "gives": {"value": 2.0}},
			{"id": &"dad", "name": "The whole family", "line": "Everyone drops", "cost": 260000, "gives": {"dad": 1.4}},
			{"id": &"pair", "name": "Two at a time", "line": "Drops a pair", "cost": 1400000, "gives": {"handful": 2.0}},
			{"id": &"dog", "name": "Nan’s ornaments", "line": "She wants them back", "cost": 3000000, "gives": {"prize_every": 24.0}},
			{"id": &"heavy", "name": "Heavier coins", "line": "They shove harder", "cost": 5000000, "gives": {"weight": 2.2}},
			{"id": &"long", "name": "Longer shelf", "line": "It pushes further", "cost": 7500000, "gives": {"stroke": 70.0}},
			{"id": &"gold", "name": "Lucky sixpences", "line": "One in ten pays 20 times over", "cost": 9500000, "gives": {"gold": 0.1}},
			{"id": &"guards", "name": "Block the sides", "line": "Nothing gets lost", "cost": 18000000, "gives": {"guards": 1.0}},
			{"id": &"polish_again", "name": "Polish again", "line": "Double again", "cost": 22000000, "gives": {"value": 4.0}},
			{"id": &"three", "name": "Three at a time", "line": "A proper handful", "cost": 40000000, "gives": {"handful": 3.0}},
			{"id": &"arcade", "name": "The arcade", "line": "Deeds, pier and all", "cost": 85000000, "gives": {"end": 1.0}},
		],
	},
]


## The upgrade called `id` on machine number `machine`.
static func find(machine: int, id: StringName) -> Dictionary:
	for upgrade: Dictionary in ALL[machine].upgrades:
		if upgrade.id == id:
			return upgrade
	return {}
