class_name CoinMachine
extends Node3D
## The physical machine: a sliding shelf, a bed, walls, pins, and every coin in it.
## It knows nothing about money or upgrades. It says which coins went over the front or down the sides.

signal coin_won(coin: Coin)
signal coin_lost(coin: Coin)
signal coin_landed(coin: Coin, speed: float)

var stroke := Tuning.STROKE
var speed := 1.0
var tuppence_weight := 1.0
## duck, rock, parrot, alien or dog. Set before it goes in the scene.
var prize_kind := "duck"
var coins: Array[Coin] = []
## The shelf's position now and one step ago, for drawing between steps.
var shelf_now := 0.0
var shelf_before := 0.0

var _space: RID
var _clock := 0.0
var _next_id := 1
var _shelf_body: RID
var _bed: RID
## The polished strip along the front of the bed.
var _lip: RID
var _guards: Array[RID] = []
var _fixed: Array[RID] = []
var _shapes: Array[RID] = []
var _coin_shapes: Array[RID] = []
## Seconds since a coin was last dropped in.
var _untouched := 0.0
## Seconds left of the magnet's pull.
var _pulling := 0.0
## The end of the machine, while it's happening.
var _ending: Ending
## The shelf has stopped, because somebody banged the glass once too often.
var stopped := false


func _ready() -> void:
	_space = get_world_3d().space
	stop_spilling()
	_make_coin_shapes()
	_build()


func _exit_tree() -> void:
	clear()
	for body: RID in _fixed + _guards + [_shelf_body]:
		PhysicsServer3D.free_rid(body)
	for shape: RID in _shapes + _coin_shapes:
		PhysicsServer3D.free_rid(shape)


func _physics_process(delta: float) -> void:
	step(delta)


## How far forward the shelf is, for a given moment.
func shelf_at(clock: float) -> float:
	return stroke * (1.0 - cos(clock)) / 2.0


func step(delta: float) -> void:
	_untouched += delta
	var awake := 1.0 - smoothstep(Tuning.RESTS_AFTER, Tuning.RESTS_AFTER + 2.0, _untouched)
	var rate := 0.0 if stopped else speed * (_ending.speed() if _ending else 1.0)
	_clock = fmod(_clock + delta * Tuning.SHELF_RATE * rate * lerpf(Tuning.RESTING, 1.0, awake), TAU)
	shelf_before = shelf_now
	shelf_now = shelf_at(_clock)
	PhysicsServer3D.body_set_state(_shelf_body, PhysicsServer3D.BODY_STATE_TRANSFORM, _shelf_transform(shelf_now))
	_shuffle((shelf_now - shelf_before) / delta)
	if _ending:
		_ending.age += delta
		_untouched = 0.0
		PhysicsServer3D.area_set_param(_space, PhysicsServer3D.AREA_PARAM_GRAVITY, _ending.gravity())
	_read_coins(delta)


## The pile on the bed shuffles with the shelf, so there's always something moving. Without this it
## only moves when a coin lands behind it.
func _shuffle(going: float) -> void:
	var along := going * (Tuning.SHUFFLE_ON if going > 0.0 else Tuning.SHUFFLE_BACK)
	for part: RID in [_bed, _lip]:
		PhysicsServer3D.body_set_state(part, PhysicsServer3D.BODY_STATE_LINEAR_VELOCITY, Vector3(0, 0, along))


func _shelf_transform(forward: float) -> Transform3D:
	return Transform3D(Basis.IDENTITY, Vector3(0, Tuning.SHELF_TOP / 2.0 + 0.01, Tuning.SHELF_DEPTH + forward - 5.0))


func _read_coins(delta: float) -> void:
	_pulling = maxf(_pulling - delta, 0.0)
	var gone: Array[Coin] = []
	for coin in coins:
		coin.before = coin.now
		coin.asleep = PhysicsServer3D.body_get_state(coin.body, PhysicsServer3D.BODY_STATE_SLEEPING)
		if coin.asleep:
			continue
		coin.now = PhysicsServer3D.body_get_state(coin.body, PhysicsServer3D.BODY_STATE_TRANSFORM)
		coin.age += delta
		if not coin.landed:
			_guide(coin, delta)
		if _pulling > 0.0:
			_pull(coin, delta)
		if _ending:
			push(coin, _ending.push(coin) * delta)
		var at := coin.now.origin
		if not coin.won and at.y < Tuning.WON_BELOW and at.z > Tuning.BED_END - 0.2:
			coin.won = true
			coin_won.emit(coin)
		if at.y < Tuning.GONE_BELOW:
			gone.append(coin)
	for coin in gone:
		_remove(coin)
		if not coin.won:
			coin_lost.emit(coin)


func add_coin(kind: Tuning.Kind, at: Transform3D, worth: float, fast := true) -> Coin:
	var coin := Coin.new()
	coin.id = _next_id
	coin.luck = fmod(_next_id * 0.61803398875, 1.0)
	if fast:
		_untouched = 0.0
		# One you've just dropped is always a shiny one, so you can follow it down. See metal.gdshader.
		coin.luck = (_next_id % 3 + coin.luck * 0.15) / 3.7
	_next_id += 1
	coin.kind = kind
	coin.landed = not fast
	coin.worth = worth
	coin.now = at
	coin.before = at
	coin.body = PhysicsServer3D.body_create()
	var body := coin.body
	PhysicsServer3D.body_set_mode(body, PhysicsServer3D.BODY_MODE_RIGID)
	PhysicsServer3D.body_add_shape(body, _coin_shapes[kind])
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_MASS, _mass(kind))
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_FRICTION, Tuning.COIN_FRICTION)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_BOUNCE, Tuning.COIN_BOUNCE)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_LINEAR_DAMP, 0.1)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_ANGULAR_DAMP, Tuning.FALL_SPIN if fast else 0.6)
	PhysicsServer3D.body_set_enable_continuous_collision_detection(body, fast or kind == Tuning.Kind.BALL)
	if kind == Tuning.Kind.PRIZE:
		PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_CENTER_OF_MASS, Vector3(0, -0.3, 0))
	PhysicsServer3D.body_set_state(body, PhysicsServer3D.BODY_STATE_TRANSFORM, at)
	PhysicsServer3D.body_set_state(body, PhysicsServer3D.BODY_STATE_CAN_SLEEP, false)
	PhysicsServer3D.body_set_space(body, _space)
	coins.append(coin)
	return coin


## Keeps a falling coin near where it was aimed, and says when it hits something.
func _guide(coin: Coin, delta: float) -> void:
	var going: Vector3 = PhysicsServer3D.body_get_state(coin.body, PhysicsServer3D.BODY_STATE_LINEAR_VELOCITY)
	var knock := (going - coin.going - Vector3.DOWN * Tuning.GRAVITY * delta).length()
	if knock > 1.6 and coin.age > delta * 1.5:
		coin_landed.emit(coin, knock)
	if coin.age > Tuning.FALL_TIME:
		_settle(coin)
	elif coin.now.origin.y > Tuning.RAMP_FOOT:
		going.x *= Tuning.FALL_DRIFT
		PhysicsServer3D.body_set_state(coin.body, PhysicsServer3D.BODY_STATE_LINEAR_VELOCITY, going)
	coin.going = going


## The magnet draws coins on the bed towards the lip, the near ones most.
func _pull(coin: Coin, delta: float) -> void:
	var at := coin.now.origin
	if at.y < Tuning.SHELF_TOP and at.y > 0.0:
		var near := clampf(1.0 - (Tuning.BED_END - at.z) / Tuning.PULL_REACH, 0.0, 1.0)
		push(coin, Vector3(0, 0, Tuning.PULL * near * delta))


## Knocks a coin by this much speed, however heavy it is.
func push(coin: Coin, by: Vector3) -> void:
	PhysicsServer3D.body_apply_central_impulse(coin.body, by * _mass(coin.kind))


## A bump that starts at `middle` and dies away over `reach`: away from it, up a bit, and on towards the front.
func knock(middle: Vector3, reach: float, hard: float, lift: float, onward: float) -> void:
	for coin in coins:
		var from := coin.now.origin - middle
		var near := 1.0 - from.length() / reach
		if near <= 0.0 or not coin.landed or coin.won:
			continue
		var way := Vector3(from.x, 0, from.z).normalized() * hard + Vector3(0, lift, onward)
		push(coin, way * near)


func throw(coin: Coin, going: Vector3) -> void:
	PhysicsServer3D.body_set_state(coin.body, PhysicsServer3D.BODY_STATE_LINEAR_VELOCITY, going)


func pull() -> void:
	_pulling = Tuning.PULL_TIME
	for coin in coins:
		if coin.now.origin.z > Tuning.BED_END - Tuning.PULL_REACH:
			PhysicsServer3D.body_set_state(coin.body, PhysicsServer3D.BODY_STATE_SLEEPING, false)


## The last upgrade goes in, and nothing holds the coins back any more.
func spill(ending: Ending) -> void:
	_ending = ending


func stop_spilling() -> void:
	_ending = null
	PhysicsServer3D.area_set_param(_space, PhysicsServer3D.AREA_PARAM_GRAVITY, Tuning.GRAVITY)


func has_prize_on_shelf() -> bool:
	return coins.any(func(coin: Coin) -> bool: return coin.kind == Tuning.Kind.PRIZE and coin.now.origin.y > Tuning.SHELF_TOP)


## A falling coin is damped so it can't roll off along the ramp like a wheel, and is watched closely
## so it can't pass through a pin. Once it's on the pile it needs neither.
func _settle(coin: Coin) -> void:
	coin.landed = true
	PhysicsServer3D.body_set_param(coin.body, PhysicsServer3D.BODY_PARAM_ANGULAR_DAMP, 0.6)
	PhysicsServer3D.body_set_enable_continuous_collision_detection(coin.body, false)


func _mass(kind: Tuning.Kind) -> float:
	return Tuning.COIN_MASS * Tuning.WEIGHT[kind] * (tuppence_weight if kind == Tuning.Kind.TUPPENCE else 1.0)


func _remove(coin: Coin) -> void:
	coins.erase(coin)
	PhysicsServer3D.free_rid(coin.body)


## Takes something out without it counting as won or lost.
func take_out(coin: Coin) -> void:
	if coin in coins:
		_remove(coin)


func clear() -> void:
	for coin in coins:
		PhysicsServer3D.free_rid(coin.body)
	coins.clear()


func set_guards(shut: bool) -> void:
	for body in _guards:
		PhysicsServer3D.body_set_collision_layer(body, 1 if shut else 0)
		PhysicsServer3D.body_set_collision_mask(body, 1 if shut else 0)


func set_tuppence_weight(weight: float) -> void:
	tuppence_weight = weight
	for coin in coins:
		PhysicsServer3D.body_set_param(coin.body, PhysicsServer3D.BODY_PARAM_MASS, _mass(coin.kind))


func _make_coin_shapes() -> void:
	for kind in 3:
		var shape := PhysicsServer3D.cylinder_shape_create()
		PhysicsServer3D.shape_set_data(shape, {"radius": Tuning.RADIUS[kind], "height": Tuning.COIN_HEIGHT})
		_coin_shapes.append(shape)
	var prize := PhysicsServer3D.convex_polygon_shape_create()
	PhysicsServer3D.shape_set_data(prize, _outline(prize_kind))
	_coin_shapes.append(prize)
	var ball := PhysicsServer3D.sphere_shape_create()
	PhysicsServer3D.shape_set_data(ball, Tuning.RADIUS[Tuning.Kind.BALL])
	_coin_shapes.append(ball)


## Roughly the shape of this machine's prizes: three hoops, each a height, how wide, how deep and how far forward.
static func _outline(prize: String) -> PackedVector3Array:
	var hoops: Array = Tuning.PRIZE_HOOPS[prize]
	var points := PackedVector3Array()
	for hoop: Array in hoops:
		for i in 12:
			points.append(Vector3(cos(i * TAU / 12.0) * hoop[1], hoop[0], sin(i * TAU / 12.0) * hoop[2] + hoop[3]))
	return points


func _build() -> void:
	var half := Tuning.WIDTH / 2.0
	var end := Tuning.BED_END
	# It has to start where it belongs. Moved there afterwards, it would hit the coins on the way.
	_shelf_body = _box(Vector3(Tuning.WIDTH, Tuning.SHELF_TOP - 0.02, 10.0), _shelf_transform(0.0).origin, 0.3, PhysicsServer3D.BODY_MODE_KINEMATIC)
	# The bed, the wall behind the top shelf, and the two sides.
	var lip := end - Tuning.LIP
	_bed = _box(Vector3(Tuning.WIDTH, 1.0, lip + 4.0), Vector3(0, -0.5, lip / 2.0 - 2.0), 0.28)
	_lip = _box(Vector3(Tuning.WIDTH, 1.0, Tuning.LIP), Vector3(0, -0.5, end - Tuning.LIP / 2.0), Tuning.LIP_FRICTION)
	_fixed.append_array([_bed, _lip])
	# The wiper wall holds the coins still while the shelf goes back.
	var wiper := Tuning.RAMP_FOOT - Tuning.SHELF_TOP
	_fixed.append(_box(Vector3(Tuning.WIDTH, wiper, 1.0), Vector3(0, Tuning.SHELF_TOP + wiper / 2.0 + 0.02, -0.5), 0.05))
	_build_pin_board()
	for side: float in [-1.0, 1.0]:
		var x := side * (half + 0.5)
		var solid := end - Tuning.SLOT
		_fixed.append(_box(Vector3(1.0, 14.0, solid + 4.0), Vector3(x, 5.0, solid / 2.0 - 2.0), 0.05))
		# Above the slot there is glass, so a coin can only leave by sliding out along the bed.
		_fixed.append(_box(Vector3(1.0, 11.0, Tuning.SLOT), Vector3(x, 6.4, end - Tuning.SLOT / 2.0), 0.05))
		_guards.append(_box(Vector3(1.0, 1.0, Tuning.SLOT), Vector3(x, 0.4, end - Tuning.SLOT / 2.0), 0.05))
	set_guards(false)


func _build_pin_board() -> void:
	var tall := 6.0
	_fixed.append(_box(Vector3(Tuning.WIDTH, tall, 1.0), Vector3(0, Tuning.RAMP_FOOT + tall / 2.0, Tuning.BOARD_Z - 0.5), 0.05))
	_fixed.append(_box(Vector3(Tuning.WIDTH, tall, 0.4), Vector3(0, Tuning.GLASS_FOOT + tall / 2.0, Tuning.GLASS_Z + 0.2), 0.05))
	var slope := Vector2(-Tuning.BOARD_Z, Tuning.RAMP_FOOT - Tuning.RAMP_TOP)
	var tilt := Basis(Vector3.RIGHT, -slope.angle())
	var middle := Vector3(0, (Tuning.RAMP_TOP + Tuning.RAMP_FOOT) / 2.0, Tuning.BOARD_Z / 2.0)
	_fixed.append(_box(Vector3(Tuning.WIDTH, 0.4, slope.length()), middle - tilt.y * 0.2, 0.05, PhysicsServer3D.BODY_MODE_STATIC, tilt))
	var pin := PhysicsServer3D.cylinder_shape_create()
	PhysicsServer3D.shape_set_data(pin, {"radius": Tuning.PIN_RADIUS, "height": 0.7})
	_shapes.append(pin)
	for at in Tuning.pins():
		var body := PhysicsServer3D.body_create()
		PhysicsServer3D.body_set_mode(body, PhysicsServer3D.BODY_MODE_STATIC)
		PhysicsServer3D.body_add_shape(body, pin)
		PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_BOUNCE, Tuning.PIN_BOUNCE)
		PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_FRICTION, 0.1)
		var turned := Basis(Vector3.RIGHT, PI / 2.0)
		PhysicsServer3D.body_set_state(body, PhysicsServer3D.BODY_STATE_TRANSFORM, Transform3D(turned, Vector3(at.x, at.y, Tuning.BOARD_Z + 0.25)))
		PhysicsServer3D.body_set_space(body, _space)
		_fixed.append(body)


func _box(size: Vector3, at: Vector3, friction: float, mode := PhysicsServer3D.BODY_MODE_STATIC, turned := Basis.IDENTITY) -> RID:
	var shape := PhysicsServer3D.box_shape_create()
	PhysicsServer3D.shape_set_data(shape, size / 2.0)
	_shapes.append(shape)
	var body := PhysicsServer3D.body_create()
	PhysicsServer3D.body_set_mode(body, mode)
	PhysicsServer3D.body_add_shape(body, shape)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_FRICTION, friction)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_BOUNCE, 0.1)
	PhysicsServer3D.body_set_state(body, PhysicsServer3D.BODY_STATE_TRANSFORM, Transform3D(turned, at))
	PhysicsServer3D.body_set_space(body, _space)
	return body
