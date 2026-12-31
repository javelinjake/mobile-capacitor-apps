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
		ground.bite(Vector2(0, y), 0.55)
		rope.came(Vector2(0, y))
		y -= 0.25
	var game := Game.new(7)
	game.trips = 5
	game.deepest = deep
	game.deep = deep
	game.dave.deep = deep + 1.2
	game.money = 214
	game.levels = {"tool": 6, "bucket": 3, "lamp": 3, "winch": 3}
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


func touch(where: Vector2, down: bool, finger := 0) -> void:
	var event := InputEventScreenTouch.new()
	event.index = finger
	event.position = where
	event.pressed = down
	get_viewport().push_input(event, true)


func drag(where: Vector2, finger: int) -> void:
	var event := InputEventScreenDrag.new()
	event.index = finger
	event.position = where
	get_viewport().push_input(event, true)


func press(node: Node) -> void:
	(node as Button).pressed.emit()
	await wait(0.1)


## One thumb on Dig and the other pointing the stick at this spot, until something happens or time's up.
func hold_on(spot: Vector2, seconds: float, until := Callable(), keep := false) -> void:
	var hole: Hole = main.hole
	var controls: Controls = main._dig_screen.controls
	var stick := controls.stick_home()
	touch(stick, true, 0)
	touch(controls.dig_home(), true, 1)
	for n in roundi(seconds * 30.0):
		if main.at != main.At.HOLE or main._room or (until.is_valid() and until.call()):
			break
		var way := (spot - hole.walker.chest()).normalized()
		drag(stick + Vector2(way.x, -way.y) * 44.0, 0)
		await get_tree().process_frame
	if not keep:
		let_go()


func let_go() -> void:
	touch(Vector2.ZERO, false, 0)
	touch(Vector2.ZERO, false, 1)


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
		var best := Thumbs.nearest(hole) if main.game.room_left() > 0 and deep == 0.0 else null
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
	var hole: Hole = main.hole
	await hold_on(hole.things.things.values()[0].middle() if deep == 0.0 else hole.walker.chest() + Vector2(2, 0), 2.3, Callable(), true)
	await snap("dig")
	let_go()
	await dig(24.0)
	await snap("dig_more")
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
