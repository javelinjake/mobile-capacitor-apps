extends Node3D
## Digs by itself for a while with the stick held one way, then takes pictures.
## godot --path . robot/dig_shot.tscn -- deep=0 for=20 aim=0,-1 tool=6 shots=3 out=/tmp/dig.png [every=1] [close=1] [worm=1]

var hole := Hole.new()
var said := {"for": "20", "aim": "0,-1", "tool": "0", "shots": "1", "out": "/tmp/dig.png"}
var game := Game.new(7)


func _ready() -> void:
	for word in OS.get_cmdline_user_args():
		said[word.get_slice("=", 0)] = word.get_slice("=", 1)
	add_child(hole)
	hole.view.current = true
	hole.view.shaking = false
	hole.view.close = float(said.get("close", "0"))
	if said.has("deep"):
		_straight_down(float(said.deep))
	game.levels.tool = int(said.tool)
	game.levels.bucket = int(said.get("bucket", "6"))
	hole.open(game)
	hole.rooms.opened.connect(func(place: Rooms.Place) -> void: print("into the ", place.id))
	hole.found.connect(func(it: Game.Found, _spot: Vector3) -> void: print("found ", it.id, " at ", snappedf(it.deep, 0.1)))
	if said.has("worm"):
		hole.digging.hit.connect(func(_piece: Pieces.Piece, gone: bool) -> void:
			if gone and not hole.worms.out():
				hole.worms.maybe(hole.walker.at, Layers.Kind.CLAY, true)
				print("a worm at ", hole.worms._root))
	hole.said.connect(func(what: String) -> void: print("says ", what))
	hole.full.connect(func() -> void: print("full"))
	var steps := int(float(said.for) * 30.0)
	var shots := int(said.shots)
	# With every=1 the pictures are one step after another at the end, to see a swing.
	var close := int(said.get("every", "0"))
	RenderingServer.render_loop_enabled = false
	for n in steps:
		_stick(n)
		hole.update(1.0 / 30.0)
		hole.clods._process(1.0 / 30.0)
		hole.pail._process(1.0 / 30.0)
		hole.worms._process(1.0 / 30.0)
		if n % 150 == 0:
			print("t ", n / 30, " deep ", snappedf(game.deepest, 0.01), " at ", hole.walker.at.snappedf(0.01), " how ", hole.walker.how, " pieces ", hole.pieces_out)
		var left := steps - 1 - n
		var shot := left % close == 0 and left / close < shots if close > 0 else (n + 1) % maxi(steps / shots, 1) == 0
		if shot:
			hole.ground.show_now()
			RenderingServer.render_loop_enabled = true
			for turn in 2:
				await RenderingServer.frame_post_draw
			var at := shots - left / close if close > 0 else (n + 1) / maxi(steps / shots, 1)
			var out: String = said.out
			get_viewport().get_texture().get_image().save_png(out if shots == 1 else out.replace(".png", "%d.png" % at))
			RenderingServer.render_loop_enabled = false
	get_tree().quit()


func _straight_down(to: float) -> void:
	game.deepest = to
	game.dave.deep = to + 1.7
	Thumbs.shaft(hole, to, 0.35)
	game.deep = to


## `aim` can be a list, taken in turn: aim=0,-1:1,0 is down for the first half and along for the second.
func _stick(n: int) -> void:
	var ways: PackedStringArray = (said.aim as String).split(":")
	var way := ways[mini(n * ways.size() / int(float(said.for) * 30.0), ways.size() - 1)]
	hole.digging.stick = Vector2(float(way.get_slice(",", 0)), float(way.get_slice(",", 1))).normalized()
	hole.digging.held = not said.has("walk")
