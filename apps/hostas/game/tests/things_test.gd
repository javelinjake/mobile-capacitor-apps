extends Check
## Each thing you can put out does what it should. Two of them shouldn't do anything.

const NIGHTS := 24


## How much of the garden's left, on average, after a night with nobody throwing.
func _left(night: int, put_out: Callable) -> float:
	var found: Array[float] = []
	for luck in NIGHTS:
		var summer := on_night(night, luck)
		put_out.call(summer)
		run(summer.lights_out(), Night.LONG + 0.1)
		found.append(mean(summer.leaf))
	return mean(found)


func _around(summer: Summer, what: StringName, plants: Array, away := 0.95) -> void:
	for i: int in plants:
		var made := put(summer, what, summer.plant_at(i) + Vector2(0.0, -away * summer.plants()[i].size))
		if what == &"copper":
			made.plant = i
			made.at = summer.plant_at(i)


func test_a_beer_holds_seven() -> void:
	var summer := on_night(1)
	put(summer, &"beer", Vector2(0.0, 3.4))
	var night := quiet(summer)
	for i in 10:
		slug(night, Vector2(0.2 + i * 0.01, 3.4))
	run(night, 30.0)
	same([summer.tally.drunk, night.slugs.size()], [7, 3], "drunk, and still about")


func test_snails_dont_drink() -> void:
	var summer := on_night(1)
	put(summer, &"beer", Vector2(0.0, 3.4))
	var night := quiet(summer)
	slug(night, Vector2(0.1, 3.4), &"snail")
	run(night, 20.0)
	same(summer.tally.drunk, 0, "drunk")


func test_a_grapefruit_holds_eight_and_they_stay_there() -> void:
	var summer := on_night(11)
	put(summer, &"grapefruit", Vector2(-2.5, 3.6))
	var night := quiet(summer)
	for i in 10:
		var one := slug(night, Vector2(-2.3 + i * 0.01, 3.6))
		one.doing = Slug.Doing.HIDING
		one.after = summer.out[0]
	run(night, 20.0)
	same([summer.tally.hidden, night.slugs.size()], [8, 2], "hiding, and still about")


func test_copper_turns_back_nearly_nine_in_ten() -> void:
	var turned := 0
	for luck in 200:
		var summer := on_night(3, luck)
		put(summer, &"copper", summer.plant_at(2), 2)
		var night := quiet(summer)
		var one := slug(night, summer.plant_at(2) + Vector2(0.0, 1.3))
		one.plant = 2
		one.dir = Vector2.UP
		for i in 150:
			night.step()
			if one.doing in [Slug.Doing.TURNED, Slug.Doing.EAT] or one.past:
				break
		turned += int(one.doing == Slug.Doing.TURNED)
	near(turned / 200.0, Things.COPPER_WORKS, 0.06, "%d of 200" % turned)


func test_copper_lasts_four_nights_or_fourteen_slugs() -> void:
	var summer := on_night(3)
	put(summer, &"copper", summer.plant_at(0), 0)
	for i in 3:
		run(quiet(summer), Night.LONG + 0.1)
		summer.dawn()
		same(summer.out.size(), 1, "still there after %d" % (i + 1))
	run(quiet(summer), Night.LONG + 0.1)
	summer.dawn()
	same(summer.out.size(), 0, "gone after four")
	put(summer, &"copper", summer.plant_at(0), 0).used = 15.0
	run(quiet(summer), Night.LONG + 0.1)
	summer.dawn()
	same(summer.out.size(), 0, "or worn out")


func test_eggshells_make_no_difference_worth_having() -> void:
	var without := _left(1, func(_summer: Summer) -> void: pass)
	var with := _left(1, func(summer: Summer) -> void: _around(summer, &"shells", [0, 1, 2]))
	near(with, without, 0.04, "%d%% of the leaves without, %d%% with" % [without * 100, with * 100])


func test_wool_pellets_make_no_difference_either() -> void:
	var without := _left(12, func(_summer: Summer) -> void: pass)
	var with := _left(12, func(summer: Summer) -> void: _around(summer, &"wool", [0, 1, 2]))
	near(with, without, 0.04, "%d%% of the leaves without, %d%% with" % [without * 100, with * 100])


func test_everything_else_helps() -> void:
	# Each on the first night you can have it, against the same nights without. Nobody's throwing.
	for what: StringName in [&"beer", &"lettuce", &"catfood", &"worms", &"grapefruit", &"pond", &"ducks"]:
		var night: int = Things.ALL[what].from
		var without := _left(night, func(_summer: Summer) -> void: pass)
		var with := _left(night, func(summer: Summer) -> void:
			_around(summer, what, [2] if what in [&"catfood", &"pond", &"ducks", &"worms"] else [0, 2, 3])
			summer.out[-1].nights_in = 3
		)
		yes(with > without + 0.01, "%s: %d%% without, %d%% with" % [what, without * 100, with * 100])


func test_copper_helps_the_plant_its_round() -> void:
	var found: Array[float] = []
	for ringed in 2:
		var left: Array[float] = []
		for luck in NIGHTS:
			var summer := on_night(4, luck)
			if ringed:
				put(summer, &"copper", summer.plant_at(2), 2)
			run(summer.lights_out(), Night.LONG + 0.1)
			left.append(summer.leaf[2])
		found.append(mean(left))
	yes(found[1] > found[0] + 0.1, "%d%% without, %d%% with" % [found[0] * 100, found[1] * 100])


func test_the_frog_takes_three_nights_to_find_it_and_eats_four() -> void:
	var summer := on_night(14)
	put(summer, &"pond", Vector2(0.1, 0.4))
	for i in 3:
		var night := quiet(summer)
		same(night.frogs.size(), 0, "frogs on night %d" % (i + 1))
		run(night, Night.LONG + 0.1)
		summer.dawn()
	var night := quiet(summer)
	same(night.frogs.size(), 1, "frogs after three nights")
	for i in 8:
		slug(night, Vector2(0.4, 1.0)).doing = Slug.Doing.EAT
	run(night, 60.0)
	same(summer.tally.frog, 4, "eaten")
	same(summer.out.size(), 1, "the pond's still there")


func test_you_only_get_one_pond_and_one_pair_of_ducks() -> void:
	var summer := on_night(24)
	summer.pennies = 5000
	for what: StringName in [&"pond", &"ducks"]:
		yes(summer.place(what, Vector2(0.4, 3.4) if what == &"pond" else Vector2(2.7, 3.9)), "one %s" % what)
		same(summer.why_not(what), &"got_one", "another %s" % what)


func test_ducks_eat_everything_and_a_bit_of_one_plant() -> void:
	var summer := on_night(22)
	put(summer, &"ducks", Vector2(0.4, 3.4))
	var night := quiet(summer)
	same(night.ducks.size(), 2, "ducks")
	slug(night, Vector2(0.4, 2.6), &"snail")
	run(night, 10.0)
	same(summer.tally.ducks, 1, "eaten")
	run(night, 70.0)
	var bitten := summer.leaf.filter(func(left: float) -> bool: return left < 1.0)
	same(bitten.size(), 1, "plants with a bit gone")
	near(bitten[0], 1.0 - Duck.PLANT_BIT, 0.01, "what's left of it")
