class_name Hole
extends Node3D
## Down the hole: him, the ground, what's in it, and what happens when you put your thumb on it.

signal found(it: Game.Found, spot: Vector3)
signal full
signal said(what: String)
signal broke_in(place: Rooms.Place)
signal deeper(metres: float)
signal at_top
signal at_bottom
signal bit(kind: int, spot: Vector3)
signal stepped(kind: int)
signal landed(drop: float)

const DUG_SOFT := 0.012

var game: Game
var ground := Ground.new()
var stuff := EarthStuff.new()
var walker := Walker.new()
var work := Spadework.new()
var things := BuriedThings.new()
var clods := Clods.new()
var rope := Rope.new()
var pail := Pail.new()
var man := Body.make("man")
var view := View.new()
var hands := Hands.new()
var rooms := RoomShapes.new()
var ride := Ride.new()
var above := Above.new()
var walls := WallBits.new()
var sun := DirectionalLight3D.new()

## Where the thumb is, on the cut face.
var holding := false
var thumb := Vector2.ZERO
var listening := false
var busy := false
## How much of the ride to skip.
var turn := 0.0
var spadefuls := 0

var _round: BuriedThings.Thing
var _aim := {}
var _there := false
var _pose := Pose.new()
var _time := 0.0
var _yaw := 0.4
var _cheer := 0.0
var _resting := 0.0
var _last_deep := 0.0
var _flying: Array = []
var _full_said := 0.0
var _again := 0
var _held := 0.0


func _ready() -> void:
	ground.stuff = Lamplight.add(stuff)
	for each: Node in [ground, things, clods, rope, pail, man, rooms, walls, above, view, sun]:
		add_child(each)
	view.add_child(hands)
	things.ground = ground
	clods.ground = ground
	walker.ground = ground
	work.ground = ground
	work.walker = walker
	work.things = things
	ride.hole = self
	rooms.ground = ground
	above.ground = ground
	walls.ground = ground
	walls.clods = clods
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
	things.game = game
	rooms.game = game
	walls.game = game
	things.forget()
	man.set_spade(Config.look(game.levels.spade))
	man.set_lamp(Config.look(game.levels.lamp))
	hands.set_spade(Config.look(game.levels.spade))
	pail.set_level(Config.look(game.levels.bucket))
	fill_pail()
	var y := -maxf(game.deep, 0.0) + Feel.CHEST
	walker.place(Vector2(rope.x_at(y), y - Feel.CHEST))
	_last_deep = game.deepest
	ground.focus = -walker.at.y
	ground.shown = ground.focus
	rooms.watch(-walker.at.y)
	_start_hole()
	walker.at.y = walker.floor_under(walker.at.x, walker.at.y + 0.6, 6.0)
	view.jump(_view_target())
	ground.settle()


## The first few spadefuls are already out, so there's somewhere to stand.
func _start_hole() -> void:
	if not ground.blocks.is_empty():
		return
	for x in range(-3, 4):
		ground.bite(Vector3(x * 0.16, Ground.LAWN - 0.02, Feel.LINE), 0.42, PackedVector4Array(), Feel.BACK)
	# The rest of the lawn needs its edge drawing too.
	for x in range(-9, 10):
		ground.bite(Vector3(x * 0.6, 0.80, Feel.LINE), 0.42)


func _view_target() -> Vector2:
	var y := walker.at.y + 0.35
	return Vector2(clampf(walker.at.x * 0.72, -3.6, 3.6), minf(y, 3.4))


## A thumb on the glass.
func press(point: Vector2) -> void:
	holding = true
	thumb = _under(point)
	_round = null if view.eyes else things.near(thumb)
	turn = maxf(turn, 0.60)
	_resting = 0.0


func drag(point: Vector2) -> void:
	if holding:
		thumb = _under(point)


func release() -> void:
	holding = false
	_round = null
	walker.stop()


## In or out of his head.
func set_eyes(on: bool) -> void:
	release()
	view.eyes = on
	ground.eyes = on
	things.in_eyes = on
	stuff.set_shader_parameter("eyes", 1.0 if on else 0.0)
	hands.visible = on
	if on:
		view.look = Vector2(-walker.side * 1.15, -0.62)
	else:
		view.jump(_view_target())
	ground.settle()


func look_about(much: Vector2) -> void:
	view.look.x = wrapf(view.look.x - much.x * 0.0062, -PI, PI)
	view.look.y = clampf(view.look.y - much.y * 0.0052, -1.45, 1.3)


func _under(point: Vector2) -> Vector2:
	if view.eyes:
		var way := -view.global_basis.z
		return walker.chest() + Vector2(way.x, way.y).normalized() * 1.2
	return view.on_face(point)


func update(delta: float) -> void:
	_time += delta
	game.played += delta
	if ride.on:
		ride.move(delta)
	elif not busy:
		_work(delta)
		walker.move(delta)
	_settle_depth(delta)
	var chest := walker.chest()
	things.watch(chest, game.lamp_reach(), delta)
	rooms.watch(-walker.at.y)
	rooms.move(delta)
	walls.watch(-walker.at.y, chest, game.lamp_reach())
	above.watch(-view.position.y, view.eyes)
	_fly(delta)
	_stand(delta)
	_light()


func _work(delta: float) -> void:
	_full_said -= delta
	if not holding or listening:
		turn = maxf(turn - delta * 2.0, 0.0) if turn < 0.55 else minf(turn + delta * 2.0, 1.0)
		_aim = {}
		if turn >= 1.0:
			turn = 0.0
		return
	_resting = 0.0
	_aim = {}
	# If he's climbed up to get at something he stays up there to dig it.
	var after := _round.middle() if _round else thumb
	walker.grip = Feel.GRIP if after.y > walker.at.y + 0.2 else 0.0
	if _round:
		if not things.things.has(_round.it.slot):
			_round = null
			holding = false
			return
		if not _within(_round.middle(), Feel.REACH + _round.size):
			_go_or_dig(_round.middle(), delta)
		else:
			walker.stop()
			_aim = work.aim_round(_round.middle(), _round.size)
			if _aim.is_empty():
				_free(_round, false)
				return
	else:
		_go_or_dig(thumb, delta)
	if _aim.is_empty():
		turn = move_toward(turn, 0.6, delta * 2.0)
		return
	turn += delta / Feel.SPADEFUL
	if turn >= 1.0:
		turn -= 1.0
		_spadeful()


## Once he's got there he stays put, so he's not forever shuffling back and forth on the line.
func _within(spot: Vector2, reach: float) -> bool:
	var far := walker.chest().distance_to(spot)
	_there = far < reach + (0.35 if _there else 0.0)
	return _there


## Walk while there's a way, and dig when there isn't.
func _go_or_dig(to: Vector2, delta: float) -> void:
	if not _within(to, Feel.REACH * 0.85):
		if not walker.go(to, delta):
			return
		if not walker.tried.is_empty():
			_aim = work.squeeze(walker.tried)
	if _aim.is_empty():
		_aim = work.aim(to)
		# No use hacking at ground that's holding a find up. It's him that's stuck, so make some room round him.
		if not _there and (_aim.is_empty() or things.guards(_aim.spot)):
			_aim = work.squeeze(PackedVector2Array([to]))
	if _aim.is_empty():
		# The thumb's on a bit that's gone already. Get him to it, and if he can't fit, make room.
		if walker.go(to, delta):
			_aim = work.make_room(to)
	else:
		walker.way.clear()


func _spadeful() -> void:
	var spot: Vector2 = _aim.spot
	var way: Vector2 = _aim.way
	var deep := -spot.y
	var kind := Layers.kind_at(spot.x, deep)
	var goes := Config.bite(game.levels.spade, deep, kind, 0.0 if _round and _there else -way.y)
	var wide := minf(Feel.SPADE_WIDE + Feel.SPADE_WIDER * game.levels.spade, Feel.SPADE_WIDEST)
	if _round and _there:
		wide = 0.30
		goes = maxf(goes * 1.15, 0.07)
	# In a corner the edge can be further off than it looks. If the last few goes at this bit did nothing, lean on it.
	goes += _again * 0.05
	var before := walker.inside(spot.x, spot.y)
	var middle := spot - way * (wide - minf(goes, wide))
	var line := Feel.LINE
	if view.eyes:
		line = clampf(Feel.LINE - view.global_basis.z.z * 0.8, -Ground.DEEP, Ground.DEEP * 0.4)
	var kept := things.keep(spot)
	ground.bite(Vector3(middle.x, middle.y, line), wide, kept, Feel.BACK)
	_again = _again + 1 if before - walker.inside(spot.x, spot.y) < goes * 0.2 else 0
	work.count += 1
	spadefuls += 1
	var colour := Layers.colour_at(spot.x, deep)
	var at := Vector3(spot.x, spot.y, 0.0)
	clods.throw(at, Vector3(way.x, way.y, 0), colour, 5, clampf(0.8 + goes * 3.0, 0.8, 1.6))
	if spadefuls % 2 == 0:
		clods.puff(at, colour, 0.75)
	view.shake(0.018 + goes * 0.05, way)
	bit.emit(kind, at)
	_knock_things(spot, wide)
	rooms.knock(spot, wide)
	walls.knock(spot, wide)
	if _round and things.things.has(_round.it.slot) and work.clear_round(_round.middle(), _round.size) >= Feel.FREE:
		_free(_round, false)


## Finds he's hit, or happened to clear all the way round.
func _knock_things(spot: Vector2, wide: float) -> void:
	for slot: int in things.things.keys():
		var thing: BuriedThings.Thing = things.things[slot]
		var far := thing.middle().distance_to(spot)
		if far > thing.size + wide + 0.5:
			continue
		if thing.showing:
			thing.wobble = maxf(thing.wobble, 0.55)
		if thing != _round and far < thing.size * 0.75 + 0.10:
			thing.knocks += 1
			if thing.knocks >= 4:
				_free(thing, true)
				continue
		if work.clear_round(thing.middle(), thing.size) >= Feel.FREE:
			_free(thing, false)


func _free(thing: BuriedThings.Thing, spoilt: bool) -> void:
	if game.room_left() <= 0:
		if _full_said <= 0.0:
			_full_said = 3.0
			full.emit()
		thing.knocks = 0
		return
	var spot := thing.shape.position
	var it := game.take(thing.it.slot, thing.it.id, thing.it.deep, spoilt)
	var shape := things.take(thing)
	shape.visible = true
	ground.bite(Vector3(thing.it.spot.x, thing.it.spot.y, Feel.LINE), thing.size * 0.9, PackedVector4Array(), Feel.BACK)
	var colour := Layers.colour_at(spot.x, -spot.y)
	clods.throw(spot, Vector3.DOWN, colour, 8, 1.1)
	clods.puff(spot, colour, 1.2)
	view.shake(0.05)
	_flying.append([shape, spot, 0.0, thing.size, it])
	_cheer = 0.9
	if thing == _round:
		_round = null
		holding = false
	found.emit(it, spot)


## From the wall into the bucket.
func _fly(delta: float) -> void:
	for n in range(_flying.size() - 1, -1, -1):
		var each: Array = _flying[n]
		each[2] += delta / 0.85
		var t: float = each[2]
		var shape: MeshInstance3D = each[0]
		var from: Vector3 = each[1]
		if t >= 1.0:
			shape.queue_free()
			_flying.remove_at(n)
			fill_pail()
			pail.knock(1.6)
			continue
		var pop := smoothstep(0.0, 0.42, t)
		var go := smoothstep(0.42, 1.0, t)
		var held := from + Vector3(0, 0.35, 1.3) * pop
		var spot := held.lerp(pail.mouth(), go * go)
		spot.y += sin(go * PI) * 0.45
		shape.position = spot
		shape.scale = Vector3.ONE * lerpf(1.0 + 0.45 * sin(pop * PI * 0.5), 0.15 / float(each[3]), go * go)
		shape.rotation = Vector3(0.15, 0.3 + go * 7.0 + sin(pop * PI) * 0.5, 0)


func fill_pail() -> void:
	var ids := []
	for it in game.bucket:
		var flying := false
		for each: Array in _flying:
			flying = flying or each[4] == it
		if not flying:
			ids.append(it.id)
	pail.fill(ids)


func _settle_depth(delta: float) -> void:
	var chest := walker.chest()
	if not ride.on:
		rope.came(chest)
		game.went(-walker.at.y + Ground.LAWN)
		if floorf(game.deepest) > floorf(_last_deep):
			deeper.emit(floorf(game.deepest))
		_last_deep = game.deepest
	game.dave.dig(game.deepest, delta)
	if not ride.on:
		ground.focus = -walker.at.y
		ground.shown = ground.focus
	view.target = _view_target()


func _on_landed(drop: float) -> void:
	if drop > 0.35:
		var colour := Layers.colour_at(walker.at.x, -walker.at.y + 0.2)
		clods.puff(Vector3(walker.at.x, walker.at.y, 0.1), colour, 0.6 + minf(drop * 0.15, 0.7))
		view.shake(minf(drop * 0.03, 0.12), Vector2.DOWN)
		landed.emit(drop)
	if drop > Feel.OOF:
		_pose.squash = 0.3
		man.pose.squash = 0.28
		said.emit("Oof.")


## Work out how he's standing.
func _stand(delta: float) -> void:
	_resting += delta
	_cheer -= delta
	var side := walker.side
	var quick := 16.0
	var face := side * 0.5
	if ride.on:
		Moves.ride(_pose, _time, side)
		face = 0.35 * side
	elif listening:
		Moves.listen(_pose, _time, side)
		face = side * 0.95
	elif walker.how == Walker.How.FALL and walker.speed.y < -2.2:
		Moves.fall(_pose, _time, side)
		face = side * 0.3
	elif walker.how == Walker.How.CLIMB and _aim.is_empty():
		Moves.climb(_pose, walker.stride, side)
		face = side * 0.55
	elif walker.how == Walker.How.WALK and absf(walker.speed.x) > 0.25:
		Moves.walk(_pose, walker.stride, clampf(absf(walker.speed.x) / Feel.WALK, 0.0, 1.0), side)
		face = side * 1.12
	elif not _aim.is_empty() or (turn > 0.0 and turn < 0.55 and _resting < 0.5):
		var spot: Vector2 = _aim.get("spot", walker.at + Vector2(side * 0.5, 0))
		var off := spot - walker.chest()
		if absf(off.x) > 0.16:
			side = signf(off.x)
			walker.side = side
		face = side * lerpf(0.42, 1.12, clampf(absf(off.x) / maxf(off.length(), 0.1) * 1.3 - 0.2, 0.0, 1.0))
		var local := Basis(Vector3.UP, -_yaw) * Vector3(off.x, off.y + Feel.CHEST, 0.12)
		Moves.dig(_pose, turn, local, -side, spadefuls)
		if walker.how == Walker.How.CLIMB:
			Moves.brace(_pose, side)
		quick = 34.0
	elif _cheer > 0.0:
		Moves.cheer(_pose, 0.9 - _cheer, -side)
	else:
		Moves.stand(_pose, _time, -side)
	_yaw = lerp_angle(_yaw, face, 1.0 - exp(-delta * 11.0))
	man.pose.ease(_pose, 1.0 - exp(-delta * quick))
	man.position = Vector3(walker.at.x, walker.at.y, 0.02)
	man.turned.rotation.y = _yaw
	_feet_on_ground()
	man.set_pose(delta)
	man.visible = not view.eyes
	if view.eyes:
		hands.update(delta, turn, not _aim.is_empty())
	_hang_pail(delta, side)
	view.follow(delta, Vector3(walker.at.x, walker.at.y + 1.42, Feel.LINE + 0.1))


## It hangs over him while he digs. For the ride he takes hold of the rope and it goes under his boots.
func _hang_pail(delta: float, side: float) -> void:
	var at := walker.at + Vector2(-side * 0.52, 2.75)
	var over := Vector3(rope.smooth_x(at.y) * 0.6 + at.x * 0.4, at.y, 0.02)
	_held = move_toward(_held, 1.0 if ride.on else 0.0, delta * 3.0)
	if _held > 0.0:
		var under := Vector3(walker.at.x + side * 0.10, walker.at.y - 0.02, 0.18)
		pail.position = over.lerp(under, smoothstep(0.0, 1.0, _held))
	else:
		pail.position = pail.position.lerp(over, 1.0 - exp(-delta * 5.0))
	rope.hang(minf(pail.position.y + 12.0, 2.42), pail.position, 1.0 if ride.fast else 0.0, 1.5 * _held)


## Each boot finds its own bit of floor.
func _feet_on_ground() -> void:
	if walker.how == Walker.How.CLIMB or walker.how == Walker.How.FALL or ride.on:
		return
	for n in 2:
		var foot := man.pose.feet[n]
		var out := man.turned.basis * foot
		var floor_ := walker.floor_under(walker.at.x + out.x, walker.at.y + 0.3, 0.7) - walker.at.y
		man.pose.feet[n].y = maxf(foot.y, 0.0) + clampf(floor_, -0.22, 0.24)


func _light() -> void:
	var deep := maxf(-walker.at.y, 0.0)
	var day := exp(-deep / 9.0)
	RenderingServer.set_default_clear_color(Color("#8cc6e0") if deep < 10.0 else Color("#1f1510"))
	Lamplight.tell("lamp", man.lamp_spot() + Vector3(0, 0, 0.35))
	Lamplight.tell("lamp_reach", game.lamp_reach() + 1.1)
	Lamplight.tell("daylight", snappedf(day, 0.01))
	stuff.look(-view.position.y, 0.0)
	if view.eyes:
		Lamplight.tell("lamp", view.position + view.global_basis * Vector3(-0.30, 0.34, 0.05))


func start_ride(up: bool) -> void:
	release()
	listening = false
	ride.start(up)
