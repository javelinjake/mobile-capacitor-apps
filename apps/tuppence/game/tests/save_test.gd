extends Check
## Keeping the game between visits.

## Its own file, so two copies of the tests can run side by side.
var _path := "user://test_save_%d.json" % OS.get_process_id()


func test_a_game_comes_back_as_it_was() -> void:
	# 1. Set up: a game with money, two upgrades and a duck.
	var play := play_with([&"hopper", &"polish"])
	play.money = 77.0
	play.collect(3)
	play.seconds = 90.0
	# 2. Do one thing: save it and open it again.
	Store.write(SaveGame.from(play, 1000.0), _path)
	var opened := play_with()
	SaveGame.open(opened, Store.read(_path))
	Store.wipe(_path)
	# 3. Check.
	same([opened.money, opened.owned, opened.prizes, opened.seconds], [play.money, play.owned, play.prizes, play.seconds], "the game")
	near(opened.coin_worth(), 4.04, 0.0001, "a coin")


func test_a_broken_save_starts_a_new_game() -> void:
	# 1. Set up: a file with rubbish in it, and one with the wrong sort of things.
	for rubbish: String in ["{\"money\": 12", "[]", "{\"money\": \"lots\", \"owned\": 4, \"prizes\": [99, \"duck\", 2]}"]:
		FileAccess.open(_path, FileAccess.WRITE).store_string(rubbish)
		# 2. Do one thing: open it.
		var play := play_with()
		SaveGame.open(play, Store.read(_path))
		# 3. Check: no crash, no money from nowhere.
		same(play.money, 0.0, "money from %s" % rubbish)
		yes(play.prizes.all(func(prize: int) -> bool: return prize < Prizes.how_many()), "no made-up prizes")
	Store.wipe(_path)


func test_a_save_from_the_first_playtest_still_opens() -> void:
	# 1. Set up: a save exactly as the first playtest wrote it, before there were other machines.
	var old := {"money": 512.0, "owned": ["hopper", "polish", "heavy", "dad"], "prizes": [0.0, 4.0], "seconds": 300.0, "dropped": 260.0, "won": 240.0, "most_at_once": 22.0}
	# 2. Do one thing: open it.
	var play := play_with()
	SaveGame.open(play, old)
	# 3. Check: the same game, on Penny Falls, with nothing for Dad because nobody knows when it was left.
	same([play.machine, play.money, play.owned.size(), play.prizes.size(), play.dropped], [0, 512.0, 4, 2, 260], "the game")
	same(SaveGame.away_pay(play, old, 5000.0), 0.0, "Dad's money")


func test_a_later_machine_comes_back_as_it_was() -> void:
	# 1. Set up: part way through Treasure Cove with prizes from three machines.
	var play := play_with([&"hopper", &"polish"], 2)
	play.paid = true
	play.money = 12345.0
	play.charge = 40.0
	for prize: int in [0, 7, 11]:
		play.collect(prize)
	# 2. Do one thing: save it and open it again.
	Store.write(SaveGame.from(play, 1000.0), _path)
	var opened := play_with()
	SaveGame.open(opened, Store.read(_path))
	Store.wipe(_path)
	# 3. Check.
	same([opened.machine, opened.paid, opened.money, opened.owned, opened.prizes, opened.charge], [2, true, 12345.0, play.owned, play.prizes, 40.0], "the game")
