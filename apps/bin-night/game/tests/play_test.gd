extends Check
## The real thing, played with fingers on the real buttons.

var player: Player


func _open(size := Vector2i(390, 844)) -> Main:
	player = Player.new()
	add_child(player)
	await player.start(size)
	return player.main


func _into(place: int) -> Night:
	player.main.settings.any_garden = true
	player.main.play(place)
	await player.settle()
	player.main.get_on()
	return player.main.night


## Gets in and out of these gardens the way the solver did, with the buttons.
func _clean_out(places: Array) -> void:
	await _open()
	for place: int in places:
		var no := Street.no(place)
		await _into(place)
		await player.follow(player.way_through(no))
		var night := player.main.night
		same([night.over, night.got, night.shoe, night.nobody_knew()], [Night.Over.AWAY, night.five(), true, true], "number %d: away, bones, shoe, and nobody knew" % no)
		while player.main._page is PlayPage:
			await player.wait(1)
		yes(player.main._page is AwayPage, "number %d: it says how you did" % no)
		same([player.main.game.best[place], player.main.game.shoes[place]], [3, true], "number %d: and keeps it" % no)
	await player.stop()


func test_gardens_2_to_10_with_the_buttons() -> void:
	await _clean_out(range(0, 5))


func test_gardens_12_to_18_with_the_buttons() -> void:
	await _clean_out(range(5, 9))


func test_gardens_20_to_28_with_the_buttons() -> void:
	await _clean_out(range(9, 14))


func test_gardens_30_to_36_with_the_buttons() -> void:
	await _clean_out(range(14, 18))


func test_the_first_go_goes_straight_to_number_2_and_then_the_street() -> void:
	# 1. Set up: a new game.
	var main := await _open()
	yes(main._page is TitlePage, "the front page")
	# 2. Do one thing: press the button, get away, and go next door.
	yes(await player.press("Over the fence"), "the button")
	same([main._page is PlayPage, main.place], [true, 0], "straight into number 2")
	main.night.x = main.night.garden.wide - 0.4
	while main._page is PlayPage:
		await player.wait(1)
	yes(await player.press("Next door"), "next door")
	# 3. Check: number 4, and the front page goes to the street from now on.
	same([main._page is PlayPage, main.place], [true, 1], "number 4")
	main.show_title()
	await player.settle()
	await player.press("Over the fence")
	yes(main._page is StreetPage, "the street")
	await player.stop()


func test_the_shop_comes_up_once_after_number_6() -> void:
	var main := await _open()
	for place in 3:
		main.game.best[place] = 1
	await _into(2)
	main.settings.any_garden = false
	main.go(AwayPage.new())
	await player.press("Next door")
	yes(main._page is BuyPage, "the first time")
	await player.press("Not tonight")
	yes(main._page is StreetPage, "not tonight")
	main.settings.any_garden = true
	await _into(2)
	main.settings.any_garden = false
	main.go(AwayPage.new())
	await player.press("Next door")
	yes(main._page is StreetPage, "never again by itself")
	await player.press("Number 8")
	yes(main._page is BuyPage, "but it does if you ask for number 8")
	main.shop.mood = "no signal"
	await player.press("£3.99, once")
	yes("You’ve not been charged" in player.reads(), "it says so if it can't get through")
	main.shop.mood = "yes"
	await player.press("£3.99, once")
	yes(main._page is StreetPage and main.game.bought, "bought")
	await player.press("Number 8")
	same([main._page is PlayPage, main.place], [true, 3], "in")
	await player.stop()


func test_money_never_comes_up_in_a_garden() -> void:
	await _open()
	await _into(2)
	yes("£" not in player.reads(), "playing")
	player.main.pause()
	await player.settle()
	yes("£" not in player.reads(), "stopped")
	await player.stop()


func test_closing_it_half_way_keeps_nothing_but_how_youve_done() -> void:
	var main := await _open()
	await _into(0)
	await player.follow(player.way_through(2))
	while main._page is PlayPage:
		await player.wait(1)
	await _into(1)
	await player.follow(player.way_through(4), 3.0)
	yes(main.night.got > 0, "got something")
	await player.open_again()
	main = player.main
	yes(main._page is TitlePage, "back at the front")
	same([main.game.best[0], main.game.best[1], main.game.shoes_had()], [3, -1, 1], "paws and shoes")
	await player.stop()


## ---- Fingers ----


func test_a_tap_too_quick_to_see_still_jumps() -> void:
	await _open()
	var night := await _into(0)
	night.x = 3.0
	night.y = 0.0
	night.on = &"grass"
	night.late = 0.0
	await player.wait(4)
	player.touch(0, player.where("jump"), true)
	player.touch(0, player.where("jump"), false)
	await player.wait(6)
	yes(night.y > 0.2, "off the ground, at %s" % night.y)
	await player.stop()


func test_two_thumbs_and_a_thumb_on_two() -> void:
	await _open()
	await _into(0)
	var pads := player.pads()
	player.touch(0, player.where("right"), true)
	player.touch(1, player.where("sneak"), true)
	same([pads.go(), pads.sneak()], [1.0, true], "two thumbs")
	player.touch(0, player.where("right"), false)
	same([pads.go(), pads.sneak()], [0.0, true], "one lets go")
	player.touch(1, player.where("sneak"), false)
	var between := player.where("sneak").lerp(player.where("jump"), pads.wide["sneak"] / (pads.wide["sneak"] + pads.wide["jump"]))
	player.touch(2, between, true)
	yes(pads.sneak() and pads.take_jump(), "one thumb on both")
	player.touch(2, between, false)
	yes(not pads.sneak() and not pads.take_jump(), "and off both")
	await player.stop()


func test_a_thumb_can_slide_from_one_arrow_to_the_other() -> void:
	await _open()
	await _into(0)
	var pads := player.pads()
	player.touch(0, player.where("left"), true)
	same(pads.go(), -1.0, "left")
	player.drag(0, player.where("right"))
	same(pads.go(), 1.0, "slid to right")
	player.drag(0, player.where("right") + Vector2(40, -40))
	same(pads.go(), 1.0, "a bit off it")
	player.drag(0, player.where("right") + Vector2(90, -300))
	same(pads.go(), 0.0, "right off it")
	await player.stop()


func test_just_missing_a_button_still_counts() -> void:
	for size: Vector2i in [Vector2i(360, 640), Vector2i(390, 844), Vector2i(800, 1280)]:
		await _open(size)
		await _into(0)
		for name in Pads.NAMES:
			for off: Vector2 in [Vector2(0, 46), Vector2(0, -46)]:
				player.touch(0, player.where(name) + off, true)
				yes(player.pads()._held(name), "%s on %s" % [name, size])
				player.touch(0, player.where(name) + off, false)
		await player.stop()


func test_nothings_still_pressed_after_stopping() -> void:
	var main := await _open()
	await _into(0)
	player.touch(0, player.where("right"), true)
	await player.wait(10)
	player.touch(1, player.where(Pads.PAUSE), true)
	await player.settle()
	yes(main._page is PausePage, "stopped")
	var x := main.night.x
	await player.wait(30)
	same(main.night.x, x, "and he's kept still")
	await player.press("Carry on")
	same(player.pads().go(), 0.0, "nothing's pressed")
	await player.stop()


func test_left_handed_swaps_them_round() -> void:
	var main := await _open()
	main.settings.left_handed = true
	await _into(0)
	var at := player.pads().at
	yes(at.jump.x < at.sneak.x and at.sneak.x < at.left.x and at.left.x < at.right.x, "jump, sneak, left, right")
	await player.stop()


func test_buttons_go_where_theyre_dragged_and_stay_there() -> void:
	var main := await _open()
	main.show_settings()
	main.settings.big_buttons = true
	main.move_buttons()
	await player.wait(2)
	var pads: Pads = (main._page as MovePage).pads
	var to := pads.at.jump + Vector2(-60, -90)
	player.touch(0, pads.at.jump, true)
	player.drag(0, to)
	player.touch(0, to, false)
	await player.press("That’ll do")
	await player.open_again()
	await _into(0)
	yes(player.pads().at.jump.distance_to(to) < 1.0, "it's at %s, not %s" % [player.pads().at.jump, to])
	player.main.settings.big_buttons = false
	player.pads().lay_out()
	yes(player.pads().at.jump.distance_to(to) > 20.0, "and back where it was with bigger buttons off")
	await player.stop()


## ---- The rest ----


func test_slow_night_and_hopping_work_from_the_moment_theyre_switched_on() -> void:
	var main := await _open()
	var night := await _into(0)
	main.pause()
	main.show_settings()
	await player.wait(2)
	await player.press("Slow night")
	await player.press("Hop for me")
	same([night.patience, night.hops], [2.0, true], "on")
	await player.stop()


func test_back_always_goes_somewhere_sensible() -> void:
	var main := await _open()
	same(main._page.back(), false, "the front page closes the game")
	for one: Array in [[StreetPage, TitlePage], [BuyPage, StreetPage], [PausePage, PlayPage], [AwayPage, StreetPage], [OiPage, StreetPage]]:
		await _into(0)
		main.go(one[0].new())
		await player.settle()
		yes(main._page.back(), "%s" % one[0].get_global_name())
		await player.settle()
		yes(is_instance_of(main._page, one[1]), "%s goes to %s" % [one[0].get_global_name(), one[1].get_global_name()])
	main.show_street()
	for one: Callable in [main.show_den, main.show_settings]:
		one.call()
		await player.wait(2)
		main._page.back()
		await player.wait(2)
		yes(main._page is StreetPage, "%s comes back to the street" % one.get_method())
	await player.stop()


func test_trying_again_starts_from_nothing_and_has_no_second_look_round() -> void:
	var main := await _open()
	await _into(0)
	main.night.over = Night.Over.SEEN
	main.night.seen_by = Night.By.WINDOW
	main._finished(main._page as PlayPage)
	while main._page is PlayPage:
		await player.wait(1)
	yes("Seen from the bedroom" in player.reads(), "what happened")
	await player.press("Try again")
	yes(main._page is PlayPage and main.night.over == Night.Over.NOT_YET and main.night.got == 0, "back at the fence")
	same(main._pan, 0.0, "the look round")
	await player.stop()
