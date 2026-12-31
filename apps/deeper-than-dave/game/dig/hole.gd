class_name Hole
extends Node3D
## Down the hole: him, the ground, what's in it, and everything that happens when a piece comes out.

signal found(it: Game.Found, spot: Vector3)
signal full
signal said(what: String)
signal deeper(metres: float)
signal at_top
signal at_bottom
## The tool's landed, on this kind of ground, and whether a piece came out.
signal bit(kind: int, spot: Vector3, gone: bool)
signal knocked(it: Garden.Buried)
signal stepped(kind: int)
signal landed(drop: float)

var game: Game
var ground := Ground.new()
var stuff := EarthStuff.new()
var walker := Walker.new()
var digging := Digging.new()
var things := BuriedThings.new()
var loose := Loose.new()
var clods := Clods.new()
var rope := Rope.new()
var pail := Pail.new()
var man := Body.make("man")
var stance := Stance.new()
var view := View.new()
var rooms := RoomShapes.new()
var ride := Ride.new()
var above := Above.new()
var walls := WallBits.new()
var worms := Worms.new()
var air := MeshInstance3D.new()
var sun := DirectionalLight3D.new()

var listening := false
var busy := false
## Pieces he's had out, ever since this hole was opened.
var pieces_out := 0

var _last_deep := 0.0
var _full_said := 0.0
var _held := 0.0
var _lead := Vector2.ZERO
var _lamp_way := Vector2(1, 0)
var _air := ShaderMaterial.new()


func _ready() -> void:
	ground.stuff = Lamplight.add(stuff)
	for each: Node in [ground, things, loose, clods, rope, pail, man, rooms, walls, worms, air, above, view, sun]:
		add_child(each)
	for each: Object in [things, loose, clods, walker, digging, rooms, above, walls, worms, digging.pieces]:
		each.set("ground", ground)
	digging.walker = walker
	digging.hit.connect(_on_hit)
	stance.hole = self
	ride.hole = self
	walls.clods = clods
	rooms.clods = clods
	rooms.stuff = stuff
	var sheet := QuadMesh.new()
	sheet.size = Vector2(6.4, 6.4)
	air.mesh = sheet
	air.material_override = _air
	air.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_air.shader = preload("res://look/air.gdshader")
	loose.landed.connect(func(_it: Game.Found) -> void:
		fill_pail()
		pail.knock(1.6))
	loose.picked.connect(func(it: Game.Found, spot: Vector3) -> void: found.emit(it, spot))
	sun.rotation_degrees = Vector3(-40, -24, 0)
	sun.light_energy = 0.5
	sun.shadow_enabled = true
	sun.shadow_opacity = 0.62
	sun.shadow_blur = 2.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 32.0
	walker.landed.connect(_on_landed)
	walker.stepped.connect(func() -> void: stepped.emit(Layers.kind_at(walker.at.x, -walker.at.y)))


func _exit_tree() -> void:
	Lamplight.forget(stuff)


## Put him in this garden, `game.deep` metres down.
func open(with: Game) -> void:
	game = with
	for each: Object in [things, rooms, walls, digging]:
		each.set("game", game)
	things.forget()
	digging.forget()
	loose.open(game)
	clods.clear()
	wear()
	fill_pail()
	var y := -maxf(game.deep, 0.0) + Feel.CHEST
	walker.place(Vector2(rope.x_at(y), y - Feel.CHEST))
	_last_deep = game.deepest
	rooms.watch(-walker.at.y)
	_start_hole()
	walker.at.y = walker.floor_under(walker.at.x, walker.at.y + 0.6, 6.0)
	ground.focus = -walker.at.y
	view.jump(_view_target())
	ground.show_now()


## Put on whatever he's bought.
func wear() -> void:
	man.set_tool("tool%d" % Tools.look(game.levels.tool))
	man.set_lamp(Config.look(game.levels.lamp))
	pail.set_level(Config.look(game.levels.bucket))


## The turf's off already and there's a dip, so there's somewhere to stand.
func _start_hole() -> void:
	if not ground.untouched():
		return
	for x in range(-4, 5):
		ground.bite(Vector2(x * 0.14, Ground.LAWN - 0.02), 0.34)


func _view_target() -> Vector2:
	# A bit ahead of him, and low enough that he's clear of the buttons.
	_lead = _lead.lerp(digging.aim * Vector2(0.35, 0.25), 0.03)
	return Vector2(clampf(walker.at.x + _lead.x, -5.0, 5.0), minf(walker.at.y + 0.15 + _lead.y, 2.6))


## Let go of everything.
func release() -> void:
	digging.stick = Vector2.ZERO
	digging.held = false


func update(delta: float) -> void:
	game.played += delta
	if ride.on:
		ride.move(delta)
	elif not busy:
		_full_said -= delta
		if listening:
			walker.go = Vector2.ZERO
		else:
			digging.update(delta)
			walker.go = digging.lead()
		walker.steady = digging.held and (digging.piece != null or digging.aim.y > -0.5)
		walker.move(delta)
		if digging.piece and absf(digging.aim.x) > 0.3:
			walker.side = signf(digging.aim.x)
	_settle_depth(delta)
	var chest := walker.chest()
	things.watch(chest, game.lamp_reach(), delta)
	rooms.watch(-walker.at.y)
	rooms.move(delta)
	walls.watch(-walker.at.y)
	above.watch(-view.position.y)
	loose.mouth = pail.mouth()
	loose.update(delta, walker.at + Vector2(0, 0.3))
	stance.update(delta)
	_hang_pail(delta, walker.side)
	view.follow(delta)
	_light(delta)


func _on_hit(piece: Pieces.Piece, gone: bool) -> void:
	var way := digging.aim
	var edge := piece.spot - way * piece.size * 0.4
	var kind := Layers.kind_at(piece.spot.x, -piece.spot.y)
	var colour := Layers.colour_at(piece.spot.x, -piece.spot.y)
	var at := Vector3(edge.x, edge.y, 0.08)
	var big := piece.size / 0.25
	if gone:
		pieces_out += 1
		clods.throw(Vector3(piece.spot.x, piece.spot.y, 0.05), Vector3(way.x, way.y, 0), colour, 4 + roundi(big * 5.0), 0.45 + big * 0.6, piece.size)
		clods.puff(at, colour, 0.35 + big * 0.5)
	else:
		clods.throw(at, Vector3(way.x, way.y, 0), colour, 1 + roundi(big * 1.5), 0.35 + big * 0.35, piece.size * 0.4)
	view.shake((0.010 if gone else 0.004) * (0.6 + big), way)
	bit.emit(kind, at, gone)
	for thing in things.knock(piece.spot, piece.size):
		_free(thing)
	if things.near(piece.spot, piece.size * 0.3):
		knocked.emit(things.near(piece.spot, piece.size * 0.3).it)
	walls.knock(piece.spot, piece.size if gone else 0.02)
	if gone:
		rooms.knock(piece.spot, piece.size)
		worms.maybe(walker.at, kind)


## It's come loose: into the bucket, or onto the floor if there's no room.
func _free(thing: BuriedThings.Thing) -> void:
	var shape := things.take(thing)
	shape.visible = true
	shape.reparent(loose)
	var spot := shape.position
	var colour := Layers.colour_at(spot.x, -spot.y)
	ground.bite(thing.it.spot, thing.size * 0.7)
	clods.throw(spot, Vector3.DOWN, colour, 7, 0.9, thing.size)
	clods.puff(spot, colour, 1.1)
	view.shake(0.02)
	if game.room_left() <= 0:
		game.taken[thing.it.slot] = 1
		loose.drop(shape, thing.it.id, thing.it.deep)
		if _full_said <= 0.0:
			_full_said = 3.0
			full.emit()
		return
	var it := game.take(thing.it.slot, thing.it.id, thing.it.deep)
	loose.fly(shape, it, thing.size)
	stance.cheer = 0.9
	found.emit(it, spot)


func fill_pail() -> void:
	var ids := []
	for it in game.bucket:
		if not loose.still_flying(it):
			ids.append(it.id)
	pail.fill(ids)


func _settle_depth(delta: float) -> void:
	if not ride.on:
		rope.came(walker.chest())
		game.went(-walker.at.y + Ground.LAWN)
		if floorf(game.deepest) > floorf(_last_deep):
			deeper.emit(floorf(game.deepest))
		_last_deep = game.deepest
	game.dave.dig(game.deepest, delta)
	view.target = _view_target()
	ground.focus = -view.position.y


func _on_landed(drop: float) -> void:
	if drop > 0.35:
		var colour := Layers.colour_at(walker.at.x, -walker.at.y + 0.2)
		clods.puff(Vector3(walker.at.x, walker.at.y, 0.1), colour, 0.6 + minf(drop * 0.15, 0.7))
		view.shake(minf(drop * 0.02, 0.08), Vector2.DOWN)
		landed.emit(drop)
	if drop > Feel.OOF:
		stance.pose.squash = 0.3
		man.pose.squash = 0.28
		said.emit("Oof.")


## It hangs in the shaft, just above him. For the ride he takes hold of the rope and it goes under his boots.
func _hang_pail(delta: float, side: float) -> void:
	var y := walker.at.y + 2.35
	var shaft := rope.smooth_x(y)
	var at := Vector2(shaft, y)
	if absf(shaft - walker.at.x) < 0.7:
		at.x = lerpf(shaft, walker.at.x - side * 0.40, 0.5)
	var over := Vector3(at.x, at.y, 0.02)
	_held = move_toward(_held, 1.0 if ride.on else 0.0, delta * 3.0)
	if _held > 0.0:
		var under := Vector3(walker.at.x + side * 0.10, walker.at.y - 0.02, 0.18)
		pail.position = over.lerp(under, smoothstep(0.0, 1.0, _held))
	else:
		pail.position = pail.position.lerp(over, 1.0 - exp(-delta * 5.0))
	rope.hang(minf(pail.position.y + 12.0, 2.42), pail.position, 0.0, 1.5 * _held)


func _light(delta: float) -> void:
	var deep := maxf(-walker.at.y, 0.0)
	var day := exp(-deep / 9.0)
	RenderingServer.set_default_clear_color(Color("#8cc6e0") if deep < 10.0 else Color("#1f1510"))
	Lamplight.tell("lamp", man.lamp_spot() + Vector3(0, 0, 0.35))
	Lamplight.tell("lamp_reach", game.lamp_reach() + 1.1)
	Lamplight.tell("daylight", snappedf(day, 0.01))
	stuff.look(-view.position.y, 0.0)
	_lamp_way = _lamp_way.slerp(digging.aim, 1.0 - exp(-delta * 7.0)).normalized() if _lamp_way.dot(digging.aim) > -0.99 else digging.aim
	stuff.set_shader_parameter("lamp_way", _lamp_way)
	var lamp := man.lamp_spot()
	air.position = Vector3(lamp.x, lamp.y, -0.22)
	air.visible = day < 0.9
	_air.set_shader_parameter("from", Vector2(lamp.x, lamp.y))
	_air.set_shader_parameter("way", _lamp_way)
	_air.set_shader_parameter("reach", game.lamp_reach() + 0.8)
	_air.set_shader_parameter("strong", 1.0 - day)
	stuff.set_shader_parameter("him_at", walker.at)
	stuff.set_shader_parameter("pail_at", Vector2(pail.position.x, pail.position.y - 0.35))
	var piece := digging.piece
	if piece and not ride.on and not busy and not listening:
		stuff.set_shader_parameter("piece", Vector4(piece.spot.x, piece.spot.y, piece.size, piece.cracked()))
	else:
		stuff.set_shader_parameter("piece", Vector4(0, 0, 0, -1))


func start_ride(up: bool) -> void:
	release()
	digging.piece = null
	listening = false
	ride.start(up)
