extends Node3D
## Takes a picture of one shape, from a few sides, to see how it's come out.
##   xvfb-run -a godot --path . robot/glance.tscn -- kit/shed out=/tmp/shed.png size=3 from=20,10

func _ready() -> void:
	var what := ""
	var out := "/tmp/glance.png"
	var size := 1.6
	var froms := ["0,6", "35,12", "90,6", "180,6"]
	var high := 0.35
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			out = word.substr(4)
		elif word.begins_with("size="):
			size = float(word.substr(5))
		elif word.begins_with("high="):
			high = float(word.substr(5))
		elif word.begins_with("from="):
			froms = Array(word.substr(5).split("/"))
		else:
			what = word
	get_window().size = Vector2i(1400, 1000)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("3b4a80")
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color("7f93d8")
	env.environment.ambient_light_energy = 0.55
	add_child(env)
	var moon := DirectionalLight3D.new()
	moon.light_color = Color("dfe6ff")
	moon.light_energy = 0.9
	moon.rotation_degrees = Vector3(-50, 30, 0)
	moon.shadow_enabled = true
	add_child(moon)
	var camera := Camera3D.new()
	camera.fov = 28
	add_child(camera)
	var all: Image
	var names := Array(what.split(","))
	var shots: Array[Image] = []
	for name: String in names:
		var thing: Node3D
		if name == "fox":
			thing = Puppet.new("fox", "fox")
		elif ResourceLoader.exists("res://art/%s_bones.json" % name.get_slice("/", 0)) or FileAccess.file_exists("res://art/%s_bones.json" % name.get_slice("/", 0)):
			thing = Puppet.new(name.get_slice("/", 0), name.get_slice("/", 1))
		else:
			thing = Models.piece(Models.mesh(name.get_slice("/", 0), name.get_slice("/", 1)), Models.paint("solid"))
		add_child(thing)
		for from: String in froms:
			var turn := deg_to_rad(float(from.get_slice(",", 0)))
			var up := deg_to_rad(float(from.get_slice(",", 1)))
			var way := Vector3(sin(turn) * cos(up), sin(up), cos(turn) * cos(up))
			camera.position = Vector3(0, high, 0) + way * size * 2.3
			camera.look_at(Vector3(0, high, 0))
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			shots.append(get_viewport().get_texture().get_image())
		thing.queue_free()
	var across := 2 if shots.size() > 1 else 1
	var tall := ceili(shots.size() / float(across))
	var each := shots[0].get_size()
	all = Image.create(each.x * across, each.y * tall, false, shots[0].get_format())
	for i in shots.size():
		all.blit_rect(shots[i], Rect2i(Vector2i.ZERO, each), Vector2i(i % across, i / across) * each)
	all.resize(all.get_width() / 2, all.get_height() / 2, Image.INTERPOLATE_LANCZOS)
	all.save_png(out)
	get_tree().quit()
