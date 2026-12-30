class_name Show
extends Node3D
## The party pieces and the endings, as you see them: the tide, the cannon, the meteor, Nan's handbag,
## the flood and the sparks. What they do to the coins is in coins/extras.gd and coins/ending.gd.

var bits := Bits.new()
## What the party piece or the ending does to the light. White is as usual.
var light := Vector3.ONE
## No flashing.
var calm := false

var _extras: Extras
var _wave: MeshInstance3D
var _sea: MeshInstance3D
var _fall: MeshInstance3D
var _bag: Card
var _spook: MeshInstance3D
var _spook_age := 9.0
var _clock := 0.0
var _smoking := 0.0
## How much of the flood stays in at the end.
const POOL := 0.32


func _init(extras: Extras) -> void:
	_extras = extras
	add_child(bits)
	_wave = _water(1, Vector2(Tuning.WIDTH, 3.4), Vector2i(24, 28))
	_sea = _water(0, Vector2(Tuning.WIDTH, Tuning.BED_END + 0.3), Vector2i(16, 16))
	_sea.position = Vector3(0, 0, Tuning.BED_END / 2.0 - 0.1)
	_fall = _water(2, Vector2(Tuning.WIDTH, 1.0), Vector2i(1, 1))
	_fall.rotation.x = PI / 2.0
	extras.party_started.connect(_begin)
	extras.party_moment.connect(_moment)


func _water(shape: int, size: Vector2, cuts: Vector2i) -> MeshInstance3D:
	var sheet := PlaneMesh.new()
	sheet.size = size
	sheet.subdivide_width = cuts.x
	sheet.subdivide_depth = cuts.y
	# The water is moved about by its shader, so the engine is told how much room it really takes.
	sheet.custom_aabb = AABB(Vector3(-5, -1, -5), Vector3(10, 6, 11))
	var paint := ShaderMaterial.new()
	paint.shader = preload("res://look/water.gdshader")
	paint.set_shader_parameter("shape", shape)
	var made := MeshInstance3D.new()
	made.mesh = sheet
	made.material_override = paint
	made.visible = false
	add_child(made)
	return made


func _begin() -> void:
	if _extras.party() == Extras.Party.HANDBAG:
		_bag = Card.new(preload("res://art/big/bag.png"), Vector2(4.8, 4.8))
		add_child(_bag)


func _moment(what: StringName, at: Vector3) -> void:
	match what:
		&"cannon":
			bits.flash(at + Vector3(0, 0, 0.8), 6.0)
			bits.smoke(at + Vector3(0, 0, 0.6), 7)
		&"meteor":
			bits.flash(at, 13.0, Color(1.0, 0.75, 0.45))
			bits.smoke(at, 9, Color(0.55, 0.45, 0.62, 0.75))
			bits.sparks(at + Vector3(0, 0.5, 0), 16, Color(1.0, 0.6, 0.25))
		&"handbag":
			bits.sparks(at, 1, Color(1.0, 1.0, 0.9))
		&"boo":
			_spook_age = 0.0
			bits.smoke(at + Vector3(0, -0.6, 0.4), 5, Color(0.72, 1.0, 0.62, 0.6))


func feathers(at: Vector3) -> void:
	for i in 9:
		var going := Vector3(randf_range(-2.2, 2.2), randf_range(0.6, 3.0), randf_range(0.0, 1.5))
		bits.add(at, going, randf_range(0.9, 1.6), Vector2(0.22, 0.16), Color(1.0, 0.99, 0.95), 2.6, 0.0, 1.0)


func _process(delta: float) -> void:
	_clock += delta
	_roll_the_wave()
	_colour_the_light()
	_trail(delta)
	_tip_the_bag()
	_jump_out(delta)


func _roll_the_wave() -> void:
	_wave.visible = _extras.party() == Extras.Party.TIDE and _extras.party_for >= 0.0
	if not _wave.visible:
		return
	var z := _extras.tide_at()
	var on_shelf := 1.0 - smoothstep(3.4, 5.4, z)
	_wave.position = Vector3(0, lerpf(0.05, Tuning.SHELF_TOP, on_shelf), z - 1.7)
	(_wave.material_override as ShaderMaterial).set_shader_parameter("fade", 1.0 - smoothstep(Tuning.BED_END - 0.6, Tuning.BED_END + 1.6, z))
	if randf() < 0.5:
		bits.splash(Vector3(randf_range(-4.4, 4.4), _wave.position.y + 1.5, z), 1)


## The switch-on washes the whole machine in one colour after another.
func _colour_the_light() -> void:
	if _extras.party() != Extras.Party.LIGHTS or _extras.party_for < 0.0:
		light = light.lerp(Vector3.ONE, 0.2)
		return
	var turn := _clock * 1.6
	var strong := 0.16 * smoothstep(0.0, 0.4, _extras.party_for) * smoothstep(Config.DOUBLED_FOR, Config.DOUBLED_FOR - 1.0, _extras.party_for)
	light = Vector3.ONE + Vector3(sin(turn), sin(turn + TAU / 3.0), sin(turn + TAU * 2.0 / 3.0)) * strong


## A meteor on its way in leaves fire behind it.
func _trail(delta: float) -> void:
	_smoking -= delta
	if _extras.party() != Extras.Party.METEOR or _extras.party_for < 0.0 or _smoking > 0.0:
		return
	var meteor := _extras.meteor()
	if meteor:
		_smoking = 0.02
		var at := meteor.now.origin
		bits.add(at, Vector3(randf_range(-0.5, 0.5), 2.5, -1.0), 0.45, Vector2(1.9, 0.5), Color(1.0, 0.55, 0.15, 0.9), 0.0, 1.0)


func _tip_the_bag() -> void:
	if _bag == null:
		return
	var age := _extras.party_for
	if age < 0.0:
		_bag.queue_free()
		_bag = null
		return
	var down := smoothstep(0.0, 0.55, age) - smoothstep(2.1, 2.7, age)
	_bag.turn = -2.3 * smoothstep(0.45, 0.75, age) + sin(age * 24.0) * 0.07 * smoothstep(0.7, 0.8, age) * (1.0 - smoothstep(1.9, 2.0, age))
	_bag.position = Vector3(0.0, 4.7 + (1.0 - down) * 8.0, 5.2)


## Keith, out of the wall, arms up, and straight back in again.
func _jump_out(delta: float) -> void:
	_spook_age += delta
	if _spook == null and _spook_age < 1.0:
		_spook = MeshInstance3D.new()
		_spook.mesh = Shapes.mesh("ghost")
		var paint := CoinView.prize_paint([Color("#F7F8FF"), Color("#2A2440"), Color("#FF9DB8"), Color.WHITE])
		paint.set_shader_parameter("in_machine", false)
		paint.set_shader_parameter("shine", Looks.art(Play.GHOST, "shine.png"))
		paint.set_shader_parameter("glow", 0.25)
		_spook.material_override = paint
		add_child(_spook)
	if _spook == null:
		return
	var out := smoothstep(0.0, 0.14, _spook_age) - smoothstep(0.5, 0.75, _spook_age)
	_spook.visible = out > 0.01
	_spook.position = Vector3(0.0, 3.2 + out * 0.9, 0.2 + out * 3.6)
	_spook.basis = Basis(Vector3.RIGHT, -0.45) * Basis(Vector3.BACK, sin(_spook_age * 30.0) * 0.06).scaled(Vector3.ONE * maxf(out, 0.01) * 4.2)


## How bright the arcade is as the machine goes, where 1 is as usual.
func house_light(ending: Ending) -> float:
	var t := ending.age
	match ending.kind:
		Ending.Kind.SPILL:
			return 1.0 if calm or sin(t * 47.0) * sin(t * 19.0) > -0.25 else 0.55
		Ending.Kind.DARK:
			# Each spark, then darkness, then only the sparks to see by.
			var spark := 0.0 if calm else maxf(0.0, sin(t * 31.0) * sin(t * 13.0))
			return lerpf(1.0, 0.26, smoothstep(0.1, 0.7, t)) + spark * 0.75
		Ending.Kind.FLOOD:
			return lerpf(1.0, 0.8, smoothstep(0.5, Ending.RISES, t))
		Ending.Kind.FLOAT:
			return 0.8 if not ending.is_letting_go() else 1.0
		Ending.Kind.RUNAWAY:
			return 0.85 if calm or sin(t * 37.0) * sin(t * 15.0) > -0.1 else 0.35
	return 1.0 + 0.10 * sin(t * 5.0)


func shaking(ending: Ending) -> float:
	match ending.kind:
		Ending.Kind.FLOOD:
			return 0.25 if not ending.is_letting_go() else 0.6
		Ending.Kind.FLOAT:
			return 0.12 if not ending.is_letting_go() else 0.95
		Ending.Kind.BOUGHT:
			return 0.3
		Ending.Kind.RUNAWAY:
			return minf(0.2 + ending.age * 0.28, 1.0)
	return 0.95


## Called every frame while the machine is ending.
func show_ending(ending: Ending, delta: float) -> void:
	match ending.kind:
		Ending.Kind.DARK:
			if randf() < delta * 14.0:
				var at := Vector3(randf_range(-4.8, 4.8), randf_range(1.0, 7.0), randf_range(0.0, 6.0))
				bits.flash(at, 3.4, Color(0.55, 0.75, 1.0))
				bits.sparks(at, 5, Color(0.75, 0.88, 1.0))
		Ending.Kind.FLOOD:
			_flood(ending)
		Ending.Kind.FLOAT:
			if ending.age < Ending.FLOATS and randf() < delta * 14.0:
				bits.add(Vector3(randf_range(-4.6, 4.6), randf_range(0.5, 6.0), randf_range(1.0, 7.0)), Vector3(0, 0.7, 0), 1.2, Vector2(0.05, 0.22), Color(0.75, 0.9, 1.0), 0.0, 1.0)
		Ending.Kind.BOUGHT:
			if randf() < delta * 10.0:
				bits.sparks(Vector3(randf_range(-4.5, 4.5), randf_range(3.0, 7.5), randf_range(1.0, 5.0)), 6)


func _flood(ending: Ending) -> void:
	var high := ending.water()
	var draining := 1.0 - smoothstep(ending.lasts() - 0.9, ending.lasts(), ending.age)
	_sea.visible = high > -0.5
	# It never quite empties. It's a very small swimming pool now.
	_sea.position.y = high * lerpf(POOL, 1.0, draining)
	(_sea.material_override as ShaderMaterial).set_shader_parameter("fade", 0.8 + 0.2 * draining)
	_fall.visible = high > 0.1
	# From the top of the water, over the lip and down out of sight.
	var top := maxf(_sea.position.y, 0.05)
	_fall.scale = Vector3(1, 1, top + 3.0)
	_fall.position = Vector3(0, (top - 3.0) / 2.0, Tuning.BED_END + 0.12)
	(_fall.material_override as ShaderMaterial).set_shader_parameter("fade", 0.5 + 0.5 * draining)
	if randf() < 0.4 and draining > 0.4:
		bits.splash(Vector3(randf_range(-4.4, 4.4), top, Tuning.BED_END + 0.3), 2)


## A flat picture standing up in the machine, facing the player.
class Card:
	extends MeshInstance3D
	var turn := 0.0

	func _init(picture: Texture2D, size: Vector2) -> void:
		var card := QuadMesh.new()
		card.size = size
		mesh = card
		var paint := ShaderMaterial.new()
		paint.shader = preload("res://look/card.gdshader")
		paint.set_shader_parameter("picture", picture)
		material_override = paint

	func _process(_delta: float) -> void:
		var eye := get_viewport().get_camera_3d()
		if eye:
			basis = eye.basis * Basis(Vector3.BACK, turn)
