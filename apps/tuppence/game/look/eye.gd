class_name Eye
extends Camera3D
## The player's eye. It leans a little as the phone tilts, which shows how deep the machine is, and
## it shakes when the machine does.

## How far it leans, in coin widths, and how slowly.
const LEAN := Vector2(0.75, 0.45)
const EASE := 5.0

## How hard the machine is shaking, from 0 to 1. It dies away by itself.
var shake := 0.0
var allow_shake := true
## Which way the phone's tilted, from -1 to 1 each way, measured from how it's usually held.
var tilted := Vector2.ZERO

var _stand: Transform3D
var _target: Vector3
var _lean := Vector2.ZERO
var _level := Vector2.ZERO
var _has_level := false
var _clock := 0.0
## How much one unit, one unit away, takes up on screen, and where the middle of the lens is.
var _zoom := 1.0
var _middle := Vector2.ZERO


func _init(facts: Dictionary) -> void:
	_stand = Shapes.stand(facts)
	_target = Vector3(facts.target[0], facts.target[1], facts.target[2])
	transform = _stand
	keep_aspect = Camera3D.KEEP_WIDTH
	near = 4.0
	far = 60.0
	cull_mask = 1


## Fits the machine between two heights on screen, by sliding the lens rather than moving the eye, so
## the picture on the machine never bends. `head` and `foot` are the top and bottom of its frame.
func fit(screen: Vector2, facts: Dictionary, above: float, below: float) -> void:
	var wide := tan(deg_to_rad(float(facts.wide)) / 2.0)
	var from := _stand.affine_inverse()
	var head := from * Vector3(facts.head[0], facts.head[1], facts.head[2])
	var foot := from * Vector3(facts.foot[0], facts.foot[1], facts.foot[2])
	var up := Vector2(head.y / -head.z, foot.y / -foot.z)
	var full := (up.x - up.y) / wide * screen.x / 2.0
	var shrink := clampf((screen.y - above - below) / full, 0.3, 1.0)
	var spread := wide / shrink
	projection = Camera3D.PROJECTION_FRUSTUM
	size = 2.0 * near * spread
	# Where the top of the frame would be, and how far that is from where it should be.
	var head_at := screen.y / 2.0 - up.x / spread * screen.x / 2.0
	var slide := above - head_at
	frustum_offset = Vector2(0, slide / (screen.x / 2.0) * spread * near)
	_zoom = screen.x / 2.0 / spread
	_middle = screen / 2.0 + Vector2(0, slide)


## Where a place is on screen. The engine's own version doesn't allow for the lens having slid.
func see(place: Vector3) -> Vector2:
	var from := transform.affine_inverse() * place
	return _middle + Vector2(from.x, -from.y) / -from.z * _zoom


## Which way a spot on screen is from the eye.
func way_to(spot: Vector2) -> Vector3:
	var flat := (spot - _middle) / _zoom
	return (transform.basis * Vector3(flat.x, -flat.y, -1.0)).normalized()


func _process(delta: float) -> void:
	_clock += delta
	tilted = _tilt(delta)
	_lean = _lean.lerp(tilted, 1.0 - exp(-EASE * delta))
	var right := _stand.basis.x * _lean.x * LEAN.x
	var up := _stand.basis.y * _lean.y * LEAN.y
	var place := Transform3D(Basis.IDENTITY, _stand.origin + right + up).looking_at(_target)
	if allow_shake and shake > 0.0:
		var hard := shake * shake
		var knock := Vector3(sin(_clock * 71.0), sin(_clock * 83.0 + 1.0), 0.0) * hard * 0.22
		place = place.translated_local(knock).rotated_local(Vector3.BACK, sin(_clock * 59.0) * hard * 0.012)
	shake = maxf(shake - delta * 1.8, 0.0)
	transform = place


func _tilt(delta: float) -> Vector2:
	var pull := Input.get_gravity()
	if pull == Vector3.ZERO:
		pull = Input.get_accelerometer()
	if pull.length() < 1.0:
		return Vector2.ZERO
	pull = pull.normalized()
	var now := Vector2(pull.x, -pull.z)
	if not _has_level:
		_has_level = true
		_level = now
	_level = _level.lerp(now, 1.0 - exp(-0.25 * delta))
	return ((now - _level) * 3.2).limit_length(1.0)
