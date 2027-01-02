class_name Eye
extends Camera3D
## Follows him along, looking a little way ahead. It comes in close when he's creeping, and backs off when he's
## in a hurry or up high. The bottom of the screen's always soil, because that's where your thumbs are.

const CLOSE := 4.5
const WIDE := 5.3
const HIGHEST := 6.8

## How much of the screen's below the grass.
var soil := 0.35
var garden_wide := 20.0
var _at := Vector2.ZERO
var _across := WIDE
var _ahead := 0.0
var _ready_yet := false
var _shake := 0.0


func _init() -> void:
	fov = 28.0
	near = 2.0
	far = 130.0
	keep_aspect = Camera3D.KEEP_HEIGHT


## Somebody's shouted.
func shake(much: float) -> void:
	_shake = maxf(_shake, much)


func jump() -> void:
	_ready_yet = false


func follow(fox: Vector2, facing: float, going: Vector2, sneaking: bool, delta: float) -> void:
	var quick := clampf(absf(going.x) / 4.1, 0.0, 1.0)
	var want := lerpf(CLOSE if sneaking else 4.9, WIDE, quick)
	want = maxf(want, lerpf(4.9, HIGHEST, smoothstep(2.2, 5.5, fox.y)))
	_ahead = lerpf(_ahead, facing * (0.55 + 0.75 * quick), 1.0 - exp(-delta * 2.2))
	_go(Vector2(fox.x + _ahead, fox.y), want, delta, 5.0)


## Look at somewhere that isn't him.
func look(at: Vector2, across: float, delta: float, quick := 3.0) -> void:
	_go(at, across, delta, quick)


func _go(at: Vector2, across: float, delta: float, quick: float) -> void:
	if not _ready_yet:
		_ready_yet = true
		_at = at
		_across = across
	_across = lerpf(_across, across, 1.0 - exp(-delta * 2.5))
	_at.x = lerpf(_at.x, at.x, 1.0 - exp(-delta * quick))
	_at.y = lerpf(_at.y, at.y, 1.0 - exp(-delta * quick * 0.8))
	_shake = maxf(0.0, _shake - delta * 1.6)
	var size := get_viewport().get_visible_rect().size
	var shape := size.y / maxf(size.x, 1.0)
	# A tablet's squarer, so go by how tall it is instead.
	var high := maxf(_across * shape, 8.6)
	var half := high / shape * 0.5
	var x := clampf(_at.x, half - 1.2, garden_wide - half + 1.2) if garden_wide > half * 2.0 - 2.4 else garden_wide * 0.5
	var y := high * (0.5 - soil) + maxf(0.0, _at.y - 1.9) * 0.8
	var jolt := Vector2(sin(Time.get_ticks_msec() * 0.071), cos(Time.get_ticks_msec() * 0.093)) * _shake * 0.10
	position = Vector3(x + jolt.x, y + 0.45 + jolt.y, high * 0.5 / tan(deg_to_rad(fov) * 0.5))
	rotation = Vector3(-atan(0.45 / position.z), 0.0, 0.0)


## How many metres across the screen is, where he is.
func across() -> float:
	return _across
