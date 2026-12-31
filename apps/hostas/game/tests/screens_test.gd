extends Check
## Whether everything fits, on the narrowest phone and the biggest tablet, and whether it's drawn with things
## that work on every phone.

const SIZES: Array[Vector2i] = [Vector2i(360, 640), Vector2i(390, 844), Vector2i(800, 1280)]
## The smallest a button can be and still be easy to hit.
const THUMB := 48.0


## Goes to each screen in turn and calls `look(page's name)`.
func _tour(player: Player, look: Callable) -> void:
	var main := player.main
	for kind in WhoPage.ORDER:
		main.game.meet(kind)
	for night: int in [1, 3, 8, 11, 20, 21, 27, 30]:
		main.jump_to(night)
		await player.wait(4)
		look.call("night %d's evening, or what it's told you" % night)
		main.go(EveningPage.new())
		await player.wait(4)
		look.call("night %d's evening" % night)
		main.lights_out()
		await player.wait(4)
		look.call("night %d" % night)
		main.leave_night()
		main.game.summer.phase = Summer.Phase.MORNING
		main.game.summer.tally.flung = 24
		main.game.summer.tally.gone = 20
		main.game.summer.tally.hedgehog = 12
		main.game.summer.tally.drunk = 21
		main.game.summer.tally.greenhouses = 3
		main._morning_page()
		await player.wait(4)
		look.call("night %d's morning" % night)
		if Beds.is_last(night):
			for left: float in [0.0, 0.5, 0.7, 0.85, 1.0]:
				main.game.summer.leaf.fill(left)
				main._to_show()
				await player.wait(4)
				look.call("the show after night %d with %d%%" % [night, left * 100])
	main.pause()
	await player.wait(4)
	look.call("gone in for a jumper")
	main.show_title()
	await player.wait(4)
	look.call("the front page")
	main.show_who()
	await player.wait(4)
	look.call("who's who")
	main.show_settings()
	await player.wait(4)
	look.call("settings")
	main.go(BuyPage.new())
	await player.wait(4)
	look.call("the shop")


func _everything_fits(size: Vector2i, cars: bool) -> void:
	var player := Player.new()
	add_child(player)
	await player.start(size)
	player.main.settings.toy_cars = cars
	player.main.settings_changed()
	var said: Dictionary[String, bool] = {}
	await _tour(player, func(where: String) -> void:
		var room := Rect2(player.main._room.global_position, player.main._room.size).grow(0.6)
		for one: Control in player.main._page.find_children("*", "Control", true, false):
			if not one.is_visible_in_tree() or not (one is Label or one is Button or one is PanelContainer):
				continue
			var rect := one.get_global_rect()
			var scrolls := false
			var above := one.get_parent()
			while above and above != player.main._page:
				scrolls = scrolls or above is ScrollContainer
				above = above.get_parent()
			var sticks_out := rect.position.x < room.position.x or rect.end.x > room.end.x or not scrolls and (rect.position.y < room.position.y or rect.end.y > room.end.y)
			if sticks_out:
				said["%s: \"%s\" sticks out, at %s" % [where, one.get("text") if "text" in one else one.name, rect]] = true
			if one is Button and minf(rect.size.x, rect.size.y) < THUMB:
				said["%s: \"%s\" is only %s" % [where, (one as Button).text, rect.size]] = true
			if one is Label and (one as Label).autowrap_mode == TextServer.AUTOWRAP_OFF and one.get_parent() is Control:
				var holder: Rect2 = (one.get_parent() as Control).get_global_rect().grow(0.6)
				if holder.size.x > 2.0 and (rect.end.x > holder.end.x or rect.position.x < holder.position.x):
					said["%s: \"%s\" is wider than what it's in" % [where, (one as Label).text]] = true
	)
	failures.append_array(said.keys())
	await player.stop()


func test_everything_fits_on_a_small_phone() -> void:
	await _everything_fits(SIZES[0], false)


func test_everything_fits_on_an_ordinary_phone_with_toy_cars() -> void:
	await _everything_fits(SIZES[1], true)


func test_everything_fits_on_a_tablet() -> void:
	await _everything_fits(SIZES[2], false)


func test_the_whole_bed_can_be_reached_with_a_thumb() -> void:
	for size in SIZES:
		var player := Player.new()
		add_child(player)
		await player.start(size)
		for night: int in [2, 25]:
			player.main.jump_to(night)
			player.main.go(EveningPage.new())
			await player.wait(120)
			var free := player.main._page.clear_part()
			free.position += player.main._room.position
			for corner: Vector2 in [Vector2(-Beds.X, Beds.TOP), Vector2(Beds.X, Beds.TOP), Vector2(-Beds.X, Beds.LOW), Vector2(Beds.X, Beds.LOW)]:
				var point := player.on_screen(corner)
				yes(free.grow(2.0).has_point(point), "on night %d at %s the corner %s is behind something, at %s of %s" % [night, size, corner, point, free])
				near(player.main.garden.eye.ground(point).distance_to(corner), 0.0, 0.01, "touching the corner")
		await player.stop()


## One of the two froze a real phone: Android's graphics drivers can stop for good on a MultiMesh that's
## changing. The engine's own particles are drawn with one.
func test_nothing_is_drawn_in_a_way_that_freezes_phones() -> void:
	var player := Player.new()
	add_child(player)
	await player.start()
	for night: int in [9, 19, 29]:
		player.main.jump_to(night)
		player.main.lights_out()
		await player.wait(40)
		player.main.stage.bits.throw(&"glass", Vector3.ZERO, 20)
		for kind: String in ["MultiMeshInstance3D", "CPUParticles3D", "GPUParticles3D"]:
			same(player.main.find_children("*", kind, true, false).size(), 0, "%s on night %d" % [kind, night])
	await player.stop()
