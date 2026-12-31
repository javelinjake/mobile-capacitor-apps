extends Node
## Goes round the screens taking pictures, by pressing what you'd press.
## xvfb-run -a godot --path . --fixed-fps 60 robot/tour.tscn -- out=/tmp/tour stops=title,evening,night
## Drawing's off while it waits or plays, so it needs --fixed-fps. Take that out if anything's ever drawn with
## the phone's own particles.

var main: Main
var out := "/tmp"
var facts := {"night": "1", "stops": "title,evening,night", "cars": "0", "rings": "0"}


func _ready() -> void:
	RenderingServer.render_loop_enabled = false
	for word in OS.get_cmdline_user_args():
		facts[word.get_slice("=", 0)] = word.get_slice("=", 1)
	out = facts.get("out", "/tmp")
	main = load("res://main.tscn").instantiate()
	for place in ["user://garden.json", "user://garden.json.old", "user://settings.json", "user://settings.json.old"]:
		if FileAccess.file_exists(place):
			DirAccess.remove_absolute(place)
	add_child(main)
	main.settings.toy_cars = facts.cars == "1"
	main.settings.outlines = facts.rings == "1"
	main.settings_changed()
	await _frames(20)
	for stop: String in facts.stops.split(","):
		await call("_" + stop)
	get_tree().quit()


func _frames(many: int) -> void:
	for i in many:
		await get_tree().process_frame


func _shot(name: String) -> void:
	RenderingServer.render_loop_enabled = true
	await _frames(5)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s_%s.png" % [out, name])
	if facts.has("count"):
		print("%s: %d things drawn, %d thousand triangles" % [name, RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1000])
	RenderingServer.render_loop_enabled = false


func _touch(at: Vector2, down: bool) -> void:
	var event := InputEventScreenTouch.new()
	event.position = get_viewport().get_final_transform() * at
	event.pressed = down
	Input.parse_input_event(event)


func _drag(at: Vector2) -> void:
	var event := InputEventScreenDrag.new()
	event.position = get_viewport().get_final_transform() * at
	Input.parse_input_event(event)


func _screen(at: Vector2) -> Vector2:
	return main.garden.eye.unproject_position(Vector3(at.x, 0.0, at.y))


func _title() -> void:
	await _shot("title")


func _evening() -> void:
	main.jump_to(int(facts.night))
	main.game.summer.pennies = 1500 if int(facts.night) > 1 else 220
	await _frames(90)
	await _shot("evening")


## Puts one of everything out, by touching the bed.
func _stock() -> void:
	var page: EveningPage = main._page
	var spots: Array[Vector2] = [Vector2(-0.15, -1.9), Vector2(-0.4, 0.9), Vector2(0.2, 3.0), Vector2(-2.4, 3.2), Vector2(2.3, -1.5), Vector2(-2.6, -1.2), Vector2(2.5, -4.6), Vector2(0.1, -4.4), Vector2(0.6, 1.9), Vector2(2.4, 3.6)]
	for what in Things.ALL:
		var summer := main.game.summer
		if not summer.known(what):
			continue
		page.choose(what)
		await _frames(3)
		var at := summer.plant_at(0) if what == &"copper" else Vector2.INF
		if at == Vector2.INF:
			for spot in spots:
				if summer.fits(what, spot):
					at = spot
					break
		_touch(_screen(at), true)
		await _frames(3)
		if what == &"beer":
			await _shot("ghost")
		_touch(_screen(at), false)
		await _frames(3)
	if page.chosen:
		page.choose(page.chosen)
	await _frames(40)
	await _shot("stocked")


func _night() -> void:
	main.lights_out()
	await _until(float(facts.get("wait", "20")))
	main.garden.aim = Vector2(0.4, -1.0)
	await _frames(30)
	await _shot("night")


func _until(time: float) -> void:
	main.speed = 3
	while main.night and main.night.time < time:
		await get_tree().process_frame
	main.speed = 1


## Picks one up, with a picture, and flicks it.
func _fling() -> void:
	var slug: Slug = main.night.slugs.filter(func(one: Slug) -> bool: return one.can_be_caught() and one.kind != &"leopard" and absf(one.at.x) < 2.5)[0]
	var at := _screen(slug.at)
	_touch(at, true)
	await _frames(2)
	for i in 12:
		at += Vector2(4, -3)
		_drag(at)
		await get_tree().process_frame
	await _shot("held")
	for i in 7:
		at += Vector2(9, -30)
		_drag(at)
		OS.delay_msec(16)
		await get_tree().process_frame
	_touch(at, false)
	await _frames(22)
	await _shot("flung")
	await _frames(60)


func _late() -> void:
	await _until(62.0)
	main.garden.aim = Vector2(-0.8, 0.6)
	await _frames(30)
	await _shot("late")


func _morning() -> void:
	main.speed = 3
	while main.night:
		await get_tree().process_frame
	await _frames(70)
	await _shot("morning")


func _show() -> void:
	main.jump_to(int(facts.night))
	main.game.summer.phase = Summer.Phase.SHOW
	for i in main.game.summer.leaf.size():
		main.game.summer.leaf[i] = [0.97, 0.72, 0.95, 0.9, 0.99, 0.8][i] * float(facts.get("left", "1"))
	main._to_show()
	await _frames(100)
	await _shot("show")


func _next() -> void:
	main.after_show()
	await _frames(60)
	await _shot("next")


func _who() -> void:
	for kind in WhoPage.ORDER:
		main.game.meet(kind)
	main.show_who()
	await _frames(10)
	await _shot("who")
	main.close_page()


func _settings() -> void:
	main.show_settings()
	await _frames(10)
	await _shot("settings")
	main.close_page()


func _pause() -> void:
	main.pause()
	await _frames(20)
	await _shot("pause")
