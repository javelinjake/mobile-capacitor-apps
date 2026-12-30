class_name CoinView
extends Node3D
## Draws every coin and prize. The physics moves in steps, sixty a second; this draws them part way
## between steps, so they glide on any screen.
##
## Each coin is drawn on its own. Don't change this to a MultiMesh, which draws them all in one go: on
## some phones a MultiMesh stays as it was first drawn, and the coins hang still while the game goes on.
## See "Drawing things that move" in docs/products/tuppence/reference/machine.md.

## A coin dropping further than this in a step is in the air.
const FALLING := 0.05
## A coin is drawn up to a fourteenth thicker than it is. How much tells metal.gdshader which kind it
## is, its own number, and whether it's falling. Nobody can see it, and it costs nothing to send.
const TELL := 0.01
const TELL_FALLING := 4.0

var metal := ShaderMaterial.new()

var _machine: CoinMachine
var _number := 0
## The plain coin's shape, and the shape of every other kind.
var _plain: Mesh
var _round := Shapes.mesh("coin")
var _height := ShaderMaterial.new()
## The coins as drawn, and each one again for the picture of heights. Spare ones are hidden, not thrown away.
var _drawn: Array[MeshInstance3D] = []
var _seen_from_above: Array[MeshInstance3D] = []
var _shown := 0
## Prizes, cannonballs, meteors, the chest and your lucky 2p, by the number of the coin each one is.
var _others: Dictionary[int, MeshInstance3D] = {}
var _prize_shape: Mesh
var _prize_paint: Array[ShaderMaterial] = []
var _ball_shape := SphereMesh.new()
var _ball_paint := ShaderMaterial.new()
var _lucky_paint: ShaderMaterial
var _chest_paint: ShaderMaterial
## The top of each shelf, for the picture of heights.
var _tops: Array[MeshInstance3D] = []


func _init(coin_machine: CoinMachine, number: int, lucky: Lucky, light: Array[ShaderMaterial]) -> void:
	_machine = coin_machine
	_number = number
	var looks := Looks.ALL[number]
	_plain = Shapes.mesh(looks.shape) if looks.has("shape") else _round
	_paint_metal(number, looks)
	light.append(metal)
	_prize_shape = Shapes.mesh(Prizes.kind_of(Prizes.number(number, 0)))
	for place in Prizes.EACH:
		_prize_paint.append(prize_paint(Prizes.find(Prizes.number(number, place)).paints))
	_ball_shape.radius = Tuning.RADIUS[Tuning.Kind.BALL]
	_ball_shape.height = _ball_shape.radius * 2.0
	_ball_shape.radial_segments = 28
	_ball_shape.rings = 16
	_ball_paint.shader = preload("res://look/ball.gdshader")
	_ball_paint.set_shader_parameter("hot", 1.0 if number == Extras.Party.METEOR else 0.0)
	light.append_array(_prize_paint)
	light.append(_ball_paint)
	_lucky_paint = LuckyCoin.paint(lucky.scratches)
	light.append(_lucky_paint)
	if Machines.ALL[number].way == &"chest":
		_chest_paint = prize_paint(Looks.CHEST)
		light.append(_chest_paint)
	_add_height_picture(light)


## Puts new scratches on the lucky 2p.
func scratch(lucky: Lucky) -> void:
	_lucky_paint.set_shader_parameter("scratches", LuckyCoin.picture(lucky.scratches))


func _paint_metal(number: int, looks: Dictionary) -> void:
	var faces: Texture2D = Looks.art(number, "coins.png")
	metal.shader = preload("res://look/metal.gdshader")
	metal.set_shader_parameter("faces", faces)
	metal.set_shader_parameter("columns", roundf(faces.get_width() * 2.0 / faces.get_height()))
	for made: String in ["plain", "gold", "core"]:
		if looks.has(made):
			for i in 2:
				var colour: Color = looks[made][i]
				metal.set_shader_parameter(made + ["_bright", "_dull"][i], Vector3(colour.r, colour.g, colour.b))
	metal.set_shader_parameter("core_reach", Looks.CORE_REACH if looks.has("core") else 0.0)


## The paint for something whose parts are `colours`: body, second, third and fourth.
static func prize_paint(colours: Array) -> ShaderMaterial:
	var paint := ShaderMaterial.new()
	paint.shader = preload("res://look/prize.gdshader")
	for i in colours.size():
		paint.set_shader_parameter(["body", "second", "third", "fourth"][i], Color(colours[i]))
	return paint


func _piece(shape: Mesh, material: ShaderMaterial, layer: int) -> MeshInstance3D:
	var piece := MeshInstance3D.new()
	piece.mesh = shape
	piece.material_override = material
	piece.layers = layer
	piece.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return piece


## A small picture of the coins from straight above, coloured by height, and a blurred copy of it.
## The soft shade between coins comes from these.
func _add_height_picture(light: Array[ShaderMaterial]) -> void:
	_height.shader = preload("res://look/height.gdshader")
	for shelf in _machine.works.shelves:
		var top := PlaneMesh.new()
		top.size = Vector2(shelf.wide, 6)
		_tops.append(_piece(top, _height, 2))
		add_child(_tops[-1])
	var above := _picture(Vector2i(320, 320))
	var eye := Camera3D.new()
	eye.projection = Camera3D.PROJECTION_ORTHOGONAL
	eye.keep_aspect = Camera3D.KEEP_WIDTH
	eye.size = 10.0
	eye.near = 0.1
	eye.far = 12.0
	eye.cull_mask = 2
	# The picture is square and the plan isn't quite, so the camera is squashed to fit.
	eye.transform = Transform3D(Basis(Vector3(1, 0, 0), Vector3(0, 0, -0.96), Vector3(0, 1, 0)), Vector3(0, 9, 4.3))
	var world := Environment.new()
	world.background_mode = Environment.BG_COLOR
	world.background_color = Color.BLACK
	eye.environment = world
	above.add_child(eye)
	var soft := _picture(Vector2i(160, 160))
	soft.disable_3d = true
	var sheet := ColorRect.new()
	sheet.size = Vector2(160, 160)
	var soften := ShaderMaterial.new()
	soften.shader = preload("res://look/soften.gdshader")
	soften.set_shader_parameter("heights", above.get_texture())
	sheet.material = soften
	soft.add_child(sheet)
	for material in light:
		material.set_shader_parameter("heights", above.get_texture())
		material.set_shader_parameter("soft_heights", soft.get_texture())


func _picture(size: Vector2i) -> SubViewport:
	var picture := SubViewport.new()
	picture.size = size
	picture.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	picture.msaa_3d = Viewport.MSAA_DISABLED
	add_child(picture)
	return picture


func _process(_delta: float) -> void:
	var part := Engine.get_physics_interpolation_fraction()
	for s in _tops.size():
		var shelf := _machine.works.shelves[s]
		_tops[s].position = Vector3(shelf.x, Tuning.SHELF_TOP, Tuning.SHELF_DEPTH + lerpf(shelf.before, shelf.now, part) - 3.0)
	var i := 0
	var others_left := _others.duplicate()
	for coin in _machine.coins:
		var at := coin.now if coin.asleep else coin.before.interpolate_with(coin.now, part)
		if coin.kind >= Tuning.Kind.PRIZE:
			_place_other(coin, at)
			others_left.erase(coin.id)
			continue
		_place_coin(i, coin, at)
		i += 1
	for spare in range(i, _shown):
		_drawn[spare].visible = false
	_shown = i
	for id: int in others_left:
		_others[id].queue_free()
		_others.erase(id)


func _place_coin(i: int, coin: Coin, at: Transform3D) -> void:
	if i == _drawn.size():
		_drawn.append(_piece(_round, metal, 1))
		_seen_from_above.append(_piece(_round, _height, 2))
		_drawn[i].add_child(_seen_from_above[i])
		add_child(_drawn[i])
	_drawn[i].mesh = _plain if coin.kind == Tuning.Kind.TUPPENCE else _round
	var falling := coin.before.origin.y - coin.now.origin.y > FALLING
	var tell := coin.kind + 0.02 + coin.luck * 0.96 + (TELL_FALLING if falling else 0.0)
	var wide: float = Tuning.RADIUS[coin.kind] * 2.0
	_drawn[i].transform = Transform3D(at.basis.orthonormalized(), at.origin).scaled_local(Vector3(wide, 1.0 + tell * TELL, wide))
	_drawn[i].visible = true
	# A coin still falling casts no shade until it lands.
	_seen_from_above[i].visible = not falling


func _place_other(coin: Coin, at: Transform3D) -> void:
	if not _others.has(coin.id):
		_others[coin.id] = _make_other(coin)
		add_child(_others[coin.id])
	# A prize pops into being rather than just appearing. A cannonball isn't shy.
	var grown := 1.0 if coin.kind != Tuning.Kind.PRIZE else 1.0 - pow(1.0 - clampf(coin.age / 0.3, 0.0, 1.0), 3.0)
	_others[coin.id].transform = at.scaled_local(Vector3.ONE * maxf(grown, 0.05))


func _make_other(coin: Coin) -> MeshInstance3D:
	match coin.kind:
		Tuning.Kind.BALL:
			return _piece(_ball_shape, _ball_paint, 1)
		Tuning.Kind.LUCKY:
			var lucky := _piece(_round, _lucky_paint, 1)
			lucky.add_child(_piece(_round, _height, 2))
			return lucky
		Tuning.Kind.CHEST:
			return _piece(Shapes.mesh("chest"), _chest_paint, 1)
	if Prizes.machine_of(coin.prize) == _number:
		return _piece(_prize_shape, _prize_paint[coin.prize % Prizes.EACH], 1)
	# One from another machine. They only all turn up together once.
	var paint := prize_paint(Prizes.find(coin.prize).paints)
	for name_of: String in ["shine", "heights", "soft_heights"]:
		paint.set_shader_parameter(name_of, metal.get_shader_parameter(name_of))
	return _piece(Shapes.mesh(Prizes.kind_of(coin.prize)), paint, 1)
