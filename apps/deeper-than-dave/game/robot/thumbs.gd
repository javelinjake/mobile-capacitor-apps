class_name Thumbs
## Two thumbs for the robots and the tests: they only ever use the stick and the Dig button, like you do.


## Point the stick at a spot in the ground and hold Dig.
static func go_for(hole: Hole, spot: Vector2, dig := true) -> void:
	var way := spot - hole.walker.chest()
	hole.digging.stick = way.normalized()
	hole.digging.held = dig


static func point(hole: Hole, way: Vector2, dig := true) -> void:
	hole.digging.stick = way.normalized()
	hole.digging.held = dig


## The nearest find he can see, that he hasn't given up on.
static func nearest(hole: Hole, not_these := {}) -> BuriedThings.Thing:
	var best: BuriedThings.Thing = null
	for thing: BuriedThings.Thing in hole.things.things.values():
		if not thing.showing or not_these.has(thing.it.slot):
			continue
		if not best or thing.middle().distance_to(hole.walker.chest()) < best.middle().distance_to(hole.walker.chest()):
			best = thing
	return best


## A plain shaft, `deep` metres down.
static func shaft(hole: Hole, deep: float, bend := 0.0) -> void:
	var y := 0.0
	while y > -deep:
		var x := bend * sin(y * 0.5)
		hole.ground.bite(Vector2(x, y), 0.55)
		hole.rope.came(Vector2(x, y))
		y -= 0.25
