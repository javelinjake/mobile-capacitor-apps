class_name Controls
extends Control
## The stick and the Dig button. The stick comes up wherever the thumb lands on its side of the screen; Dig's a big
## one that's hard to miss. They work together or one at a time, and each keeps hold of its own finger.

const STICK := 62.0
const KNOB := 27.0
const REACH := 46.0
## Less than this and he stays where he is.
const DEAD := 0.20
const DIG := 62.0
## A thumb this near the button counts.
const NEARLY := 96.0
## Neither starts higher up the screen than this.
const TOP := 0.30

var inset := Vector2.ZERO
var left_handed := false
var tap := false
var digging: Digging
## Buttons that a second finger might want while the first's on the stick.
var others: Array[Chunky] = []
var tool_ := 0: set = _set_tool

var _stick_finger := -1
var _dig_finger := -1
var _at := Vector2.ZERO
var _knob := Vector2.ZERO
var _dug_on := false
var _down := 0.0
var _faded := 0.6
var _picture: TextureRect
var _word := Style.title("Dig", 21, Style.DARK)


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_set_tool(tool_)
	add_child(_word)
	resized.connect(_settle)
	_settle()


func _set_tool(level: int) -> void:
	tool_ = level
	if _picture:
		_picture.queue_free()
	_picture = ToolPicture.of("tool", Tools.look(level), 88)
	add_child(_picture)
	move_child(_picture, 0)


func stick_home() -> Vector2:
	return Vector2(size.x - 84.0 if left_handed else 84.0, size.y - 92.0 - inset.y)


func dig_home() -> Vector2:
	return Vector2(80.0 if left_handed else size.x - 80.0, size.y - 94.0 - inset.y)


func _settle() -> void:
	if _stick_finger == -1:
		_at = stick_home()
		_knob = Vector2.ZERO
	queue_redraw()


## Let go of both.
func let_go() -> void:
	_stick_finger = -1
	_dig_finger = -1
	_dug_on = false
	_knob = Vector2.ZERO
	_settle()
	_tell()


func handle(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if event.pressed:
			_press(event.index, event.position)
		else:
			_release(event.index)
	elif event is InputEventScreenDrag and event.index == _stick_finger:
		_pull(event.position)


func _press(finger: int, where: Vector2) -> void:
	if finger > 0:
		# The phone only tells buttons about the first finger.
		for button in others:
			if button.is_visible_in_tree() and button.get_global_rect().has_point(where):
				button.pressed.emit()
				return
	if where.distance_to(dig_home()) < NEARLY or (_on_dig_side(where) and where.y > size.y * 0.5):
		if tap:
			_dug_on = not _dug_on
		elif _dig_finger == -1:
			_dig_finger = finger
	elif _stick_finger == -1 and not _on_dig_side(where) and where.y > size.y * TOP:
		_stick_finger = finger
		_at = Vector2(clampf(where.x, STICK * 0.7, size.x - STICK * 0.7), minf(where.y, size.y - 40.0))
		_knob = Vector2.ZERO
		_pull(where)
	_tell()


func _on_dig_side(where: Vector2) -> bool:
	return (where.x < size.x * 0.5) == left_handed


func _release(finger: int) -> void:
	if finger == _stick_finger:
		_stick_finger = -1
		_settle()
	if finger == _dig_finger:
		_dig_finger = -1
	_tell()


func _pull(where: Vector2) -> void:
	var off := where - _at
	# Go further than the edge and the stick comes along, so turning back is always quick.
	if off.length() > STICK:
		_at = where - off.limit_length(STICK)
		off = off.limit_length(STICK)
	_knob = off.limit_length(REACH)
	_tell()
	queue_redraw()


func _tell() -> void:
	if not digging:
		return
	var much := _knob.length() / REACH
	var way := Vector2(_knob.x, -_knob.y).normalized()
	digging.stick = way * smoothstep(DEAD, 0.75, much) if much > DEAD else Vector2.ZERO
	digging.held = _dig_finger != -1 or _dug_on
	queue_redraw()


func _process(delta: float) -> void:
	var down := 1.0 if _dig_finger != -1 or _dug_on else 0.0
	var faded := 1.0 if _stick_finger != -1 else 0.6
	if _down != down or _faded != faded:
		_down = move_toward(_down, down, delta * 14.0)
		_faded = move_toward(_faded, faded, delta * 6.0)
		queue_redraw()
	# It gives a bit with every hit.
	var sink := Vector2(0, 5.0 * _down)
	var kick := 0.0
	if digging and digging.swinging:
		kick = maxf(0.0, 1.0 - absf(digging.turn - Digging.HIT) * 7.0)
	var home := dig_home() + sink
	_picture.size = Vector2(88, 88)
	_picture.pivot_offset = _picture.size * 0.5
	_picture.position = home + Vector2(-44, -57)
	_picture.scale = Vector2.ONE * (1.0 + 0.07 * kick)
	_word.position = home + Vector2(-_word.size.x * 0.5, 23)


func _draw() -> void:
	var see := _faded
	draw_circle(_at, STICK, Color(Style.DARK, 0.62 * see), true, -1, true)
	draw_circle(_at, STICK - 1.0, Color(1, 1, 1, 0.60 * see), false, 2.5, true)
	for n in 4:
		var way := Vector2.from_angle(n * PI * 0.5)
		var side := way.orthogonal()
		var tip := _at + way * (STICK - 9.0)
		draw_colored_polygon(PackedVector2Array([tip, tip - way * 7.0 + side * 6.0, tip - way * 7.0 - side * 6.0]), Color(1, 1, 1, 0.55 * see))
	draw_circle(_at + _knob + Vector2(0, 3), KNOB + 1.0, Color(Style.DARK, 0.75), true, -1, true)
	draw_circle(_at + _knob, KNOB, Color(1, 1, 1, 0.55 + 0.45 * see), true, -1, true)
	draw_circle(_at + _knob, KNOB - 7.0, Color(Style.DARK, 0.10), true, -1, true)
	var home := dig_home()
	draw_circle(home + Vector2(0, 7), DIG, Style.YELLOW.darkened(0.30), true, -1, true)
	draw_circle(home + Vector2(0, 7), DIG + 1.5, Color(Style.DARK, 0.55), false, 3.0, true)
	draw_circle(home + Vector2(0, 5.0 * _down), DIG, Style.YELLOW.lerp(Style.CREAM, _down * 0.5), true, -1, true)
	draw_circle(home + Vector2(0, 5.0 * _down), DIG - 5.0, Color(1, 1, 1, 0.28), false, 2.0, true)
