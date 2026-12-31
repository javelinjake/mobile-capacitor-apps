extends Check
## Things in the wall: digging round them from any side gets them out, and they end up in the bucket.


func _dig_for(from: Vector2, seed_: int) -> String:
	var hole := hole_at(4.0, seed_)
	hole.game.levels.spade = 6
	hole.game.levels.bucket = 8
	hole.game.levels.lamp = 9
	hole.update(1.0 / 30.0)
	var best: BuriedThings.Thing = null
	for thing: BuriedThings.Thing in hole.things.things.values():
		if not best or thing.middle().distance_to(Vector2(0, -3.4)) < best.middle().distance_to(Vector2(0, -3.4)):
			best = thing
	if not best:
		hole.queue_free()
		return "nothing in the wall"
	var slot := best.it.slot
	var id := best.it.id
	var middle := best.middle()
	# Go round to the side it's to be dug from.
	for n in 30 * 12:
		thumb(hole, middle + from * (Feel.REACH + 0.5))
		hole._round = null
		hole.update(1.0 / 30.0)
		if hole.walker.chest().distance_to(middle + from * 1.2) < 0.7 or hole.game.taken.has(slot):
			break
	for n in 30 * 25:
		if hole.game.taken.has(slot):
			break
		thumb(hole, middle)
		hole.update(1.0 / 30.0)
	var says := ""
	if not hole.game.taken.has(slot):
		says = "%s at %s didn't come free from %s; he's at %s" % [id, middle, from, hole.walker.at]
	for n in 40:
		hole.holding = false
		hole.update(1.0 / 30.0)
	if says == "" and not hole.game.bucket.any(func(it: Game.Found) -> bool: return it.id == id):
		says = "%s came free and never got to the bucket" % id
	hole.queue_free()
	return says


func test_from_above() -> void:
	for seed_ in 3:
		same(_dig_for(Vector2(0, 1), seed_), "", "garden %d" % seed_)


func test_from_the_left() -> void:
	for seed_ in 3:
		same(_dig_for(Vector2(-1, 0.2), seed_), "", "garden %d" % seed_)


func test_from_the_right() -> void:
	for seed_ in 3:
		same(_dig_for(Vector2(1, 0.2), seed_), "", "garden %d" % seed_)


func test_from_below() -> void:
	for seed_ in 3:
		same(_dig_for(Vector2(0.3, -1), seed_), "", "garden %d" % seed_)


func test_full_bucket_leaves_it_in_the_wall() -> void:
	var hole := hole_at(4.0)
	hole.game.take(900, "teapot", 1.0)
	hole.game.take(901, "teapot", 1.0)
	hole.update(1.0 / 30.0)
	var before := hole.things.things.size()
	yes(before > 0, "something in the wall")
	var thing: BuriedThings.Thing = hole.things.things.values()[0]
	for n in 30 * 20:
		thumb(hole, thing.middle())
		hole.update(1.0 / 30.0)
	yes(hole.things.things.has(thing.it.slot), "it's still there")
	same(hole.game.bucket.size(), 2, "and the bucket's got what it had")
	hole.queue_free()
