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
		var spot := Vector3(sin(n * 1.7) * 1.4, -n * 0.03, Feel.LINE)
		near(again.at(spot), hole.ground.at(spot), 0.012, "the ground at %s" % spot)
	same(kept.rope.size(), hole.rope.line.size(), "the rope")
	keeper.forget()
	again.queue_free()
	hole.queue_free()
