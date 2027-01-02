class_name Paints
## What everything's painted with. The shapes say what each part of them's made of, and this knows what that is.

const PICTURED: Array[StringName] = [&"wood", &"brick", &"render", &"tile", &"slab", &"gravel", &"grass", &"soil"]

static var _pots: Dictionary[String, Material] = {}
static var _wet := false


## Call this before building a garden. Everything's shiny if it's been raining.
static func weather(wet: bool) -> void:
	_wet = wet
	for name in _pots:
		if StringName(name) in PICTURED:
			(_pots[name] as ShaderMaterial).set_shader_parameter(&"wet", float(wet))


static func pot(name: String) -> Material:
	if name not in _pots:
		_pots[name] = _mix(name)
	return _pots[name]


static func _mix(name: String) -> Material:
	if StringName(name) in PICTURED:
		var made := Models.surface(name, 0.8)
		made.set_shader_parameter(&"wet", float(_wet))
		return made
	match name:
		"both":
			return Models.paint("leaf")
		"leaves":
			return Models.paint("leaf", {"sway": 0.035})
		"lawn":
			return Models.paint("leaf", {"sway": 0.10, "parts": 1.0})
		"cloth":
			return Models.paint("cloth")
		"pane":
			return Models.paint("pane")
		"glass":
			return Models.paint("solid", {"rough": 0.1, "gloss": 0.8})
		"lit":
			return Models.paint("solid", {"glow": 1.0})
	return Models.paint("solid")


## A shape with the right paint on each part. `as_well` swaps one paint for another.
static func piece(file: String, name: String, shadow := true, as_well := {}) -> MeshInstance3D:
	var made := MeshInstance3D.new()
	made.mesh = Models.mesh(file, name)
	assert(made.mesh, "There's no %s in %s" % [name, file])
	for i in made.mesh.get_surface_count():
		var what := made_of(made.mesh, i)
		made.set_surface_override_material(i, pot(as_well.get(what, what)))
	if not shadow:
		made.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return made


static func made_of(mesh: Mesh, part: int) -> String:
	var paint := mesh.surface_get_material(part)
	return paint.resource_name if paint else "paint"
