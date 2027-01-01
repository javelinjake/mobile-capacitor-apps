extends Check
## The stick and the Dig button do what they say: he digs the way he's pointed and nowhere else, in even bites.

const STEP := 1.0 / 30.0


## Hold the stick one way for a while. Returns every piece that came out as [how far off the way he was pointed,
## how many squares went, how much earth was in it].
func _dig(hole: Hole, way: Vector2, long: float) -> Array:
	var pieces := []
	var was := [hole.walker.at]
	var keep := func(piece: Pieces.Piece, gone: bool) -> void:
		if gone:
			pieces.append([Pieces.off_aim(was[0], way, piece.spot), piece.earth])
	hole.digging.hit.connect(keep)
	for n in int(long / STEP):
		was[0] = hole.walker.at
		Thumbs.point(hole, way)
		hole.update(STEP)
	hole.digging.hit.disconnect(keep)
	return pieces


## Straight along, up or down, he digs within 45 degrees of the way he's pointed but for the odd corner. At a slant he's
## got to clear in front of his head and under his boots as well, so more of them are over, but never by much.
func test_only_digs_where_hes_pointed() -> void:
	var counts := {true: [0, 0, 0.0], false: [0, 0, 0.0]}
	for tool_: int in [0, 3, 6, 9]:
		for n in 8:
			var way := Vector2.from_angle(n * TAU / 8.0)
			var straight := n % 2 == 0
			var hole := hole_at(6.0)
			hole.game.levels.tool = tool_
			hole.game.levels.bucket = 30
			var pieces := _dig(hole, way, 8.0)
			for each: Array in pieces:
				counts[straight][0] += 1
				counts[straight][1] += 1 if each[0] > PI * 0.25 else 0
				counts[straight][2] = maxf(counts[straight][2], rad_to_deg(each[0]))
			# There's nothing over his head but the shaft.
			if way.y < 0.99:
				yes(pieces.size() > 0, "tool %d got nothing out going %s" % [tool_, way.snappedf(0.1)])
			hole.queue_free()
	for straight: bool in counts:
		var count: Array = counts[straight]
		print("        %s: %d pieces, %d more than 45 degrees off, the furthest %d" % ["straight" if straight else "at a slant", count[0], count[1], count[2]])
	yes(counts[true][1] <= counts[true][0] / 20, "%d pieces were off to one side" % counts[true][1])
	for straight: bool in counts:
		yes(counts[straight][2] < 65.0, "one was %d degrees off" % counts[straight][2])


func test_every_bite_is_about_the_same() -> void:
	for tool_: int in [1, 6]:
		var least := INF
		var most := 0.0
		var said := ""
		for way: Vector2 in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, -1), Vector2(0.7, -0.7), Vector2(-0.7, 0.7)]:
			var hole := hole_at(6.0)
			hole.game.levels.tool = tool_
			hole.game.levels.bucket = 30
			var pieces := _dig(hole, way, 14.0)
			var sum := 0.0
			for each: Array in pieces:
				sum += each[1]
			sum /= maxf(pieces.size(), 1.0)
			var whole := PI * Tools.size(tool_) ** 2
			said += " %d%%" % (sum / whole * 100.0)
			least = minf(least, sum)
			most = maxf(most, sum)
			hole.queue_free()
		print("        tool %d, middling share of a bite that was earth, each way:%s" % [tool_, said])
		yes(most < least * 1.6, "tool %d takes %.4f one way and %.4f another" % [tool_, least, most])


## Along is along: a tunnel doesn't creep up or down.
func test_a_level_tunnel_stays_level() -> void:
	for tool_: int in [2, 6, 8]:
		for side: float in [-1.0, 1.0]:
			var hole := hole_at(6.0)
			hole.game.levels.tool = tool_
			hole.game.levels.bucket = 30
			_dig(hole, Vector2(side, 0), 4.0)
			var from := hole.walker.at
			_dig(hole, Vector2(side, 0), 20.0)
			var went := hole.walker.at - from
			print("        tool %d went %.2f m along and %.2f m up" % [tool_, absf(went.x), went.y])
			yes(absf(went.y) < 0.12 + absf(went.x) * 0.06, "went %.2f along and %.2f up" % [went.x, went.y])
			yes(absf(went.x) > 0.3, "only went %.2f" % went.x)
			hole.queue_free()


func test_stops_when_you_let_go() -> void:
	var hole := hole_at(6.0)
	hole.game.levels.tool = 6
	_dig(hole, Vector2(1, 0), 5.0)
	hole.release()
	for n in 30:
		hole.update(STEP)
	var before := [hole.pieces_out, hole.walker.at]
	for n in 90:
		hole.update(STEP)
	same(hole.pieces_out, before[0], "pieces after letting go")
	yes(hole.walker.at.distance_to(before[1]) < 0.02, "and he stays put")
	yes(hole.digging.aim.distance_to(Vector2(1, 0)) < 0.01, "still pointed where he was")
	hole.queue_free()


## Walking about with the stick on its own never digs anything.
func test_walking_isnt_digging() -> void:
	var hole := hole_at(6.0)
	for way: Vector2 in [Vector2(1, 0), Vector2(0, 1), Vector2(-1, -1)]:
		for n in 60:
			Thumbs.point(hole, way, false)
			hole.update(STEP)
	same(hole.pieces_out, 0, "pieces")
	hole.queue_free()


func test_one_tap_is_one_swing() -> void:
	var hole := hole_at(6.0)
	hole.game.levels.tool = 6
	Thumbs.point(hole, Vector2(0, -1), false)
	hole.update(STEP)
	hole.digging.stick = Vector2.ZERO
	hole.digging.held = true
	hole.update(STEP)
	hole.digging.held = false
	for n in 60:
		hole.update(STEP)
	same(hole.digging.swings, 1, "swings")
	hole.queue_free()


## Better tools dig faster, by about what the shed says.
func test_better_tools_are_faster() -> void:
	var last := 0.0
	var said := ""
	for tool_ in 12:
		var hole := hole_at(6.0)
		hole.game.levels.tool = tool_
		hole.game.levels.bucket = 30
		var from := hole.walker.at.y
		_dig(hole, Vector2(0, -1), 12.0 if tool_ > 4 else 40.0)
		var speed := (from - hole.walker.at.y) / (12.0 if tool_ > 4 else 40.0)
		said += " %.3f" % speed
		yes(speed > last * 1.02, "tool %d digs %.3f m a second and the one before %.3f" % [tool_, speed, last])
		last = speed
		hole.queue_free()
	print("        metres a second straight down:" + said)


## Letting go halfway through a piece, or being shifted off it, doesn't waste what he's done.
func test_what_hes_done_still_counts() -> void:
	var hole := hole_at(40.0)
	hole.game.levels.tool = 3
	var digging := hole.digging
	digging.stick = Vector2.RIGHT
	digging.held = true
	var steps := 0
	while (not digging.piece or digging.piece.done <= 0.0) and steps < 300:
		hole.update(1.0 / 60.0)
		steps += 1
	var done := digging.piece.done
	var spot := digging.piece.spot
	digging.held = false
	digging.stick = Vector2.LEFT
	hole.update(1.0 / 60.0)
	yes(digging.piece == null or digging.piece.spot.distance_to(spot) > 0.3, "turned away from it")
	digging.stick = Vector2.RIGHT
	for n in 30:
		hole.update(1.0 / 60.0)
	yes(digging.piece != null and digging.piece.done >= done * 0.9, "it's still cracked when he turns back")
	hole.queue_free()
