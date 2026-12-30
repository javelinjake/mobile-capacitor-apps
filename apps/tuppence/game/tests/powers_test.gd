extends Check
## The prizes standing on top of the machine, your lucky 2p, and today's fifty.

const MIDDAY := {"hour": 12, "weekday": Time.WEEKDAY_WEDNESDAY}


## A game with these prizes won and stood on top, at midday on a Wednesday.
func _with_on_top(prizes: Array[int], machine := 0) -> Play:
	var play := play_with([], machine)
	play.clock = func() -> Dictionary: return MIDDAY
	for prize in prizes:
		play.collect(prize)
		play.stand(prize)
	return play


func test_there_is_room_for_three_and_the_oldest_makes_way() -> void:
	# 1. Set up: three on top.
	var play := _with_on_top([0, 1, 2])
	# 2. Do one thing: stand a fourth, take one down, and try one that hasn't been won.
	play.collect(8)
	play.stand(8)
	var four := play.standing.duplicate()
	play.stand(1)
	play.stand(20)
	# 3. Check.
	same(four, [1, 2, 8] as Array[int], "after a fourth")
	same(play.standing, [2, 8] as Array[int], "after taking one down")


func test_every_prize_does_something() -> void:
	# 1. Set up: every number a prize can change.
	var known := Powers.TIMES + Powers.PLUS
	for prize in Prizes.how_many():
		# 2. Do one thing: look at what it does.
		var found := Prizes.find(prize)
		# 3. Check: it says so in words, it's something the game knows about, and it only ever helps.
		yes(String(found.does).length() > 8 and not found.gives.is_empty(), "%s does something" % found.name)
		for name: String in found.gives:
			yes(name in known, "%s: nothing knows what %s is" % [found.name, name])
			var less_is_better: bool = name in ["prizes", "party", "temper"]
			var helps: bool = found.gives[name] > 0.0 if name in Powers.PLUS else (found.gives[name] < 1.0) == less_is_better and found.gives[name] != 1.0
			yes(helps, "%s helps" % found.name)


func test_the_night_duck_pays_double_after_ten() -> void:
	# 1. Set up: the night duck on top.
	var play := _with_on_top([4])
	var paid := {}
	# 2. Do one thing: look at what a coin's worth through the day.
	for hour: int in [5, 6, 12, 21, 22, 23]:
		play.clock = func() -> Dictionary: return {"hour": hour, "weekday": Time.WEEKDAY_WEDNESDAY}
		paid[hour] = snappedf(play.coin_worth(), 0.01)
	# 3. Check: 2p and 1% for the duck, double from ten till six.
	same(paid, {5: 4.04, 6: 2.02, 12: 2.02, 21: 2.02, 22: 4.04, 23: 4.04}, "a coin")


func test_the_telephone_parrot_keeps_dad_busy() -> void:
	# 1. Set up: Dad's helping, with and without the green parrot.
	var drops: Array[int] = []
	for top: Array[int] in [[] as Array[int], [11] as Array[int]]:
		var play := _with_on_top(top)
		play.owned = [&"dad"]
		# 2. Do one thing: a minute of Dad.
		var count := 0
		for i in 3600:
			count += play.tick(1.0 / 60.0).count(Play.DAD)
		drops.append(count)
	# 3. Check: a third more.
	near(drops[0], 30, 1, "without it")
	near(drops[1], 40, 1, "with it")


func test_the_lucky_2p_goes_in_first_and_comes_back() -> void:
	# 1. Set up: a coin with initials on it.
	var play := play_with()
	play.lucky.asked = true
	# 2. Do one thing: drop three, get it back, and drop another.
	var kinds := range(3).map(func(_i: int) -> int: return play.drop()[0].kind)
	play.lucky.hand_back()
	var next := play.drop()[0]
	# 3. Check: it's the first each time it's in your hand, and pays ten times over.
	same(kinds, [Tuning.Kind.LUCKY, Tuning.Kind.TUPPENCE, Tuning.Kind.TUPPENCE], "three drops")
	same([next.kind, next.worth], [Tuning.Kind.LUCKY, 20.0], "once it's back")


func test_dad_never_drops_your_lucky_2p() -> void:
	# 1. Set up: it's in your hand.
	var play := play_with()
	play.lucky.asked = true
	# 2. Do one thing: let Dad drop one.
	var his := play.drop(true)[0]
	# 3. Check.
	same([his.kind, play.lucky.in_hand], [Tuning.Kind.TUPPENCE, true], "Dad's")


func test_the_fifty_is_once_a_day_and_keeps_the_best() -> void:
	# 1. Set up: a first go.
	var fifty := Fifty.new()
	fifty.finish("2026-12-30", 58)
	# 2. Do one thing: a worse go the next day, and a better one three days later.
	var done_already := fifty.is_done("2026-12-30")
	var open_tomorrow := not fifty.is_done("2026-12-31")
	# The same machine comes round again five days later.
	fifty.finish("2027-01-04", 40)
	var after_worse := fifty.best(Fifty.machine_for("2026-12-30"))
	fifty.finish("2027-01-09", 71)
	var after_better := fifty.best(Fifty.machine_for("2026-12-30"))
	# 3. Check: a gap costs nothing.
	same([done_already, open_tomorrow, after_worse, after_better], [true, true, 58, 71], "the fifty")


func test_the_fifty_goes_round_the_five_machines() -> void:
	# 1. Set up: five days in a row, over the end of a year.
	var days := ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]
	# 2. Do one thing: see which machine each is on.
	var machines := days.map(Fifty.machine_for)
	machines.sort()
	# 3. Check: one of each.
	same(machines, [0, 1, 2, 3, 4], "machines")
