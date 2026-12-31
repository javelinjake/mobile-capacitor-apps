extends Node3D
## Digs by itself for a while, the way a thumb would, then takes pictures.
## godot --path . robot/dig_shot.tscn -- deep=0 for=20 out=/tmp/dig.png [aim=x,y] [shots=3]

var hole := Hole.new()
var said := {}
var game := Game.new(7)


func _ready() -> void:
	for word in OS.get_cmdline_user_args():
		said[word.get_slice("=", 0)] = word.get_slice("=", 1)
	add_child(hole)
	hole.view.current = true
	if said.has("deep"):
		_straight_down(float(said.deep))
	hole.open(game)
	hole.rooms.opened.connect(func(place: Rooms.Place) -> void: print("into the ", place.id))
	hole.found.connect(func(it: Game.Found, _spot: Vector3) -> void: print("found ", it.id, " at ", snappedf(it.deep, 0.1), " broken" if it.broken else ""))
	hole.said.connect(func(what: String) -> void: print("says ", what))
	hole.full.connect(func() -> void: print("full"))
	game.levels.bucket = 6
	game.levels.spade = int(said.get("spade", "0"))
	var steps := int(float(said.get("for", "20")) * 30.0)
	var shots := int(said.get("shots", "1"))
	var out: String = said.get("out", "/tmp/dig.png")
	var began := Time.get_ticks_msec()
	for n in steps:
		_thumb(n)
		hole.update(1.0 / 30.0)
		if n % 3 == 0:
			hole.ground._process(0.0)
		hole.clods._process(1.0 / 30.0)
		hole.pail._process(1.0 / 30.0)
		if n % 150 == 0:
			print("t ", n / 30, " deep ", snappedf(game.deepest, 0.01), " at ", hole.walker.at.snappedf(0.01), " how ", hole.walker.how, " spadefuls ", hole.spadefuls)
		if (n + 1) % maxi(steps / shots, 1) == 0:
			hole.ground.settle()
			for turn in 2:
				await RenderingServer.frame_post_draw
			var at := (n + 1) / maxi(steps / shots, 1)
			get_viewport().get_texture().get_image().save_png(out if shots == 1 else out.replace(".png", "%d.png" % at))
	print("took ", Time.get_ticks_msec() - began, " ms for ", steps, " steps")
	get_tree().quit()


## A plain shaft to start from.
func _straight_down(to: float) -> void:
	game.deepest = to
	game.dave.deep = to + 1.7
	var y := 0.0
	while y > -to:
		var x := 0.35 * sin(y * 0.5)
		hole.ground.bite(Vector3(x, y, Feel.LINE), 0.62, PackedVector4Array(), Feel.BACK)
		hole.rope.came(Vector2(x, y))
		y -= 0.25
	game.deep = to


func _thumb(n: int) -> void:
	hole.holding = true
	var aim: String = said.get("aim", "")
	if aim != "":
		hole.thumb = Vector2(float(aim.get_slice(",", 0)), float(aim.get_slice(",", 1)))
		return
	# Go for the nearest find showing, or else down.
	if hole._round == null:
		var best: BuriedThings.Thing = null
		for slot: int in hole.things.things:
			var thing: BuriedThings.Thing = hole.things.things[slot]
			if thing.showing and thing.it.spot.y > hole.walker.at.y - 1.2 and (best == null or thing.middle().distance_to(hole.walker.chest()) < best.middle().distance_to(hole.walker.chest())):
				best = thing
		hole._round = best if said.get("finds", "1") == "1" else null
	hole.thumb = hole.walker.at + Vector2(0.3 * sin(n * 0.02), -4.0)
