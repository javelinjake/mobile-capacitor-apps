class_name Garden
extends Node3D
## The bed and everything round it, and the light. It draws whatever the summer says is there.

enum Mood { EVENING, NIGHT, DAY, INDOORS }

## The sun or moon: its colour, how strong, and which way it's coming from. Then the light from everywhere
## else, and the torch.
const MOODS: Dictionary[Mood, Dictionary] = {
	Mood.EVENING: {"sun": "ffdcae", "strong": 0.80, "shine": 0.5, "turn": Vector3(-36, 60, 0), "sky": "b4b8d8", "fill": 0.52, "torch": 0.0, "dark": 0.0},
	# The moon's over the fence, low enough to catch the slime.
	Mood.NIGHT: {"sun": "8fb0ff", "strong": 0.26, "shine": 0.30, "turn": Vector3(-63, 168, 0), "sky": "5a78d0", "fill": 0.34, "torch": 4.0, "dark": 1.0},
	Mood.DAY: {"sun": "fff1dc", "strong": 0.80, "shine": 0.5, "turn": Vector3(-54, -38, 0), "sky": "c4d4ee", "fill": 0.60, "torch": 0.0, "dark": 0.0},
	# The hall and the marquee. The light comes over your shoulder.
	Mood.INDOORS: {"sun": "fff0d8", "strong": 0.46, "shine": 0.4, "turn": Vector3(-38, 38, 0), "sky": "e6e2da", "fill": 0.46, "torch": 0.0, "dark": 0.0},
}
const SURFACES: Dictionary[String, float] = {"grass": 0.7, "wood": 0.8, "brick": 0.9, "slab": 0.8}

var eye := Eye.new()
var bed := -1
var mood := Mood.EVENING
## Where the torch is pointing, on the soil.
var aim := Vector2.ZERO

var plants: Array[Plant] = []
## The torch's are the ones you notice, and a slow phone can do without these.
var moon_shadows := true

var _sun := DirectionalLight3D.new()
var _torch := SpotLight3D.new()
var _air := Environment.new()
var _dressing := Node3D.new()
var _soil: ShaderMaterial
var _slime := ImageTexture.new()
var _glass: ShaderMaterial
var _light := {"sun": Color.WHITE, "strong": 1.0, "shine": 0.5, "turn": Vector3.ZERO, "sky": Color.WHITE, "fill": 0.5, "torch": 0.0, "dark": 0.0}
var _lit := false
var _torch_at := Vector2.ZERO


func _ready() -> void:
	var world := WorldEnvironment.new()
	_air.background_mode = Environment.BG_COLOR
	_air.background_color = Color("0c1420")
	_air.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	world.environment = _air
	add_child(world)
	_sun.shadow_enabled = true
	_sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	_sun.directional_shadow_max_distance = 46.0
	_sun.shadow_bias = 0.05
	_sun.shadow_normal_bias = 1.0
	add_child(_sun)
	_torch.spot_range = 22.0
	_torch.spot_angle = 17.0
	_torch.spot_angle_attenuation = 0.7
	_torch.spot_attenuation = 0.6
	_torch.light_color = Color("ffe6b4")
	_torch.shadow_enabled = true
	_torch.shadow_bias = 0.22
	_torch.shadow_normal_bias = 3.0
	add_child(_torch)
	add_child(eye)
	add_child(_dressing)


## Puts up the bed for this night, if it isn't up already.
func dress(number: int) -> void:
	if number == bed:
		return
	bed = number
	for old in _dressing.get_children():
		old.queue_free()
	plants.clear()
	var file := "bed_%d" % bed
	for surface in SURFACES:
		if Models.has(file, surface):
			_dressing.add_child(Models.piece(Models.mesh(file, surface), Models.surface(surface, SURFACES[surface]), surface != "grass"))
	_dressing.add_child(Models.piece(Models.mesh(file, "solid"), Models.paint("solid")))
	_dressing.add_child(Models.piece(Models.mesh(file, "blades"), Models.paint("blades"), false))
	_glass = Models.paint("glass")
	_dressing.add_child(Models.piece(Models.mesh(file, "glass"), _glass, false))
	for i in Beds.ALL[bed].plants.size():
		var plant := Plant.new(bed, i)
		var at: Vector2 = Beds.ALL[bed].plants[i].at
		plant.position = Vector3(at.x, 0.0, at.y)
		plants.append(plant)
		_dressing.add_child(plant)
	_lay_soil()


func _lay_soil() -> void:
	var sheet := PlaneMesh.new()
	sheet.size = Vector2(6.9, 11.8)
	_soil = Models.paint("soil", {"look": load("res://art/soil_%d.png" % bed), "feel": load("res://art/soil_%d_feel.png" % bed), "slime": _slime, "under": _under(), "dark": _light.dark})
	var soil := Models.piece(sheet, _soil, false)
	soil.position = Vector3(0.0, 0.0, -0.62)
	_dressing.add_child(soil)


## A little picture of how much light the plants keep off the soil.
func _under() -> ImageTexture:
	var picture := Image.create_empty(Slime.WIDE, Slime.HIGH, false, Image.FORMAT_L8)
	for y in Slime.HIGH:
		for x in Slime.WIDE:
			var at := Slime.CORNER + Vector2(x + 0.5, y + 0.5) * Slime.CELL
			var light := 1.0
			for plant: Dictionary in Beds.ALL[bed].plants:
				light *= lerpf(0.30, 1.0, smoothstep(0.25, 1.15, at.distance_to(plant.at) / plant.size))
			# And the edging and the fence.
			light *= lerpf(0.55, 1.0, smoothstep(0.0, 0.35, 3.4 - absf(at.x))) * lerpf(0.5, 1.0, smoothstep(-6.4, -5.6, at.y))
			picture.set_pixel(x, y, Color(light, light, light))
	return ImageTexture.create_from_image(picture)


func show_slime(slime: Slime) -> void:
	var picture := Image.create_from_data(Slime.WIDE, Slime.HIGH, false, Image.FORMAT_L8, slime.bytes())
	if _slime.get_width() != Slime.WIDE:
		_slime.set_image(picture)
	else:
		_slime.update(picture)


func leave_tyre_marks(cars: bool) -> void:
	_soil.set_shader_parameter("tyres", 1.0 if cars else 0.0)


func smash() -> void:
	_glass.set_shader_parameter("broken", minf(1.0, (_glass.get_shader_parameter("broken") if _glass.get_shader_parameter("broken") else 0.0) + 0.14))


## Where the greenhouse is, for something landing on it.
func greenhouse() -> Vector3:
	return [Vector3(3.0, 1.2, -11.2), Vector3(3.0, 1.2, -11.2), Vector3(2.6, 1.2, -8.3)][bed]


## `delta` of nothing goes straight there.
func light(delta: float) -> void:
	var to := MOODS[mood]
	var near := 1.0 if delta <= 0.0 or not _lit else 1.0 - exp(-delta * 3.2)
	_lit = true
	for name: String in to:
		if to[name] is String:
			_light[name] = _light[name].lerp(Color(to[name]), near)
		else:
			_light[name] = lerp(_light[name], to[name], near)
	_sun.shadow_enabled = moon_shadows or mood != Mood.NIGHT
	_sun.light_color = _light.sun
	_sun.light_energy = _light.strong
	_sun.light_specular = _light.shine
	_sun.rotation_degrees = _light.turn
	_air.ambient_light_color = _light.sky
	_air.ambient_light_energy = _light.fill
	_torch.visible = _light.torch > 0.05
	_torch.light_energy = _light.torch
	_torch_at = _torch_at.lerp(aim, 1.0 if delta <= 0.0 else 1.0 - exp(-delta * 13.0))
	# It's in your other hand, a bit to the right.
	var spot := Vector3(_torch_at.x, 0.0, _torch_at.y)
	_torch.look_at_from_position(spot + Vector3(1.6, 9.0, 5.4), spot, Vector3.UP)
	if _soil:
		_soil.set_shader_parameter("dark", _light.dark)
