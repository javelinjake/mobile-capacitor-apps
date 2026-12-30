class_name Sheet
extends Control
## A white sheet that slides up from the bottom, over whatever was going on, and wants an answer.

var stack := VBoxContainer.new()
var _panel := PanelContainer.new()
var _up := 0.0
var _leaving := false


func _init() -> void:
	visible = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var paper := Style.sheet(Style.WHITE, 34, 30, true)
	paper.corner_radius_bottom_left = 0
	paper.corner_radius_bottom_right = 0
	paper.expand_margin_bottom = 80
	_panel.add_theme_stylebox_override("panel", paper)
	add_child(_panel)
	stack.add_theme_constant_override("separation", 14)
	_panel.add_child(stack)


func rise() -> void:
	visible = true
	_leaving = false
	_up = 0.0


func leave() -> void:
	_leaving = true


func is_up() -> bool:
	return visible and not _leaving


func _process(delta: float) -> void:
	if not visible:
		return
	_up = move_toward(_up, 0.0 if _leaving else 1.0, delta * (3.0 if _leaving else 1.9))
	if _leaving and _up <= 0.0:
		visible = false
	var wide := minf(size.x, Style.WIDE + 40.0)
	var high := _panel.get_combined_minimum_size().y + Style.insets(get_viewport()).y
	_panel.size = Vector2(wide, high)
	_panel.position = Vector2((size.x - wide) / 2.0, size.y - high + (high + 20.0) * pow(1.0 - _up, 3.0))
