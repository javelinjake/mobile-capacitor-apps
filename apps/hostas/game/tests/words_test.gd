extends Check
## What it says.


func test_money() -> void:
	for one: Array in [[0, "0p"], [45, "45p"], [100, "£1.00"], [185, "£1.85"], [1204, "£12.04"]]:
		same(Words.money(one[0]), one[1], str(one[0]))


func test_every_night_has_a_name() -> void:
	same([Words.night(1), Words.night(10), Words.night(21), Words.night(30)], ["Night one", "Night ten", "Night twenty-one", "Night thirty"], "nights")
	same([Words.month(10), Words.month(11), Words.month(20), Words.month(21)], ["May", "June", "July", "August"], "months")


func test_the_morning_says_who_did_what() -> void:
	var tally := Tally.new()
	same(Words.tally(tally, false), "You slept right through it.", "nobody did anything")
	tally.flung = 23
	tally.gone = 15
	tally.furthest = 30.4
	tally.drunk = 7
	tally.hedgehog = 5
	same(Words.tally(tally, false), "You flung 23 and 15 won't be back. Furthest, 30 m. The beer got 7. The hedgehog had 5.", "a busy one")


func test_everything_and_everybody_has_words() -> void:
	for what in Things.ALL:
		yes(Words.THINGS.has(what), String(what))
	for kind in Kinds.ALL:
		yes(Words.WHO.has(kind) and Words.WHO_CARS.has(kind), String(kind))
	for ends: StringName in [&"village", &"open", &"big"]:
		for rank in 5:
			yes(Words.remark(ends, rank) != "", "%s %d" % [ends, rank])


func test_nobody_says_slug_when_theyre_toy_cars() -> void:
	# 1. Set up: a night where everybody helped, with toy cars on.
	var tally := Tally.new()
	for field in Tally.FIELDS:
		tally.set(field, 3)
	# 2. Do one thing: read out everything it could say.
	var said: Array[String] = [Words.tally(tally, true), Words.about(on_night(2).lights_out(), true), Words.slugs(4, true)]
	for what in Words.NEWS:
		said.append(Words.news(what, true))
	for what in Things.ALL:
		said.append(Words.thing(what, true))
	for kind in Words.WHO_CARS:
		said.append_array(Words.who(kind, true))
	for gone: int in [0, 100, 300]:
		said.append(Words.note(gone, true))
	# 3. Check.
	for line in said:
		yes("slug" not in line.to_lower() and "snail" not in line.to_lower(), line)
