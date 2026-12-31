extends Check
## Things in the wall: digging round them from any side gets them out, and they end up in the bucket.


func _dig_for(from: Vector2, seed_: int) -> String:
	var hole := hole_at(4.0, seed_)
	hole.game.levels.tool = 6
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
	# Stand him on the side it's to be dug from, in a hollow of his own.
	var stood := middle + from.normalized() * (best.size + 1.3)
	for high: float in [-0.35, 0.0, 0.35]:
		hole.ground.bite(stood + Vector2(0, high), 0.55)
	hole.walker.place(stood - Vector2(0, Feel.CHEST - 0.05))
	for n in 30 * 45:
		if hole.game.taken.has(slot):
			break
		Thumbs.go_for(hole, middle)
		hole.update(1.0 / 30.0)
	var says := ""
	if not hole.game.taken.has(slot):
		says = "%s at %s didn't come free from %s; he's at %s" % [id, middle, from, hole.walker.at]
	hole.release()
	for n in 40:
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


## Hitting a find only knocks it. Once half of what's round it has gone it works loose, and with no room in the bucket
## it lies on the floor till there is.
func test_full_bucket_leaves_it_on_the_floor() -> void:
	var hole := hole_at(4.0)
	hole.game.levels.tool = 6
	hole.game.take(900, "teapot", 1.0)
	hole.game.take(901, "teapot", 1.0)
	hole.update(1.0 / 30.0)
	var thing := Thumbs.nearest(hole)
	if not thing:
		thing = hole.things.things.values()[0]
	var id := thing.it.id
	for n in 30 * 45:
		if not hole.game.dropped.is_empty():
			break
		Thumbs.go_for(hole, thing.middle())
		hole.update(1.0 / 30.0)
	same(hole.game.dropped.size(), 1, "on the floor")
	same(hole.game.bucket.size(), 2, "and the bucket's got what it had")
	hole.release()
	for n in 60:
		hole.update(1.0 / 30.0)
	# It's still there after a sit down.
	var again := Game.from_save(hole.game.to_save())
	same(again.dropped.size(), 1, "kept in the save")
	hole.game.bucket.clear()
	for n in 30 * 10:
		if hole.game.dropped.is_empty():
			break
		Thumbs.go_for(hole, Vector2(hole.game.dropped[0][2], hole.game.dropped[0][3] + 0.6), false)
		hole.update(1.0 / 30.0)
	same(hole.game.dropped.size(), 0, "picked up when there's room")
	yes(hole.game.bucket.any(func(it: Game.Found) -> bool: return it.id == id), "and it's in the bucket")
	hole.queue_free()


func test_nothing_ever_breaks() -> void:
	var hole := hole_at(4.0)
	hole.game.levels.tool = 9
	hole.game.levels.bucket = 20
	hole.update(1.0 / 30.0)
	for go in 4:
		var thing := Thumbs.nearest(hole)
		for n in 30 * 15:
			if not thing or hole.game.taken.has(thing.it.slot):
				break
			Thumbs.go_for(hole, thing.middle())
			hole.update(1.0 / 30.0)
	yes(hole.game.bucket.size() > 1, "found %d" % hole.game.bucket.size())
	yes(not hole.game.bucket.any(func(it: Game.Found) -> bool: return it.broken), "none of them broken")
	hole.queue_free()
