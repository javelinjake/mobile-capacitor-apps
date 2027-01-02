extends Check
## What it says.


func _away(no: int, got: int, shoe: bool, known := false) -> Night:
	var night := stand(no, 3.0)
	night.got = got
	night.shoe = shoe
	night.over = Night.Over.AWAY
	if known:
		night.lights_set_off = 1
	return night


func test_how_far_youve_got() -> void:
	same(Words.so_far(_away(2, 0, false)), "0 of 5 chicken bones", "nothing yet")
	same(Words.so_far(_away(2, 2, true)), "2 of 5 chicken bones, and a shoe", "and a shoe")


func test_getting_away() -> void:
	same(" ".join(Words.away(_away(2, 5, true))), "5 of 5 bones and one blue slipper. Nobody knew you were there.", "with the lot")
	same(" ".join(Words.away(_away(8, 4, false, true))), "4 of 5 bones, but you left the shoe. They know something’s been in.", "with a light on")
	same(" ".join(Words.away(_away(2, 1, true, true))), "1 of 5 bones and one blue slipper. They know something’s been in. It’s three bones for a paw print.", "with not much")


func test_every_way_of_being_caught_says_something_different() -> void:
	var said: Array[String] = []
	for by: int in Night.By.values():
		var night := stand(6, 3.0)
		night.seen_by = by
		night.got = 2
		if Words.oi(night) not in said:
			said.append(Words.oi(night))
	same(said.size(), Night.By.size() - 1, "everybody but nobody, who's the same as the bedroom")


func test_every_shoe_has_a_short_name_and_a_picture() -> void:
	same(Words.DEN.size(), Street.many(), "how many")
	for place in Street.many():
		var no := Street.no(place)
		yes(Words.DEN.get(no, "").length() in range(4, 16), "number %d's: %s" % [no, Words.DEN.get(no, "")])
		yes(ResourceLoader.exists("res://art/pictures/shoe_%d.png" % no), "a picture of number %d's" % no)


## Nothing that looks typed in a hurry. The engine draws whatever it's given.
func test_everythings_written_properly() -> void:
	var said: Array[String] = []
	for garden in Gardens.ALL:
		said.append_array([garden.who, garden.say, garden.shoe[2]])
	for by: int in Night.By.values():
		for no: int in [2, 8, 14, 18]:
			var night := stand(no, 3.0)
			night.seen_by = by
			said.append(Words.oi(night))
			said.append(Words.urgent(night))
			for i in night.dog_awake.size():
				night.dog_awake[i] = 1.0
			said.append(Words.urgent(night))
	for what: StringName in [&"cat", &"hen", &"pigeons", &"puddle"]:
		said.append(Words.about(what))
	for line in said:
		yes("'" not in line and "\"" not in line and "  " not in line and "—" not in line, line)
		yes(line.length() < 90, "too long: %s" % line)


func test_the_urgent_things_come_first() -> void:
	var night := stand(8, 3.0)
	same(Words.urgent(night), "", "with nothing going on")
	night.lit[0] = 2.0
	same(Words.urgent(night), "The light’s come on. Hide", "a light")
	night.hidden = true
	same(Words.urgent(night), "Keep still until it goes off", "a light, hidden")
	night.dog_awake[0] = 1.0
	same(Words.urgent(night), "Susan’s awake. Get off the ground", "a light and the dog")


func test_help_fits_in_two_lines() -> void:
	var said: Array[String] = ["Hold Sneak to lift the lid quietly", "Sneak and Jump together drops you off a fence"]
	for garden in Gardens.ALL:
		said.append(garden.say)
	for what: StringName in [&"cat", &"hen", &"pigeons", &"puddle"]:
		said.append(Words.about(what))
	for no: int in [6, 8, 18, 30]:
		for hiding in 2:
			var night := stand(no, 3.0)
			night.hidden = hiding == 1
			night.peering = 1.0
			said.append(Words.urgent(night))
			night.stirred = 1.0
			said.append(Words.urgent(night))
			night.dog_awake.fill(1.0)
			said.append(Words.urgent(night))
	for line in said:
		var lines := PlayPage.in_two(line, 304.0).split("\n")
		yes(lines.size() <= 2, "three lines: %s" % line)
		for one in lines:
			yes(PlayPage._wide(one) <= 304.0, "too wide: %s" % one)
