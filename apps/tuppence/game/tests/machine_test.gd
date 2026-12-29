extends Check
## The coins themselves, in the real physics.


func _table(owned: Array[StringName] = []) -> Table:
	var table := Table.new(play_with(owned), seeded())
	add_child(table)
	return table


func test_never_loses_count_of_a_coin() -> void:
	# 1. Set up: a full machine. Count what's in it.
	var table := _table()
	var at_start := table.machine.coins.size()
	var count := {"won": 0, "lost": 0, "dropped": 0}
	table.won.connect(func(_coin: Coin, _first: bool) -> void: count.won += 1)
	table.lost.connect(func(_coin: Coin) -> void: count.lost += 1)
	# 2. Do one thing: a minute of play, one drop a second.
	for second in 60:
		count.dropped += 1 if table.drop_at(randf_range(-4.0, 4.0)) else 0
		await wait(1.0)
	# 3. Check: everything that went in is somewhere.
	var falling := table.machine.coins.filter(func(coin: Coin) -> bool: return coin.won).size()
	same(count.won + count.lost + table.machine.coins.size() - falling, at_start + count.dropped, "coins")
	yes(count.dropped > 45, "%d dropped" % count.dropped)
	yes(count.won > 10, "%d won" % count.won)


func test_every_coin_stays_inside_the_machine() -> void:
	# 1. Set up: a machine with the sides blocked. Give any coin that was already half out a moment to go.
	var table := _table([Upgrades.GUARDS])
	var lost := [0]
	await wait(4.0)
	table.lost.connect(func(_coin: Coin) -> void: lost[0] += 1)
	# 2. Do one thing: play for forty seconds.
	for i in 40:
		table.drop_at(randf_range(-4.3, 4.3))
		await wait(1.0)
	# 3. Check: none went out of the sides, and none are inside a wall.
	same(lost[0], 0, "lost")
	for coin in table.machine.coins:
		var at := coin.now.origin
		yes(absf(at.x) < Tuning.WIDTH / 2.0 and at.z > Tuning.BOARD_Z, "a coin at %s" % at)


func test_coins_start_dropping_straight_away() -> void:
	# 1. Set up: a machine nobody has touched. Note when each coin goes off the shelf and over the front.
	var table := _table()
	var count := {"front": 0}
	table.won.connect(func(_coin: Coin, _first: bool) -> void: count.front += 1)
	var on_shelf := table.machine.coins.filter(func(coin: Coin) -> bool: return coin.now.origin.y > Tuning.SHELF_TOP)
	# 2. Do one thing: eight taps in ten seconds.
	for i in 8:
		table.drop_at(randf_range(-4.0, 4.0))
		await wait(1.25)
	# 3. Check: some have dropped off the shelf, and some have been won.
	var fell := on_shelf.filter(func(coin: Coin) -> bool: return coin.now.origin.y < Tuning.SHELF_TOP).size()
	yes(fell >= 3, "%d off the shelf" % fell)
	yes(count.front >= 3, "%d over the front" % count.front)


func test_the_pile_never_lies_still() -> void:
	# 1. Set up: a machine that's had half a minute to settle, and nobody playing.
	var table := _table()
	await wait(30.0)
	var fewest := 1.0
	var stroke := TAU / (Tuning.SHELF_RATE * Tuning.RESTING)
	# 2. Do one thing: watch the bed for ten strokes, and note how far each coin gets in each.
	for look in 10:
		var start := {}
		var furthest := {}
		for coin in table.machine.coins:
			if coin.now.origin.y < Tuning.SHELF_TOP:
				start[coin] = coin.now.origin
				furthest[coin] = 0.0
		for part in 8:
			await wait(stroke / 8.0)
			for coin: Coin in start:
				furthest[coin] = maxf(furthest[coin], coin.now.origin.distance_to(start[coin]))
		var moved := furthest.values().filter(func(far: float) -> bool: return far > 0.04)
		fewest = minf(fewest, float(moved.size()) / start.size())
	# 3. Check: most of it shuffled every time.
	yes(fewest > 0.6, "only %d%% moved" % roundi(fewest * 100.0))


func test_nothing_is_flung_about_as_it_starts() -> void:
	# 1. Set up: a machine nobody has touched.
	var table := _table()
	var fastest := 0.0
	# 2. Do one thing: watch the first second.
	for step in 60:
		await wait(1.0 / 60.0)
		for coin in table.machine.coins:
			fastest = maxf(fastest, (coin.now.origin.y - coin.before.origin.y) * 60.0)
	# 3. Check: nothing jumped up.
	yes(fastest < 4.0, "one went up at %.1f a second" % fastest)


func test_two_coins_on_one_spot_move_apart() -> void:
	# 1. Set up: an empty machine with two coins in exactly the same place on the bed.
	var machine := CoinMachine.new()
	add_child(machine)
	var spot := Transform3D(Basis.IDENTITY, Vector3(0, 0.1, 7.0))
	var one := machine.add_coin(Tuning.Kind.TUPPENCE, spot, 2.0, false)
	var other := machine.add_coin(Tuning.Kind.TUPPENCE, spot, 2.0, false)
	# 2. Do one thing: wait two seconds.
	await wait(2.0)
	# 3. Check: side by side or one on the other, but not in the same place.
	var gap := one.now.origin - other.now.origin
	yes(absf(gap.y) > Tuning.COIN_HEIGHT * 0.8 or Vector2(gap.x, gap.z).length() > 0.9, "they are %s apart" % gap)


func test_a_machine_left_alone_gives_next_to_nothing_away() -> void:
	# 1. Set up: a full machine, given a minute to finish what it was doing.
	var table := _table()
	await wait(60.0)
	var won := table.play.won
	var inside := table.machine.coins.size()
	# 2. Do one thing: go and make tea.
	await wait(60.0)
	# 3. Check: no free money to speak of. It never stops shuffling, so the odd one works its way out.
	yes(table.play.won - won <= 1, "%d won while nobody played" % (table.play.won - won))
	yes(table.machine.coins.size() >= inside - 8, "%d of %d still in" % [table.machine.coins.size(), inside])


func test_a_coin_lands_near_where_you_aimed() -> void:
	# 1. Set up: twelve coins dropped down the middle.
	var table := _table()
	table.machine.clear()
	var coins: Array[Coin] = []
	table.dropped.connect(func(coin: Coin, _by_dad: bool) -> void: coins.append(coin))
	for i in 12:
		table.drop_at(0.0)
		await wait(0.5)
	# 2. Do one thing: let them land.
	await wait(2.0)
	# 3. Check: on the shelf, not stuck on the pins, and most within a coin or two of the middle.
	var close := coins.filter(func(coin: Coin) -> bool: return absf(coin.now.origin.x) < 2.0).size()
	yes(close >= 8, "%d of 12 landed close" % close)
	for coin in coins:
		yes(coin.now.origin.y < Tuning.RAMP_FOOT, "a coin stuck at %s" % coin.now.origin)


func test_the_magnet_brings_coins_over_but_does_not_empty_the_machine() -> void:
	# 1. Set up: a full machine that has settled.
	var table := _table()
	await wait(30.0)
	var before := table.play.won
	var inside := table.machine.coins.size()
	# 2. Do one thing: four pulls.
	for i in 4:
		table.machine.pull()
		await wait(4.0)
	# 3. Check.
	var fell := table.play.won - before
	yes(fell >= 2 and fell < inside / 2.0, "%d of %d fell" % [fell, inside])


func test_the_third_shelf_empties_the_machine() -> void:
	# 1. Set up: a full machine.
	var table := _table()
	await wait(2.0)
	var inside := table.machine.coins.size()
	# 2. Do one thing: put the third shelf in.
	table.spill()
	await wait(3.0)
	# 3. Check: most of it is out within three seconds.
	yes(table.machine.coins.size() < inside * 0.45, "%d of %d still in" % [table.machine.coins.size(), inside])
