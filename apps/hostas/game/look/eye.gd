class_name Eye
extends Camera3D
## Looks down on the bed. It works out how far back to stand so the whole bed fits in the part of the screen
## that's got nothing in front of it, on any shape of phone or tablet.

const PITCH := 66.0
const PITCH_BACK := 60.0
const PITCH_TABLE := 24.0
const HIGHEST := 60.0

## The bit of the screen to fit the bed in, in points.
var window := Rect2(0, 90, 390, 660)
## From 0, straight on, to 1, leaning back for the evening.
var lean := 0.0
## Looking at the table at the show, not the bed.
var at_table := false

var _at := Vector3.ZERO
var _placed := false


func _init() -> void:
	fov = 32.0
	keep_aspect = Camera3D.KEEP_HEIGHT
	near = 1.0
	far = 80.0


## Moves towards where it should be, or goes straight there if `delta` is nothing.
func settle(delta: float) -> void:
	var screen := get_viewport().get_visible_rect().size
	if screen.x < 1.0 or window.size.x < 1.0 or window.size.y < 1.0:
		return
	if at_table:
		_look_at_table(screen)
		return
	var pitch := deg_to_rad(lerpf(PITCH, PITCH_BACK, lean))
	var wanted := _stand(screen, pitch)
	_at = wanted if delta <= 0.0 or not _placed else _at.lerp(wanted, 1.0 - exp(-delta * 6.0))
	_placed = true
	rotation = Vector3(-pitch, 0.0, 0.0)
	position = _at


## Square on and a bit above, with the table in the middle of the window.
func _look_at_table(screen: Vector2) -> void:
	var tall := tan(deg_to_rad(fov) * 0.5)
	var away := maxf(ShowTable.WIDE * 0.5 / (tall * window.size.x / screen.y), ShowTable.TALL * 0.5 / (tall * window.size.y / screen.y))
	var pitch := deg_to_rad(PITCH_TABLE)
	var middle := 1.0 - 2.0 * window.get_center().y / screen.y
	position = ShowTable.MIDDLE + Vector3(0.0, sin(pitch), cos(pitch)) * away
	rotation = Vector3(-pitch - atan(middle * tall), 0.0, 0.0)
	_placed = false


## Where to stand so the bed's corners just fit the window.
func _stand(screen: Vector2, pitch: float) -> Vector3:
	var tall := tan(deg_to_rad(fov) * 0.5)
	var wide := tall * screen.x / screen.y
	# The window's edges as slopes from the middle of the view, up being more than nothing.
	var top := (1.0 - 2.0 * window.position.y / screen.y) * tall
	var low := (1.0 - 2.0 * window.end.y / screen.y) * tall
	var side := window.size.x / screen.x * wide
	var back := Vector3(0.0, sin(pitch), cos(pitch))
	var up := Vector3(0.0, cos(pitch), -sin(pitch))
	var far_edge := Vector3(0.0, 0.0, Beds.TOP - 0.75)
	var near_edge := Vector3(0.0, 0.0, Beds.LOW + 0.85)
	# Far enough back for its height, then for its width at the near end, where it looks widest.
	var from := 1.0
	var to := HIGHEST
	for i in 26:
		var away := (from + to) * 0.5
		var shift := _shift(away, low, near_edge, back, up)
		var eye := back * away + up * shift
		var top_seen := (far_edge - eye).dot(up) / (eye - far_edge).dot(back)
		var side_seen := (Beds.X + 0.68) / (eye - near_edge).dot(back)
		if top_seen > top or side_seen > side:
			from = away
		else:
			to = away
	var stood := back * to + up * _shift(to, low, near_edge, back, up)
	# If its width's what decided it, there's height to spare. Share it out above and below.
	var spare := top * (stood - far_edge).dot(back) - (far_edge - stood).dot(up)
	return stood - up * spare * 0.5


## How far to slide up or down so the near edge sits on the bottom of the window.
func _shift(away: float, low: float, near_edge: Vector3, back: Vector3, up: Vector3) -> float:
	# (near - shift) = low * (away - near.back), with the eye at back * away + up * shift.
	return near_edge.dot(up) - low * (away - near_edge.dot(back))


## The spot on the soil under a point on the screen.
func ground(point: Vector2) -> Vector2:
	var from := project_ray_origin(point)
	var way := project_ray_normal(point)
	if way.y > -0.01:
		return Vector2(0.0, Beds.TOP - 8.0)
	var hit := from - way * from.y / way.y
	return Vector2(hit.x, hit.z)
