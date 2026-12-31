extends Check
## How far a flick goes.


func test_how_far_each_flick_goes() -> void:
	for one: Array in [[700, 12], [1100, 17], [1450, 20], [1900, 24], [2600, 29], [3600, 34]]:
		near(Flick.reach(one[0]), one[1], 1.0, "%d points a second" % one[0])
	yes(Flick.reach(1450.0) >= Night.HOME, "1450 is gone for good")


func test_tap_to_throw_clears_home_and_misses_the_greenhouse() -> void:
	yes(Flick.TAP >= Night.HOME and Flick.TAP < Night.GREENHOUSE, "%d metres" % Flick.TAP)


func test_holding_one_still_first_doesnt_slow_the_flick() -> void:
	# 1. Set up: a thumb held still for a second, then moving up at 1,500 points a second.
	var trail: Array[Vector3] = [Vector3(0.0, 200.0, 600.0)]
	for i in 12:
		trail.append(Vector3(1.0 + i * 0.01, 200.0, 600.0 - i * 15.0))
	# 2. Do one thing: let go.
	var velocity := Flick.velocity(trail, 1.12, Vector2(200.0, 420.0))
	# 3. Check: it went at the speed the thumb was going.
	near(velocity.y, -1500.0, 1.0, "speed")


func test_stopping_before_you_let_go_puts_it_down() -> void:
	var trail: Array[Vector3] = [Vector3(0.0, 200.0, 600.0), Vector3(0.1, 200.0, 400.0)]
	yes(Flick.velocity(trail, 0.6, Vector2(200.0, 400.0)).length() < Flick.PUT_DOWN, "it's put down")


func test_a_stutter_doesnt_spoil_the_flick() -> void:
	# The same flick, from 600 up to 315, however the phone happens to chop it up. Each has where your thumb was
	# at every picture, and when it found out you'd let go.
	var ways: Dictionary[String, Array] = {
		"all behind one picture": [[Vector2(5.0, 600), Vector2(5.2, 600)], 5.4],
		"letting go comes with the next picture": [[Vector2(5.0, 600), Vector2(5.2, 315)], 5.216],
		"half in each": [[Vector2(5.0, 600), Vector2(5.2, 450)], 5.3],
		"even picking it up": [[Vector2(5.2, 600)], 5.2],
	}
	for way in ways:
		var trail: Array[Vector3] = []
		for one: Vector2 in ways[way][0]:
			trail.append(Vector3(one.x, 200.0, one.y))
		var speed := Flick.velocity(trail, ways[way][1], Vector2(200.0, 315.0)).length()
		yes(speed > 1000.0 and speed < 2500.0, "%s: %d points a second" % [way, speed])


func test_a_wobble_as_you_let_go_isnt_a_flick() -> void:
	var trail: Array[Vector3] = []
	for i in 30:
		trail.append(Vector3(i / 60.0, 200.0, 600.0))
	yes(Flick.velocity(trail, 0.5, Vector2(200.0, 595.0)).length() < Flick.PUT_DOWN, "it's put down")
