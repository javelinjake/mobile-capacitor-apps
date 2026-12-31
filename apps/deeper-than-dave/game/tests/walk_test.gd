extends Check
## Him: walking, climbing, falling, digging his way about, and never ending up inside the ground.


func _fits(hole: Hole) -> bool:
	return hole.walker.inside(hole.walker.at.x, hole.walker.at.y + 0.8) < 0.12


func test_digs_down() -> void:
	var hole := hole_at(1.0)
	var from := hole.walker.at.y
	for n in 30 * 25:
		thumb(hole, hole.walker.at + Vector2(0, -2.0))
		hole.update(1.0 / 30.0)
	var went := from - hole.walker.at.y
	print("        dug %.1f m in 25 seconds with the first spade" % went)
	yes(went > 1.6, "dug down %.2f m in 25 s" % went)
	hole.queue_free()


func test_digs_sideways_and_up() -> void:
	for way: Vector2 in [Vector2(2.5, 0.8), Vector2(-2.5, 0.8), Vector2(2.0, 2.6), Vector2(-1.8, -1.0)]:
		var hole := hole_at(6.0)
		hole.game.levels.spade = 6
		var to := hole.walker.at + way
		for n in 30 * 25:
			thumb(hole, to)
			hole.update(1.0 / 30.0)
			if n % 30 == 0:
				yes(_fits(hole), "in the ground at %s going %s" % [hole.walker.at, way])
		yes(hole.walker.chest().distance_to(to) < Feel.REACH + 0.5, "got to %s and stopped at %s" % [to, hole.walker.at])
		hole.queue_free()


func test_slow_phone_doesnt_drop_him_through() -> void:
	var hole := hole_at(20.0)
	# Stood at the top of a 20 m drop, at five pictures a second.
	hole.walker.place(Vector2(0, -2.0))
	for n in 40:
		hole.update(1.0 / 5.0)
		yes(hole.walker.at.y > -21.2, "he's at %.1f and the bottom's at 20" % hole.walker.at.y)
	yes(hole.walker.at.y < -18.5, "he got to the bottom (%.1f)" % hole.walker.at.y)
	hole.queue_free()


func test_poking_about_never_gets_him_stuck() -> void:
	var random := RandomNumberGenerator.new()
	random.seed = 21
	var hole := hole_at(5.0)
	hole.game.levels.spade = 5
	hole.game.levels.bucket = 40
	for go in 28:
		var to := hole.walker.at + Vector2(random.randf_range(-2.8, 2.8), random.randf_range(-3.0, 2.0))
		to.x = clampf(to.x, -5.0, 5.0)
		for n in 45:
			thumb(hole, to)
			hole.update(1.0 / 30.0)
		yes(_fits(hole), "in the ground at %s" % hole.walker.at)
	# Whatever mess he's made, he can still dig down out of it.
	hole.release()
	var from := hole.walker.at.y
	for n in 30 * 14:
		thumb(hole, hole.walker.at + Vector2(0, -2.0))
		hole.update(1.0 / 30.0)
	yes(from - hole.walker.at.y > 1.0, "dug %.2f m down out of it" % (from - hole.walker.at.y))
	hole.queue_free()


## Something in the wall, well above the bottom of the hole. He climbs up and stays there till it's his.
func test_hangs_on_to_dig_up_a_wall() -> void:
	var hole := hole_at(14.0)
	var spot := Vector2(2.6, -8.0)
	var lowest := 0.0
	var got_up := false
	for n in 30 * 40:
		thumb(hole, spot)
		hole._round = null
		hole.update(1.0 / 30.0)
		if hole.walker.at.y > -9.6:
			got_up = true
		if got_up:
			lowest = minf(lowest, hole.walker.at.y)
		if hole.ground.at(Vector3(spot.x, spot.y, Feel.LINE)) < 0.0:
			break
	yes(got_up, "never got up there")
	yes(hole.ground.at(Vector3(spot.x, spot.y, Feel.LINE)) < 0.0, "never dug it")
	yes(lowest > -11.0, "fell back to %.1f m" % lowest)
	hole.queue_free()
