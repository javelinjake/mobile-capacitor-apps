extends Check
## The eighteen gardens, and the routes the solver found.


func test_every_garden_can_be_cleaned_out_and_nobody_knows() -> void:
	var ways := Ways.all()
	for place in Street.many():
		var no := Street.no(place)
		if not ways.has(str(no)):
			failures.append("there's no way through number %d yet" % no)
			continue
		var night := Night.new(Garden.number(place))
		for move: int in ways[str(no)]:
			Ways.hold(night, move)
		same(night.over, Night.Over.AWAY, "how number %d ended" % no)
		same(night.got, night.five(), "bones from number %d" % no)
		yes(night.shoe, "the shoe from number %d" % no)
		same(night.paws(), 3, "paws from number %d" % no)


## The timing's slightly off, the way a thumb would be.
func test_with_shaky_thumbs_no_garden_is_easier_than_three_doors_back() -> void:
	var ways := Ways.all()
	var out: Array[int] = []
	for place in Street.many():
		out.append(Ways.shaky(place, ways[str(Street.no(place))]))
	print("        away with shaky thumbs, out of 200: ", out)
	for place in range(3, Street.many()):
		# Fifteen either way’s only luck.
		yes(out[place] <= out[place - 3] + 15, "number %d gets away %d times, and number %d only %d" % [
				Street.no(place), out[place], Street.no(place - 3), out[place - 3]])


func test_there_are_eighteen_and_they_are_all_even() -> void:
	same(Street.many(), 18, "how many")
	for place in Street.many():
		same(Street.no(place), place * 2 + 2, "the number on the gate")


func test_every_garden_makes_sense() -> void:
	for list in Gardens.ALL:
		var garden := Garden.new(list)
		var no: int = list.no
		same(garden.five(), 5, "bones at number %d" % no)
		near(garden.ground_to[-1], garden.wide, 0.001, "where the ground stops at number %d" % no)
		for what: StringName in garden.ground_is + garden.solid_is + garden.ledge_is:
			yes(Loud.LAND.has(what) and Loud.STEP.has(what), "nobody knows how loud %s is" % what)
		for lid in garden.lids:
			same(garden.solid_is[lid], &"bin", "what the lid's on at number %d" % no)
		yes((list.say as String).length() < 90, "the help at number %d's too long" % no)
