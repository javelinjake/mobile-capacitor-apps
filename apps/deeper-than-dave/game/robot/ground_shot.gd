extends Node3D
## Digs a hole by itself and takes a picture of it.
## godot --path . robot/ground_shot.tscn -- deep=11 out=/tmp/ground.png

func _ready() -> void:
	var said := {}
	for word in OS.get_cmdline_user_args():
		said[word.get_slice("=", 0)] = word.get_slice("=", 1)
	var deep := float(said.get("deep", "11"))
	var ground := Ground.new()
	var stuff := EarthStuff.new()
	ground.stuff = stuff
	ground.focus = deep - 1.0
	add_child(ground)
	stuff.look(deep, 0.0)
	var rng := RandomNumberGenerator.new()
	rng.seed = 4
	var x := 0.0
	var y := -maxf(0.0, deep - 12.0)
	while y > -deep:
		x = clampf(x + rng.randf_range(-0.1, 0.1), -0.6, 0.6)
		ground.bite(Vector2(x, y), rng.randf_range(0.42, 0.50))
		y -= 0.16
	for n in 26:
		ground.bite(Vector2(x - n * 0.11, y + 0.75 + 0.3 * sin(n * 0.2)), rng.randf_range(0.20, 0.26))
		ground.bite(Vector2(x - n * 0.11, y + 0.30 + 0.3 * sin(n * 0.2)), rng.randf_range(0.24, 0.30))
		ground.bite(Vector2(x - n * 0.11, y - 0.10 + 0.3 * sin(n * 0.2)), rng.randf_range(0.20, 0.26))
	for n in 10:
		ground.bite(Vector2(x + 0.4 + n * 0.1, y + 3.0), rng.randf_range(0.12, 0.2))
	var lamp := Vector3(x - 0.9, y + 1.3, 0.5)
	stuff.set_shader_parameter("lamp", lamp)
	stuff.set_shader_parameter("lamp_way", Vector2(-1, 0))
	stuff.set_shader_parameter("daylight", exp(-deep / 8.0))
	stuff.set_shader_parameter("piece", Vector4(x + 1.55, y + 3.0, 0.24, 0.6))
	stuff.set_shader_parameter("him_at", Vector2(x - 0.7, y + 0.05))
	stuff.set_shader_parameter("pail_at", Vector2(x, y + 2.6))
	ground.show_now()
	var eye := Camera3D.new()
	eye.fov = float(said.get("fov", "22.5"))
	add_child(eye)
	eye.position = Vector3(x * 0.4 - 0.4, y + 1.6, 21.0)
	eye.current = true
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-40, -24, 0)
	sun.light_energy = 0.5
	sun.shadow_enabled = true
	sun.shadow_blur = 2.5
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 32
	add_child(sun)
	for n in 1:
		var man := Body.make("man")
		add_child(man)
		man.position = Vector3(x - 0.7 - n * 1.3, y + 0.05, 0.02)
		Moves.stand(man.pose, 0.0, -1)
		man.set_pose()
	for turn in 3:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(said.get("out", "/tmp/ground.png"))
	get_tree().quit()
