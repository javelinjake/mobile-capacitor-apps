extends Check
## Him: walking, climbing, falling, digging his way about, and never ending up inside the ground.


func _fits(hole: Hole) -> bool:
	return hole.walker.inside(hole.walker.at.x, hole.walker.at.y + 0.8) < 0.12


func test_goes_where_the_stick_says() -> void:
	for way: Vector2 in [Vector2(2.5, 0.8), Vector2(-2.5, 0.8), Vector2(2.0, 2.6), Vector2(-1.8, -1.0)]:
		var hole := hole_at(6.0)
		hole.game.levels.tool = 7
		hole.game.levels.bucket = 30
		var to := hole.walker.chest() + way
		var nearest := INF
		for n in 30 * 30:
			Thumbs.go_for(hole, to)
			hole.update(1.0 / 30.0)
			nearest = minf(nearest, hole.walker.chest().distance_to(to))
			if n % 30 == 0:
				yes(_fits(hole), "in the ground at %s going %s" % [hole.walker.at, way])
			if nearest < 0.4:
				break
		yes(nearest < 0.4, "got within %.2f m of %s and stopped at %s" % [nearest, to, hole.walker.at])
		hole.queue_free()


## With no Dig button at all: along the bottom, up the wall, hanging there, and down again.
func test_walks_climbs_and_lets_go() -> void:
	var hole := hole_at(8.0)
	var stick := func(way: Vector2, long: float) -> void:
		for n in int(long * 30.0):
			Thumbs.point(hole, way, false)
			hole.update(1.0 / 30.0)
	stick.call(Vector2(0, 1), 1.5)
	yes(hole.walker.how == Walker.How.CLIMB, "climbing")
	yes(hole.walker.at.y > -6.8, "only got up to %.1f" % hole.walker.at.y)
	var high := hole.walker.at.y
	stick.call(Vector2.ZERO, 1.0)
	near(hole.walker.at.y, high, 0.10, "hangs on when the stick's let go")
	stick.call(Vector2(0, -1), 1.6)
	yes(hole.walker.at.y < -7.8, "down at the bottom again, at %.1f" % hole.walker.at.y)
	hole.queue_free()


func test_climbs_out_onto_the_grass_no_further() -> void:
	var hole := hole_at(2.0)
	for n in 30 * 6:
		Thumbs.point(hole, Vector2(0, 1), false)
		hole.update(1.0 / 30.0)
	yes(hole.walker.at.y < Ground.LAWN + 0.05 and hole.walker.at.y > -0.9, "he's at %.2f" % hole.walker.at.y)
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
	hole.game.levels.tool = 7
	hole.game.levels.bucket = 40
	for go in 28:
		var to := hole.walker.at + Vector2(random.randf_range(-2.8, 2.8), random.randf_range(-3.0, 2.0))
		to.x = clampf(to.x, -5.0, 5.0)
		for n in 45:
			Thumbs.go_for(hole, to)
			hole.update(1.0 / 30.0)
		yes(_fits(hole), "in the ground at %s" % hole.walker.at)
	# Whatever mess he's made, he can still dig down out of it.
	hole.release()
	var from := hole.walker.at.y
	for n in 30 * 14:
		Thumbs.point(hole, Vector2(0, -1))
		hole.update(1.0 / 30.0)
	yes(from - hole.walker.at.y > 1.0, "dug %.2f m down out of it" % (from - hole.walker.at.y))
	hole.queue_free()


## Something in the wall, well above the bottom of the hole. He climbs up, points at it, and stays there till it's his.
func test_hangs_on_to_dig_up_a_wall() -> void:
	var hole := hole_at(14.0)
	hole.game.levels.tool = 5
	hole.game.levels.bucket = 30
	while hole.walker.at.y < -8.6:
		Thumbs.point(hole, Vector2(0, 1), false)
		hole.update(1.0 / 30.0)
	var lowest := hole.walker.at.y
	var before := hole.pieces_out
	for n in 30 * 12:
		Thumbs.point(hole, Vector2(1, 0))
		hole.update(1.0 / 30.0)
		lowest = minf(lowest, hole.walker.at.y)
	yes(hole.pieces_out - before > 5, "only %d pieces" % (hole.pieces_out - before))
	yes(lowest > -9.0, "fell back to %.1f m" % lowest)
	hole.queue_free()
