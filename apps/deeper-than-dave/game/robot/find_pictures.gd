extends Node3D
## Takes the shelf's picture of every find and the shed's of everything for sale, and puts each lot on one sheet.
## godot --path . robot/find_pictures.tscn

var _view := SubViewport.new()
var _eye := Camera3D.new()
var _holder := Node3D.new()


func _ready() -> void:
	Lamplight.tell("daylight", 1.0)
	_view.transparent_bg = true
	_view.own_world_3d = true
	_view.msaa_3d = Viewport.MSAA_4X
	_view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(_view)
	_eye.fov = 20
	_view.add_child(_eye)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-42, -28, 0)
	sun.light_energy = 0.8
	_view.add_child(sun)
	_view.add_child(_holder)
	var finds := []
	for row: Array in Catalogue.ALL:
		finds.append(["find_" + row[0]])
	await _sheet(finds, 10, 176, "find_pictures")
	var tools := []
	for n in Tools.LOOKS:
		tools.append(["tool%d" % n])
	for what: String in ["bucket", "headlamp", "winch"]:
		for n in 4:
			tools.append([what + str(n)] + (["bucket_handle"] if what == "bucket" else []))
	await _sheet(tools, 4, 200, "tool_pictures")
	get_tree().quit()


func _sheet(what: Array, across: int, big: int, called: String) -> void:
	_view.size = Vector2i(big * 2, big * 2)
	var sheet := Image.create(big * across, big * ceili(what.size() / float(across)), false, Image.FORMAT_RGBA8)
	for n in what.size():
		for old in _holder.get_children():
			old.free()
		_holder.transform = Transform3D.IDENTITY
		var box := AABB()
		for part: String in what[n]:
			var shape := Lamplight.shape(part)
			_holder.add_child(shape)
			if part == "bucket_handle":
				shape.position.y = 0.262
				shape.rotation.x = 0.9
			box = shape.mesh.get_aabb() if not box.has_volume() else box.merge(shape.transform * shape.mesh.get_aabb())
		# Tools go across the corner, business end down.
		var spade: bool = (what[n][0] as String).begins_with("tool")
		_holder.rotation = Vector3(0.22, 0.38 if box.size.x < box.size.z * 3.0 else 0.2, 0.75 if spade and box.size.y > box.size.x * 1.6 else 0.35 if spade else 0.0)
		var held := _holder.transform * box
		var most := maxf(maxf(held.size.x, held.size.y), 0.01) * (0.86 if spade else 1.0)
		if (what[n][0] as String).begins_with("headlamp"):
			# Close in on the lamp, not the strap.
			held = AABB(_holder.basis * Vector3(0.03, 0.05, 0.22), Vector3.ZERO)
			most = 0.30
		_eye.position = held.get_center() + Vector3(0, 0, most * 0.56 / tan(deg_to_rad(10)) + held.size.z * 0.5)
		for turn in 2:
			await RenderingServer.frame_post_draw
		var picture := _view.get_texture().get_image()
		picture.convert(Image.FORMAT_RGBA8)
		picture.resize(big, big, Image.INTERPOLATE_LANCZOS)
		sheet.blit_rect(picture, Rect2i(0, 0, big, big), Vector2i(n % across, n / across) * big)
	sheet.save_webp("res://art/%s.webp" % called, true, 0.92)
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			var on := Image.create(sheet.get_width(), sheet.get_height(), false, Image.FORMAT_RGBA8)
			on.fill(Color("#35241a"))
			on.blend_rect(sheet, Rect2i(Vector2i.ZERO, sheet.get_size()), Vector2i.ZERO)
			on.save_png(word.trim_prefix("out=").path_join(called + ".png"))
