extends Check
## What you do on each machine that you don't do on the others.


## This machine, with these upgrades, being played.
func _table_for(machine: int, owned: Array[StringName] = []) -> Table:
	var table := Table.new(play_with(owned, machine), seeded())
	table.play.clock = func() -> Dictionary: return {"hour": 12, "weekday": Time.WEEKDAY_WEDNESDAY}
	add_child(table)
	return table


## Writes down everything a machine's own trick does.
func _listen(table: Table) -> Array[StringName]:
	var heard: Array[StringName] = []
	table.way.happened.connect(func(what: StringName, _at: Vector3) -> void: heard.append(what))
	return heard


func test_each_machine_has_its_own_way() -> void:
	# 1. Set up: all six.
	var ways := {}
	for machine in Machines.ALL.size():
		# 2. Do one thing: see how it plays.
		var table := _table_for(machine)
		ways[table.way.get_script().get_global_name()] = true
		table.queue_free()
		await wait(0.05)
	# 3. Check: six different ones.
	same(ways.size(), 6, "ways to play")


func test_a_coin_through_a_lit_gap_lights_the_street() -> void:
	# 1. Set up: the Golden Mile with one gap lit, and a coin about to fall through it.
	var table := _table_for(1)
	var street: Street = table.way
	var heard := _listen(table)
	var gap: Street.Gap = street.gaps.filter(func(one: Street.Gap) -> bool: return one.lit)[0]
	var above := Transform3D(Basis(Vector3.RIGHT, PI / 2.0), Vector3(gap.at.x, gap.at.y + 0.4, Tuning.DROP_Z))
	var coin := table.machine.add_coin(Tuning.Kind.TUPPENCE, above, 10.0)
	# 2. Do one thing: let it fall.
	await wait(0.5)
	# 3. Check: worth double, one lamp nearer the switch-on, and somewhere else has lit up instead.
	same([heard, coin.worth, table.play.charge], [[&"lamp"] as Array[StringName], 20.0, 1.0], "the coin")
	same([gap.lit, street.how_many_lit()], [false, 2], "the gaps")


func test_dad_does_not_light_the_street() -> void:
	# 1. Set up: the same, but it's one of Dad's.
	var table := _table_for(1)
	var heard := _listen(table)
	var gap: Street.Gap = (table.way as Street).gaps.filter(func(one: Street.Gap) -> bool: return one.lit)[0]
	table.machine.add_coin(Tuning.Kind.TUPPENCE, Transform3D(Basis(Vector3.RIGHT, PI / 2.0), Vector3(gap.at.x, gap.at.y + 0.4, Tuning.DROP_Z)), 10.0).by_dad = true
	# 2. Do one thing: let it fall.
	await wait(0.5)
	# 3. Check.
	same([heard.size(), table.play.charge], [0, 0.0], "lamps")


func test_the_chest_opens_when_it_goes_over() -> void:
	# 1. Set up: Treasure Cove, with its chest lifted to the very edge.
	var table := _table_for(2)
	var heard := _listen(table)
	var chest := (table.way as Buried).chest()
	var before := table.play.money
	PhysicsServer3D.body_set_state(chest.body, PhysicsServer3D.BODY_STATE_TRANSFORM, Transform3D(Basis.IDENTITY, Vector3(0, 0.7, Tuning.BED_END + 0.9)))
	# 2. Do one thing: let go.
	await wait(1.5)
	# 3. Check: half of what it holds at once, and the rest is on the pile in doubloons.
	var gold := table.machine.coins.filter(func(coin: Coin) -> bool: return coin.kind == Tuning.Kind.GOLD)
	yes(&"chest_opened" in heard, "it opened")
	yes(table.play.money - before >= 50.0 * Config.CHEST_PAYS / 2.0, "it paid %s" % (table.play.money - before))
	yes(gold.size() >= 6, "%d doubloons" % gold.size())


func test_another_chest_turns_up() -> void:
	# 1. Set up: Treasure Cove with its chest gone.
	var table := _table_for(2)
	table.machine.take_out((table.way as Buried).chest())
	# 2. Do one thing: drop enough coins.
	for i in Config.CHEST_AFTER:
		table.play.ready = 12.0
		table.drop_at(0.0)
		await wait(0.1)
	# 3. Check.
	yes((table.way as Buried).chest() != null, "there's another")


func test_coins_drift_in_space_and_go_where_you_tilt() -> void:
	# 1. Set up: Space Race, with the stars out of the way.
	var landed: Array[float] = []
	var took: Array[float] = []
	for tilt: float in [-1.0, 0.0, 1.0]:
		var table := _table_for(3)
		for star: Floating.Star in (table.way as Floating).stars:
			star.away = 99.0
		(table.way as Floating).steering = tilt
		table.drop_at(0.0)
		var coin := table.machine.coins[-1]
		# 2. Do one thing: let it come all the way down.
		while not coin.landed and coin.age < 9.0:
			await wait(0.05)
		landed.append(coin.now.origin.x)
		took.append(coin.age)
		table.queue_free()
		await wait(0.05)
	# 3. Check: slow, and a good way to whichever side you tilted.
	yes(took.min() > 2.0, "it took %s" % [took])
	yes(landed[0] < -2.5 and absf(landed[1]) < 0.6 and landed[2] > 2.5, "it came down at %s" % [landed])


func test_a_star_makes_a_coin_worth_five() -> void:
	# 1. Set up: Space Race with one star straight below the coin.
	var table := _table_for(3)
	var heard := _listen(table)
	var way: Floating = table.way
	for star in way.stars:
		star.home = Vector2(0, 5.4)
	table.drop_at(0.0)
	var coin := table.machine.coins[-1]
	# 2. Do one thing: let it drift through.
	await wait(2.5)
	# 3. Check: once only, however many stars it meets.
	same([heard, coin.worth], [[&"star"] as Array[StringName], 200.0 * Config.STAR_PAYS], "the coin")


func test_the_two_shelves_take_turns() -> void:
	# 1. Set up: The Big Tuppence.
	var table := _table_for(4)
	var shelves := table.machine.works.shelves
	var apart := 0.0
	var both := 0
	# 2. Do one thing: watch it for a few seconds.
	for i in 240:
		await wait(1.0 / 60.0)
		apart = maxf(apart, absf(shelves[0].now - shelves[1].now))
		both += int((table.way as TwoShelves).is_moment(0) and (table.way as TwoShelves).is_moment(1))
	# 3. Check: right out while the other's right in, and never both sides' moment at once.
	near(apart, Tuning.STROKE, 0.05, "how far apart they get")
	same(both, 0, "both at once")


func test_a_coin_dropped_on_time_is_worth_double() -> void:
	# 1. Set up: The Big Tuppence, waiting for the left-hand side to light up.
	var table := _table_for(4)
	var way: TwoShelves = table.way
	while not way.is_moment(0):
		await wait(1.0 / 60.0)
	# 2. Do one thing: drop one on each side.
	table.drop_at(-2.0)
	table.drop_at(2.0)
	# 3. Check: only the left one was on time.
	same([table.machine.coins[-2].worth, table.machine.coins[-1].worth], [1600.0, 800.0], "the coins")


func test_the_train_pays_more_the_fuller_it_is() -> void:
	# 1. Set up: the Ghost Train, with a train in the middle of the machine.
	var table := _table_for(5)
	var heard := _listen(table)
	var way: Train = table.way
	while not way.is_running or way.x < 1.5:
		await wait(0.1)
	var before := table.play.money
	# 2. Do one thing: put six coins in the first carriage and wait for the far end.
	for i in 6:
		var at := Vector3(way.middle_of(0) + (i % 3 - 1) * 0.4, 2.7, 0.2)
		table.machine.add_coin(Tuning.Kind.TUPPENCE, Transform3D(Basis.IDENTITY, at), 2000.0)
		await wait(0.03)
	await wait(0.2)
	var aboard := way.how_many_aboard()
	while way.is_running:
		await wait(0.1)
	# 3. Check: all six went, and each was worth 1.6 of an ordinary one.
	same([aboard, heard.count(&"train_paid")], [6, 1], "aboard")
	near(way.paid, 6 * 2000.0 * 1.6, 1.0, "what it paid")
	yes(table.play.money - before >= way.paid, "and you got it")
