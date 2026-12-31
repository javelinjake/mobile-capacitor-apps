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
	ground.focus = deep
	add_child(ground)
	stuff.look(deep, 0.0)
	var rng := RandomNumberGenerator.new()
	rng.seed = 4
	var x := 0.0
	var y := -maxf(0.0, deep - 12.0)
	while y > -deep:
		x = clampf(x + rng.randf_range(-0.22, 0.22), -1.0, 1.0)
		ground.bite(Vector3(x - 0.3, y, -0.45), rng.randf_range(0.55, 0.7))
		ground.bite(Vector3(x + 0.3, y - 0.1, -0.55), rng.randf_range(0.55, 0.75))
		y -= 0.32
	for n in 9:
		ground.bite(Vector3(x - 1.6 + n * 0.42, y - rng.randf_range(-0.35, 0.25), -0.5), rng.randf_range(0.6, 0.8))
	var lamp := Vector3(x + 0.3, y + 0.5, 0.5)
	stuff.set_shader_parameter("lamp", lamp)
	stuff.set_shader_parameter("daylight", exp(-deep / 8.0))
	ground.settle()
	var eye := Camera3D.new()
	eye.fov = 32
	add_child(eye)
	eye.position = Vector3(x * 0.4, y + 1.6, 21.0)
	eye.current = true
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-40, -24, 0)
	sun.light_energy = 0.5
	sun.shadow_enabled = true
	sun.shadow_blur = 2.5
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 32
	add_child(sun)
	var times := ground.mesh_times
	times.sort()
	print("meshes ", times.size(), " middle ", times[times.size() / 2], " worst ", times[-1])
	for turn in 3:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(said.get("out", "/tmp/ground.png"))
	get_tree().quit()
