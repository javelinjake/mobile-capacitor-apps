extends Check
## The ground itself: cutting it, packing it away, and going a long way down without slowing up.


func test_a_bite_makes_a_hole() -> void:
	var ground := Ground.new()
	add_child(ground)
	yes(ground.at(Vector3(0, -3, Feel.LINE)) > 0.0, "solid before")
	ground.bite(Vector3(0, -3, Feel.LINE), 0.5)
	yes(ground.at(Vector3(0, -3, Feel.LINE)) < 0.0, "gone after")
	yes(ground.at(Vector3(1.2, -3, Feel.LINE)) > 0.0, "solid a bit further along")
	ground.queue_free()


func test_packs_and_comes_back() -> void:
	var ground := Ground.new()
	add_child(ground)
	var random := RandomNumberGenerator.new()
	random.seed = 8
	for n in 120:
		ground.bite(Vector3(random.randf_range(-3, 3), random.randf_range(-8, -1), Feel.LINE), random.randf_range(0.2, 0.6))
	var again := Ground.new()
	add_child(again)
	again.from_save(ground.to_save())
	var worst := 0.0
	for n in 4000:
		var spot := Vector3(random.randf_range(-3.5, 3.5), random.randf_range(-9, -0.5), random.randf_range(-1, 0.6))
		worst = maxf(worst, absf(again.at(spot) - ground.at(spot)))
	yes(worst < 0.012, "at worst it's %.4f m out" % worst)
	ground.queue_free()
	again.queue_free()


## 500 m, with the camera following. What matters is the longest any one frame spends on it, and the memory.
func test_five_hundred_metres() -> void:
	var ground := Ground.new()
	ground.stuff = EarthStuff.new()
	add_child(ground)
	var y := 0.0
	var times: Array[float] = []
	var at_hundred := 0.0
	var awake := 0
	while y > -500.0:
		for n in 2:
			ground.bite(Vector3(sin(y * 0.05) * 1.5, y, Feel.LINE), 0.5, PackedVector4Array(), Feel.BACK)
			y -= 0.25
		ground.focus = -y
		ground.shown = -y
		await get_tree().process_frame
		times.append(ground.work_time)
		awake = maxi(awake, ground.awake_count())
		if at_hundred == 0.0 and y < -100.0:
			at_hundred = Performance.get_monitor(Performance.MEMORY_STATIC)
	times.sort()
	print("        500 m: middling frame %.2f ms, one in a hundred %.2f ms, worst %.2f ms, %d blocks awake at most" % [times[times.size() / 2], times[times.size() * 99 / 100], times[-1], awake])
	yes(times[times.size() * 99 / 100] < 12.0, "a frame of %.1f ms" % times[times.size() * 99 / 100])
	var grew := (Performance.get_monitor(Performance.MEMORY_STATIC) - at_hundred) / 1048576.0
	print("        memory grew %.1f MB from 100 m to 500 m, and the save's %d KB" % [grew, var_to_bytes(ground.to_save()).size() / 1024])
	yes(grew < 12.0, "memory grew %.1f MB" % grew)
	ground.queue_free()
