class_name DuckStall
extends Stall
## Hook a duck. They go round, you've got a hook on a string, and it swings. Hold it over the ring on one's
## head for a moment and up it comes. The gold one's quick and counts three.

const LASTS := 45.0
const DUCKS := 8
const OUTSIDE := 5
const SIZE := 1.5
## How high the ring on its head is, how near the hook has to be, and for how long.
const RING_AT := 1.62
const NEAR := 0.62
const HOLD := 0.10
## How far above the finger the hook is, so you can see it. In screen units.
const ABOVE := 96.0
const PULLS := 60.0
const DRAGS := 7.5
const COLOURS: Array[Color] = [Color("#FFC928"), Color("#FF7FAF"), Color("#58BDEB"), Color("#F6F2E8"), Color("#8BE04E"), Color("#FF8A3C"), Color("#C79BFF")]

class Duck:
	var body: MeshInstance3D
	var ring: ShaderMaterial
	## How far round it is, how fast it goes, how near the middle it keeps, and its own bob.
	var along := 0.0
	var quick := 1.0
	var inside := 0.0
	var bob := 0.0
	var counts := 1
	## How long the hook has been over it, and how long since it was caught.
	var held := 0.0
	var caught := -1.0

var _time := LASTS
var _ducks: Array[Duck] = []
var _hook: MeshInstance3D
var _line := MeshInstance3D.new()
var _bits := Bits.new()
var _at := Vector3(0, RING_AT + 0.6, 8.0)
var _going := Vector3.ZERO
var _wanted := Vector3(0, RING_AT + 0.6, 8.0)
var _finger := -1
var _clock := 0.0
var _pool: Dictionary


func about() -> Dictionary:
	return {
		"name": "Hook a duck", "view": "duck", "best": "duck", "one": "duck", "many": "ducks", "good": 14,
		"how": "Slide your finger to move the hook, and hold it over the ring on a duck’s head. The gold one counts three.",
		"first": "Not bad at all. The ducks have asked for your name.",
	}


func _ready() -> void:
	super()
	_pool = (JSON.parse_string(FileAccess.get_file_as_string("res://art/stalls/stalls.json")) as Dictionary).pool
	_add_water()
	add_child(_bits)
	for i in DUCKS:
		_ducks.append(_make_duck(i))
	_hook = _solid("hook", _paint([Color("#D9DEE6"), Color("#E5383B"), Color("#E9EDF2")]), 1.35)
	add_child(_hook)
	var string := CylinderMesh.new()
	string.top_radius = 0.035
	string.bottom_radius = 0.035
	string.height = 1.0
	_line.mesh = string
	_line.material_override = _paint([Color("#FFF4EC")])
	add_child(_line)
	Route.set_out(self)


func _add_water() -> void:
	var sheet := PlaneMesh.new()
	sheet.size = Vector2(float(_pool.half) * 2.0, float(_pool.front) - float(_pool.back))
	var paint := ShaderMaterial.new()
	paint.shader = preload("res://stalls/pool.gdshader")
	paint.set_shader_parameter("size", sheet.size)
	paint.set_shader_parameter("round", float(_pool.round))
	var water := MeshInstance3D.new()
	water.mesh = sheet
	water.material_override = paint
	water.position = Vector3(0, float(_pool.water), (float(_pool.front) + float(_pool.back)) / 2.0)
	add_child(water)


func _make_duck(i: int) -> Duck:
	var duck := Duck.new()
	var gold := i == DUCKS - 1
	# Five go round the outside. The gold one and two others go round the middle, quicker and the other way.
	var middle := i >= OUTSIDE
	duck.along = float(i - OUTSIDE) / (DUCKS - OUTSIDE) if middle else float(i) / OUTSIDE
	duck.inside = 0.36 if middle else 0.80
	duck.quick = -2.1 if middle else 1.0
	duck.bob = i * 1.7
	duck.counts = 3 if gold else 1
	var colour := Color("#FFB400") if gold else COLOURS[i % COLOURS.size()]
	duck.body = _solid("duck", _paint([colour, Color("#F08A24")], 0.35 if gold else 0.0), SIZE)
	duck.ring = _paint([Color.WHITE, Color.WHITE, Color.WHITE, Color("#E5383B")])
	var ring := _solid("hoop", duck.ring)
	ring.position = Vector3(0, 0.86, 0.28)
	duck.body.add_child(ring)
	add_child(duck.body)
	return duck


func begin() -> void:
	_time = LASTS


func left() -> String:
	return "%d s" % ceili(_time)


func touched(spot: Vector2, finger: int, down: bool) -> void:
	if down and _finger < 0:
		_finger = finger
		slid(spot, finger)
	elif not down and finger == _finger:
		_finger = -1


func slid(spot: Vector2, finger: int) -> void:
	if finger == _finger:
		_wanted = _under_finger(spot - Vector2(0, ABOVE), Vector3(0, RING_AT, 0), Vector3.UP)
		_wanted.x = clampf(_wanted.x, -4.4, 4.4)
		_wanted.z = clampf(_wanted.z, float(_pool.back), float(_pool.front) + 1.5)


func _process(delta: float) -> void:
	super(delta)
	_clock += delta
	if part == Part.GOING:
		_time -= delta
		if _time <= 0.0:
			_time = 0.0
			finish()
	_swing(delta)
	for duck in _ducks:
		_float(duck, delta)


## The hook's on a string, so it goes where you want it a bit later, and then a bit further.
func _swing(delta: float) -> void:
	var step := minf(delta, 0.033)
	_going += ((_wanted - _at) * PULLS - _going * DRAGS) * step
	_at += _going * step
	_at.y = RING_AT + 0.62
	_hook.position = _at
	_hook.basis = Basis.from_euler(Vector3(clampf(_going.z * -0.035, -0.6, 0.6), -0.5, clampf(_going.x * 0.035, -0.6, 0.6))).scaled(Vector3.ONE * 1.35)
	var top := _wanted.lerp(_at, 0.35) + Vector3(0, 11.0, 0)
	_line.position = (top + _at) / 2.0
	var way := (top - _at)
	_line.basis = Basis(Quaternion(Vector3.UP, way.normalized())).scaled_local(Vector3(1, way.length(), 1))


func _float(duck: Duck, delta: float) -> void:
	# Its place in the ring goes on without it, so it always comes back to a gap.
	duck.along = fposmod(duck.along + delta * 0.052 * duck.quick, 1.0)
	if duck.caught >= 0.0:
		_lift(duck, delta)
		return
	var at := path(duck.along, duck.inside)
	var ahead := path(duck.along + 0.01 * signf(duck.quick), duck.inside) - at
	duck.body.position = at + Vector3(0, 0.30 + sin(_clock * 2.4 + duck.bob) * 0.05, 0)
	duck.body.basis = (Basis(Vector3.UP, atan2(ahead.x, ahead.z)) * Basis(Vector3.BACK, sin(_clock * 1.9 + duck.bob) * 0.07)).scaled(Vector3.ONE * SIZE)
	var ring := duck.body.transform * Vector3(0, 1.1, 0.28)
	var tip := _at + Vector3(0.1, -0.62, 0.0)
	var over := Vector2(ring.x - tip.x, ring.z - tip.z).length() < NEAR
	duck.held = duck.held + delta if over and part == Part.GOING else 0.0
	duck.ring.set_shader_parameter("glow", 1.2 if over else 0.0)
	if duck.held > HOLD:
		_catch(duck)


## Round the trough. 0 to 1 is once round; `inside` is how near the edge, from 0 in the middle to 1.
func path(along: float, inside: float) -> Vector3:
	var turn := along * TAU
	var middle := (float(_pool.front) + float(_pool.back)) / 2.0
	var long := (float(_pool.front) - float(_pool.back)) / 2.0
	return Vector3(cos(turn) * float(_pool.half) * inside, 0, middle + sin(turn) * long * inside)


func _catch(duck: Duck) -> void:
	duck.caught = 0.0
	duck.ring.set_shader_parameter("glow", 0.0)
	_sounds.once("splash", -8.0, randf_range(0.9, 1.1))
	_sounds.once("quack", -7.0, randf_range(0.9, 1.2))
	_haptics.buy()
	_bits.splash(duck.body.position, 7)
	_add_score(duck.counts, duck.body.position + Vector3(0, 1.4, 0), "+3 GOLD!" if duck.counts > 1 else "")


## Up on the hook, a good look at it, and off over the side into the bucket. Then there's another one.
func _lift(duck: Duck, delta: float) -> void:
	duck.caught += delta
	var t := duck.caught
	var hung := _at + Vector3(0.1, -2.2, 0.0)
	var side := Vector3(3.9 if hung.x > 0.0 else -3.9, 0.4, 12.4)
	var fly := smoothstep(0.35, 0.85, t)
	duck.body.position = hung.lerp(side, fly) + Vector3(0, sin(fly * PI) * 3.0, 0)
	duck.body.visible = t < 0.9
	duck.body.basis = Basis(Vector3.UP, t * 5.0).scaled(Vector3.ONE * SIZE * (1.0 - 0.4 * fly))
	if t > 2.2:
		duck.caught = -1.0
		duck.body.visible = true
		duck.held = 0.0
		_bits.splash(path(duck.along, duck.inside), 3)
