extends SceneTree
## Turns the shapes made by art/*.py into meshes the game can load.
## godot --headless --path . -s robot/pack_models.gd [-- only=man_]

func _init() -> void:
	var only := ""
	for word in OS.get_cmdline_user_args():
		if word.begins_with("only="):
			only = word.trim_prefix("only=")
	var from := ProjectSettings.globalize_path("res://").path_join("../art/build")
	DirAccess.make_dir_recursive_absolute("res://art/models")
	var count := 0
	for file in DirAccess.get_files_at(from):
		if not file.ends_with(".bin") or not file.begins_with(only):
			continue
		var mesh := _read(from.path_join(file))
		ResourceSaver.save(mesh, "res://art/models/%s.res" % file.get_basename(), ResourceSaver.FLAG_COMPRESS)
		count += 1
	print("packed ", count)
	quit()


func _read(path: String) -> ArrayMesh:
	var file := FileAccess.open(path, FileAccess.READ)
	var head: Dictionary = JSON.parse_string(file.get_buffer(file.get_32()).get_string_from_utf8())
	var verts := int(head.verts)
	var made := []
	made.resize(Mesh.ARRAY_MAX)
	made[Mesh.ARRAY_VERTEX] = _threes(file, verts)
	made[Mesh.ARRAY_NORMAL] = _threes(file, verts)
	var tints := file.get_buffer(verts * 16).to_float32_array()
	var colours := PackedColorArray()
	for n in verts:
		colours.append(Color(tints[n * 4], tints[n * 4 + 1], tints[n * 4 + 2], tints[n * 4 + 3]))
	made[Mesh.ARRAY_COLOR] = colours
	made[Mesh.ARRAY_TEX_UV] = _twos(file, verts)
	made[Mesh.ARRAY_TEX_UV2] = _twos(file, verts)
	made[Mesh.ARRAY_INDEX] = file.get_buffer(int(head.tris) * 12).to_int32_array()
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, made)
	return mesh


func _threes(file: FileAccess, count: int) -> PackedVector3Array:
	return file.get_buffer(count * 12).to_vector3_array()


func _twos(file: FileAccess, count: int) -> PackedVector2Array:
	return file.get_buffer(count * 8).to_vector2_array()
