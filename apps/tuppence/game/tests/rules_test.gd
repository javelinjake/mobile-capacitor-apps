extends Check
## Dropping, earning, buying and winning prizes.


func test_dropping_with_none_ready_does_nothing() -> void:
	# 1. Set up: an empty hopper and some money.
	var play := play_with()
	play.ready = 0.4
	play.money = 10.0
	# 2. Do one thing: try to drop.
	var falling := play.drop()
	# 3. Check: nothing fell and nothing was taken.
	same(falling.size(), 0, "coins dropped")
	same(play.ready, 0.4, "hopper")
	same(play.money, 10.0, "money")


func test_a_drop_is_free() -> void:
	# 1. Set up: a new game with 6p in it.
	var play := play_with()
	play.money = 6.0
	# 2. Do one thing: empty the hopper.
	while play.drop():
		pass
	# 3. Check: twelve went in and the 6p is still there.
	same(play.dropped, 12, "coins dropped")
	same(play.money, 6.0, "money")


func test_the_hopper_fills_up_and_stops_at_twelve() -> void:
	# 1. Set up: a hopper with nothing in it.
	var play := play_with()
	play.ready = 0.0
	# 2. Do one thing: wait five seconds, then a minute.
	for i in 300:
		play.tick(1.0 / 60.0)
	var soon := play.ready
	for i in 3600:
		play.tick(1.0 / 60.0)
	# 3. Check: 1.2 a second, and never more than it holds.
	near(soon, 6.0, 0.01, "after five seconds")
	same(play.ready, 12.0, "after a minute")


func test_money_never_goes_below_zero() -> void:
	# 1. Set up: a penny short of the first upgrade.
	var play := play_with()
	var price := Upgrades.price(Upgrades.find(Upgrades.HOPPER))
	play.money = price - 1.0
	# 2. Do one thing: try to buy it.
	var bought := play.buy(Upgrades.HOPPER)
	# 3. Check: refused, and the money wasn't touched.
	same(bought, false, "bought")
	same(play.money, price - 1.0, "money")


func test_buying_takes_the_price_and_happens_once() -> void:
	# 1. Set up: enough for the first upgrade many times over.
	var play := play_with()
	play.money = 500.0
	# 2. Do one thing: buy it twice.
	var first := play.buy(Upgrades.HOPPER)
	var second := play.buy(Upgrades.HOPPER)
	# 3. Check: the second time does nothing.
	same([first, second], [true, false], "bought")
	same(play.money, 500.0 - Upgrades.price(Upgrades.find(Upgrades.HOPPER)), "money")


func test_the_shop_shows_the_three_cheapest_left() -> void:
	# 1. Set up: the second one bought already.
	var play := play_with([Upgrades.POLISH])
	# 2. Do one thing: look in the shop.
	var showing := play.offers().map(func(one: Dictionary) -> StringName: return one.id)
	# 3. Check.
	same(showing, [Upgrades.HOPPER, Upgrades.HEAVY, Upgrades.DAD], "showing")


func test_the_third_shelf_only_shows_after_the_other_eleven() -> void:
	# 1. Set up: ten of the eleven owned, and all the money in the world.
	var ten := all_but_last()
	ten.erase(Upgrades.PAIR)
	var play := play_with(ten)
	play.money = 1000000.0
	var early := play.buy(Upgrades.THIRD_SHELF)
	# 2. Do one thing: buy the eleventh.
	play.buy(Upgrades.PAIR)
	# 3. Check: it wasn't for sale before, and now it's the only thing that is.
	same(early, false, "bought early")
	same(play.offers().map(func(one: Dictionary) -> StringName: return one.id), [Upgrades.THIRD_SHELF], "showing")


func test_a_new_duck_adds_one_per_cent_and_the_same_one_adds_nothing() -> void:
	# 1. Set up: no ducks.
	var play := play_with()
	# 2. Do one thing: win the pink one twice.
	var first := play.collect(1)
	var after_first := play.coin_worth()
	var second := play.collect(1)
	# 3. Check.
	same([first, second], [true, false], "new to the shelf")
	near(after_first, 2.02, 0.0001, "a coin after the first")
	near(play.coin_worth(), 2.02, 0.0001, "a coin after the second")


func test_polishing_does_not_change_coins_already_dropped() -> void:
	# 1. Set up: a coin already falling.
	var play := play_with()
	play.money = 1000.0
	var before := play.drop()[0]
	# 2. Do one thing: polish.
	play.buy(Upgrades.POLISH)
	# 3. Check: the old one still pays 2p, the next one pays 4p.
	same(before.worth, 2.0, "dropped before")
	same(play.drop()[0].worth, 4.0, "dropped after")


func test_dad_drops_one_every_two_seconds_and_uses_his_own() -> void:
	# 1. Set up: Dad's helping and the hopper is empty.
	var play := play_with([Upgrades.DAD])
	play.ready = 0.0
	var drops := 0
	# 2. Do one thing: leave him to it for twenty seconds.
	for i in 1200:
		drops += play.tick(1.0 / 60.0).count(Upgrades.DAD)
	var ready := play.ready
	play.drop(true)
	# 3. Check: ten drops, and the hopper is the player's.
	near(drops, 10, 1, "drops")
	same(play.ready, ready, "hopper")


func test_only_one_duck_waits_at_a_time() -> void:
	# 1. Set up: enough coins dropped to earn a duck.
	var play := play_with([Upgrades.DUCK])
	for i in 40:
		play.drop(true)
	# 2. Do one thing: ask for one while another is waiting, then again once it's gone.
	var while_waiting := play.next_prize(true)
	var once_gone := play.next_prize(false)
	# 3. Check: and then it takes another forty.
	yes(while_waiting == null, "no second duck")
	yes(once_gone != null and once_gone.worth == 50.0, "a duck worth 25 coins")
	yes(play.next_prize(false) == null, "not two in a row")


func test_fast_and_slow_screens_earn_the_same() -> void:
	# 1. Set up: the same game on a 30 and a 120 frame screen.
	var found: Array = []
	for frames in [30, 120]:
		var play := play_with([Upgrades.DAD, Upgrades.MAGNET])
		play.ready = 0.0
		var happened: Array[StringName] = []
		# 2. Do one thing: play a minute.
		for i in frames * 60:
			happened.append_array(play.tick(1.0 / frames))
		found.append([happened.count(Upgrades.DAD), happened.count(Upgrades.MAGNET), play.ready])
	# 3. Check: the same drops, the same pulls, the same hopper.
	near(found[0][0], found[1][0], 1, "Dad's drops")
	same(found[0][1], found[1][1], "magnet pulls")
	near(found[0][2], found[1][2], 0.01, "hopper")
