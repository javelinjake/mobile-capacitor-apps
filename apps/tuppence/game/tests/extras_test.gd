extends Check
## The party pieces, banging the glass, the gull and Dad's dares.


func _table(owned: Array[StringName] = [], machine := 0) -> Table:
	var table := Table.new(play_with(owned, machine), seeded())
	add_child(table)
	return table


func test_a_party_piece_needs_charging_and_is_used_up() -> void:
	# 1. Set up: two upgrades, and one coin short of a full charge.
	var play := play_with([&"hopper", &"polish"])
	play.charge = play.about().party.takes - 1.0
	var early := play.use_party()
	# 2. Do one thing: win one more, and use it twice.
	play.earn(2.0)
	var used := [play.use_party(), play.use_party()]
	# 3. Check.
	same([early, used, play.charge], [false, [true, false], 0.0], "used")


func test_every_party_piece_brings_coins_down() -> void:
	# 1. Set up: each machine settled, with nobody dropping coins.
	for machine in Machines.ALL.size():
		if machine == Extras.Party.LIGHTS:
			continue
		var table := _table([&"hopper", &"polish"], machine)
		await wait(6.0)
		table.play.charge = table.play.about().party.takes
		var before := table.play.won
		# 2. Do one thing: set it off.
		yes(table.extras.start_party(), "%s goes off" % table.play.about().party.name)
		await wait(6.0)
		# 3. Check: worth having, but it doesn't empty the machine.
		var fell := table.play.won - before
		yes(fell >= 8 and fell < 140, "%s brought down %d" % [table.play.about().party.name, fell])
		yes(table.extras.party_for < 0.0, "%s is over" % table.play.about().party.name)
		table.queue_free()
		await wait(0.1)


func test_the_switch_on_doubles_what_coins_pay_for_a_while() -> void:
	# 1. Set up: the Golden Mile with the switch-on ready, and a coin already in the machine.
	var table := _table([&"hopper", &"polish"], 1)
	table.play.charge = table.play.about().party.takes
	var coin := table.machine.coins[0]
	var plain := table.pays(coin)
	# 2. Do one thing: switch it on.
	table.extras.start_party()
	var during := table.pays(coin)
	await wait(Config.DOUBLED_FOR + 0.5)
	# 3. Check: double, then back.
	same([during, table.pays(coin)], [plain * 2.0, plain], "pence")


func test_banging_shoves_the_pile_and_too_much_sets_off_the_alarm() -> void:
	# 1. Set up: a settled machine with some money.
	var table := _table()
	await wait(4.0)
	table.play.money = 50.0
	# 2. Do one thing: bang it three times quickly.
	var got := [table.extras.bang(), table.extras.bang(), table.extras.bang()]
	var sulked := table.drop_at(0.0)
	var money := table.play.money
	await wait(Config.SULKS_FOR + 0.2)
	# 3. Check: two shoves, then a sulk that ends by itself and costs nothing.
	same(got, [Glass.Got.SHOVE, Glass.Got.SHOVE, Glass.Got.ALARM], "bangs")
	same([sulked, table.drop_at(0.0)], [false, true], "takes a coin")
	yes(table.play.money >= money, "no money lost")


func test_a_bang_does_not_throw_coins_out_of_the_glass() -> void:
	# 1. Set up: a machine with the sides blocked.
	var table := _table([&"guards"])
	var lost := [0]
	await wait(4.0)
	table.lost.connect(func(_coin: Coin) -> void: lost[0] += 1)
	# 2. Do one thing: two bangs at once, the most it'll take.
	table.extras.bang()
	table.extras.bang()
	var highest := 0.0
	for step in 60:
		await wait(1.0 / 60.0)
		for coin in table.machine.coins:
			highest = maxf(highest, coin.now.origin.y)
	# 3. Check: they hop, they don't fly.
	yes(highest < Tuning.SHELF_TOP + 2.5, "one got up to %.1f" % highest)
	same(lost[0], 0, "lost out of the sides")


func test_the_gull_comes_and_pays_when_it_is_shooed() -> void:
	# 1. Set up: three upgrades, and a gull that's due.
	var table := _table([&"hopper", &"polish", &"heavy"])
	table.extras.gull.hurry()
	await wait(0.2)
	var here := table.extras.gull.doing
	var inside := table.machine.coins.size()
	# 2. Do one thing: shoo it, twice.
	var shooed := [table.extras.shoo(), table.extras.shoo()]
	# 3. Check: it leaves a coin behind, once.
	same([here, shooed], [Gull.Doing.HERE, [true, false]], "shooed")
	same(table.machine.coins.size(), inside + 1, "coins in the machine")


func test_a_gull_left_alone_goes_and_takes_nothing() -> void:
	# 1. Set up: a gull standing there.
	var gull := Gull.new(seeded())
	gull.hurry()
	gull.tick(0.1, true)
	# 2. Do one thing: ignore it.
	var said: Array[StringName] = []
	for i in 200:
		said.append(gull.tick(0.1, true))
	# 3. Check: bored once, and gone.
	same([said.count(&"bored"), gull.doing], [1, Gull.Doing.AWAY], "gone")


func test_a_dare_pays_when_you_do_it_and_costs_nothing_when_you_do_not() -> void:
	# 1. Set up: the same dare twice: win some coins in twenty seconds.
	var nobody := func() -> bool: return false
	var ends: Array[StringName] = []
	for wins: int in [100, 2]:
		var dares := Dares.new(seeded())
		dares.hurry()
		dares.tick(0.1, true, 1.0, nobody)
		dares.kind = Dares.Kind.WIN
		dares.target = 20
		dares.seconds = 20.0
		dares.accept()
		# 2. Do one thing: win that many, then let the time run out.
		for i in wins:
			dares.coin_won(1, false)
		var said := &""
		for i in 250:
			said = dares.tick(0.1, true, 1.0, nobody)
			if said:
				break
		ends.append(said)
	# 3. Check.
	same(ends, [&"won", &"lost"] as Array[StringName], "how they ended")


func test_hands_off_is_lost_by_touching_it_and_won_by_waiting() -> void:
	# 1. Set up: Dad dares you to leave it alone.
	var nobody := func() -> bool: return false
	var ends: Array[StringName] = []
	for touches: bool in [true, false]:
		var dares := Dares.new(seeded())
		dares.hurry()
		dares.tick(0.1, true, 1.0, nobody)
		dares.kind = Dares.Kind.HANDS_OFF
		dares.target = 1
		dares.seconds = 10.0
		dares.accept()
		# 2. Do one thing: drop a coin, or don't.
		if touches:
			dares.coin_dropped(0.0)
		var said := &""
		for i in 150:
			said = dares.tick(0.1, true, 1.0, nobody)
			if said:
				break
		ends.append(said)
	# 3. Check.
	same(ends, [&"lost", &"won"] as Array[StringName], "how they ended")


func test_every_dare_makes_a_sentence() -> void:
	# 1. Set up: a dare of each kind.
	var dares := Dares.new(seeded())
	for kind: Dares.Kind in Dares.Kind.values():
		dares.kind = kind
		dares.target = 12
		dares.seconds = 15.0
		# 2. Do one thing: read it out.
		var words := dares.words("a duck")
		# 3. Check: no gaps left in it.
		yes(words.length() > 10 and "%" not in words, "“%s”" % words)


func test_the_ending_puts_a_stop_to_the_party() -> void:
	# 1. Set up: Nan's handbag, halfway through being tipped out.
	var table := _table([&"hopper", &"polish"], Extras.Party.HANDBAG)
	table.play.charge = table.play.about().party.takes
	table.extras.start_party()
	await wait(1.0)
	yes(table.extras.party_for > 0.0, "it was going")
	# 2. Do one thing: buy the last upgrade.
	table.spill()
	# 3. Check: nothing's left hanging in the air.
	yes(table.extras.party_for < 0.0, "it's put away")
	table.queue_free()
