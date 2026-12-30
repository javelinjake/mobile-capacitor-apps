class_name TinStall
extends Stall
## Tin can alley. Tap where you want the bag to go. Three goes, four bags each: the first stack stands still,
## the second goes along on its shelf, and the third is bigger and quicker about it.

const BAGS := 4
const GOES := 3
const FLIES_FOR := 0.40
const PULL := 24.0
const TIN_WIDE := 0.54
const TIN_HIGH := 1.34
const SIZE := 1.12
## How far down the picture the counter starts.
const COUNTER := 0.803
const SHELF_AT := Vector3(0, 1.1, 0.0)
const FROM := Vector3(0, -2.9, 12.0)
## For each go: how many tins along the bottom, how far the shelf goes and how fast.
const STACKS: Array[Dictionary] = [{"wide": 3, "far": 0.0, "fast": 0.0}, {"wide": 3, "far": 1.9, "fast": 1.1}, {"wide": 4, "far": 1.5, "fast": 1.7}]
const LABELS: Array[Array] = [[Color("#E5383B"), Color("#FFF6E9")], [Color("#1FA36B"), Color("#FFD84A")], [Color("#2F6FE0"), Color("#FFF6E9")], [Color("#FFB400"), Color("#A32018")]]

var _go := 0
var _bags := BAGS
var _shelf := AnimatableBody3D.new()
var _tins: Array[RigidBody3D] = []
var _down := {}
var _bits := Bits.new()
var _waits := -1.0
var _clock := 0.0
var _in_the_way := 0
var _next_bag: MeshInstance3D


func about() -> Dictionary:
	return {
		"name": "Tin can alley", "view": "tins", "best": "tins", "one": "tin", "many": "tins", "good": 18,
		"how": "Tap where you want to throw. Three goes, four bags each. The shelf starts moving, so mind that.",
		"first": "A good arm. The man’s moved his tea.",
	}


func _ready() -> void:
	super()
	add_child(_bits)
	# The counter, in front of where the tins land.
	_hang_picture(float(_view.distance) - 3.0, COUNTER)
	# Tins and bags are bigger than coins, so they fall slower. Every machine sets its own again.
	PhysicsServer3D.area_set_param(get_world_3d().space, PhysicsServer3D.AREA_PARAM_GRAVITY, PULL)
	var box := BoxShape3D.new()
	box.size = Vector3(6.6, 0.3, 1.7)
	var shape := CollisionShape3D.new()
	shape.shape = box
	shape.position.y = -0.15
	_shelf.add_child(shape)
	_shelf.add_child(_solid("tin_shelf", _paint([Color("#C98B4E"), Color("#E5383B"), Color.WHITE, Color("#FFD84A")])))
	_shelf.position = SHELF_AT
	_shelf.sync_to_physics = false
	add_child(_shelf)
	# The cloth at the back, so a tin that's hit drops down behind rather than flying off to France.
	var wall := StaticBody3D.new()
	var cloth := CollisionShape3D.new()
	cloth.shape = BoxShape3D.new()
	(cloth.shape as BoxShape3D).size = Vector3(20, 30, 1)
	wall.add_child(cloth)
	wall.position = Vector3(0, 0, -3.9)
	add_child(wall)
	_next_bag = _solid("bag", _paint([Color("#8E2F5C"), Color("#FFD84A")]), 1.3)
	_next_bag.position = Vector3(0, -3.35, 6.6)
	add_child(_next_bag)
	_stack()
	Route.set_out(self)


func left() -> String:
	return "%d of %d, %d %s" % [mini(_go + 1, GOES), GOES, _bags, "bag" if _bags == 1 else "bags"]


## Puts up a fresh stack.
func _stack() -> void:
	for tin in _tins:
		tin.queue_free()
	_tins.clear()
	_down.clear()
	_shelf.position = SHELF_AT
	_clock = 0.0
	var wide: int = STACKS[_go].wide
	for row in wide:
		for i in wide - row:
			var label: Array = LABELS[(row + i + _go) % LABELS.size()]
			var tin := RigidBody3D.new()
			tin.mass = 0.32
			var shape := CollisionShape3D.new()
			shape.shape = CylinderShape3D.new()
			(shape.shape as CylinderShape3D).radius = TIN_WIDE * SIZE
			(shape.shape as CylinderShape3D).height = TIN_HIGH * SIZE
			tin.add_child(shape)
			tin.add_child(_solid("tin", _paint([label[0], label[1], Color("#D9DEE6")]), SIZE))
			tin.position = SHELF_AT + Vector3((i - (wide - row - 1) / 2.0) * (TIN_WIDE * 2.0 + 0.09) * SIZE, (row + 0.5) * TIN_HIGH * SIZE + 0.01, 0)
			tin.rotation.y = randf() * TAU
			tin.contact_monitor = true
			tin.max_contacts_reported = 2
			tin.body_entered.connect(_clank.bind(tin))
			add_child(tin)
			_tins.append(tin)


func _clank(_other: Node, tin: RigidBody3D) -> void:
	if part == Part.ASKING or tin.linear_velocity.length() < 1.5 or Engine.get_physics_frames() < _in_the_way:
		return
	_in_the_way = Engine.get_physics_frames() + 3
	_sounds.once("tin_0%d" % randi_range(1, 4), -9.0, randf_range(0.92, 1.1))


func touched(spot: Vector2, _which: int, down: bool) -> void:
	if not down or _bags <= 0 or _waits >= 0.0:
		return
	_bags -= 1
	var aim := _under_finger(spot, Vector3(0, 0, 0.4), Vector3.BACK)
	var bag := RigidBody3D.new()
	bag.mass = 1.5
	bag.continuous_cd = true
	var shape := CollisionShape3D.new()
	shape.shape = SphereShape3D.new()
	(shape.shape as SphereShape3D).radius = 0.52
	bag.add_child(shape)
	bag.add_child(_solid("bag", _next_bag.material_override, 1.05))
	bag.position = FROM
	bag.linear_velocity = (aim - FROM) / FLIES_FOR + Vector3(0, PULL * FLIES_FOR / 2.0, 0)
	bag.angular_velocity = Vector3(-9, 2, 0)
	add_child(bag)
	get_tree().create_timer(2.5).timeout.connect(bag.queue_free)
	_sounds.once("throw", -8.0, randf_range(0.9, 1.1))
	_haptics.drop()
	if _bags == 0:
		_waits = 1.7


func _physics_process(delta: float) -> void:
	var stack := STACKS[mini(_go, GOES - 1)]
	if part == Part.GOING:
		_clock += delta
		_shelf.position.x = sin(_clock * float(stack.fast)) * float(stack.far)
	for tin in _tins:
		if not _down.has(tin) and tin.position.y < SHELF_AT.y - 0.4:
			_down[tin] = true
			if part == Part.GOING:
				_add_score(1, Vector3(tin.position.x, SHELF_AT.y - 0.6, 0.0))
				_haptics.win()
	if part != Part.GOING:
		return
	if _waits < 0.0 and _down.size() == _tins.size():
		_waits = 1.0
		_pops.shout("ALL DOWN", "%d %s to spare." % [_bags, "bag" if _bags == 1 else "bags"] if _bags else "With the last one, too.")
		_sounds.once("new_prize", -6.0)
	if _waits >= 0.0:
		_waits -= delta
		if _waits < 0.0:
			_next()


func _next() -> void:
	_go += 1
	if _go >= GOES:
		_go = GOES - 1
		finish()
		return
	_bags = BAGS
	_stack()
	_sounds.once("buy", -10.0)


func _process(delta: float) -> void:
	super(delta)
	_next_bag.visible = part != Part.OVER and _bags > 0
