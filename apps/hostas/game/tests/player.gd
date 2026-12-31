class_name Player
extends Node
## Plays the real thing in a test, the way you would: pressing buttons by what's written on them, and
## touching the garden.

var main: Main


func start(size := Vector2i(390, 844)) -> void:
	get_window().size = size
	main = load("res://main.tscn").instantiate()
	var mine := "user://test_%d" % OS.get_process_id()
	main.garden_file = mine + "_garden.json"
	main.settings_file = mine + "_settings.json"
	_tidy()
	add_child(main)
	main.settings.sound = false
	await _open()


## Closes it and opens it again, with whatever was kept.
func open_again() -> void:
	var garden_file := main.garden_file
	var settings_file := main.settings_file
	main.queue_free()
	await get_tree().process_frame
	main = load("res://main.tscn").instantiate()
	main.garden_file = garden_file
	main.settings_file = settings_file
	add_child(main)
	await _open()


func _open() -> void:
	while not main._page:
		await get_tree().process_frame
	await wait(4)


func _tidy() -> void:
	for file: String in [main.garden_file, main.settings_file]:
		for place: String in [file, file + ".old", file + ".new"]:
			if FileAccess.file_exists(place):
				DirAccess.remove_absolute(place)


func stop() -> void:
	_tidy()
	main.queue_free()
	await get_tree().process_frame


func wait(frames: int) -> void:
	for i in frames:
		await get_tree().process_frame


func buttons() -> Array[Button]:
	var found: Array[Button] = []
	for one: Button in main._page.find_children("*", "Button", true, false):
		if one.is_visible_in_tree():
			found.append(one)
	return found


## Presses the button that says this. False if there isn't one.
func press(said: String) -> bool:
	for one in buttons():
		if one.text == said and not one.disabled:
			one.pressed.emit()
			await wait(3)
			return true
	return false


func on_screen(spot: Vector2) -> Vector2:
	return main.garden.eye.unproject_position(Vector3(spot.x, 0.0, spot.y))


func touch(point: Vector2, down: bool, canceled := false) -> void:
	var event := InputEventScreenTouch.new()
	event.position = point
	event.pressed = down
	event.canceled = canceled
	get_viewport().push_input(event, true)


func drag(point: Vector2) -> void:
	var event := InputEventScreenDrag.new()
	event.position = point
	get_viewport().push_input(event, true)


func tap(spot: Vector2) -> void:
	touch(on_screen(spot), true)
	await wait(1)
	touch(on_screen(spot), false)
	await wait(2)


## Up the screen, this many points a second, moving once a picture like a real one.
func flick(from: Vector2, speed: float) -> void:
	var at := on_screen(from)
	touch(at, true)
	await wait(2)
	var began := Time.get_ticks_usec()
	var gone := 0.0
	while gone < 0.08:
		OS.delay_msec(8)
		await wait(1)
		gone = (Time.get_ticks_usec() - began) / 1000000.0
		drag(at + Vector2(0.0, -speed * gone))
	touch(at + Vector2(0.0, -speed * gone), false)
	await wait(2)


## The same, but the phone stops for a moment in the middle and the whole thing arrives at once. Or all but
## letting go, which comes just after.
func flick_in_a_stutter(from: Vector2, speed: float, let_go_after: bool) -> void:
	var at := on_screen(from)
	touch(at, true)
	await wait(2)
	OS.delay_msec(150)
	await wait(1)
	for i in 5:
		drag(at + Vector2(0.0, -speed * 0.15 * (i + 1) / 5.0))
	if let_go_after:
		await wait(1)
	touch(at + Vector2(0.0, -speed * 0.15), false)
	await wait(2)
