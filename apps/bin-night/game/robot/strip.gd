extends Node3D
## Takes a strip of pictures of him doing each thing, to see how he moves.
##   xvfb-run -a godot --path . robot/strip.tscn -- out=/tmp/strip.png

const DOING: Array[Dictionary] = [
	{"what": "trot", "go": 4.1}, {"what": "sneak", "go": 1.55, "sneak": true}, {"what": "jump", "go": 4.1, "jump": true},
	{"what": "climb"}, {"what": "turn"}, {"what": "still"},
]
const ACROSS := 8


func _ready() -> void:
	var out := "/tmp/strip.png"
	var side := 0.0
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			out = word.substr(4)
		if word.begins_with("side="):
			side = float(word.substr(5))
	get_window().size = Vector2i(440, 360)
	var sky := WorldEnvironment.new()
	sky.environment = Environment.new()
	sky.environment.background_mode = Environment.BG_COLOR
	sky.environment.background_color = Color("2c3a70")
	sky.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	sky.environment.ambient_light_color = Color("7f93d8")
	sky.environment.ambient_light_energy = 0.55
	add_child(sky)
	var moon := DirectionalLight3D.new()
	moon.light_color = Color("dfe6ff")
	moon.light_energy = 0.9
	moon.rotation_degrees = Vector3(-50, 30, 0)
	add_child(moon)
	var ground := MeshInstance3D.new()
	ground.mesh = BoxMesh.new()
	ground.mesh.size = Vector3(4, 0.02, 1)
	ground.position.y = -0.01
	add_child(ground)
	var camera := Camera3D.new()
	camera.fov = 24
	camera.position = Vector3(sin(side) * 4.6, 1.0, cos(side) * 4.6)
	add_child(camera)
	camera.look_at(Vector3(-0.1, 0.5, 0))
	var sheet := Image.create(440 * ACROSS, 360 * DOING.size(), false, Image.FORMAT_RGB8)
	for row in DOING.size():
		var fox := FoxView.new()
		add_child(fox)
		fox.set_process(false)
		var doing: Dictionary = DOING[row]
		var steps := 60 + ACROSS * 2
		var vy := 8.75
		for i in steps:
			fox.going.x = doing.get("go", 0.0)
			fox.sneaking = doing.get("sneak", false)
			fox.bone_in_mouth = false
			if doing.has("jump") and i >= 46:
				fox.flying = vy > -8.7
				fox.going.y = vy if fox.flying else 0.0
				if fox.flying:
					fox.position.y = maxf(0.0, fox.position.y + vy / 30.0)
				vy -= 23.0 / 30.0
				if not fox.flying and vy > -9.5:
					fox.land(8.7)
					fox.position.y = 0.0
			if doing.what == "climb":
				fox.climbing = fposmod(i / 15.0, 1.0)
				fox.flying = true
			if doing.what == "turn" and i >= 62:
				fox.facing = -1
			if doing.what == "still":
				fox._process(1.0 / 6.0)
			fox._process(1.0 / 30.0)
			var shot := i - (steps - ACROSS * (1 if not doing.has("jump") else 4)) if doing.has("jump") else i - (steps - ACROSS)
			if doing.has("jump"):
				shot = (i - 46) / 3 if i >= 46 and (i - 46) % 3 == 0 else -1
			if shot >= 0 and shot < ACROSS:
				await RenderingServer.frame_post_draw
				await RenderingServer.frame_post_draw
				var picture := get_viewport().get_texture().get_image()
				picture.convert(Image.FORMAT_RGB8)
				sheet.blit_rect(picture, Rect2i(0, 0, 440, 360), Vector2i(shot * 440, row * 360))
		fox.queue_free()
	sheet.resize(sheet.get_width() / 2, sheet.get_height() / 2, Image.INTERPOLATE_LANCZOS)
	sheet.save_png(out)
	get_tree().quit()
