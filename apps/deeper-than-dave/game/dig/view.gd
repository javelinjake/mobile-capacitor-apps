class_name View
extends Camera3D
## Where it's all seen from. Outside, the camera stands well back and follows him down; through his eyes, it's on
## his hat.

const BACK := 21.0
const WIDE := 30.5
const EYES := 86.0

var target := Vector2.ZERO
var shaking := true
var eyes := false
var look := Vector2.ZERO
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


## `head` is where his eyes are.
func follow(delta: float, head: Vector3) -> void:
	_at = _at.lerp(target, 1.0 - exp(-delta * 5.5))
	_shake = move_toward(_shake, 0.0, delta * 0.5)
	_kick = _kick.lerp(Vector2.ZERO, 1.0 - exp(-delta * 16.0))
	_in = lerpf(_in, close, 1.0 - exp(-delta * 4.0))
	var rattle := Vector2(randf_range(-1, 1), randf_range(-1, 1)) * _shake * 0.35 + _kick
	if eyes:
		fov = EYES
		position = position.lerp(head, 1.0 - exp(-delta * 18.0)) if position.distance_to(head) < 3.0 else head
		rotation = Vector3(look.y + rattle.y * 0.25, look.x + rattle.x * 0.25, 0)
		return
	fov = _wide()
	rotation = Vector3.ZERO
	position = Vector3(_at.x + rattle.x, _at.y + rattle.y, BACK - _in * 7.0)


## The picture is always this wide, however tall the phone.
func _wide() -> float:
	var size := get_viewport().get_visible_rect().size
	var tall := size.y / maxf(size.x, 1.0)
	var across := tan(deg_to_rad(WIDE) * 0.5) * 390.0 / 844.0
	return clampf(rad_to_deg(atan(across * maxf(tall, 1.5))) * 2.0, 20.0, 60.0)


## The spot on the cut face under a point on the screen.
func on_face(point: Vector2) -> Vector2:
	var from := project_ray_origin(point)
	var way := project_ray_normal(point)
	var gone := (Ground.FACE - from.z) / minf(way.z, -0.001)
	var hit := from + way * gone
	return Vector2(hit.x, hit.y)
