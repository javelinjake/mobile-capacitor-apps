extends Node3D
## Pictures of a whole garden with nobody in it.
##   -- 2 out=/tmp/yard.png at=6,2 wide=6 (or wide=0 for all of it)

func _ready() -> void:
	var no := 2
	var out := "/tmp/yard.png"
	var ats := PackedStringArray()
	var size := Vector2i(780, 1688)
	var wide := 5.6
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			out = word.substr(4)
		elif word.begins_with("at="):
			ats = word.substr(3).split("/")
		elif word.begins_with("wide="):
			wide = float(word.substr(5))
		else:
			no = int(word)
	var garden := Garden.number(no / 2 - 1)
	if ats.is_empty():
		size = Vector2i(2400, 620)
		ats.append("%f,2.4" % (garden.wide * 0.5))
		wide = garden.wide + 1.0
	get_window().size = size
	var heavens := Heavens.new(garden.rain)
	add_child(heavens)
	var start := Time.get_ticks_msec()
	add_child(Yard.new(garden))
	print("built in %d ms" % (Time.get_ticks_msec() - start))
	var camera := Camera3D.new()
	camera.fov = 30
	camera.far = 160
	add_child(camera)
	var shots: Array[Image] = []
	for at in ats:
		var x := float(at.get_slice(",", 0))
		var y := float(at.get_slice(",", 1))
		var far := wide * size.y / size.x * 0.5 / tan(deg_to_rad(15))
		camera.position = Vector3(x, y, far)
		camera.rotation.x = -0.05
		heavens.follow(camera)
		for i in 3:
			await RenderingServer.frame_post_draw
		shots.append(get_viewport().get_texture().get_image())
	print("draws %d, triangles %d" % [RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)])
	var all := Image.create(size.x * shots.size(), size.y, false, shots[0].get_format())
	for i in shots.size():
		all.blit_rect(shots[i], Rect2i(Vector2i.ZERO, size), Vector2i(i * size.x, 0))
	all.save_png(out)
	get_tree().quit()
