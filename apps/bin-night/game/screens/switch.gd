class_name Switch
extends Button
## On or off. The whole line's the button, not only the little bit at the end.

const WIDE := 58.0
const HIGH := 34.0

var on: bool

var _slid: float


func _init(title: String, about: String, is_on: bool, changed: Callable) -> void:
	on = is_on
	_slid = 1.0 if on else 0.0
	Ui.dress(self, Color(Ui.MIDNIGHT, 0.0), Ui.WHITE)
	custom_minimum_size.y = 66 if about.length() < 40 else 86
	var stack := VBoxContainer.new()
	stack.set_anchors_preset(Control.PRESET_FULL_RECT)
	stack.offset_left = 6
	stack.offset_right = -WIDE - 20
	stack.alignment = BoxContainer.ALIGNMENT_CENTER
	stack.add_theme_constant_override("separation", 0)
	stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(stack)
	Ui.label(stack, title, 18, Ui.WHITE, Ui.bold)
	Ui.para(stack, about, 16)
	pressed.connect(func() -> void:
		on = not on
		changed.call(on)
		Ui.tapped.call())


func _process(delta: float) -> void:
	var to := 1.0 if on else 0.0
	if _slid != to:
		_slid = move_toward(_slid, to, delta * 7.0)
		queue_redraw()


func _draw() -> void:
	var at := Vector2(size.x - WIDE - 6, (size.y - HIGH) * 0.5)
	draw_style_box(Ui.box(Ui.BUTTON.lerp(Ui.MOON, _slid), 17), Rect2(at, Vector2(WIDE, HIGH)))
	var middle := at + Vector2(lerpf(HIGH * 0.5, WIDE - HIGH * 0.5, _slid), HIGH * 0.5)
	draw_circle(middle, 13.0, Ui.STARS.lerp(Ui.MIDNIGHT, _slid), true, -1.0, true)
	draw_line(Vector2(6, size.y), Vector2(size.x - 6, size.y), Color(Ui.BUTTON, 0.6), 1.0)
