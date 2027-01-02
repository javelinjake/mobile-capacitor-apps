extends Check
## The rules that only some gardens have. Each one's tested for when it should happen, and when it shouldn't.


func test_a_camera_sees_what_it_is_pointing_at() -> void:
	var night := made_up({"light": [[10.0, 9.0, 11.0, {"swing": 4.0, "takes": 8.0}]]}, 13.5)
	# A quarter of the way through its swing it's as far right as it goes, which is where he's sneaking about.
	yes(night.garden.lamps[0].sees(13.5, 0.0, 2.0), "it's pointing at him")
	for i in 150:
		night.step(1.0 if i % 20 < 10 else -1.0, false, false)
	same(night.lights_set_off, 1, "lights on")


func test_a_camera_does_not_see_behind_it() -> void:
	var night := made_up({"light": [[10.0, 9.0, 11.0, {"swing": 4.0, "takes": 8.0}]]}, 5.0)
	yes(not night.garden.lamps[0].sees(6.5, 0.0, 2.0), "it's pointing the other way")
	for i in 90:
		night.step(1.0 if i % 20 < 10 else -1.0, false, false)
	same(night.lights_set_off, 0, "lights on")


func test_music_covers_any_noise() -> void:
	var night := made_up({"music": true, "dogs": [[9.0, 1.0, 20.0]]})
	night.bang(&"bin", 95.0)
	run(night, 1.0)
	same(night.noise, 0.0, "how loud it is")
	yes(not night.woken, "nobody should have woken up")


func test_without_music_it_does_not() -> void:
	var night := made_up({"dogs": [[9.0, 1.0, 20.0]]})
	night.bang(&"bin", 95.0)
	run(night, 1.0)
	yes(night.woken, "the dog should have woken up")


func test_somebody_at_the_party_sees_you_in_front_of_them() -> void:
	var night := made_up({"guests": [[5.0, 9.0, 0.0]]}, 7.5)
	same(night.garden.guests[0].facing(0.0), 1, "which way they're looking")
	var took := until(night, func() -> bool: return night.over == Night.Over.SEEN)
	near(took, Watch.SPOTTED_NEAR, 0.05, "how long it took them")
	same(night.seen_by, Night.By.GUEST, "who saw him")


func test_but_not_behind_them_or_hidden_or_up_high() -> void:
	var behind := made_up({"guests": [[5.0, 15.0, 0.0]]}, 3.0)
	run(behind, 6.0)
	same(behind.seen, 0.0, "how much they saw behind them")
	var hidden := made_up({"guests": [[5.0, 9.0, 0.0]], "cover": [[7.0, 8.0]]}, 7.5)
	run(hidden, 3.0, 0.0, true)
	same(hidden.seen, 0.0, "how much they saw behind the bush")
	var high := made_up({"guests": [[5.0, 9.0, 0.0]], "ledge": [[6.0, 9.0, 2.25, "gazebo", 1.0]]}, 7.5)
	high.y = 2.25
	high.on = &"gazebo"
	run(high, 3.0)
	same(high.seen, 0.0, "how much they saw on the roof")


func test_a_guest_goes_there_and_back() -> void:
	var guest := Garden.number(Street.place(16)).guests[0]
	var least := INF
	var most := -INF
	var last := guest.at(0.0)
	for i in 1200:
		var x := guest.at(i * Night.STEP)
		yes(absf(x - last) < 0.05, "they shouldn't jump about")
		last = x
		least = minf(least, x)
		most = maxf(most, x)
	near(least, guest.from, 0.05, "how far left")
	near(most, guest.to, 0.05, "how far right")


func test_rain_hides_little_noises() -> void:
	var night := made_up({"rain": true, "ground": [[0, 30, "gravel"]]})
	run(night, 2.0, 1.0)
	yes(night.noise < 5.0, "trotting on gravel in the rain should be quiet, and it's %.1f" % night.noise)


func test_rain_does_not_hide_big_ones() -> void:
	var night := made_up({"rain": true})
	night.bang(&"bin", 30.0)
	same(night.noise, 30.0, "how loud a bin is in the rain")


func test_jumping_in_a_puddle_is_loud_and_creeping_through_is_not() -> void:
	var with := {"rain": true, "ground": [[0, 30, "puddle"]]}
	var jumping := made_up(with)
	run(jumping, 1.0, 0.0, false, true)
	yes(jumping.noise > 30.0, "a jump should be loud, and it's %.1f" % jumping.noise)
	var creeping := made_up(with)
	run(creeping, 3.0, 1.0, true)
	yes(creeping.noise < 5.0, "creeping should be quiet, and it's %.1f" % creeping.noise)


func test_you_cannot_tiptoe_through_a_pond() -> void:
	var night := made_up({"ground": [[0, 30, "water"]]})
	run(night, 4.0, 1.0, true)
	yes(night.noise > Loud.WAKE, "it should be loud by now, and it's %.1f" % night.noise)


func test_she_wakes_up_in_her_deckchair_over_forty() -> void:
	var night := made_up({"chair": 10.0}, 8.0)
	night.bang(&"bin", 41.0)
	var took := until(night, func() -> bool: return night.over == Night.Over.SEEN)
	near(took, Watch.EYES + Watch.SPOTTED, 0.1, "how long it took her")
	same(night.seen_by, Night.By.CHAIR, "who saw him")


func test_under_forty_she_sleeps_on() -> void:
	var night := made_up({"chair": 10.0}, 8.0)
	night.bang(&"bin", 39.0)
	run(night, 5.0)
	yes(not night.woken, "she shouldn't have woken up")
	same(night.over, Night.Over.NOT_YET, "how it ended")


func test_she_cannot_see_behind_a_bush() -> void:
	var night := made_up({"chair": 10.0, "cover": [[7.0, 9.0]]}, 8.0)
	night.bang(&"bin", 41.0)
	run(night, 6.0, 0.0, true)
	yes(night.woken, "she woke up")
	same(night.over, Night.Over.NOT_YET, "how it ended")


const BRICK := {"solid": [[10.0, 10.7, 1.05, "bin"]], "lids": [0], "bricks": [[0, 7.0, 14.0]]}


func test_pushing_the_brick_off_brings_him_to_look() -> void:
	var night := made_up(BRICK, 10.3)
	night.y = 1.05
	night.on = &"bin"
	var pushed := until(night, func() -> bool: return night.rocking[0] > 0.0, 0.0, true)
	near(pushed, 0.93, 0.06, "how long it takes to shift")
	same(night.lids_open, 0, "lids open")
	near(until(night, func() -> bool: return night.peering > 0.0), Watch.ROCKS, 0.05, "how long it rocks")
	yes(until(night, func() -> bool: return night.over == Night.Over.SEEN) > 0.0, "he should be seen if he stays put")
	same(night.seen_by, Night.By.BRICK, "who saw him")


func test_if_you_are_gone_before_it_lands_he_sees_nothing() -> void:
	var night := made_up(BRICK, 10.3)
	night.y = 1.05
	night.on = &"bin"
	until(night, func() -> bool: return night.rocking[0] > 0.0, 0.0, true)
	run(night, 1.7, 1.0)
	yes(night.x > 14.0, "he should be well away, and he's at %.1f" % night.x)
	run(night, 5.0)
	same(night.seen, 0.0, "how much he saw")
	yes(night.nobody_knew(), "it doesn't spoil a clean go")


func test_then_the_lid_opens_like_any_other() -> void:
	var night := made_up(BRICK, 10.3)
	night.y = 1.05
	night.on = &"bin"
	night.rocking[0] = -1.0
	run(night, 1.0, 0.0, true)
	same(night.lids_open, 1, "lids open")


func test_chickens_go_off_if_you_rush_them() -> void:
	var night := made_up({"hens": [5.0]})
	run(night, 1.0, 1.0)
	yes(night.noise > Loud.WAKE - 10.0, "they should be loud, and it's %.1f" % night.noise)


func test_chickens_do_not_mind_a_fox_who_creeps() -> void:
	var night := made_up({"hens": [5.0]})
	run(night, 4.0, 1.0, true)
	yes(night.x > 7.0, "he should be past it")
	same(night.hen_cross, 0.0, "how cross it is")


func test_a_bedroom_light_comes_on_for_a_noise() -> void:
	var with := {"light": [[10.0, 1.0, 20.0, {"hears": true}]]}
	var loud := made_up(with)
	loud.bang(&"bin", 61.0)
	run(loud, 0.1)
	same(loud.lights_set_off, 1, "lights on")
	var quick := made_up(with)
	run(quick, 2.0, 1.0)
	same(quick.lights_set_off, 0, "lights on after trotting past quietly")


func test_pigeons_go_up_over_sixty_and_not_under() -> void:
	for how: float in [59.0, 61.0]:
		var night := made_up({"roost": 20.0})
		night.bang(&"cans", how)
		run(night, 0.5)
		same(night.pigeons_gone, how > 60.0, "whether they've gone after a noise of %.0f" % how)
		same(night.nobody_knew(), how < 60.0, "whether it's still a clean go")


func test_a_better_light_gives_four_seconds_of_sneaking() -> void:
	var night := made_up({"sharp": true, "light": [[10.0, 1.0, 29.0]]})
	near(until(night, func() -> bool: return night.lights_set_off > 0, 1.0, true), 4.0, 0.3, "how long sneaking takes")


func test_sat_up_waiting_he_is_always_at_the_window() -> void:
	var night := made_up({"sat_up": true, "awake": true, "light": [[10.0, 1.0, 29.0]]})
	run(night, 10.0)
	yes(night.watching > 0.0, "he should be at the window")
	same(night.over, Night.Over.NOT_YET, "he can't see in the dark")
	night.lit[0] = 4.0
	near(until(night, func() -> bool: return night.over == Night.Over.SEEN), 0.85, 0.06, "how long it took him")
