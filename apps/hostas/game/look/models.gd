class_name Models
## Gets a shape out of the files the art scripts make, and the paint to go on it.

static var _found: Dictionary[String, Mesh] = {}


## A named shape from art/<file>.glb.
static func mesh(file: String, name: String) -> Mesh:
	var key := file + "/" + name
	if key not in _found:
		var whole: Node = (load("res://art/%s.glb" % file) as PackedScene).instantiate()
		for node: Node in whole.find_children("*", "MeshInstance3D", true, false):
			_found[file + "/" + node.name] = node.mesh
		whole.free()
	return _found.get(key)


static func has(file: String, name: String) -> bool:
	return mesh(file, name) != null


static func piece(shape: Mesh, paint: Material, shadow := true) -> MeshInstance3D:
	var made := MeshInstance3D.new()
	made.mesh = shape
	made.material_override = paint
	if not shadow:
		made.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return made


static func paint(shader: String, facts := {}) -> ShaderMaterial:
	var made := ShaderMaterial.new()
	made.shader = load("res://look/%s.gdshader" % shader)
	for name: String in facts:
		made.set_shader_parameter(name, facts[name])
	return made


## Paint for a surface with a picture on it.
static func surface(name: String, bumpy := 1.0) -> ShaderMaterial:
	return paint("ground", {"look": load("res://art/%s.png" % name), "feel": load("res://art/%s_feel.png" % name), "bumpy": bumpy})
