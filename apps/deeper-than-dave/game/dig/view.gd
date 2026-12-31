class_name View
extends Camera3D
## Where it's all seen from: well back, looking straight in, and following him about.

const BACK := 21.0
const WIDE := 22.5

var target := Vector2.ZERO
var shaking := true
## 0 as usual, 1 close in.
var close := 0.0

var _at := Vector2.ZERO
var _shake := 0.0
var _kick := Vector2.ZERO
var _in := 0.0


func _ready() -> void:
	fov = WIDE
	near = 0.05
	far = 60.0


func jump(to: Vector2) -> void:
	target = to
	_at = to


func shake(much: float, way := Vector2.ZERO) -> void:
	if shaking:
		_shake = maxf(_shake, much)
		_kick += way * much


func follow(delta: float) -> void:
	_at = _at.lerp(target, 1.0 - exp(-delta * 5.5))
	_shake = move_toward(_shake, 0.0, delta * 0.5)
	_kick = _kick.lerp(Vector2.ZERO, 1.0 - exp(-delta * 16.0))
	_in = lerpf(_in, close, 1.0 - exp(-delta * 4.0))
	var rattle := Vector2(randf_range(-1, 1), randf_range(-1, 1)) * _shake * 0.35 + _kick
	fov = _wide()
	rotation = Vector3.ZERO
	position = Vector3(_at.x + rattle.x, _at.y + rattle.y, BACK - _in * 7.0)


## The picture is always this wide, however tall the phone.
func _wide() -> float:
	var size := get_viewport().get_visible_rect().size
	var tall := size.y / maxf(size.x, 1.0)
	var across := tan(deg_to_rad(WIDE) * 0.5) * 390.0 / 844.0
	return clampf(rad_to_deg(atan(across * maxf(tall, 1.5))) * 2.0, 20.0, 60.0)
