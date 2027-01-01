extends Node3D
## Pictures of the rooms, with him stood in each. godot --path . robot/room_shot.tscn -- which=0,1 out=/tmp/room.png


func _ready() -> void:
	var said := {}
	for word in OS.get_cmdline_user_args():
		said[word.get_slice("=", 0)] = word.get_slice("=", 1)
	for n: String in said.get("which", "0").split(","):
		var place := Rooms.at(int(n))
		var hole := Hole.new()
		var game := Game.new(7)
		add_child(hole)
		hole.view.current = true
		var deep := -place.middle.y
		var y := 0.0 if deep < 14.0 else -deep + 14.0
		while y > -deep - place.half.y + 0.3:
			var x := lerpf(0.0, clampf(0.0, place.middle.x - place.half.x + 0.7, place.middle.x + place.half.x - 0.7), smoothstep(deep - 3.0, deep, -y))
			hole.ground.bite(Vector2(x, y), 0.55)
			hole.rope.came(Vector2(x, y))
			y -= 0.25
		game.deepest = deep + place.half.y
		game.deep = game.deepest
		game.levels.lamp = 4
		game.levels.bucket = 6
		hole.ground.focus = deep
		hole.ground.show_now()
		hole.open(game)
		hole.rooms.knock(place.middle, 0.3)
		hole.view.jump(Vector2(clampf(place.middle.x, -3, 3), place.middle.y))
		for k in 70:
			hole.view.target = Vector2(clampf(place.middle.x, -3, 3), place.middle.y)
			hole.update(1.0 / 30.0)
			hole.pail._process(1.0 / 30.0)
			hole.clods._process(1.0 / 30.0)
			if k == int(said.get("stop", "69")):
				break
		hole.ground.show_now()
		for turn in 3:
			await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png((said.get("out", "/tmp/room.png") as String).replace(".png", "%s.png" % n))
		hole.queue_free()
		await get_tree().process_frame
	get_tree().quit()
