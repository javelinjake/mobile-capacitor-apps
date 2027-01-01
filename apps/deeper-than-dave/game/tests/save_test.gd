extends Check
## Being switched off at any moment costs one trip at the most.

const WHERE := "user://test_hole.dat"


func _fresh() -> Keeper:
	var keeper := Keeper.new(WHERE)
	keeper.forget()
	return keeper


func _saves(money: int) -> Dictionary:
	var game := Game.new(9)
	game.money = money
	game.deepest = 12.5
	game.take(3, "teapot", 4.0)
	return {"game": game.to_save(), "ground": {}, "rope": []}


func test_comes_back_the_same() -> void:
	var keeper := _fresh()
	yes(keeper.open().is_empty(), "nothing there to start with")
	yes(keeper.save(_saves(77)), "saves")
	var game := Game.from_save(keeper.open().game)
	same(game.money, 77, "money")
	same(game.deepest, 12.5, "depth")
	same(game.bucket.size(), 1, "bucket")
	same(game.bucket[0].id, "teapot", "what's in it")
	keeper.forget()


func test_killed_half_way_through() -> void:
	var random := RandomNumberGenerator.new()
	random.seed = 4
	for go in 10:
		var keeper := _fresh()
		keeper.save(_saves(1))
		keeper.save(_saves(2))
		# Stopped while writing the third: half of it's there, or it's been moved out of the way and not replaced.
		var whole := FileAccess.get_file_as_bytes(WHERE)
		var part := FileAccess.open(WHERE + ".new", FileAccess.WRITE)
		part.store_buffer(whole.slice(0, random.randi_range(0, whole.size() - 1)))
		part.close()
		if go % 2:
			DirAccess.rename_absolute(WHERE, WHERE + ".old")
		same(Game.from_save(keeper.open().get("game", {})).money, 2, "go %d" % go)
		keeper.forget()


func test_a_spoilt_one_falls_back() -> void:
	for go in 10:
		var keeper := _fresh()
		keeper.save(_saves(1))
		keeper.save(_saves(2))
		var bytes := FileAccess.get_file_as_bytes(WHERE)
		var file := FileAccess.open(WHERE, FileAccess.WRITE)
		file.store_buffer(bytes.slice(0, bytes.size() * go / 10))
		file.close()
		same(Game.from_save(keeper.open().get("game", {})).money, 1, "cut off at %d tenths" % go)
		keeper.forget()


func test_ground_and_rope_come_back() -> void:
	var hole := hole_at(9.0)
	var keeper := _fresh()
	yes(keeper.save({"game": hole.game.to_save(), "ground": hole.ground.to_save(), "rope": hole.rope.line}), "saves")
	var kept := keeper.open()
	var again := Ground.new()
	add_child(again)
	again.from_save(kept.ground)
	for n in 300:
		var spot := Vector2(sin(n * 1.7) * 1.4, -n * 0.03)
		near(again.at(spot), hole.ground.at(spot), 0.012, "the ground at %s" % spot)
	same(kept.rope.size(), hole.rope.line.size(), "the rope")
	keeper.forget()
	again.queue_free()
	hole.queue_free()


## A real hole, dug with the first playtest build and saved by it. Everything in it's still there in this one.
func test_opens_a_hole_from_the_first_build() -> void:
	var file := FileAccess.open("res://tests/first_build_hole.dat", FileAccess.READ)
	var long := file.get_32()
	var kept: Dictionary = bytes_to_var(file.get_buffer(file.get_length() - 4).decompress(long, FileAccess.COMPRESSION_ZSTD))
	var ground := Ground.new()
	add_child(ground)
	ground.from_save(kept.ground)
	var wrong := 0
	for each: Array in kept.like:
		var spot := Vector2(each[0], each[1])
		# Right on an edge it can go either way.
		if absf(ground.at(spot)) > 0.08 and (ground.at(spot) > 0.0) != bool(each[2]):
			wrong += 1
	yes(wrong < kept.like.size() / 100, "%d of %d places are wrong" % [wrong, kept.like.size()])
	var game := Game.from_save(kept.game)
	same(game.money, 41, "the money")
	near(game.deepest, 16.9, 0.1, "how deep")
	yes(not game.levels.has("spade"), "no spade any more")
	same(Tools.title(game.levels.tool), "Spade", "the tool nearest to what he had")
	same(int(game.levels.bucket), 3, "the bucket")
	yes(game.found.size() > 0, "what he's found")
	ground.queue_free()
	# And it plays.
	var hole := Hole.new()
	add_child(hole)
	hole.ground.from_save(kept.ground)
	hole.rope.line = kept.rope
	hole.open(game)
	var from := hole.walker.at.y
	near(from, (kept.at as Vector2).y, 0.8, "stood where he was")
	for n in 30 * 10:
		Thumbs.point(hole, Vector2(0, -1))
		hole.update(1.0 / 30.0)
	yes(hole.walker.at.y < from - 0.4, "dug from %.2f to %.2f" % [from, hole.walker.at.y])
	hole.queue_free()
