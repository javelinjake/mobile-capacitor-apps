class_name CoinMachine
extends Node3D
## Every coin in the machine, and what moves them. The shelf, bed, walls and pins are in works.gd.
## It knows nothing about money or upgrades. It says which coins went over the front or down the sides.

signal coin_won(coin: Coin)
signal coin_lost(coin: Coin)
signal coin_landed(coin: Coin, speed: float)

var stroke := Tuning.STROKE
var speed := 1.0
var tuppence_weight := 1.0
## These four are set before it goes in the scene: duck, rock, parrot, alien, dog or ghost; how many shelves
## side by side; whether there are pins; and how much of the usual gravity a coin feels on its way down.
var prize_kind := "duck"
var how_many_shelves := 1
var has_pins := true
var fall_pull := 1.0
## Pushes coins that are still coming down sideways, by this much speed a second.
var steer := 0.0
var coins: Array[Coin] = []
var works: Works
## Where in its journey the shelf is, as an angle.
var clock := 0.0

var _space: RID
var _next_id := 1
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
	works = Works.new(_space, how_many_shelves, has_pins)


func _exit_tree() -> void:
	clear()
	works.take_apart()
	for shape in _coin_shapes:
		PhysicsServer3D.free_rid(shape)


func _physics_process(delta: float) -> void:
	step(delta)


## How fast the shelf is going, in radians a second.
func rate() -> float:
	var awake := 1.0 - smoothstep(Tuning.RESTS_AFTER, Tuning.RESTS_AFTER + 2.0, _untouched)
	var fast := 0.0 if stopped else speed * (_ending.speed() if _ending else 1.0)
	return Tuning.SHELF_RATE * fast * lerpf(Tuning.RESTING, 1.0, awake)


func step(delta: float) -> void:
	_untouched += delta
	clock = fmod(clock + delta * rate(), TAU)
	works.move(clock, stroke, delta)
	if _ending:
		_ending.age += delta
		_untouched = 0.0
		PhysicsServer3D.area_set_param(_space, PhysicsServer3D.AREA_PARAM_GRAVITY, _ending.gravity())
	_read_coins(delta)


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
		stir()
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
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_FRICTION, Tuning.CHEST_FRICTION if kind == Tuning.Kind.CHEST else Tuning.COIN_FRICTION)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_BOUNCE, Tuning.COIN_BOUNCE)
	var drifts := fast and fall_pull < 1.0
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_GRAVITY_SCALE, fall_pull if drifts else 1.0)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_LINEAR_DAMP, Tuning.DRIFT_DAMP if drifts else 0.1)
	PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_ANGULAR_DAMP, Tuning.FALL_SPIN if fast else 0.6)
	PhysicsServer3D.body_set_enable_continuous_collision_detection(body, fast or kind == Tuning.Kind.BALL)
	if kind == Tuning.Kind.PRIZE or kind == Tuning.Kind.CHEST:
		PhysicsServer3D.body_set_param(body, PhysicsServer3D.BODY_PARAM_CENTER_OF_MASS, Vector3(0, -0.3, 0))
	PhysicsServer3D.body_set_state(body, PhysicsServer3D.BODY_STATE_TRANSFORM, at)
	PhysicsServer3D.body_set_state(body, PhysicsServer3D.BODY_STATE_CAN_SLEEP, false)
	PhysicsServer3D.body_set_space(body, _space)
	coins.append(coin)
	return coin


## Keeps a falling coin near where it was aimed, and says when it hits something.
func _guide(coin: Coin, delta: float) -> void:
	var going: Vector3 = PhysicsServer3D.body_get_state(coin.body, PhysicsServer3D.BODY_STATE_LINEAR_VELOCITY)
	var knock := (going - coin.going - Vector3.DOWN * Tuning.GRAVITY * fall_pull * delta).length()
	if knock > 1.6 and coin.age > delta * 1.5:
		coin_landed.emit(coin, knock)
	var high := coin.now.origin.y > Tuning.RAMP_FOOT
	# One that drifts takes as long as it takes, and gets its weight back at the bottom.
	if coin.age > Tuning.FALL_TIME if fall_pull == 1.0 else not high or coin.age > Tuning.DRIFTS_AT_MOST:
		_settle(coin)
	elif high:
		going.x = going.x * Tuning.FALL_DRIFT + steer * delta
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
	PhysicsServer3D.body_set_param(coin.body, PhysicsServer3D.BODY_PARAM_GRAVITY_SCALE, 1.0)
	PhysicsServer3D.body_set_param(coin.body, PhysicsServer3D.BODY_PARAM_LINEAR_DAMP, 0.1)
	PhysicsServer3D.body_set_param(coin.body, PhysicsServer3D.BODY_PARAM_ANGULAR_DAMP, 0.6)
	PhysicsServer3D.body_set_enable_continuous_collision_detection(coin.body, false)


func _mass(kind: Tuning.Kind) -> float:
	return Tuning.COIN_MASS * Tuning.WEIGHT[kind] * (tuppence_weight if kind == Tuning.Kind.TUPPENCE or kind == Tuning.Kind.LUCKY else 1.0)


func _remove(coin: Coin) -> void:
	coins.erase(coin)
	PhysicsServer3D.free_rid(coin.body)


## Somebody's playing, so it doesn't slow down.
func stir() -> void:
	_untouched = 0.0


## Takes something out without it counting as won or lost.
func take_out(coin: Coin) -> void:
	if coin in coins:
		_remove(coin)


func clear() -> void:
	for coin in coins:
		PhysicsServer3D.free_rid(coin.body)
	coins.clear()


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
	var lucky := PhysicsServer3D.cylinder_shape_create()
	PhysicsServer3D.shape_set_data(lucky, {"radius": Tuning.RADIUS[Tuning.Kind.LUCKY], "height": Tuning.COIN_HEIGHT})
	_coin_shapes.append(lucky)
	var chest := PhysicsServer3D.box_shape_create()
	PhysicsServer3D.shape_set_data(chest, Tuning.CHEST / 2.0)
	_coin_shapes.append(chest)


## Roughly the shape of this machine's prizes: three hoops, each a height, how wide, how deep and how far forward.
static func _outline(prize: String) -> PackedVector3Array:
	var hoops: Array = Tuning.PRIZE_HOOPS[prize]
	var points := PackedVector3Array()
	for hoop: Array in hoops:
		for i in 12:
			points.append(Vector3(cos(i * TAU / 12.0) * hoop[1], hoop[0], sin(i * TAU / 12.0) * hoop[2] + hoop[3]))
	return points
