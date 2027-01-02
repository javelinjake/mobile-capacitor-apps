class_name Player
extends Node
## Plays the real thing, the way you would: pressing buttons by what's written on them, and putting fingers on
## the screen. The tests use it, and so does the robot that takes the pictures.

var main: Main

## Which finger's on which button.
var _fingers: Dictionary[String, int] = {}


func start(size := Vector2i(390, 844)) -> void:
	get_window().size = size
	main = load("res://main.tscn").instantiate()
	var mine := "user://test_%d" % OS.get_process_id()
	main.street_file = mine + "_street.json"
	main.settings_file = mine + "_settings.json"
	_tidy()
	add_child(main)
	main.settings.sound = false
	await _open()


## Closes it and opens it again, with whatever was kept.
func open_again() -> void:
	var street_file := main.street_file
	var settings_file := main.settings_file
	main.queue_free()
	await get_tree().process_frame
	main = load("res://main.tscn").instantiate()
	main.street_file = street_file
	main.settings_file = settings_file
	add_child(main)
	await _open()


func _open() -> void:
	while not main._page:
		await get_tree().process_frame
	while main._curtain.visible:
		await get_tree().process_frame
	await wait(2)


func _tidy() -> void:
	for file: String in [main.street_file, main.settings_file]:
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


func settle() -> void:
	await wait(2)
	while main._busy:
		await get_tree().process_frame
	await wait(2)


func buttons() -> Array[Button]:
	var found: Array[Button] = []
	for one: Button in main._page.find_children("*", "Button", true, false):
		if one.is_visible_in_tree():
			found.append(one)
	return found


## Everything that's written on the screen.
func reads() -> String:
	var found := PackedStringArray()
	for one: Label in main._page.find_children("*", "Label", true, false):
		if one.is_visible_in_tree():
			found.append(one.text)
	for one in buttons():
		found.append(one.text)
	return "\n".join(found)


## Presses the button that says this, or that has a label in it saying this. False if there isn't one.
func press(said: String) -> bool:
	for one in buttons():
		var inside := one.find_children("*", "Label", true, false).any(func(label: Label) -> bool: return label.text == said)
		if (one.text == said or inside) and not one.disabled:
			one.pressed.emit()
			await settle()
			return true
	return false


## ---- Fingers ----


func pads() -> Pads:
	return (main._page as PlayPage).pads


func touch(finger: int, point: Vector2, down: bool) -> void:
	var event := InputEventScreenTouch.new()
	event.index = finger
	event.position = point
	event.pressed = down
	get_viewport().push_input(event, true)


func drag(finger: int, point: Vector2) -> void:
	var event := InputEventScreenDrag.new()
	event.index = finger
	event.position = point
	get_viewport().push_input(event, true)


func where(button: String) -> Vector2:
	return pads().global_position + pads().at[button]


## Holds these down and lets go of everything else.
func hold(names: Array[String]) -> void:
	for name in _fingers.keys():
		if name not in names:
			touch(_fingers[name], where(name), false)
			_fingers.erase(name)
	for name in names:
		if name not in _fingers:
			_fingers[name] = Pads.NAMES.find(name)
			touch(_fingers[name], where(name), true)


func let_go() -> void:
	hold([])


## Plays a way through with the buttons on the screen, up to this many seconds in. It wants --fixed-fps 30, so
## there's one picture to every step.
func follow(way: Array, until := INF) -> void:
	_fingers.clear()
	main.get_on()
	while main.night and main.night.over == Night.Over.NOT_YET and main.night.time < until:
		var turn := roundi(main.night.time / Night.STEP) / Ways.HELD
		var move: Array = Ways.MOVES[way[turn]] if turn < way.size() else Ways.MOVES[0]
		var down: Array[String] = []
		if move[0] > 0.0:
			down.append("right")
		elif move[0] < 0.0:
			down.append("left")
		if move[1]:
			down.append("sneak")
		if move[2]:
			down.append("jump")
		hold(down)
		await get_tree().process_frame
	if main._page is PlayPage and main.night.over == Night.Over.NOT_YET:
		let_go()


func way_through(no: int) -> Array:
	return Ways.all()[str(no)]
