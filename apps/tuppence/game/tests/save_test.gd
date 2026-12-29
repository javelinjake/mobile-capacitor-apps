extends Check
## Keeping the game between visits.

const PATH := "user://test_save.json"


func test_a_game_comes_back_as_it_was() -> void:
	# 1. Set up: a game with money, two upgrades and a duck.
	var play := play_with([Upgrades.HOPPER, Upgrades.POLISH])
	play.money = 77.0
	play.collect(3)
	play.seconds = 90.0
	# 2. Do one thing: save it and open it again.
	Store.write(play.to_save(), PATH)
	var opened := play_with()
	opened.from_save(Store.read(PATH))
	Store.wipe(PATH)
	# 3. Check.
	same([opened.money, opened.owned, opened.prizes, opened.seconds], [play.money, play.owned, play.prizes, play.seconds], "the game")
	near(opened.coin_worth(), 4.04, 0.0001, "a coin")


func test_a_broken_save_starts_a_new_game() -> void:
	# 1. Set up: a file with rubbish in it, and one with the wrong sort of things.
	for rubbish: String in ["{\"money\": 12", "[]", "{\"money\": \"lots\", \"owned\": 4, \"prizes\": [9, \"duck\", 2]}"]:
		FileAccess.open(PATH, FileAccess.WRITE).store_string(rubbish)
		# 2. Do one thing: open it.
		var play := play_with()
		play.from_save(Store.read(PATH))
		# 3. Check: no crash, no money from nowhere.
		same(play.money, 0.0, "money from %s" % rubbish)
		yes(play.prizes.all(func(prize: int) -> bool: return prize < Prizes.ALL.size()), "no made-up prizes")
	Store.wipe(PATH)
