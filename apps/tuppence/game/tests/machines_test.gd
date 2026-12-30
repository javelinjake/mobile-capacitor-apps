extends Check
## Going from one machine to the next, and what Dad makes while you're out.


func test_the_first_machine_is_free_and_the_rest_open_once() -> void:
	# 1. Set up: Penny Falls broken, with four prizes.
	var all := all_but_last()
	all.append(&"third_shelf")
	var play := play_with(all)
	play.broken = [0]
	play.money = 999.0
	for prize in 4:
		play.collect(prize)
	var before := [play.needs_unlocking(), play.go_next_door()]
	# 2. Do one thing: open the other four, and go next door.
	play.paid = true
	var went := play.go_next_door()
	# 3. Check: the money stays behind and the prizes come too.
	same(before, [true, false], "shut before")
	same([went, play.machine, play.money, play.owned.size(), play.prizes.size()], [true, 1, 0.0, 0, 4], "the Golden Mile")
	near(play.coin_worth(), 10.4, 0.0001, "a 10p with four prizes")


func test_the_other_three_never_ask_again() -> void:
	# 1. Set up: opened, and each machine broken in turn.
	var play := play_with()
	play.paid = true
	for machine in 4:
		play.owned = [play.last_upgrade().id] as Array[StringName]
		play.broken.append(machine)
		# 2. Do one thing: go next door.
		yes(not play.needs_unlocking() and play.go_next_door(), "through to machine %d" % (machine + 2))
	# 3. Check: the fifth is the end.
	play.owned = [play.last_upgrade().id] as Array[StringName]
	same([play.machine, play.is_finished(), play.can_go_next_door()], [4, true, false], "the end")


func test_every_machine_plays_and_breaks() -> void:
	# 1. Set up: each machine with everything but the last thing bought.
	for machine in Machines.ALL.size():
		var table := Table.new(play_with(all_but_last(machine), machine), seeded())
		add_child(table)
		await wait(1.0)
		var inside := table.machine.coins.size()
		var out := [0]
		table.won.connect(func(_coin: Coin, _first: bool) -> void: out[0] += 1)
		# 2. Do one thing: buy the last thing and wait for it to be over.
		table.play.money = table.play.last_upgrade().cost
		yes(table.buy(table.play.last_upgrade().id), "%s's last one is for sale" % table.play.about().name)
		table.spill()
		await wait(table.ending.lasts() + 0.5)
		# 3. Check: nearly all of it came out over the front.
		yes(table.ending.is_over(), "%s is over" % table.play.about().name)
		yes(out[0] > inside * 0.7, "%s: %d came out of %d" % [table.play.about().name, out[0], inside])
		table.queue_free()
		await wait(0.1)


func test_dad_is_paid_for_up_to_four_hours() -> void:
	# 1. Set up: Dad's helping, and it was making 10p a second.
	var play := play_with([&"dad"])
	var save := {"usual": 10.0, "left_at": 1000.0}
	# 2. Do one thing: come back after five minutes, an hour, four hours and a week.
	var paid := [300.0, 3600.0, 14400.0, 604800.0].map(func(gone: float) -> float: return SaveGame.away_pay(play, save, 1000.0 + gone))
	# 3. Check: half the usual rate, and never more than four hours of it.
	same(paid, [0.0, 18000.0, 72000.0, 72000.0], "pence")


func test_dad_is_not_paid_if_he_was_not_there_or_the_clock_went_back() -> void:
	# 1. Set up: a save from an hour ago.
	var save := {"usual": 10.0, "left_at": 5000.0}
	# 2. Do one thing: open it without Dad, with a clock that's gone backwards, and on a broken machine.
	var without := SaveGame.away_pay(play_with([&"hopper"]), save, 8600.0)
	var backwards := SaveGame.away_pay(play_with([&"dad"]), save, 100.0)
	var broken := SaveGame.away_pay(play_with([&"dad", &"third_shelf"]), save, 8600.0)
	# 3. Check.
	same([without, backwards, broken], [0.0, 0.0, 0.0], "pence")


func test_every_prize_has_a_picture_and_a_story() -> void:
	# 1. Set up: all thirty.
	same(Prizes.how_many(), 30, "prizes")
	var names := {}
	for prize in Prizes.how_many():
		# 2. Do one thing: look at it.
		var found := Prizes.find(prize)
		names[found.name] = true
		# 3. Check.
		yes(Prizes.picture(prize) != null and String(found.line).length() > 10, "prize %d is all there" % prize)
	same(names.size(), 30, "different names")


func test_no_machine_gets_too_full_for_a_phone() -> void:
	# 1. Set up: the two that fill up most, with everything on them.
	for machine: int in [3, Play.GHOST]:
		var table := Table.new(play_with(all_but_last(machine), machine), seeded())
		add_child(table)
		# 2. Do one thing: tap away for half a minute.
		for i in 60:
			table.drop_at(-4.0 + fmod(i * 1.7, 8.0))
			await wait(0.5)
		# 3. Check: every coin is something to move and to draw, and 230 ran well on the owner's phone.
		yes(table.machine.coins.size() < 260, "%s has %d coins in it" % [table.play.about().name, table.machine.coins.size()])
		table.queue_free()
		await wait(0.1)
