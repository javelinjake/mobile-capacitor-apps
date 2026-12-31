extends Check
## The whole game, played through its own buttons.

var _player: Player


func _begin(night := 1) -> Main:
	_player = Player.new()
	add_child(_player)
	await _player.start()
	if night > 1:
		_player.main.jump_to(night)
		# The bed takes a moment to settle into its place on the screen.
		await _player.wait(60)
	return _player.main


## Somebody to pick up, in the middle of the bed.
func _somebody(main: Main, at := Vector2(0.1, 1.4), kind: StringName = &"grey") -> Slug:
	main.night.empty()
	var made := main.night.arrive(kind)
	main.night.put_down(made, at)
	await _player.wait(3)
	return made


func test_the_first_night_from_the_front_page_to_the_second_evening() -> void:
	var main := await _begin()
	yes(await _player.press("Into the garden"), "no way into the garden")
	yes(main._page is EveningPage, "it should be evening")
	await _player.wait(60)
	# Beer, in an empty bit of the bed.
	(main._page as EveningPage).choose(&"beer")
	await _player.tap(Vector2(-0.2, 3.2))
	same(main.game.summer.out.size(), 1, "things out")
	same(main.game.summer.pennies, Summer.START - Things.ALL[&"beer"].cost, "what's in the tin")
	yes(await _player.press("Lights out"), "no lights to put out")
	yes(main.night != null, "it should be dark")
	main.speed = 60
	var waited := 0
	while main.night and waited < 4000:
		waited += 1
		await _player.wait(1)
	yes(main._page is MorningPage, "it should be morning")
	yes(await _player.press("Evening again"), "no way on to the evening")
	same(main.game.summer.night, 2, "night")
	yes(main._page is EveningPage, "it should be evening again")
	await _player.stop()


func test_flicking_one_sends_it_over_the_fence() -> void:
	var main := await _begin(2)
	main.lights_out()
	await _player.wait(60)
	var slug := await _somebody(main)
	await _player.flick(slug.at, 1900.0)
	same(main.game.summer.tally.flung, 1, "flung")
	yes(slug not in main.night.slugs, "it's still in the bed")
	yes(main.game.summer.tally.furthest >= 18, "it only went %s" % main.game.summer.tally.furthest)
	await _player.wait(120)
	await _player.stop()


func test_a_stutter_in_the_middle_of_a_flick_still_flings_it() -> void:
	var main := await _begin(2)
	main.lights_out()
	await _player.wait(60)
	for let_go_after: bool in [false, true]:
		var slug := await _somebody(main)
		await _player.flick_in_a_stutter(slug.at, 1900.0, let_go_after)
	same(main.game.summer.tally.flung, 2, "flung")
	same(main.game.summer.tally.greenhouses, 0, "greenhouses")
	yes(main.game.summer.tally.furthest >= 15, "it only went %s" % main.game.summer.tally.furthest)
	await _player.stop()


func test_letting_go_slowly_puts_it_down() -> void:
	var main := await _begin(2)
	main.lights_out()
	await _player.wait(60)
	var slug := await _somebody(main)
	_player.touch(_player.on_screen(slug.at), true)
	await _player.wait(3)
	same(main.hand.held, slug, "in your hand")
	OS.delay_msec(160)
	_player.touch(_player.on_screen(slug.at), false)
	await _player.wait(2)
	yes(main.hand.held == null and slug in main.night.slugs, "it should be back on the soil")
	same(main.game.summer.tally.flung, 0, "flung")
	await _player.stop()


func test_a_phone_call_does_not_fling_anybody() -> void:
	var main := await _begin(2)
	main.lights_out()
	await _player.wait(60)
	var slug := await _somebody(main)
	var at := _player.on_screen(slug.at)
	_player.touch(at, true)
	for i in 6:
		OS.delay_msec(8)
		at.y -= 30.0
		_player.drag(at)
	_player.touch(at, false, true)
	await _player.wait(2)
	yes(slug in main.night.slugs, "it's been flung")
	same(main.game.summer.tally.flung, 0, "flung")
	await _player.stop()


func test_tap_to_throw_takes_two_taps() -> void:
	var main := await _begin(2)
	main.settings.tap_to_throw = true
	main.lights_out()
	await _player.wait(60)
	var slug := await _somebody(main)
	await _player.tap(slug.at)
	same(main.hand.held, slug, "it should stay in your hand")
	await _player.tap(Vector2(0.4, -5.0))
	yes(slug not in main.night.slugs, "it should have gone")
	yes(main.game.summer.tally.furthest >= 20, "it only went %s" % main.game.summer.tally.furthest)
	await _player.stop()


func test_tapping_something_you_put_out_has_it_back() -> void:
	var main := await _begin(4)
	var had := main.game.summer.pennies
	var page := main._page as EveningPage
	page.choose(&"lettuce")
	await _player.tap(Vector2(-0.2, 3.2))
	same(main.game.summer.out.size(), 1, "things out")
	await _player.tap(Vector2(-0.2, 3.2))
	same(main.game.summer.out.size(), 0, "things out after having it back")
	same(main.game.summer.pennies, had, "money")
	await _player.stop()


func test_leaving_half_way_through_a_night_goes_back_to_the_evening() -> void:
	var main := await _begin(5)
	main.game.summer.place(&"beer", Vector2(-0.2, 3.2))
	main.lights_out()
	main.speed = 3
	await _player.wait(300)
	main.pause()
	await _player.wait(2)
	yes(await _player.press("Leave it for tonight"), "no way to leave")
	yes(await _player.press("Leave it"), "it should ask first")
	yes(main._page is TitlePage, "it should be the front")
	yes(await _player.press("Carry on"), "no way back in")
	same(main.game.summer.phase, Summer.Phase.EVENING, "phase")
	same(main.game.summer.leaf, [1.0, 1.0, 1.0, 1.0, 1.0] as Array[float], "leaves")
	same(main.game.summer.out.size(), 1, "the beer")
	yes(await _player.press("Lights out"), "it should let you try again")
	await _player.stop()


func test_closing_it_in_the_morning_keeps_the_morning() -> void:
	var main := await _begin(3)
	main.lights_out()
	main.speed = 60
	while main.night:
		await _player.wait(1)
	var leaf := main.game.summer.leaf.duplicate()
	await _player.open_again()
	yes(await _player.press("Carry on"), "nothing to carry on with")
	yes(_player.main._page is MorningPage, "it should be that morning")
	for i in leaf.size():
		near(_player.main.game.summer.leaf[i], leaf[i], 0.001, "leaf %d" % i)
	await _player.stop()


func test_after_the_village_show_you_have_to_buy_the_rest() -> void:
	var main := await _begin(10)
	main.game.summer.phase = Summer.Phase.MORNING
	main._morning_page()
	await _player.wait(2)
	yes(await _player.press("To the show"), "no show")
	yes(main._page is ShowPage, "it should be the show")
	yes(await _player.press("Then what?"), "no way on")
	yes(main._page is BuyPage, "it should ask")
	main.shop.mood = "no signal"
	yes(await _player.press("£3.99, once"), "no button")
	await _player.wait(120)
	yes(main._page is BuyPage and not main.game.bought, "no signal shouldn't open it")
	main.shop.mood = "yes"
	yes(await _player.press("£3.99, once"), "it should let you try again")
	await _player.wait(120)
	yes(main.game.bought, "bought")
	same(main.game.summer.night, 11, "night")
	yes(await _player.press("Get on with it"), "it should tell you about the bed")
	yes(main._page is EveningPage, "it should be evening on the shady side")
	await _player.stop()


func test_the_last_show_ends_the_summer_and_you_can_have_another() -> void:
	var main := await _begin(30)
	main.game.summer.phase = Summer.Phase.MORNING
	main._morning_page()
	await _player.wait(2)
	yes(await _player.press("To the show"), "no show")
	yes(await _player.press("Same again next year"), "no way on")
	yes(main._page is TitlePage, "it should be the front")
	yes(await _player.press("Into the garden"), "no new summer")
	same(main.game.summer.night, 1, "night")
	await _player.stop()


func test_androids_back_always_goes_somewhere_sensible() -> void:
	var main := await _begin(6)
	main._page.back()
	yes(main._page is PausePage, "back in the evening should pause")
	main._page.back()
	yes(main._page is EveningPage, "back when paused should carry on")
	main.show_settings()
	main._page.back()
	yes(main._page is EveningPage, "back from settings")
	main.lights_out()
	main._page.back()
	yes(main._page is PausePage and main.night != null, "back at night should pause")
	var time := main.night.time
	await _player.wait(30)
	same(main.night.time, time, "the night should stop while it's paused")
	main._page.back()
	yes(main._page is DarkPage, "and carry on")
	main.show_title()
	same(main._page.back(), false, "back on the front page should close it")
	await _player.stop()


## Everything that turned up in the night has to be gone by morning, or a long evening's play gets slower.
func test_nothing_piles_up_from_night_to_night() -> void:
	var main := await _begin(25)
	var before := 0
	for go in 4:
		main.jump_to(25)
		main.game.summer.place(&"beer", Vector2(-0.2, 3.2))
		main.lights_out()
		main.speed = 60
		while main.night:
			await _player.wait(1)
		await _player.wait(200)
		var now := int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT))
		# The first one makes a few things that are used again.
		if go == 1:
			before = now
		elif go > 1:
			yes(now <= before + 4, "%d things, and it was %d" % [now, before])
	same(int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)), 0, "lost things")
	await _player.stop()
