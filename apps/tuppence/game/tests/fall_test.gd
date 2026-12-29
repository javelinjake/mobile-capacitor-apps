extends Check
## Telling a big fall from a trickle.


func test_twenty_in_a_second_is_a_big_fall() -> void:
	# 1. Set up: nineteen coins in half a second.
	var fall := FallCounter.new()
	for i in 19:
		fall.add(i * 0.025, 2.0)
	var before := fall.big
	# 2. Do one thing: one more.
	fall.add(0.5, 2.0)
	# 3. Check: it counts from the first coin, not the twentieth.
	same([before, fall.big], [false, true], "big")
	same([fall.coins, fall.pence], [20, 40.0], "coins and pence")


func test_a_steady_trickle_is_never_a_big_fall() -> void:
	# 1. Set up: nothing yet.
	var fall := FallCounter.new()
	var ever := false
	# 2. Do one thing: five coins a second for a minute.
	for i in 300:
		fall.tick(i * 0.2)
		fall.add(i * 0.2, 2.0)
		ever = ever or fall.big
	# 3. Check.
	same(ever, false, "big")


func test_a_fall_ends_when_the_coins_stop() -> void:
	# 1. Set up: a big fall.
	var fall := FallCounter.new()
	for i in 30:
		fall.add(i * 0.02, 2.0)
	# 2. Do one thing: wait two seconds.
	fall.tick(2.6)
	# 3. Check: over, with the total still there to show.
	same([fall.big, fall.coins], [false, 30], "big, coins")
