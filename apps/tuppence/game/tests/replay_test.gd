extends Check
## Going back to a machine you've already played, and what's kept of each one.


## A game that's broken the first `many` machines and is stood at the next one.
func _broken(many: int) -> Play:
	var play := play_with()
	play.paid = true
	for machine in many:
		play.owned.assign(all_but_last(machine))
		play.money = 1e12
		play.buy(play.last_upgrade().id)
		play.go_next_door()
	return play


func test_each_machine_is_as_you_left_it() -> void:
	# 1. Set up: part way through Treasure Cove, with the first two broken.
	var play := _broken(2)
	play.money = 4321.0
	play.owned = [&"hopper", &"polish"]
	play.charge = 7.0
	# 2. Do one thing: go back to Penny Falls, then come back.
	play.visit(0)
	var falls := [play.machine, play.mended, play.owned.size(), play.offers().size()]
	play.visit(2)
	# 3. Check: Penny Falls had everything on it and nothing to sell. The Cove hasn't changed.
	same(falls, [0, true, 11, 0], "Penny Falls")
	same([play.machine, play.mended, play.money, play.owned, play.charge], [2, false, 4321.0, [&"hopper", &"polish"] as Array[StringName], 7.0], "Treasure Cove")


func test_you_can_only_go_where_you_have_got_to() -> void:
	# 1. Set up: Penny Falls broken, everything unlocked.
	var play := _broken(1)
	# 2. Do one thing: try every machine.
	var open := range(Machines.ALL.size()).filter(func(number: int) -> bool: return play.is_open(number))
	# 3. Check: this one and the one before it. The one after isn't open until this one breaks.
	same(open, [0, 1], "open")
	same([play.visit(2), play.machine], [false, 1], "going to the third")


func test_the_ghost_train_opens_once_the_arcade_is_yours() -> void:
	# 1. Set up: four broken, and then the fifth.
	var play := _broken(4)
	var before := [play.is_open(5), play.owns_arcade()]
	# 2. Do one thing: buy the arcade.
	play.owned.assign(all_but_last(4))
	play.money = 1e12
	play.buy(&"arcade")
	# 3. Check.
	same(before, [false, false], "before")
	same([play.is_open(5), play.owns_arcade(), play.is_finished(), play.machines_done()], [true, true, true, 5], "after")


func test_a_mended_machine_only_gives_you_what_you_are_missing() -> void:
	# 1. Set up: back on a mended Golden Mile with one of its five missing.
	var play := _broken(2)
	for place in [0, 1, 2, 4]:
		play.collect(Prizes.number(1, place))
	play.visit(1)
	# 2. Do one thing: earn six prizes.
	var got: Array[int] = []
	for i in 6:
		for drop in 60:
			play.drop(true)
		got.append(play.next_prize(false).prize)
	# 3. Check: always the missing one.
	yes(got.all(func(prize: int) -> bool: return prize == Prizes.number(1, 3)), "found %s" % [got])


func test_starting_a_machine_afresh_keeps_everything_else() -> void:
	# 1. Set up: three broken, some prizes.
	var play := _broken(3)
	play.collect(3)
	play.visit(1)
	# 2. Do one thing: start the Golden Mile again from nothing.
	play.start_machine(1)
	# 3. Check: it's for sale again, and nothing else has gone.
	same([play.mended, play.owned.size(), play.offers().size()], [false, 0, 3], "the Golden Mile")
	same([play.broken, play.prizes, play.is_open(3)], [[0, 1, 2] as Array[int], [3] as Array[int], true], "the rest")


func test_every_machine_is_in_the_save() -> void:
	# 1. Set up: two broken, part way through the third, prizes on top, a scratched coin and a go at the fifty.
	var play := _broken(2)
	play.money = 55.0
	play.owned = [&"hopper"]
	for prize in [1, 6, 9]:
		play.collect(prize)
		play.stand(prize)
	play.lucky.asked = true
	play.lucky.mark_with_a_cross()
	play.fifty.finish("2026-12-30", 61)
	play.visit(0)
	play.money = 12.0
	# 2. Do one thing: write it down as the phone does, and open it again.
	var opened := play_with()
	SaveGame.open(opened, JSON.parse_string(JSON.stringify(SaveGame.from(play, 1000.0))))
	# 3. Check: the same machine, and the others are there to go back to.
	same([opened.machine, opened.mended, opened.money, opened.broken], [0, true, 12.0, [0, 1] as Array[int]], "Penny Falls")
	same([opened.standing, opened.lucky.asked, opened.lucky.scratches.size(), opened.fifty.best(Fifty.machine_for("2026-12-30"))], [[1, 6, 9] as Array[int], true, 2, 61], "what comes with you")
	opened.visit(2)
	same([opened.money, opened.owned, opened.mended], [55.0, [&"hopper"] as Array[StringName], false], "Treasure Cove")


func test_a_save_from_0_2_1_finds_its_broken_machines_mended() -> void:
	# 1. Set up: a save exactly as 0.2.1 wrote it, half way through Space Race.
	var old := {"machine": 3.0, "money": 100.0, "owned": ["hopper", "dad", "heavy"], "charge": 3.0, "seconds_here": 60.0, "prizes": [0.0, 7.0], "paid": true, "times_away": 2.0, "seconds": 9000.0, "dropped": 4000.0, "won": 3900.0, "most_at_once": 160.0, "usual": 5.0, "left_at": 1000.0}
	# 2. Do one thing: open it.
	var play := play_with()
	SaveGame.open(play, old)
	# 3. Check: still on Space Race, the three before it can be played, and what replaced heavier coins is there.
	same([play.machine, play.money, play.owned, play.broken], [3, 100.0, [&"hopper", &"dad", &"stars"] as Array[StringName], [0, 1, 2] as Array[int]], "Space Race")
	same([play.visit(1), play.mended, play.owned.size()], [true, true, 11], "the Golden Mile")


func test_a_finished_0_2_1_save_owns_the_arcade() -> void:
	# 1. Set up: a save from after the credits.
	var ids := Machines.ALL[4].upgrades.map(func(one: Dictionary) -> String: return String(one.id)) as Array
	var play := play_with()
	# 2. Do one thing: open it.
	SaveGame.open(play, {"machine": 4.0, "owned": ids, "prizes": [], "paid": true, "seconds": 20000.0})
	# 3. Check: every machine's open, the ghost train too.
	yes(play.owns_arcade() and range(6).all(play.is_open), "all six are open")


func test_starting_again_in_0_2_1_doesnt_take_the_arcade_away() -> void:
	# 1. Set up: saves as 0.2.1 wrote them after START AGAIN. One had seen the end, one had got to Space Race.
	var old := {"charge": 0.0, "dropped": 0.0, "machine": 0.0, "money": 0.0, "most_at_once": 0.0, "owned": [], "paid": true, "seconds": 0.0, "seconds_here": 0.0, "times_away": 0.0, "usual": 0.0, "won": 0.0, "left_at": 1000.0}
	var finished := play_with()
	var part_way := play_with()
	# 2. Do one thing: open them.
	SaveGame.open(finished, old.merged({"prizes": [0.0, 1.0, 6.0, 11.0, 16.0, 22.0]}))
	SaveGame.open(part_way, old.merged({"prizes": [0.0, 6.0, 16.0]}))
	# 3. Check: Penny Falls is there to play from the start, and so is everywhere they'd been.
	same([finished.machine, finished.mended, finished.owns_arcade(), range(6).all(finished.is_open)], [0, false, true, true], "seen the end")
	same([part_way.owns_arcade(), range(6).map(part_way.is_open)], [false, [true, true, true, true, false, false]], "got to Space Race")


func test_the_arcade_is_never_far_from_a_machine() -> void:
	# 1. Set up: everything that covers a machine, in a new game and in one with a machine broken.
	for machines in 2:
		var play := _broken(machines) if machines else play_with()
		var pages := Pages.new(play, Settings.new())
		add_child(pages)
		for page: Page in [pages.prizes, pages.settings_page]:
			# 2. Do one thing: open the page and look for the way out.
			if page == pages.prizes:
				pages.open_prizes()
			else:
				pages.open_settings()
			# 3. Check: it's there once there's somewhere to go, and it goes there.
			same(page._way_out.visible, machines > 0, "a way out with %d broken" % machines)
			if machines:
				page._way_out.pressed.emit()
				same([page.is_open(), pages.arcade.is_open()], [false, true], "in the arcade")
				pages.arcade.close()
		pages.queue_free()
