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
var _shape := Shapes.mesh("coin")
var _height := ShaderMaterial.new()
## The coins as drawn, and each one again for the picture of heights. Spare ones are hidden, not thrown away.
var _drawn: Array[MeshInstance3D] = []
var _seen_from_above: Array[MeshInstance3D] = []
var _shown := 0
var _ducks: Dictionary[int, MeshInstance3D] = {}
var _duck_paint: Array[ShaderMaterial] = []
var _shelf: MeshInstance3D


func _init(machine: CoinMachine, light: Array[ShaderMaterial]) -> void:
	_machine = machine
	metal.shader = preload("res://look/metal.gdshader")
	metal.set_shader_parameter("faces", preload("res://art/coin_faces.png"))
	light.append(metal)
	for prize in Prizes.ALL:
		_duck_paint.append(duck_paint(prize))
		light.append(_duck_paint[-1])
	_add_height_picture(light)


static func duck_paint(prize: Dictionary) -> ShaderMaterial:
	var paint := ShaderMaterial.new()
	paint.shader = preload("res://look/duck.gdshader")
	paint.set_shader_parameter("body", prize.colour)
	paint.set_shader_parameter("beak", prize.beak)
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
	var top := PlaneMesh.new()
	top.size = Vector2(10, 6)
	_shelf = _piece(top, _height, 2)
	add_child(_shelf)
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
	var shelf := lerpf(_machine.shelf_before, _machine.shelf_now, part)
	_shelf.position = Vector3(0, Tuning.SHELF_TOP, Tuning.SHELF_DEPTH + shelf - 3.0)
	var i := 0
	var ducks_left := _ducks.duplicate()
	for coin in _machine.coins:
		var at := coin.now if coin.asleep else coin.before.interpolate_with(coin.now, part)
		if coin.kind == Tuning.Kind.PRIZE:
			_place_duck(coin, at)
			ducks_left.erase(coin.id)
			continue
		_place_coin(i, coin, at)
		i += 1
	for spare in range(i, _shown):
		_drawn[spare].visible = false
	_shown = i
	for id: int in ducks_left:
		_ducks[id].queue_free()
		_ducks.erase(id)


func _place_coin(i: int, coin: Coin, at: Transform3D) -> void:
	if i == _drawn.size():
		_drawn.append(_piece(_shape, metal, 1))
		_seen_from_above.append(_piece(_shape, _height, 2))
		_drawn[i].add_child(_seen_from_above[i])
		add_child(_drawn[i])
	var falling := coin.before.origin.y - coin.now.origin.y > FALLING
	var tell := coin.kind + 0.02 + coin.luck * 0.96 + (TELL_FALLING if falling else 0.0)
	var wide: float = Tuning.RADIUS[coin.kind] * 2.0
	_drawn[i].transform = Transform3D(at.basis.orthonormalized(), at.origin).scaled_local(Vector3(wide, 1.0 + tell * TELL, wide))
	_drawn[i].visible = true
	# A coin still falling casts no shade until it lands.
	_seen_from_above[i].visible = not falling


func _place_duck(coin: Coin, at: Transform3D) -> void:
	if not _ducks.has(coin.id):
		var duck := MeshInstance3D.new()
		duck.mesh = Shapes.mesh("duck")
		duck.material_override = _duck_paint[coin.prize]
		add_child(duck)
		_ducks[coin.id] = duck
	# It pops into being rather than just appearing.
	var grown := 1.0 - pow(1.0 - clampf(coin.age / 0.3, 0.0, 1.0), 3.0)
	_ducks[coin.id].transform = at.scaled_local(Vector3.ONE * maxf(grown, 0.05))
