extends Check
## How he moves, and who notices.


func test_a_trot_sets_the_light_off() -> void:
	var night := stand(2, 8.6)
	var after := until(night, func() -> bool: return night.lights_set_off > 0, 1.0)
	near(after, 0.33, 0.1, "how long a trot takes to set it off")


func test_sneaking_most_of_the_way_across_does_not() -> void:
	var night := stand(2, 8.6)
	run(night, 2.6, 1.0, true)
	same(night.lights_set_off, 0, "lights on")
	yes(night.x > 12.4, "he should be nearly across, and he's at %.1f" % night.x)


func test_sneaking_gives_about_six_seconds() -> void:
	var night := made_up({"light": [[10.0, 1.0, 29.0]]})
	near(until(night, func() -> bool: return night.lights_set_off > 0, 1.0, true), 6.2, 0.4, "how long sneaking takes")


func test_keeping_still_never_does() -> void:
	var night := stand(2, 10.0)
	run(night, 20.0)
	same(night.lights_set_off, 0, "lights on")


func test_the_light_stays_on_for_four_and_a_half_seconds() -> void:
	var night := stand(2, 11.9)
	night.lit[0] = Watch.LIT_FOR
	near(until(night, func() -> bool: return night.lit[0] <= 0.0, 0.0, true), 4.5, 0.15, "how long it's on")


func test_somebody_comes_to_the_window() -> void:
	for awake: bool in [false, true]:
		var night := made_up({"awake": awake, "light": [[10.0, 8.0, 12.0]], "cover": [[9.0, 11.0]]}, 10.0)
		night.lit[0] = 4.0
		near(until(night, func() -> bool: return night.watching > 0.0, 0.0, true), 0.5 if awake else 1.25, 0.08, "how long they take")


func test_behind_the_bush_nobody_sees_you() -> void:
	var night := stand(2, 11.9)
	night.lit[0] = 4.0
	night.watching = 3.0
	run(night, 3.0, 0.0, true)
	same(night.over, Night.Over.NOT_YET, "how it ended")
	same(night.seen, 0.0, "how much they saw")


func test_out_in_the_light_they_do() -> void:
	var night := stand(2, 9.5)
	night.lit[0] = 4.0
	night.watching = 3.0
	near(until(night, func() -> bool: return night.over == Night.Over.SEEN), 0.85, 0.06, "how long it took them")
	same(night.seen_by, Night.By.WINDOW, "who saw him")


func test_landing_on_a_bin_is_loud_and_opens_it() -> void:
	var night := stand(2, 5.3, 1.9)
	night.on = &""
	run(night, 0.6)
	same(night.lids_open, 1, "lids open")
	yes(night.noise > 20.0, "it should be loud, and it's %.0f" % night.noise)


func test_prising_the_lid_up_is_silent() -> void:
	var night := stand(2, 5.3, 1.05, &"bin")
	run(night, 1.2, 0.0, true)
	same(night.lids_open, 1, "lids open")
	yes(night.noise < 1.0, "it should be silent, and it's %.1f" % night.noise)


func test_he_jumps_about_a_metre_and_a_half() -> void:
	var night := stand(2, 2.0)
	var top := 0.0
	for i in 40:
		night.step(0.0, false, true)
		top = maxf(top, night.y)
	near(top, 1.52, 0.05, "the top of a jump")
	yes(top + Moves.REACH > 2.22, "he should be able to get on a shed")
	yes(top + Moves.REACH < 3.1, "but not a kitchen roof")


func test_letting_go_early_gives_a_little_hop() -> void:
	var night := stand(2, 2.0)
	var top := 0.0
	for i in 40:
		night.step(0.0, false, i < 3)
		top = maxf(top, night.y)
	yes(top > 0.3 and top < 1.0, "the top of a hop's %.2f" % top)


func test_a_press_just_before_landing_still_counts() -> void:
	var night := stand(2, 2.0, 0.25)
	night.on = &""
	night.vy = -2.0
	night.step(0.0, false, true)
	same(night.on, &"", "he's not down yet")
	var up := until(night, func() -> bool: return night.vy > 4.0, 0.0, false, true, 0.3)
	yes(up > 0.0, "he should have jumped when he landed")


func test_a_press_just_after_running_off_an_edge_still_counts() -> void:
	var night := stand(2, 7.0, 0.5, &"crate")
	yes(until(night, func() -> bool: return night.on == &"", 1.0) > 0.0, "he should run off the crate")
	night.step(1.0, false, true)
	yes(night.vy > 7.0, "he should have jumped anyway")


func test_sneak_and_jump_together_drops_off_a_fence() -> void:
	var night := stand(2, 9.0, 1.75, &"fence")
	night.step(0.0, true, true)
	run(night, 1.0)
	near(night.y, 0.0, 0.01, "how high he is")


func test_a_noise_of_sixty_wakes_susan_and_she_is_quick() -> void:
	var night := stand(8, 13.5)
	night.noise = 61.0
	var took := until(night, func() -> bool: return night.over == Night.Over.CAUGHT)
	yes(took > 0.0 and took < 0.8, "she took %.2f" % took)
	yes(night.woken, "she woke up")


func test_less_than_that_does_not() -> void:
	var night := stand(8, 13.5)
	night.noise = 59.0
	run(night, 3.0)
	yes(not night.woken, "she shouldn't have woken up")


func test_on_top_of_her_kennel_she_cannot_get_you() -> void:
	var night := stand(8, 15.2, 0.95, &"kennel")
	night.noise = 61.0
	run(night, 3.0)
	same(night.over, Night.Over.NOT_YET, "how it ended")
	yes(night.dog_awake[0] > 0.0, "she's still up")


func test_she_is_on_a_lead() -> void:
	var night := stand(8, 11.0)
	night.noise = 61.0
	for i in 150:
		night.step(0.0, false, false)
		yes(night.dog_x[0] >= 12.0 and night.dog_x[0] <= 18.4, "her lead's not that long: %.1f" % night.dog_x[0])
	same(night.over, Night.Over.NOT_YET, "how it ended")


func test_treading_on_the_cat_is_loud() -> void:
	var night := stand(8, 20.2, 1.75, &"fence")
	yes(until(night, func() -> bool: return night.cat_cross > 0.0, 1.0) > 0.0, "he should have trodden on her")
	yes(night.noise > 40.0, "it should be loud")


func test_going_over_the_cat_is_fine() -> void:
	var night := stand(8, 19.3, 1.75, &"fence")
	run(night, 0.15, 1.0)
	run(night, 1.0, 1.0, false, true)
	yes(night.x > 22.0, "he should be past her")
	same(night.cat_cross, 0.0, "how cross she is")


func test_the_trampoline_goes_higher_than_a_jump() -> void:
	var night := stand(8, 8.9, 2.0)
	night.on = &""
	var top := 0.0
	run(night, 0.35)
	for i in 45:
		night.step(0.0, false, false)
		top = maxf(top, night.y)
	yes(top > 2.3, "the top of a bounce is %.2f" % top)


func test_slow_night_takes_exactly_twice_as_long() -> void:
	var took := []
	for patience: float in [1.0, 2.0]:
		var light := made_up({"light": [[10.0, 1.0, 29.0]]})
		light.patience = patience
		var sneaking := until(light, func() -> bool: return light.lights_set_off > 0, 1.0, true)
		var window := made_up({"light": [[10.0, 1.0, 29.0]], "cover": [[1.0, 3.0]]})
		window.patience = patience
		window.lit[0] = 4.0
		var coming := until(window, func() -> bool: return window.watching > 0.0, 0.0, true)
		var out := made_up({"light": [[10.0, 1.0, 29.0]]})
		out.patience = patience
		out.lit[0] = 4.0
		out.watching = 3.0
		took.append([sneaking, coming, until(out, func() -> bool: return out.over != Night.Over.NOT_YET)])
	for i in 3:
		near(took[1][i], took[0][i] * 2.0, 0.1, ["setting a light off", "coming to the window", "seeing him"][i])


func test_hop_for_me_finishes_number_two_without_jump() -> void:
	var night := Night.new(Garden.number(0))
	night.hops = true
	yes(until(night, func() -> bool: return night.over == Night.Over.AWAY, 1.0, false, false, 40.0) > 0.0 or night.over == Night.Over.AWAY,
			"he should get to the far end, and he's stuck at %.1f, %.1f" % [night.x, night.y])


func test_without_it_he_just_stops_at_the_bin() -> void:
	var night := Night.new(Garden.number(0))
	run(night, 10.0, 1.0)
	same(night.over, Night.Over.NOT_YET, "how it ended")
	yes(night.x < 5.0, "he should be stood at the bin")


func test_the_same_presses_always_end_the_same() -> void:
	var ends := []
	for go in 2:
		var luck := RandomNumberGenerator.new()
		luck.seed = 8
		var night := Night.new(Garden.number(1))
		for i in 200:
			Ways.hold(night, luck.randi_range(0, 9))
		ends.append([night.x, night.y, night.noise, night.got, night.over, night.time])
	same(ends[0], ends[1], "how two goes ended")


func test_a_copy_carries_on_just_the_same() -> void:
	var luck := RandomNumberGenerator.new()
	luck.seed = 3
	for place in Street.many():
		var night := Night.new(Garden.number(place))
		for i in 12:
			Ways.hold(night, luck.randi_range(0, 3))
		var copy := night.copy()
		for i in 30:
			var move := luck.randi_range(0, 9)
			Ways.hold(night, move)
			Ways.hold(copy, move)
		same([copy.x, copy.y, copy.noise, copy.got, copy.over, copy.seen, copy.feel, copy.dog_x],
				[night.x, night.y, night.noise, night.got, night.over, night.seen, night.feel, night.dog_x], "number %d" % Street.no(place))
