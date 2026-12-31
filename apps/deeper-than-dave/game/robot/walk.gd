extends Node
## Plays the real game with a thumb of its own and takes a picture of every screen, to look at afterwards.
## godot --path . --fixed-fps 30 robot/walk.tscn -- out=/tmp/walk [only=garden,dig,...]
##
## Drawing is switched off except just before a picture, or it takes ten times as long on a computer with no graphics
## card. That needs --fixed-fps.

var main: Node
var out := "/tmp/walk"
var only := PackedStringArray()
var deep := 0.0


func _ready() -> void:
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			out = word.trim_prefix("out=")
		elif word.begins_with("deep="):
			deep = float(word.trim_prefix("deep="))
		elif word.begins_with("only="):
			only = word.trim_prefix("only=").split(",")
	DirAccess.make_dir_recursive_absolute(out)
	Keeper.new().forget()
	if deep > 0.0:
		_dig_already()
	RenderingServer.render_loop_enabled = false
	main = (load("res://main.tscn") as PackedScene).instantiate()
	add_child(main)
	await _play()
	get_tree().quit()


## Leave a save behind with the hole dug to `deep` already.
func _dig_already() -> void:
	var ground := Ground.new()
	var rope := Rope.new()
	var y := 0.0
	while y > -deep:
		ground.bite(Vector3(0, y, Feel.LINE), 0.58, PackedVector4Array(), Feel.BACK)
		rope.came(Vector2(0, y))
		y -= 0.25
	var game := Game.new(7)
	game.trips = 5
	game.deepest = deep
	game.deep = deep
	game.dave.deep = deep + 1.2
	game.money = 214
	game.levels = {"spade": 4, "bucket": 3, "lamp": 3, "winch": 3}
	game.last_seen = int(Time.get_unix_time_from_system()) - 36000
	Keeper.new().save({"game": game.to_save(), "ground": ground.to_save(), "rope": rope.line})
	ground.free()
	rope.free()


func wait(seconds: float) -> void:
	for n in roundi(seconds * 30.0):
		await get_tree().process_frame


func snap(what: String) -> void:
	if not only.is_empty() and what not in only:
		return
	RenderingServer.render_loop_enabled = true
	for n in 4:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(out.path_join(what + ".png"))
	RenderingServer.render_loop_enabled = false
	print("picture of ", what)


func touch(where: Vector2, down: bool) -> void:
	var event := InputEventScreenTouch.new()
	event.position = where
	event.pressed = down
	get_viewport().push_input(event, true)


func press(node: Node) -> void:
	(node as Button).pressed.emit()
	await wait(0.1)


## A thumb on this spot of the ground until something happens or time's up.
func hold_on(spot: Vector2, seconds: float, until := Callable()) -> void:
	var hole: Hole = main.hole
	for n in roundi(seconds * 30.0):
		if main.at != main.At.HOLE or main._room or (until.is_valid() and until.call()):
			break
		if n % 8 == 0:
			var on := hole.view.unproject_position(Vector3(spot.x, spot.y, Ground.FACE))
			on.y = minf(on.y, get_viewport().get_visible_rect().size.y - 130.0)
			if n == 0:
				touch(on, true)
			else:
				var drag := InputEventScreenDrag.new()
				drag.position = on
				get_viewport().push_input(drag, true)
		await get_tree().process_frame
	touch(Vector2.ZERO, false)


## Dig for whatever's showing, and down when nothing is.
func dig(seconds: float) -> void:
	var hole: Hole = main.hole
	var left := seconds
	while left > 0.0 and main.at == main.At.HOLE:
		if main._room:
			await wait(0.5)
			await snap("room_" + main._room.id)
			main._room.answered.emit(true)
			await wait(1.0)
		var best: BuriedThings.Thing = null
		if main.game.room_left() > 0 and deep == 0.0:
			for thing: BuriedThings.Thing in hole.things.things.values():
				if thing.showing and (not best or thing.middle().distance_to(hole.walker.chest()) < best.middle().distance_to(hole.walker.chest())):
					best = thing
		if best:
			var slot := best.it.slot
			await hold_on(best.middle(), 9.0, func() -> bool: return not hole.things.things.has(slot))
			left -= 5.0
		else:
			await hold_on(hole.walker.at + Vector2(0, -2.2), 1.5)
			left -= 1.5


func _play() -> void:
	await wait(1.0)
	await snap("title")
	if deep > 0.0:
		await wait(1.2)
		await snap("hello")
		main._garden_screen.down.emit()
	else:
		await press(_find(main.layer, "Start digging"))
	await wait(3.5)
	await snap("start")
	await hold_on(main.hole.walker.at + Vector2(0.4, -2.0), 1.4)
	await snap("dig")
	await dig(24.0)
	await snap("dig_more")
	await press(main._dig_screen._eye)
	await wait(1.0)
	await snap("eyes")
	var middle := get_viewport().get_visible_rect().size * 0.5
	touch(middle, true)
	await wait(1.05)
	await snap("eyes_dig")
	touch(middle, false)
	await press(main._dig_screen._eye)
	await press(main._dig_screen._whole)
	await wait(1.0)
	await snap("whole")
	await press(main.pages.page.get_child(1))
	await press(main._dig_screen._listen)
	await wait(1.0)
	await snap("listen")
	await press(main._dig_screen._up)
	await wait(0.8)
	await snap("ride")
	await wait(8.0)
	await snap("sell")
	while not main.game.bucket.is_empty():
		var sheet: FindSheet = main._garden_screen._sheet
		if main.game.can_keep(sheet.it) and main.game.shelf.is_empty():
			sheet.keep.emit()
		else:
			sheet.sell.emit()
		await wait(0.6)
	await wait(1.5)
	await snap("garden")
	main.game.money += 60
	await press(main._garden_screen._shed)
	await wait(0.6)
	await snap("shed")
	main.pages.close()
	await press(main._garden_screen._shelf)
	await wait(0.6)
	await snap("shelf")
	main.pages.close()
	await press(main._garden_screen._cog)
	await wait(0.6)
	await snap("settings")
	main.pages.close()


func _find(under: Node, words: String) -> Chunky:
	for each in under.find_children("*", "", true, false):
		if each is Chunky and each.main and each.main.text == words:
			return each
	return null
