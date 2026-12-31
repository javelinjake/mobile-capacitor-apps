extends Check
## Closing the game and opening it again.


## Through the same words on the phone as the game uses.
func _there_and_back(summer: Summer) -> Summer:
	var text := JSON.stringify(summer.to_save(), "", true, true)
	return Summer.from_save(JSON.parse_string(text))


func test_close_it_any_morning_and_the_next_nights_the_same() -> void:
	for start: int in [1, 8, 16, 25]:
		# 1. Set up: a night played, with things out and plenty flung.
		var summer := on_night(start, 11)
		summer.pennies = 3000
		summer.gone = 210
		var gardener := Gardener.new("good", 4)
		gardener.evening(summer)
		gardener.night(summer, summer.lights_out())
		# 2. Do one thing: close it, open it, and play the next night of both.
		var opened := _there_and_back(summer)
		var ends: Array[Array] = []
		for one: Summer in [summer, opened]:
			one.dawn()
			var same_again := Gardener.new("good", 9)
			same_again.evening(one)
			same_again.night(one, one.lights_out())
			ends.append([one.leaf, one.pennies, one.gone, one.slime.bytes(), one.out.size()])
		# 3. Check: there's nothing between them.
		same(ends[1], ends[0], "night %d" % (start + 1))


func test_an_evening_comes_back_with_what_you_put_out() -> void:
	var summer := on_night(4)
	summer.place(&"beer", Vector2(0.1, 3.2))
	summer.place(&"copper", summer.plant_at(1))
	var opened := _there_and_back(summer)
	same(opened.out.map(func(one: Placed) -> StringName: return one.what), [&"beer", &"copper"], "what's out")
	yes(opened.take_back(opened.fresh_at(Vector2(0.1, 3.2))), "and you can still change your mind")
	same(opened.pennies, 220 - 110, "in the tin")


func test_closing_it_in_the_dark_goes_back_to_that_evening() -> void:
	var summer := on_night(4)
	run(summer.lights_out(), 20.0)
	same(_there_and_back(summer).phase, Summer.Phase.EVENING, "phase")


func test_a_whole_game_comes_back() -> void:
	var game := Game.new()
	game.start_again(6)
	game.summer.night = 23
	game.summer._new_bed()
	game.summer.beds_behind = [[0.5, 0.25, 1.0, 0.0, 0.75], [1.0, 1.0, 0.5, 0.5, 0.5, 0.1]]
	game.went(0, 3)
	game.most_heads = 41
	game.meet(&"leopard")
	game.bought = true
	game.asked = true
	var opened := Game.from_save(JSON.parse_string(JSON.stringify(game.to_save(), "", true, true)))
	same(opened.to_save(), game.to_save(), "everything")


func test_a_damaged_save_never_stops_you_playing() -> void:
	for bad: Dictionary in [
		{}, {"summer": 4}, {"summer": {"night": "nine"}}, {"summer": {"night": 900, "leaf": [7, "x"], "out": [3, {"what": "bomb"}, {"what": "copper", "plant": 40}]}},
		{"summer": {"night": 25, "beds_behind": [4, [], [1], [2]], "slime": "!!", "tally": []}, "best": ["a", 99], "met": [3, "dragon"]},
	]:
		var game := Game.from_save(bad)
		if game.summer:
			Judge.best_three(game.summer)
			run(game.summer.lights_out(), 2.0)
			yes(game.summer.night <= Beds.NIGHTS, "night %d" % game.summer.night)
		yes(game.best.max() <= Judge.Rank.FIRST, "best")
		same(game.met, [] as Array[StringName], "met")


func test_a_save_cut_short_falls_back_to_the_one_before() -> void:
	var place := "user://test_shelf.json"
	Shelf.keep(place, {"night": 4})
	Shelf.keep(place, {"night": 5})
	same(Shelf.fetch(place), {"night": 5.0}, "the last one")
	FileAccess.open(place, FileAccess.WRITE).store_string("{\"nig")
	same(Shelf.fetch(place), {"night": 4.0}, "the one before")
	for end: String in ["", ".old"]:
		DirAccess.remove_absolute(place + end)
	same(Shelf.fetch(place), {}, "with nothing there")


func test_settings_come_back_and_ignore_nonsense() -> void:
	var settings := Settings.new()
	settings.toy_cars = true
	settings.sound = false
	var opened := Settings.new()
	opened.open(settings.to_save())
	same(opened.to_save(), settings.to_save(), "every switch")
	opened.open({"sound": "loud", "buzz": 3})
	same([opened.sound, opened.buzz], [false, true], "after nonsense")
