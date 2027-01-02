extends Check
## Closing the game and opening it again.


func _there_and_back(game: Game) -> Game:
	return Game.from_save(JSON.parse_string(JSON.stringify(game.to_save(), "", true, true)))


## A night that's over, with this much got.
func _gone(got: int, shoe := false, over := Night.Over.AWAY) -> Night:
	var night := stand(2, 3.0)
	night.got = got
	night.shoe = shoe
	night.over = over
	return night


func test_everything_comes_back() -> void:
	var game := Game.new()
	game.went(0, _gone(5, true))
	game.went(1, _gone(3))
	game.bought = true
	game.asked = true
	game.tell_once("lid")
	var opened := _there_and_back(game)
	same(opened.to_save(), game.to_save(), "everything")
	same([opened.best[0], opened.best[1], opened.best[2], opened.shoes_had()], [3, 1, -1, 1], "paws and shoes")
	same([opened.tell_once("lid"), opened.tell_once("drop")], [false, true], "what it's told you")


func test_a_worse_go_never_takes_anything_back() -> void:
	var game := Game.new()
	yes(game.went(0, _gone(5, true)), "the first time's better than nothing")
	yes(not game.went(0, _gone(1)), "one bone isn't better")
	same([game.best[0], game.shoes[0]], [3, true], "paws and the shoe")


func test_being_caught_keeps_nothing() -> void:
	var game := Game.new()
	game.went(0, _gone(5, true, Night.Over.SEEN))
	same([game.best[0], game.shoes[0]], [-1, false], "paws and the shoe")


func test_next_doors_open_however_little_you_got() -> void:
	var game := Game.new()
	same([game.is_open(0), game.is_open(1), game.next_up()], [true, false, 0], "on the first night")
	game.went(0, _gone(0))
	same([game.is_open(1), game.is_open(2), game.next_up()], [true, false, 1], "after getting out of number 2 with nothing")


func test_a_damaged_save_never_stops_you_playing() -> void:
	for bad: Dictionary in [
		{}, {"paws": 4}, {"paws": {"2": "three", "4": 900, "99": 2, "x": []}}, {"shoes": [3, "2", null, 4, 1e400]},
		{"shoes": "all", "bought": "yes", "asked": 1, "told": [4, {}]},
	]:
		var game := Game.from_save(bad)
		yes(game.best.max() <= 3 and game.best.min() >= -1 and game.best.size() == 18, "paws from %s" % bad)
		yes(not game.bought, "never bought from %s" % bad)
		yes(game.is_open(0), "number 2's always open")
		yes(game.told.is_empty(), "nothing told")


func test_a_save_cut_short_falls_back_to_the_one_before() -> void:
	var place := "user://test_shelf_%d.json" % OS.get_process_id()
	Shelf.keep(place, {"paws": 4})
	Shelf.keep(place, {"paws": 5})
	same(Shelf.fetch(place), {"paws": 5.0}, "the last one")
	FileAccess.open(place, FileAccess.WRITE).store_string("{\"pa")
	same(Shelf.fetch(place), {"paws": 4.0}, "the one before")
	for end: String in ["", ".old"]:
		DirAccess.remove_absolute(place + end)
	same(Shelf.fetch(place), {}, "with nothing there")


func test_settings_come_back_and_ignore_nonsense() -> void:
	var settings := Settings.new()
	settings.left_handed = true
	settings.sound = false
	settings.spots = {"jump": Vector2(0.75, 130.0)}
	var opened := Settings.new()
	opened.open(JSON.parse_string(JSON.stringify(settings.to_save())))
	same(opened.to_save(), settings.to_save(), "every switch")
	opened.open({"sound": "loud", "buzz": 3, "spots": {"jump": [1], "left": ["a", 2], "sneak": [4.0, 1e9]}})
	same([opened.sound, opened.buzz, opened.spots], [false, true, {"sneak": Vector2(1.0, 900.0)} as Dictionary[String, Vector2]], "after nonsense")


func test_what_the_settings_start_as() -> void:
	var settings := Settings.new()
	same([settings.sound, settings.buzz, settings.show_noise], [true, true, true], "on")
	same([settings.slow_night, settings.hop_for_me, settings.big_buttons, settings.left_handed, settings.any_garden], [false, false, false, false, false], "off")
