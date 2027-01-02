extends Check
## Whether everything fits, on the narrowest phone and the biggest tablet, and whether it's drawn with things
## that work on every phone.

const SIZES: Array[Vector2i] = [Vector2i(360, 640), Vector2i(390, 844), Vector2i(800, 1280)]
## The smallest a button can be and still be easy to hit.
const THUMB := 48.0
## How many pictures a sheet takes to come up from the bottom.
const SLIDES := 26


## Goes to each screen in turn and calls `look(page's name)`.
func _tour(player: Player, look: Callable) -> void:
	var main := player.main
	look.call("the front page")
	for place in 9:
		main.game.best[place] = place % 4
		main.game.shoes[place] = true
	for place in Street.many():
		main.settings.any_garden = true
		main.play(place)
		await player.settle()
		main.night.shoe = true
		main.night.seen = 0.5
		main.get_on()
		await player.wait(40)
		look.call("number %d" % Street.no(place))
		main.night.got = 0
		main.night.over = Night.Over.AWAY
		main.go(AwayPage.new())
		await player.wait(SLIDES)
		look.call("away from number %d" % Street.no(place))
	for by: int in Night.By.values():
		main.night.seen_by = by
		main.go(OiPage.new())
		await player.wait(SLIDES)
		look.call("oi, from %s" % Night.By.keys()[by])
	main.settings.any_garden = false
	for page: Page in [StreetPage.new(), DenPage.new(), SettingsPage.new(), MovePage.new(), PausePage.new(), BuyPage.new()]:
		main.go(page)
		await player.wait(SLIDES)
		look.call((page.get_script() as Script).get_global_name())
	(main._page as BuyPage).answered(Shop.Answer.WAITING)
	await player.wait(4)
	look.call("waiting for the shop")


func _everything_fits(size: Vector2i, big: bool) -> void:
	var player := Player.new()
	add_child(player)
	await player.start(size)
	player.main.settings.big_buttons = big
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
			if rect.position.x < room.position.x or rect.end.x > room.end.x or not scrolls and (rect.position.y < room.position.y or rect.end.y > room.end.y):
				said["%s: \"%s\" sticks out, at %s" % [where, one.get("text") if "text" in one else one.name, rect]] = true
			if one is Button and minf(rect.size.x, rect.size.y) < THUMB:
				said["%s: \"%s\" is only %s" % [where, (one as Button).text, rect.size]] = true
			if one is Label and (one as Label).autowrap_mode == TextServer.AUTOWRAP_OFF and one.get_parent() is Control:
				var holder: Rect2 = (one.get_parent() as Control).get_global_rect().grow(0.6)
				if holder.size.x > 2.0 and (rect.end.x > holder.end.x or rect.position.x < holder.position.x):
					said["%s: \"%s\" is wider than what it's in" % [where, (one as Label).text]] = true
		if player.main._page is PlayPage:
			for problem in _in_the_way(player):
				said["%s: %s" % [where, problem]] = true)
	failures.append_array(said.keys())
	await player.stop()


## Whether anything's on top of a button, or of the ground he's on.
func _in_the_way(player: Player) -> Array[String]:
	var found: Array[String] = []
	var page := player.main._page as PlayPage
	var pads := page.pads
	for name: String in pads.at:
		var at: Vector2 = pads.at[name]
		var r: float = pads.wide[name]
		if not Rect2(Vector2.ZERO, pads.size).grow(0.5).encloses(Rect2(at - Vector2(r, r), Vector2(r, r) * 2.0)):
			found.append("%s is off the edge" % name)
		for other: String in pads.at:
			if other > name and at.distance_to(pads.at[other]) < r + pads.wide[other]:
				found.append("%s is on top of %s" % [name, other])
		for panel: Control in [page._noise, page._help, page._alert, page._bones.get_parent().get_parent()]:
			var rect := Rect2(panel.position, panel.size)
			var near := at.clamp(rect.position, rect.end)
			if panel.visible and near.distance_to(at) < r:
				found.append("%s has a panel on it" % name)
	var ground := player.main.stage.eye.unproject_position(Vector3(player.main.stage.eye.position.x, 0.0, 0.0)).y
	if page._help.visible and page._help.get_global_rect().position.y < ground - 1.0:
		found.append("the help's over the garden, at %d and the grass is at %d" % [page._help.get_global_rect().position.y, ground])
	return found


func test_everything_fits_on_a_small_phone() -> void:
	await _everything_fits(SIZES[0], false)


func test_everything_fits_on_a_small_phone_with_bigger_buttons() -> void:
	await _everything_fits(SIZES[0], true)


func test_everything_fits_on_an_ordinary_phone() -> void:
	await _everything_fits(SIZES[1], false)


func test_everything_fits_on_a_tablet() -> void:
	await _everything_fits(SIZES[2], true)


## One of these froze a real phone: Android's graphics drivers can stop for good on a MultiMesh that's
## changing. The engine's own particles are drawn with one. Skeletons are worked out on the graphics chip too.
func test_nothing_is_drawn_in_a_way_that_freezes_phones() -> void:
	var player := Player.new()
	add_child(player)
	await player.start()
	player.main.settings.any_garden = true
	for place in Street.many():
		player.main.play(place)
		await player.settle()
		player.main.stage.bits.throw(&"feather", Vector3.ZERO, 20)
		await player.wait(4)
		for kind: String in ["MultiMeshInstance3D", "CPUParticles3D", "GPUParticles3D", "Skeleton3D"]:
			same(player.main.find_children("*", kind, true, false).size(), 0, "%s at number %d" % [kind, Street.no(place)])
	await player.stop()


func test_going_round_and_round_leaves_nothing_behind() -> void:
	var player := Player.new()
	add_child(player)
	await player.start()
	player.main.settings.any_garden = true
	var counts: Array[int] = []
	for turn in 3:
		for place: int in [3, 8, 1]:
			player.main.play(place)
			await player.settle()
		await player.wait(6)
		counts.append(int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT)))
	yes(counts[2] <= counts[1], "as many things the third time round as the second: %s" % [counts])
	await player.stop()
