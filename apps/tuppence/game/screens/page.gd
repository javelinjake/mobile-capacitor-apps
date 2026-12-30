class_name Page
extends Control
## A full screen that slides over the machine: a back button, a title and whatever goes under them.

signal closed
## From the middle of a machine, off to the arcade to choose another.
signal another_asked

var body := VBoxContainer.new()
var _title := Style.label("", Style.bungee, 34)
var _panel := PanelContainer.new()
var _open := 0.0
var _opening := false
var _way_out := Style.button("PLAY ANOTHER MACHINE", Style.accent, Style.WHITE, 24)


## `long` is for a page that might not fit: its body scrolls.
func _init(title: String, long := false) -> void:
	visible = false
	mouse_filter = Control.MOUSE_FILTER_STOP
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var back := ColorRect.new()
	back.color = Style.BLUSH
	back.set_anchors_preset(Control.PRESET_FULL_RECT)
	back.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(back)
	_panel.add_theme_stylebox_override("panel", StyleBoxEmpty.new())
	add_child(_panel)
	var whole := VBoxContainer.new()
	whole.add_theme_constant_override("separation", 14)
	_panel.add_child(whole)
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 20)
	whole.add_child(top)
	var leave := Button.new()
	leave.custom_minimum_size = Vector2(72, 72)
	leave.focus_mode = Control.FOCUS_NONE
	leave.icon = preload("res://art/icon_back.svg")
	leave.expand_icon = true
	leave.accessibility_name = "Back"
	for state: String in ["normal", "hover"]:
		leave.add_theme_stylebox_override(state, Style.sheet(Style.WHITE, 20, 18))
	leave.add_theme_stylebox_override("pressed", Style.sheet(Style.NOT_YET, 20, 18))
	leave.pressed.connect(close)
	top.add_child(leave)
	name_page(title)
	_title.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_title.size_flags_vertical = Control.SIZE_EXPAND_FILL
	top.add_child(_title)
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation", 14)
	if not long:
		whole.add_child(body)
		return
	var roll := ScrollContainer.new()
	roll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	roll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	roll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	whole.add_child(roll)
	roll.add_child(body)


func name_page(title: String) -> void:
	_title.text = title.to_upper()


func open() -> void:
	# A page that scrolls has to feel a drag that starts on one of its buttons.
	for button: Control in body.find_children("*", "BaseButton", true, false):
		button.mouse_filter = Control.MOUSE_FILTER_PASS
	visible = true
	_opening = true


## The way to every other machine, once there's another to go to. `show_way_out` says when that is.
func _add_way_out() -> void:
	_way_out.pressed.connect(func() -> void: another_asked.emit())
	_way_out.visible = false
	body.add_child(_way_out)


func show_way_out(play: Play) -> void:
	_way_out.visible = play.machines_done() > 0


## Already there, without sliding in.
func open_at_once() -> void:
	open()
	_open = 1.0


func close() -> void:
	_opening = false
	closed.emit()


func is_open() -> bool:
	return _opening


func _process(delta: float) -> void:
	if not visible:
		return
	_open = move_toward(_open, 1.0 if _opening else 0.0, delta * 4.5)
	visible = _open > 0.0 or _opening
	position.x = size.x * pow(1.0 - _open, 3.0) if _opening else size.x * (1.0 - _open * _open)
	var inset := Style.insets(get_viewport())
	var wide := minf(size.x, Style.WIDE + 60.0) - 40.0
	_panel.position = Vector2((size.x - wide) / 2.0, inset.x + 16.0)
	_panel.size = Vector2(wide, size.y - inset.x - inset.y - 32.0)
