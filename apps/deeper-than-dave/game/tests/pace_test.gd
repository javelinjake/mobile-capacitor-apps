extends Check
## The robot plays for real, for a while. There's always something new before long, and it never gets stuck.


func _played(seed_: int, minutes: float, deep := 0.0, level := 0) -> Player:
	var player := Player.new()
	add_child(player)
	player.begin(seed_, deep, {"spade": level + 2 if level else 0, "bucket": level, "lamp": level, "winch": level})
	await player.play(minutes)
	for each: Array in player.events:
		yes(not (each[2] as String).begins_with("STUCK"), each[2])
	return player


func _longest_wait(player: Player) -> float:
	var last := 0.0
	var most := 0.0
	for each: Array in player.events:
		most = maxf(most, each[0] - last)
		last = each[0]
	return most


func test_first_quarter_of_an_hour() -> void:
	var player := await _played(7, 15.0)
	var bought := INF
	for each: Array in player.events:
		if (each[2] as String).begins_with("bought"):
			bought = minf(bought, each[0])
	print("        first upgrade after %d s, and %.0f m in 15 minutes" % [bought, player.game.deepest])
	yes(bought < 300.0, "first upgrade after %d s" % bought)
	yes(player.game.deepest > 12.0, "only %.1f m" % player.game.deepest)
	yes(_longest_wait(player) < 300.0, "%d s with nothing new" % _longest_wait(player))


func test_another_garden() -> void:
	var player := await _played(3, 15.0)
	yes(_longest_wait(player) < 300.0, "%d s with nothing new" % _longest_wait(player))


func test_a_hundred_metres_down() -> void:
	var player := await _played(7, 15.0, 100.0, 8)
	yes(player.game.deepest > 115.0, "only got to %.1f m" % player.game.deepest)
	yes(_longest_wait(player) < 900.0, "%d s with nothing new" % _longest_wait(player))


func test_half_a_kilometre_down() -> void:
	var player := await _played(5, 15.0, 500.0, 17)
	yes(player.game.deepest > 520.0, "only got to %.1f m" % player.game.deepest)
	yes(_longest_wait(player) < 900.0, "%d s with nothing new" % _longest_wait(player))
