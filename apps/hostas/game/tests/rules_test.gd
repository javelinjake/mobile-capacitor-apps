extends Check
## The evening, the throw, the morning and the show.


func test_the_same_luck_gives_the_same_night() -> void:
	# 1. Set up: two summers with the same luck.
	var found: Array[Array] = []
	for i in 2:
		var summer := on_night(8, 8)
		# 2. Do one thing: play a night of each.
		run(summer.lights_out(), 60.0)
		found.append(summer.leaf)
	# 3. Check: the same holes in the same plants.
	same(found[0], found[1], "leaves left")
	yes(found[0].min() < 1.0, "nobody ate anything")


func test_under_twenty_metres_comes_home() -> void:
	var night := quiet(on_night(1))
	same(night.fling(slug(night, Vector2.ZERO), 19.9), Night.Threw.BACK, "19.9 metres")
	run(night, 29.0)
	same(night.slugs.size(), 1, "back in under half a minute")
	yes(night.slugs[0].back, "it came over the fence")


func test_twenty_metres_is_gone_for_good() -> void:
	var night := quiet(on_night(1))
	same(night.fling(slug(night, Vector2.ZERO), 20.0), Night.Threw.GONE, "20 metres")
	run(night, 60.0)
	same(night.slugs.size(), 0, "slugs")


func test_thirty_four_metres_is_a_greenhouse() -> void:
	var summer := on_night(1)
	var night := quiet(summer)
	same(night.fling(slug(night, Vector2.ZERO), 34.0), Night.Threw.SMASH, "34 metres")
	same(summer.pennies, Summer.START - Night.FINE, "in the tin")
	summer.pennies = 20
	night.fling(slug(night, Vector2.ZERO), 40.0)
	same(summer.pennies, 0, "you can't owe anybody")


func test_four_throws_and_your_hands_are_too_slimy() -> void:
	var night := quiet(on_night(1))
	for i in 4:
		var one := slug(night, Vector2(i * 0.2, 3.4))
		yes(night.pick_up(one), "throw %d" % (i + 1))
		night.fling(one, 24.0)
	var fifth := slug(night, Vector2(0.0, 3.4))
	yes(not night.pick_up(fifth), "a fifth straight away")
	same(night.news, [&"slimy"] as Array[StringName], "what it says")
	run(night, Night.SLOW_HANDS + 0.1)
	yes(night.pick_up(fifth), "one more after four seconds")


func test_putting_one_down_uses_nothing() -> void:
	var night := quiet(on_night(1))
	var one := slug(night, Vector2.ZERO)
	night.pick_up(one)
	night.put_down(one, Vector2(2.0, 3.0))
	same(night.grip, Night.GRIP, "throws left")
	same(one.at, Vector2(2.0, 3.0), "where it is")
	same(one.doing, Slug.Doing.CRAWL, "what it's doing")


func test_you_get_it_all_back_until_its_dark() -> void:
	var summer := on_night(1)
	yes(summer.place(&"beer", Vector2(0.0, 3.2)), "put a beer out")
	same(summer.pennies, 160, "after the beer")
	yes(summer.take_back(summer.fresh_at(Vector2(0.1, 3.2))), "changed my mind")
	same(summer.pennies, 220, "after changing my mind")
	summer.place(&"beer", Vector2(0.0, 3.2))
	quiet(summer)
	yes(not summer.take_back(summer.out[0]), "but not in the dark")
	same([summer.pennies, summer.out.size()], [160, 1], "money, and what's out")


func test_you_cant_have_what_you_cant_pay_for_or_havent_met() -> void:
	var summer := on_night(1)
	same(summer.why_not(&"copper"), &"not_yet", "copper on night one")
	summer.pennies = 59
	same(summer.why_not(&"beer"), &"poor", "beer with 59p")
	for i in 3:
		yes(summer.place(&"shells", Vector2(-2.4 + i * 0.6, 3.6)), "eggshell %d" % (i + 1))
	same(summer.why_not(&"shells"), &"none_left", "a fourth")


func test_things_dont_go_on_plants_or_each_other() -> void:
	var summer := on_night(8)
	summer.pennies = 2000
	yes(not summer.place(&"beer", summer.plant_at(0)), "on a plant")
	yes(not summer.place(&"beer", Vector2(4.0, 0.0)), "on the grass")
	yes(summer.place(&"beer", Vector2(0.0, 3.4)), "on the soil")
	yes(not summer.place(&"lettuce", Vector2(0.2, 3.4)), "in the beer")
	yes(summer.place(&"copper", summer.plant_at(0) + Vector2(0.4, 0.2)), "copper near a plant")
	same(summer.out[-1].at, summer.plant_at(0), "goes round it")
	yes(not summer.place(&"copper", summer.plant_at(0)), "and only once")


func test_a_perfect_garden_sells_for_two_pounds_sixty_six() -> void:
	var summer := on_night(1)
	run(quiet(summer), Night.LONG + 0.1)
	same(summer.phase, Summer.Phase.MORNING, "phase")
	same(summer.tally.took, 266, "takings")
	same(summer.pennies, 220 + 266, "in the tin")


func test_leaves_grow_back_faster_from_stalks() -> void:
	var summer := on_night(1)
	run(quiet(summer), Night.LONG + 0.1)
	summer.leaf.assign([0.5, 0.1, 0.95, 1.0, 0.36])
	summer.dawn()
	for i in 5:
		near(summer.leaf[i], [0.63, 0.34, 1.0, 1.0, 0.49][i], 0.0001, summer.plants()[i].name)
	same([summer.night, summer.shells_left], [2, 3], "the night, and eggshells")


func test_fewer_come_when_theres_less_to_eat() -> void:
	var summer := on_night(8)
	var full := summer.how_many()
	summer.leaf.fill(0.1)
	yes(summer.how_many() < full * 0.6, "%d, not %d" % [summer.how_many(), full])


func test_the_judge() -> void:
	for one: Array in [[1.0, Judge.Rank.FIRST], [0.93, Judge.Rank.FIRST], [0.929, Judge.Rank.SECOND], [0.82, Judge.Rank.SECOND], [0.65, Judge.Rank.THIRD], [0.4, Judge.Rank.COMMENDED], [0.39, Judge.Rank.THANKS], [0.0, Judge.Rank.THANKS]]:
		same(Judge.rank(one[0]), one[1], "%d%% of the leaves" % roundi(one[0] * 100))


func test_the_judge_only_looks_at_your_best_three() -> void:
	var summer := on_night(10)
	summer.leaf.assign([0.0, 0.9, 0.1, 1.0, 0.8])
	var best := Judge.best_three(summer)
	same(best.map(func(one: Array) -> int: return one[1]), [3, 1, 4], "which three")
	near(Judge.leaves(best), 0.9, 0.0001, "leaves on them")
