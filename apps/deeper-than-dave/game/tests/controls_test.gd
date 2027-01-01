extends Check
## The stick and the Dig button, with fingers.

var controls: Controls
var digging: Digging


func _start(left_handed := false, tap := false) -> void:
	controls = Controls.new()
	digging = Digging.new()
	controls.digging = digging
	controls.left_handed = left_handed
	controls.tap = tap
	var screen := Control.new()
	screen.size = Vector2(390, 844)
	add_child(screen)
	screen.add_child(controls)


func _touch(finger: int, where: Vector2, pressed := true) -> void:
	var event := InputEventScreenTouch.new()
	event.index = finger
	event.position = where
	event.pressed = pressed
	controls.handle(event)


func _drag(finger: int, where: Vector2) -> void:
	var event := InputEventScreenDrag.new()
	event.index = finger
	event.position = where
	controls.handle(event)


func test_the_stick_comes_up_under_the_thumb() -> void:
	_start()
	_touch(0, Vector2(120, 600))
	same(digging.stick, Vector2.ZERO, "landing on it doesn't move him")
	_drag(0, Vector2(170, 600))
	near(digging.stick.angle(), 0.0, 0.01, "pull right")
	yes(digging.stick.length() > 0.9, "all the way over is flat out")
	_drag(0, Vector2(120, 550))
	yes(digging.stick.y > 0.9, "up the screen is up")
	_drag(0, Vector2(126, 604))
	_touch(0, Vector2(126, 604), false)
	same(digging.stick, Vector2.ZERO, "let go")


func test_going_past_the_edge_brings_the_stick_along() -> void:
	_start()
	_touch(0, Vector2(80, 600))
	_drag(0, Vector2(190, 600))
	# Turning back works straight away, without going all the way back to where it started.
	_drag(0, Vector2(80, 600))
	yes(digging.stick.x < -0.5, "comes straight back")


func test_a_thumb_on_each() -> void:
	_start()
	_touch(0, controls.stick_home())
	_drag(0, controls.stick_home() + Vector2(0, 50))
	_touch(1, controls.dig_home())
	yes(digging.held, "digs")
	yes(digging.stick.y < -0.9, "and still points")
	_touch(0, controls.stick_home(), false)
	yes(digging.held, "letting go of the stick doesn't stop him digging")
	_touch(1, controls.dig_home(), false)
	yes(not digging.held, "letting go of Dig does")


func test_left_handed_swaps_them() -> void:
	_start(true)
	yes(controls.dig_home().x < 195 and controls.stick_home().x > 195, "the other way round")
	_touch(0, Vector2(80, 750))
	yes(digging.held, "Dig's on the left")
	_touch(1, Vector2(300, 700))
	_drag(1, Vector2(250, 700))
	yes(digging.stick.x < -0.9, "and the stick's on the right")


func test_tap_to_dig_needs_one_thumb() -> void:
	_start(false, true)
	_touch(0, controls.dig_home())
	_touch(0, controls.dig_home(), false)
	yes(digging.held, "goes on digging with nothing held down")
	_touch(0, controls.stick_home())
	_drag(0, controls.stick_home() + Vector2(50, 0))
	yes(digging.held and digging.stick.x > 0.9, "and the same thumb can point")
	_touch(0, controls.stick_home(), false)
	_touch(0, controls.dig_home())
	yes(not digging.held, "another tap stops him")


func test_letting_go_of_everything() -> void:
	_start(false, true)
	_touch(0, controls.dig_home())
	_touch(1, controls.stick_home())
	_drag(1, controls.stick_home() + Vector2(50, 0))
	controls.let_go()
	yes(not digging.held and digging.stick == Vector2.ZERO, "nothing's left on")
	_drag(1, controls.stick_home() + Vector2(0, 50))
	same(digging.stick, Vector2.ZERO, "and a finger still down doesn't start it again")
