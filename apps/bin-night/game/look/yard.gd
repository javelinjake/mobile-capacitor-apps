class_name Yard
extends Node3D
## One garden, put together from its list: the house and the ground, everything standing in it, what's growing,
## and the street behind. The moving things are handed over to whoever's in charge of them.

const WALL := -3.6
const FRONT := 1.5
## A bush is in front of him, so he can get behind it.
const COVER_Z := 0.58

static var _houses: Array = []

var garden: Garden
## For each thing in `solid`, its lid, if it's a bin.
var lids: Dictionary[int, Node3D] = {}
## What's sticking out of the ones worth opening, by their place in `lids` on the list.
var suppers: Array[Node3D] = []
var bricks: Array[Node3D] = []
var mats: Array[Node3D] = []
var ponds: Array[ShaderMaterial] = []
var house: Dictionary
var windows: Array[WindowView] = []

var _rng := RandomNumberGenerator.new()


func _init(of: Garden) -> void:
	garden = of
	_rng.seed = of.no * 101
	if _houses.is_empty():
		_houses = JSON.parse_string(FileAccess.get_file_as_string("res://art/houses.json"))
	for one: Dictionary in _houses:
		if int(one.no) == of.no:
			house = one


func _ready() -> void:
	Paints.weather(garden.rain)
	add_child(Paints.piece("house_%d" % garden.no, "house_%d" % garden.no))
	_rooms()
	_things()
	_ends()
	_cover()
	_ponds()
	_growing()
	_behind()


func put(file: String, name: String, at: Vector3, shadow := true, turned := 0.0, size := 1.0) -> MeshInstance3D:
	var made := Paints.piece(file, name, shadow)
	made.position = at
	made.rotation.y = turned
	made.scale = Vector3.ONE * size
	add_child(made)
	return made


func _rooms() -> void:
	for k: int in house.windows.size():
		var window := WindowView.new(house.windows[k], garden.no / 2 + k * 2)
		windows.append(window)
		add_child(window)


static func name_of(kind: StringName, wide: float, high: float) -> String:
	return "%s_%d_%d" % [kind, roundi(wide * 100.0), roundi(high * 100.0)]


func _things() -> void:
	for i in garden.solid_high.size():
		var from := garden.solid_from[i]
		var wide := garden.solid_to[i] - from
		var at := Vector3(from + wide * 0.5, 0.0, 0.0)
		if garden.solid_is[i] == &"bin":
			_bin(i, at, garden.solid_high[i])
			continue
		put("kit", name_of(garden.solid_is[i], wide, garden.solid_high[i]), at)
		if garden.solid_is[i] == &"step":
			put("bits", "bowl", Vector3(garden.bones[1].x, garden.solid_high[i], 0.05))
	for i in garden.ledge_high.size():
		var kind := garden.ledge_is[i]
		if kind == &"roof":
			continue
		var from := garden.ledge_from[i]
		var wide := garden.ledge_to[i] - from
		var named := name_of(kind, wide, garden.ledge_high[i])
		var at := Vector3(from + wide * 0.5, 0.0, -garden.ledge_back[i])
		put("kit", named, at)
		if kind == &"trampoline":
			mats.append(put("kit", named + "_mat", at + Vector3(0.0, garden.ledge_high[i] - 0.045, 0.0)))


func _bin(i: int, at: Vector3, high: float) -> void:
	var tone := i % 3
	put("kit", "bin_%d" % tone, at)
	var lid := put("kit", "lid_%d" % tone, at + Vector3(0.0, high - 0.085, -0.38))
	lids[i] = lid
	var number := Label3D.new()
	number.text = str(garden.no)
	number.font = Ui.title
	number.font_size = 64
	number.pixel_size = 0.0036
	number.modulate = Color("dfe6ff")
	number.outline_size = 0
	number.shaded = true
	number.double_sided = false
	number.position = at + Vector3(0.0, 0.66, 0.368)
	number.rotation.x = -0.075
	number.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(number)
	var which := garden.lids.find(i)
	if which < 0:
		return
	while suppers.size() <= which:
		suppers.append(null)
	suppers[which] = put("kit", "chicken_box", at + Vector3(0.08, high - 0.10, 0.16))
	var brick := garden.brick_on(which)
	if brick >= 0:
		while bricks.size() <= brick:
			bricks.append(null)
		bricks[brick] = put("bits", "brick", at + Vector3(0.0, high, 0.06), true, 0.3)


## The fences you come in and go out over. They run away from you.
func _ends() -> void:
	for x: float in [0.0, garden.wide]:
		put("kit", "side_fence", Vector3(x, 0.0, FRONT - 2.72), true, PI * 0.5)


func _cover() -> void:
	var washing := garden.no in [4, 14, 28]
	for bit in garden.cover:
		var wide := bit.y - bit.x
		if washing and wide > 0.95:
			_washing(bit)
			continue
		var soft := garden.ground_at(bit.x + wide * 0.5) in [&"grass", &"cans"]
		var many := maxi(1, roundi(wide / (0.72 if soft else 0.5)))
		for k in many:
			var x := bit.x + (k + 0.5) * wide / many
			if soft:
				put("green", "bush_%d" % _rng.randi_range(0, 2), Vector3(x, -0.02, COVER_Z + _rng.randf_range(-0.04, 0.05)), true, 0.0 if k % 2 else PI, _rng.randf_range(0.92, 1.06) * minf(1.0, wide / many / 0.66))
			else:
				put("green", "pot_%d" % _rng.randi_range(0, 2), Vector3(x, 0.0, COVER_Z + _rng.randf_range(-0.03, 0.03)), true, _rng.randf() * 0.6, _rng.randf_range(0.98, 1.1))


func _washing(bit: Vector2) -> void:
	for x in [bit.x - 0.12, bit.y + 0.12]:
		put("bits", "post", Vector3(x, 0.0, COVER_Z))
	var line := CylinderMesh.new()
	line.top_radius = 0.006
	line.bottom_radius = 0.006
	line.height = bit.y - bit.x + 0.24
	line.radial_segments = 5
	line.rings = 1
	var string := Models.piece(line, Models.paint("solid", {"tint": Color("b8c0dc")}), false)
	string.position = Vector3((bit.x + bit.y) * 0.5, 1.47, COVER_Z)
	string.rotation.z = PI * 0.5
	add_child(string)
	if garden.no == 4:
		var many := roundi((bit.y - bit.x) / 0.37)
		for row in 2:
			for k in many:
				put("bits", "nappy_%d" % ((k + row) % 3), Vector3(bit.x + (k + 0.5) * (bit.y - bit.x) / many, 1.47, COVER_Z + 0.02 - row * 0.16))
		# Nappies don't come down far enough to hide behind, so there's a cot sheet too.
		put("bits", "sheet_1", Vector3((bit.x + bit.y) * 0.5 - 0.3, 1.44, COVER_Z - 0.08))
		put("bits", "sheet_2", Vector3((bit.x + bit.y) * 0.5 + 0.34, 1.44, COVER_Z - 0.08))
		return
	var x := bit.x + 0.06
	var k := 0
	while x < bit.y - 0.3:
		var name := "sheet_%d" % (k % 3)
		var wide: float = [0.75, 0.62, 0.55][k % 3]
		put("bits", name, Vector3(minf(x + wide * 0.5, bit.y - wide * 0.5), 1.47, COVER_Z))
		x += wide + 0.04
		k += 1


func _ponds() -> void:
	var from := 0.0
	for i in garden.ground_to.size():
		if garden.ground_is[i] == &"water":
			_pond(from, garden.ground_to[i])
		elif garden.ground_is[i] == &"puddle":
			_puddle(from, garden.ground_to[i])
		from = garden.ground_to[i]


func _pond(from: float, to: float) -> void:
	var paint := _water(Vector2(to - from, FRONT - WALL - 0.7), Vector3((from + to) * 0.5, -0.10, (FRONT + WALL + 0.7) * 0.5))
	ponds.append(paint)
	# What you can see of it from the side, where the garden's been cut.
	var front := QuadMesh.new()
	front.size = Vector2(to - from - 0.5, 0.52)
	var side := Models.piece(front, Models.paint("water", {"deep": Color("16324a")}), false)
	side.position = Vector3((from + to) * 0.5, -0.36, FRONT + 0.07)
	add_child(side)
	for k in roundi((to - from) * 0.8):
		put("green", "lily_%d" % (k % 2), Vector3(_rng.randf_range(from + 0.6, to - 0.6), -0.09, _rng.randf_range(WALL + 1.2, -0.7)), false, _rng.randf() * TAU)
	for x in [from + 0.35, to - 0.35, (from + to) * 0.5]:
		for k in 2:
			put("green", "reeds", Vector3(x + _rng.randf_range(-0.3, 0.3), -0.12, WALL + _rng.randf_range(0.95, 1.3)), true, _rng.randf() * TAU, _rng.randf_range(0.8, 1.2))


func _puddle(from: float, to: float) -> void:
	ponds.append(_water(Vector2(to - from - 0.3, 2.6), Vector3((from + to) * 0.5, 0.004, 0.1), true))


func _water(size: Vector2, at: Vector3, round := false) -> ShaderMaterial:
	var sheet := PlaneMesh.new()
	sheet.size = size
	var paint := Models.paint("puddle" if round else "water", {"rain": float(garden.rain)})
	if round:
		paint.set_shader_parameter(&"size", size)
	var made := Models.piece(sheet, paint, false)
	made.position = at
	add_child(made)
	return paint


## Grass, all in a few big pieces so there isn't much to draw. Longer in the garden nobody looks after.
func _growing() -> void:
	var from := -7.0
	var tools: Dictionary[int, SurfaceTool] = {}
	for i in garden.ground_to.size():
		var to := garden.ground_to[i] if i < garden.ground_to.size() - 1 else garden.wide + 7.0
		var kind := garden.ground_is[i]
		if kind == &"grass" or kind == &"cans":
			for k in int((to - from) * 17.0):
				var near := k % 3 == 0
				var at := Vector3(_rng.randf_range(from + 0.05, to - 0.05), 0.0, _rng.randf_range(FRONT - 0.16, FRONT - 0.02) if near else FRONT - 0.1 - pow(_rng.randf(), 1.3) * (FRONT - WALL - 0.2))
				_tuft(tools, "tuft_%d" % _rng.randi_range(0, 3), at, _rng.randf_range(0.7, 1.35))
		if kind == &"cans" or garden.no == 12 and kind == &"grass":
			for k in int((to - from) * (20.0 if kind == &"cans" else 2.5)):
				_tuft(tools, "long_%d" % _rng.randi_range(0, 2), Vector3(_rng.randf_range(from + 0.1, to - 0.1), 0.0, _rng.randf_range(-1.6, FRONT - 0.15)), _rng.randf_range(0.7, 1.15))
		if kind == &"cans":
			for k in 7:
				put("bits", "can_%d" % (k % 3), Vector3(_rng.randf_range(from + 0.1, to - 0.1), 0.0, _rng.randf_range(-0.5, 0.9)), true, _rng.randf() * TAU)
		from = to
	for place in tools:
		var lawn := Models.piece(tools[place].commit(), Paints.pot("lawn"), false)
		add_child(lawn)


func _tuft(tools: Dictionary[int, SurfaceTool], name: String, at: Vector3, size: float) -> void:
	var place := floori(at.x / 7.0)
	if place not in tools:
		tools[place] = SurfaceTool.new()
		tools[place].begin(Mesh.PRIMITIVE_TRIANGLES)
	tools[place].append_from(Models.mesh("green", name), 0, Transform3D(Basis(Vector3.UP, _rng.randf() * TAU).scaled(Vector3.ONE * size), at))


## The hedge along the back, trees over it, and the backs of the next street.
func _behind() -> void:
	var x := -8.0
	var k := 0
	while x < garden.wide + 7.0:
		if x < house.from - 0.3 or x + 4.0 > house.to + 0.3:
			put("green", "hedge_%d" % (k % 3), Vector3(x, -0.05, -4.6 + _rng.randf_range(-0.05, 0.05)), false)
		x += 4.0
		k += 1
	x = -7.0
	while x < garden.wide + 8.0:
		var sort: String = ["tree_0", "conifer", "tree_1", "tree_2", "tree_0"][_rng.randi_range(0, 4)]
		if x < house.from - 1.6 or x > house.to + 1.6:
			_far("green", sort, Vector3(x, -0.1, _rng.randf_range(-7.6, -6.2)), 0.16, _rng.randf_range(0.85, 1.15))
		x += _rng.randf_range(2.6, 4.4)
	x = -16.0
	k = 0
	while x < garden.wide + 16.0:
		_far("green", "terrace_%d" % (k % 2), Vector3(x, -0.6, -19.0), 0.36, 1.0)
		_far("green", "terrace_%d" % ((k + 1) % 2), Vector3(x - 8.0, 0.4, -31.0), 0.62, 1.15)
		for q in 3:
			_far("green", ["tree_1", "tree_2", "conifer"][(q + k) % 3], Vector3(x + q * 7.0 + _rng.randf_range(0.0, 3.0), -0.6, -14.0 + _rng.randf_range(-1.0, 1.0)), 0.30, _rng.randf_range(0.9, 1.2))
		x += 19.5
		k += 1
	# Something dark to stand it all on.
	var lawn := PlaneMesh.new()
	lawn.size = Vector2(garden.wide + 80.0, 44.0)
	var ground := Models.piece(lawn, Models.paint("solid", {"tint": Color("24405a"), "haze": 0.25}), false)
	ground.position = Vector3(garden.wide * 0.5, -0.62, -29.0)
	add_child(ground)


func _far(file: String, name: String, at: Vector3, haze: float, size: float) -> void:
	var made := MeshInstance3D.new()
	made.mesh = Models.mesh(file, name)
	for i in made.mesh.get_surface_count():
		made.set_surface_override_material(i, _hazy(Paints.made_of(made.mesh, i), haze))
	made.position = at
	made.scale = Vector3.ONE * size
	made.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(made)


static var _hazes: Dictionary[String, Material] = {}


static func _hazy(what: String, haze: float) -> Material:
	var key := "%s %.2f" % [what, haze]
	if key not in _hazes:
		match what:
			"lit":
				_hazes[key] = Models.paint("solid", {"glow": 1.0 - haze * 0.5, "haze": haze * 0.4})
			"leaves", "both":
				_hazes[key] = Models.paint("leaf", {"sway": 0.02, "haze": haze})
			_:
				_hazes[key] = Models.paint("solid", {"haze": haze})
	return _hazes[key]
