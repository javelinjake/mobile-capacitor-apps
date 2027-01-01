class_name Lamplight
## Tells everything on the screen where the lamp is and how much sky there is, so it's all lit the same.

static var _stuff: Array[ShaderMaterial] = []
static var _known := {}
static var _toy: ShaderMaterial
static var _wall: ShaderMaterial


static func add(material: ShaderMaterial) -> ShaderMaterial:
	_stuff.append(material)
	for what: StringName in _known:
		material.set_shader_parameter(what, _known[what])
	return material


static func forget(material: ShaderMaterial) -> void:
	_stuff.erase(material)


static func tell(what: StringName, value: Variant) -> void:
	if _known.get(what) == value:
		return
	_known[what] = value
	for material in _stuff:
		material.set_shader_parameter(what, value)


## What nearly everything is painted with.
static func toy() -> ShaderMaterial:
	if not _toy:
		_toy = add(fresh())
	return _toy


## The same, for things half in the wall.
static func in_wall() -> ShaderMaterial:
	if not _wall:
		_wall = add(fresh())
		_wall.set_shader_parameter("contact", 1.0)
	return _wall


static func fresh(shader: Shader = preload("res://look/toy.gdshader")) -> ShaderMaterial:
	var made := ShaderMaterial.new()
	made.shader = shader
	return made


static func shape(what: String, material: ShaderMaterial = null) -> MeshInstance3D:
	var made := MeshInstance3D.new()
	made.mesh = load("res://art/models/%s.res" % what)
	made.material_override = material if material else toy()
	return made
