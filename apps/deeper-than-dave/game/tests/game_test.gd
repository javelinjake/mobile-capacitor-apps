extends Check
## The real game from the first tap: down, dig, up, sell, buy, and all still there next time.

const TICK := 1.0 / 30.0

var main: Node


func _start() -> void:
	main = (load("res://main.tscn") as PackedScene).instantiate()
	main.keeper = Keeper.new("user://test_game.dat")
	add_child(main)
	await get_tree().process_frame


func _until(done: Callable, most := 40.0) -> bool:
	var end := Time.get_ticks_msec() + int(most * 1000.0)
	while not done.call():
		if Time.get_ticks_msec() > end:
			return false
		await get_tree().process_frame
	return true


func _finish() -> void:
	main.keeper.forget()
	main.queue_free()
	await get_tree().process_frame


func _go_down() -> void:
	main._go_down()
	yes(await _until(func() -> bool: return main.at == main.At.DOWN and not main._busy), "sets off down")
	main.hole.ride.skip()
	yes(await _until(func() -> bool: return main.at == main.At.HOLE), "gets to the bottom")


## Dig the nearest find out, or down if there isn't one.
func _dig_one() -> void:
	var hole: Hole = main.hole
	for go in 60:
		if main.game.bucket.size() > 0:
			return
		var best: BuriedThings.Thing = null
		for thing: BuriedThings.Thing in hole.things.things.values():
			if thing.showing and (not best or thing.middle().distance_to(hole.walker.chest()) < best.middle().distance_to(hole.walker.chest())):
				best = thing
		for n in 60:
			if best and not hole.things.things.has(best.it.slot):
				break
			thumb(hole, best.middle() if best else hole.walker.at + Vector2(0, -2.0))
			hole.update(TICK)
	hole.release()


func test_one_trip_and_back_again() -> void:
	var keeper := Keeper.new("user://test_game.dat")
	keeper.forget()
	await _start()
	same(main.at, main.At.GARDEN, "starts in the garden")
	await _go_down()
	await _dig_one()
	yes(main.game.bucket.size() > 0, "found something")
	var deep: float = main.game.deepest
	yes(deep > 0.2, "dug %.1f m" % deep)

	main._ride_up()
	yes(await _until(func() -> bool: return main.at == main.At.GARDEN and not main._busy), "gets back up")
	same(main.game.trips, 1, "trips")
	var it: Game.Found = main.game.bucket[0]
	var worth: int = main.game.worth(it, 0)
	main._garden_screen._sheet.sell.emit()
	yes(await _until(func() -> bool: return main.game.money > 0, 3.0), "sold it")
	yes(main.game.money >= worth, "for £%d" % main.game.money)
	main.save()
	var money: int = main.game.money
	main.free()

	await _start()
	same(main.game.money, money, "the money's still there")
	near(main.game.deepest, deep, 0.01, "and the hole")
	yes(not main.hole.ground.blocks.is_empty(), "and the ground")
	await _finish()


func test_a_room_opens_and_closes() -> void:
	await _start()
	await _go_down()
	var hole: Hole = main.hole
	var money: int = main.game.money
	hole.rooms.opened.emit(Rooms.at(0))
	yes(await _until(func() -> bool: return main._room != null, 4.0), "the sheet comes up")
	yes(hole.busy, "he waits")
	main._ride_up()
	same(main.at, main.At.HOLE, "and can't ride off in the middle of it")
	main._room.answered.emit(true)
	await get_tree().process_frame
	yes(main._room == null and not hole.busy, "and carries on")
	yes(main.game.money >= money, "nothing's taken off him")
	await _finish()


func test_every_page_opens_and_closes() -> void:
	await _start()
	main.pages.shed(main.game, 0)
	yes(main.pages.page is ShedScreen, "the shed")
	main._go_back()
	yes(main.pages.page == null, "back shuts it")
	main.pages.shelf(main.game)
	yes(main.pages.page is ShelfScreen, "the shelf")
	main._go_back()
	main.pages.change_settings()
	yes(main.pages.page is SettingsScreen, "the settings")
	main.pages.page.start_again.emit()
	yes(main.pages.page == null, "starting again shuts it")
	same(main.game.trips, 0, "and it's a new garden")
	await _go_down()
	main._open_whole()
	yes(main.pages.page is LongScreen, "the whole hole")
	main._go_back()
	yes(main.pages.page == null, "back shuts that")
	same(main.at, main.At.HOLE, "and he's still down there")
	await _finish()
