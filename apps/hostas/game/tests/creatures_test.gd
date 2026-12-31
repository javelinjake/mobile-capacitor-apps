extends Check
## Who comes, and what they're like.


func test_everybody_turns_up_when_they_should() -> void:
	for night: int in [1, 3, 4, 5, 7, 13, 23]:
		var new := Kinds.new_on(night)
		if night == 1:
			same(Kinds.bag(night), Kinds.bag(2), "only the usual on the first two nights")
			continue
		yes(new != &"", "somebody new on night %d" % night)
		var seen: Dictionary[StringName, bool] = {}
		var dark := on_night(night).lights_out()
		while not dark.over:
			dark.step()
			for one in dark.slugs:
				seen[one.kind] = true
		yes(seen.has(new), "%s came on night %d" % [new, night])


func test_a_leopard_slug_eats_the_other_one() -> void:
	var summer := on_night(4)
	var night := quiet(summer)
	slug(night, Vector2(0.0, 3.0))
	slug(night, Vector2(0.5, 3.0), &"leopard")
	run(night, 20.0)
	same([summer.tally.leopard, night.slugs.size()], [1, 1], "eaten, and left")
	yes(&"leopard" in night.news, "it says so")


func test_flinging_the_leopard_slug_is_a_mistake() -> void:
	var summer := on_night(4)
	var night := quiet(summer)
	same(night.fling(slug(night, Vector2.ZERO, &"leopard"), 24.0), Night.Threw.FRIEND, "24 metres")
	same(summer.tally.gone, 0, "doesn't count as one gone")


func test_the_one_underground_comes_up_inside_the_copper() -> void:
	var summer := on_night(13)
	for i in summer.leaf.size():
		put(summer, &"copper", summer.plant_at(i), i)
	var night := quiet(summer)
	var one := night.arrive(&"digger")
	same(one.doing, Slug.Doing.UNDER, "it starts underground")
	yes(night.slug_at(one.at) == null, "you can't pick it up down there")
	run(night, SlugBrain.DIG + 0.1)
	same(one.doing, Slug.Doing.EAT, "then it's eating")
	yes(summer.leaf.min() < 1.0, "with copper round every plant")


func test_the_orange_one_takes_two_throws_and_goes_half_as_far() -> void:
	var night := quiet(on_night(23))
	night.grip = 1.5
	var one := slug(night, Vector2.ZERO, &"orange")
	yes(not night.pick_up(one), "with one throw left")
	same(night.news, [&"two_hands"] as Array[StringName], "what it says")
	night.grip = 4.0
	yes(night.pick_up(one), "with four")
	same(night.fling(one, 38.0), Night.Threw.BACK, "38 metres is only 19")
	same(night.grip, 2.0, "throws left")
	same(night.fling(slug(night, Vector2.ZERO, &"orange"), 41.0), Night.Threw.GONE, "41 is 20 and a half")


func test_the_hedgehog_comes_every_night_and_goes_home() -> void:
	for luck in 5:
		var night := on_night(1, luck).lights_out()
		var here := 0.0
		while not night.over:
			night.step()
			here += Night.STEP if night.hedgehog else 0.0
		yes(here > 25.0 and here < 36.0, "here for %d seconds" % here)


func test_the_hedgehog_eats_the_leopard_slug_and_doesnt_know() -> void:
	var summer := on_night(4)
	var night := quiet(summer)
	night.hedgehog = Hedgehog.new(null)
	slug(night, night.hedgehog.at + Vector2(1.3, 0.0), &"leopard")
	run(night, 6.0)
	same(summer.tally.hedgehog, 1, "eaten")
	yes(&"ate_leopard" in night.news, "it says so")


func test_slugs_go_home_when_theres_nothing_left() -> void:
	var summer := on_night(2)
	summer.leaf.fill(0.0)
	var night := quiet(summer)
	slug(night, Vector2(0.0, 3.0))
	run(night, 40.0)
	same(night.slugs.size(), 0, "slugs")


func test_nobody_eats_while_theyre_in_your_fingers() -> void:
	var summer := on_night(2)
	var night := quiet(summer)
	var one := slug(night, summer.plant_at(0))
	night.step()
	same(one.doing, Slug.Doing.EAT, "it's eating")
	night.pick_up(one)
	var before := summer.leaf[0]
	run(night, 5.0)
	same(summer.leaf[0], before, "how much is left")
