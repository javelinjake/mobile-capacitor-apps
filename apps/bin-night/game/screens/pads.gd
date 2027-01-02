class_name Pads
extends Control
## The buttons under your thumbs. It follows every finger itself, because the engine's own buttons only notice the
## first one. A thumb can slide from one to the next, and one between Sneak and Jump presses both.
##
## It works with a keyboard and a game controller as well.

signal paused

const NAMES: Array[String] = ["left", "right", "sneak", "jump"]
const PAUSE := "pause"
const BIGGER := 1.28
## How far outside one still counts, and how far you can slide off before it lets go.
const NEAR := 1.45
const SLIDE := 2.3
const DEAD := 0.35

var settings: Settings
## Being dragged about, and not for playing with.
var moving := false

var at: Dictionary[String, Vector2] = {}
var wide: Dictionary[String, float] = {}

var _fingers: Dictionary[int, Array] = {}
var _down: Dictionary[String, float] = {}
var _tapped := false
var _dragged := ""


func _init(new_settings: Settings) -> void:
	settings = new_settings
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _ready() -> void:
	resized.connect(lay_out)
	lay_out()


## ---- Where they are ----


func lay_out() -> void:
	var big := BIGGER if settings.big_buttons else 1.0
	var w := size.x
	var h := size.y
	wide = {"left": 37.0 * big, "right": 37.0 * big, "sneak": 37.0 * big, "jump": 43.0 * big, PAUSE: 26.0}
	# On a tablet they stay where your thumbs are, in the corners.
	var low := h - 16.0
	at["left"] = Vector2(14.0 + wide.left, low - wide.left)
	at["right"] = at.left + Vector2(wide.left + wide.right + 9.0, 0.0)
	at["jump"] = Vector2(w - 14.0 - wide.jump, low - wide.jump)
	if settings.big_buttons:
		at["sneak"] = at.jump + Vector2(0.0, -wide.jump - wide.sneak - 5.0)
	else:
		at["sneak"] = Vector2(at.jump.x - wide.jump - wide.sneak - 4.0, low - wide.sneak)
	at[PAUSE] = Vector2(w - 12.0 - wide.pause, 12.0 + wide.pause)
	if settings.left_handed:
		for name in NAMES:
			at[name].x = w - at[name].x
		# The arrow that points left's still the one on the left.
		var swap := at.left
		at["left"] = at.right
		at["right"] = swap
	if settings.big_buttons:
		for name in NAMES:
			if name in settings.spots:
				at[name] = _keep_on(name, Vector2(settings.spots[name].x * w, h - settings.spots[name].y))
	queue_redraw()


func _keep_on(name: String, where: Vector2) -> Vector2:
	var r := wide[name] + 4.0
	return Vector2(clampf(where.x, r, maxf(r, size.x - r)), clampf(where.y, maxf(r, size.y * 0.45), maxf(r, size.y - r)))


## How far up from the bottom the highest of them comes, on this half of the screen.
func top_of(right_half: bool) -> float:
	var high := 0.0
	for name in NAMES:
		if (at[name].x > size.x * 0.5) == right_half:
			high = maxf(high, size.y - at[name].y + wide[name])
	return high


## ---- What's pressed ----


func go() -> float:
	var push := float(_held("right")) - float(_held("left"))
	if Input.is_physical_key_pressed(KEY_RIGHT) or Input.is_physical_key_pressed(KEY_D) or Input.is_joy_button_pressed(0, JOY_BUTTON_DPAD_RIGHT):
		push += 1.0
	if Input.is_physical_key_pressed(KEY_LEFT) or Input.is_physical_key_pressed(KEY_A) or Input.is_joy_button_pressed(0, JOY_BUTTON_DPAD_LEFT):
		push -= 1.0
	var stick := Input.get_joy_axis(0, JOY_AXIS_LEFT_X)
	if absf(stick) > DEAD:
		push += signf(stick)
	return clampf(push, -1.0, 1.0)


func sneak() -> bool:
	return _held("sneak") or Input.is_physical_key_pressed(KEY_SHIFT) or Input.is_physical_key_pressed(KEY_DOWN) or Input.is_physical_key_pressed(KEY_S) or Input.is_joy_button_pressed(0, JOY_BUTTON_B) or Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER)


## A press that came and went between two steps still counts as one.
func take_jump() -> bool:
	var tapped := _tapped
	_tapped = false
	return tapped or _held("jump") or Input.is_physical_key_pressed(KEY_SPACE) or Input.is_physical_key_pressed(KEY_UP) or Input.is_physical_key_pressed(KEY_W) or Input.is_joy_button_pressed(0, JOY_BUTTON_A)


func anything() -> bool:
	return go() != 0.0 or sneak() or _tapped or _held("jump") or Input.is_physical_key_pressed(KEY_SPACE)


func _held(name: String) -> bool:
	for finger in _fingers:
		if name in _fingers[finger]:
			return true
	return false


func let_go() -> void:
	_fingers.clear()
	_tapped = false
	_dragged = ""
	queue_redraw()


## ---- Fingers ----


func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	if event is InputEventScreenTouch:
		var touch := event as InputEventScreenTouch
		var point := touch.position - global_position
		if touch.pressed:
			_press(touch.index, point)
		else:
			_fingers.erase(touch.index)
			_dragged = ""
			queue_redraw()
	elif event is InputEventScreenDrag:
		_slide((event as InputEventScreenDrag).index, (event as InputEventScreenDrag).position - global_position)


func _press(finger: int, point: Vector2) -> void:
	if moving:
		_dragged = _nearest(NAMES, point, NEAR)
		queue_redraw()
		return
	if point.distance_to(at[PAUSE]) < wide[PAUSE] * NEAR:
		paused.emit()
		return
	var hit := _under(NAMES, point)
	if not hit:
		return
	_fingers[finger] = hit
	if "jump" in hit:
		_tapped = true
	queue_redraw()


func _slide(finger: int, point: Vector2) -> void:
	if moving:
		if _dragged:
			at[_dragged] = _keep_on(_dragged, point)
			settings.spots[_dragged] = Vector2(at[_dragged].x / maxf(size.x, 1.0), size.y - at[_dragged].y)
			queue_redraw()
		return
	if finger not in _fingers:
		return
	var before: Array = _fingers[finger]
	var group: Array[String] = ["left", "right"]
	if "sneak" in before or "jump" in before:
		group = ["sneak", "jump"]
	var hit := _under(group, point, SLIDE)
	if hit == before:
		return
	if "jump" in hit and "jump" not in before:
		_tapped = true
	if hit:
		_fingers[finger] = hit
	else:
		_fingers.erase(finger)
	queue_redraw()


## Everything this finger's on. If it isn't quite on anything, whatever's nearest.
func _under(of: Array[String], point: Vector2, near := NEAR) -> Array[String]:
	var found: Array[String] = []
	for name in of:
		if point.distance_to(at[name]) <= wide[name] + 2.5:
			found.append(name)
	if "left" in found and "right" in found:
		found = [_nearest(["left", "right"], point, near)]
	if not found:
		var one := _nearest(of, point, near)
		if one:
			found.append(one)
	return found


func _nearest(of: Array[String], point: Vector2, near: float) -> String:
	var best := ""
	var far := INF
	for name in of:
		var away := point.distance_to(at[name]) / wide[name]
		if away < near and away < far:
			far = away
			best = name
	return best


## ---- Drawing them ----


func _process(delta: float) -> void:
	var held := {"left": go() < 0.0, "right": go() > 0.0, "sneak": sneak(), "jump": _held("jump") or Input.is_physical_key_pressed(KEY_SPACE)}
	for name in NAMES:
		var to := float(held[name]) if not moving else float(_dragged == name)
		if _down.get(name, 0.0) != to:
			_down[name] = move_toward(_down.get(name, 0.0), to, delta * 11.0)
			queue_redraw()


func _draw() -> void:
	for name in NAMES:
		var down: float = _down.get(name, 0.0)
		var colour := Ui.MOON if name == "jump" else Ui.BUTTON
		var r := wide[name] * (1.0 - 0.05 * down)
		draw_circle(at[name], r, colour.darkened(0.28 * down), true, -1.0, true)
		if moving:
			draw_arc(at[name], r + 3.0, 0.0, TAU, 48, Ui.STARS, 1.5, true)
		if name in ["sneak", "jump"]:
			var text := name.capitalize()
			var big := roundi(wide[name] * 0.45)
			var long := Ui.bold.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, big).x
			draw_string(Ui.bold, at[name] + Vector2(-long * 0.5, big * 0.34), text, HORIZONTAL_ALIGNMENT_LEFT, -1, big, Ui.MIDNIGHT if name == "jump" else Ui.WHITE)
		else:
			var arrow := Marks.left() if name == "left" else Marks.right()
			var span := Vector2.ONE * wide[name] * 0.92
			draw_texture_rect(arrow, Rect2(at[name] - span * 0.5, span), false)
	if not moving:
		draw_circle(at[PAUSE], wide[PAUSE], Ui.MIDNIGHT, true, -1.0, true)
		draw_texture_rect(Marks.pause(), Rect2(at[PAUSE] - Vector2(12, 12), Vector2(24, 24)), false)
