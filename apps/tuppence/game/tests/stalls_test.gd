extends Check
## The side stalls, today's fifty and the last surprise.


func _open(scene: String) -> Stall:
	var stall: Stall = (load(scene) as PackedScene).instantiate()
	add_child(stall)
	return stall


func test_there_is_a_different_stall_after_each_machine() -> void:
	# 1. Set up, 2. do one thing: walk from each machine to the next.
	var walked: Array[String] = []
	for machine in Play.LAST:
		walked.append(Route.stall_after(machine))
	# 3. Check: they take turns, and each is there.
	for i in walked.size():
		yes(ResourceLoader.exists(walked[i]), "%s is there" % walked[i])
		yes(i == 0 or walked[i] != walked[i - 1], "not the same one twice running")


func test_a_go_is_worth_an_upgrade_or_so_and_never_costs() -> void:
	# 1. Set up: what the first upgrade costs on the second machine.
	var first := float(Machines.ALL[1].upgrades[0].cost)
	# 2. Do one thing: do badly, well, and far too well.
	var got := [Stall.head_start(0, 14.0, 1), Stall.head_start(14, 14.0, 1), Stall.head_start(99, 14.0, 1)]
	# 3. Check: nothing's taken, and there's a most.
	same(got, [0.0, first * Stall.MOST_PRIZE, first * Stall.MOST_PRIZE], "head start")


func test_a_hook_held_over_a_ring_catches_the_duck() -> void:
	# 1. Set up: the trough, with a go started.
	var stall := _open(Route.STALLS[0]) as DuckStall
	stall.part = Stall.Part.GOING
	stall.begin()
	stall._finger = 0
	# 2. Do one thing: follow one duck about for two seconds.
	var duck := stall._ducks[0]
	for i in 120:
		var ring := duck.body.transform * Vector3(0, 1.1, 0.28)
		stall._wanted = Vector3(ring.x - 0.1, 0, ring.z)
		await get_tree().process_frame
		if stall.score:
			break
	# 3. Check.
	yes(stall.score >= 1, "caught %d" % stall.score)
	stall.queue_free()


func test_tins_stay_up_until_they_are_hit() -> void:
	# 1. Set up: the first stack.
	var stall := _open(Route.STALLS[1]) as TinStall
	stall.part = Stall.Part.GOING
	# 2. Do one thing: leave it alone for two seconds, then throw one at the middle of it.
	await wait(2.0)
	var alone := stall.score
	stall.touched(stall._eye.unproject_position(TinStall.SHELF_AT + Vector3(0, 0.8, 0)), 0, true)
	await wait(2.5)
	# 3. Check.
	same(alone, 0, "tins down by themselves")
	yes(stall.score >= 2, "%d down after a good throw" % stall.score)
	stall.queue_free()


func test_coins_fall_as_hard_after_the_tins() -> void:
	# 1. Set up: a go at the tins, and then a machine.
	var stall := _open(Route.STALLS[1])
	await wait(0.1)
	stall.queue_free()
	await wait(0.1)
	var table := Table.new(play_with([]), seeded())
	# 2. Do one thing: start it.
	add_child(table)
	await wait(0.1)
	# 3. Check.
	same(PhysicsServer3D.area_get_param(table.get_world_3d().space, PhysicsServer3D.AREA_PARAM_GRAVITY), Tuning.GRAVITY, "the pull")


func test_the_fifty_is_fifty_and_the_same_for_everybody() -> void:
	# 1. Set up: two people on the same day.
	var goes: Array[Fifty.Go] = [Fifty.Go.new("2026-12-30"), Fifty.Go.new("2026-12-30")]
	var drops: Array[int] = [0, 0]
	var kinds: Array[Array] = [[], []]
	for i in 2:
		# 2. Do one thing: drop for as long as there are any, with plenty of waiting about.
		for turn in 200:
			goes[i].tick(1.0)
			for one in goes[i].drop():
				drops[i] += 1
				kinds[i].append(one.kind)
	# 3. Check: the hopper never fills up again, and they got the same coins.
	same(drops, [50, 50] as Array[int], "coins dropped")
	same(kinds[0], kinds[1], "what they were")


func test_the_last_surprise_has_every_prize_in_it() -> void:
	# 1. Set up: the Big Tuppence, making a noise.
	var stall := _open(Route.RATTLE) as Rattle
	stall.part = Stall.Part.GOING
	stall.begin()
	# 2. Do one thing: bang it twice more.
	var seen := {}
	var look := func() -> void:
		for coin in stall._table.machine.coins:
			if coin.kind == Tuning.Kind.PRIZE:
				seen[coin.prize] = true
	for i in 2:
		await wait(1.6)
		look.call()
		stall._bang()
	await wait(1.8)
	look.call()
	# 3. Check: all thirty have come down.
	same([stall._to_rain.size(), seen.size()], [0, Prizes.how_many()], "prizes left, and in the machine")
	stall.queue_free()
