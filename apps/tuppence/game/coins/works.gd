class_name Works
extends RefCounted
## The machine without its coins: the shelf or shelves, the bed, the walls, the pins and the guards.

## One shelf and the bed in front of it. Most machines have one, right across. The Big Tuppence has two,
## side by side, and one goes out as the other comes back.
class Shelf:
	## Where its middle is and how wide it is.
	var x := 0.0
	var wide := Tuning.WIDTH
	## How far round it is ahead of the machine's clock.
	var ahead := 0.0
	## How far forward it is now and was one step ago, for drawing between steps.
	var now := 0.0
	var before := 0.0
	var body: RID
	## The bed in front of it, and the polished strip along the front of that.
	var bed: RID
	var lip: RID

	func place(forward: float) -> Transform3D:
		return Transform3D(Basis.IDENTITY, Vector3(x, Tuning.SHELF_TOP / 2.0 + 0.01, Tuning.SHELF_DEPTH + forward - 5.0))

var shelves: Array[Shelf] = []

var _space: RID
var _guards: Array[RID] = []
var _bodies: Array[RID] = []
var _shapes: Array[RID] = []


func _init(space: RID, how_many_shelves: int, has_pins: bool) -> void:
	_space = space
	_build_shelves(how_many_shelves)
	_build_walls()
	_build_board()
	if has_pins:
		_build_pins()
	shut_guards(false)


func take_apart() -> void:
	for part: RID in _bodies + _shapes:
		PhysicsServer3D.free_rid(part)


func shut_guards(shut: bool) -> void:
	for body in _guards:
		PhysicsServer3D.body_set_collision_layer(body, 1 if shut else 0)
		PhysicsServer3D.body_set_collision_mask(body, 1 if shut else 0)


## Moves every shelf to where it is at this moment on the machine's clock. `stroke` is how far they go.
func move(clock: float, stroke: float, delta: float) -> void:
	for shelf in shelves:
		shelf.before = shelf.now
		shelf.now = reach(clock + shelf.ahead, stroke)
		PhysicsServer3D.body_set_state(shelf.body, PhysicsServer3D.BODY_STATE_TRANSFORM, shelf.place(shelf.now))
		# The pile on the bed shuffles with the shelf, so there's always something moving. Without this it
		# only moves when a coin lands behind it.
		var going := (shelf.now - shelf.before) / delta
		var along := going * (Tuning.SHUFFLE_ON if going > 0.0 else Tuning.SHUFFLE_BACK)
		for part: RID in [shelf.bed, shelf.lip]:
			PhysicsServer3D.body_set_state(part, PhysicsServer3D.BODY_STATE_LINEAR_VELOCITY, Vector3(0, 0, along))


## How far forward a shelf is, for a given moment.
static func reach(clock: float, stroke: float) -> float:
	return stroke * (1.0 - cos(clock)) / 2.0


## How fast the quickest shelf is going, for the motor.
func how_fast() -> float:
	var most := 0.0
	for shelf in shelves:
		most = maxf(most, absf(shelf.now - shelf.before) * Engine.physics_ticks_per_second)
	return most


## The shelf over this spot.
func shelf_at(x: float) -> Shelf:
	return shelves[0] if x < 0.0 else shelves[-1]


func _build_shelves(many: int) -> void:
	var lip := Tuning.BED_END - Tuning.LIP
	for i in many:
		var shelf := Shelf.new()
		shelf.wide = Tuning.WIDTH / many
		shelf.x = (i + 0.5) * shelf.wide - Tuning.WIDTH / 2.0
		shelf.ahead = PI * i
		shelves.append(shelf)
		# It has to start where it belongs. Moved there afterwards, it would hit the coins on the way.
		shelf.body = _box(Vector3(shelf.wide - 0.02 * (many - 1), Tuning.SHELF_TOP - 0.02, 10.0), shelf.place(0.0).origin, 0.3, PhysicsServer3D.BODY_MODE_KINEMATIC)
		shelf.bed = _box(Vector3(shelf.wide, 1.0, lip + 4.0), Vector3(shelf.x, -0.5, lip / 2.0 - 2.0), 0.28)
		shelf.lip = _box(Vector3(shelf.wide, 1.0, Tuning.LIP), Vector3(shelf.x, -0.5, Tuning.BED_END - Tuning.LIP / 2.0), Tuning.LIP_FRICTION)


func _build_walls() -> void:
	var half := Tuning.WIDTH / 2.0
	var end := Tuning.BED_END
	# The wiper wall holds the coins still while the shelf goes back.
	var wiper := Tuning.RAMP_FOOT - Tuning.SHELF_TOP
	_box(Vector3(Tuning.WIDTH, wiper, 1.0), Vector3(0, Tuning.SHELF_TOP + wiper / 2.0 + 0.02, -0.5), 0.05)
	for side: float in [-1.0, 1.0]:
		var x := side * (half + 0.5)
		var solid := end - Tuning.SLOT
		_box(Vector3(1.0, 14.0, solid + 4.0), Vector3(x, 5.0, solid / 2.0 - 2.0), 0.05)
		# Above the slot there is glass, so a coin can only leave by sliding out along the bed.
		_box(Vector3(1.0, 11.0, Tuning.SLOT), Vector3(x, 6.4, end - Tuning.SLOT / 2.0), 0.05)
		_guards.append(_box(Vector3(1.0, 1.0, Tuning.SLOT), Vector3(x, 0.4, end - Tuning.SLOT / 2.0), 0.05))


## The board behind the falling coins, the glass in front of them, and the ramp at the bottom.
func _build_board() -> void:
	var tall := 6.0
	_box(Vector3(Tuning.WIDTH, tall, 1.0), Vector3(0, Tuning.RAMP_FOOT + tall / 2.0, Tuning.BOARD_Z - 0.5), 0.05)
	_box(Vector3(Tuning.WIDTH, tall, 0.4), Vector3(0, Tuning.GLASS_FOOT + tall / 2.0, Tuning.GLASS_Z + 0.2), 0.05)
	var slope := Vector2(-Tuning.BOARD_Z, Tuning.RAMP_FOOT - Tuning.RAMP_TOP)
	var tilt := Basis(Vector3.RIGHT, -slope.angle())
	var middle := Vector3(0, (Tuning.RAMP_TOP + Tuning.RAMP_FOOT) / 2.0, Tuning.BOARD_Z / 2.0)
	_box(Vector3(Tuning.WIDTH, 0.4, slope.length()), middle - tilt.y * 0.2, 0.05, PhysicsServer3D.BODY_MODE_STATIC, tilt)


func _build_pins() -> void:
	var pin := PhysicsServer3D.cylinder_shape_create()
	PhysicsServer3D.shape_set_data(pin, {"radius": Tuning.PIN_RADIUS, "height": 0.7})
	_shapes.append(pin)
	var turned := Basis(Vector3.RIGHT, PI / 2.0)
	for at in Tuning.pins():
		var body := _body(pin, Transform3D(turned, Vector3(at.x, at.y, Tuning.BOARD_Z + 0.25)), 0.1, PhysicsServer3D.BODY_MODE_STATIC)
		PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_BOUNCE, Tuning.PIN_BOUNCE)


func _box(size: Vector3, at: Vector3, friction: float, mode := PhysicsServer3D.BODY_MODE_STATIC, turned := Basis.IDENTITY) -> RID:
	var shape := PhysicsServer3D.box_shape_create()
	PhysicsServer3D.shape_set_data(shape, size / 2.0)
	_shapes.append(shape)
	return _body(shape, Transform3D(turned, at), friction, mode)


func _body(shape: RID, at: Transform3D, friction: float, mode: PhysicsServer3D.BodyMode) -> RID:
	var body := PhysicsServer3D.body_create()
	PhysicsServer3D.body_set_mode(body, mode)
	PhysicsServer3D.body_add_shape(body, shape)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_FRICTION, friction)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_BOUNCE, 0.1)
	PhysicsServer3D.body_set_state(body, PhysicsServer3D.BODY_STATE_TRANSFORM, at)
	PhysicsServer3D.body_set_space(body, _space)
	_bodies.append(body)
	return body
