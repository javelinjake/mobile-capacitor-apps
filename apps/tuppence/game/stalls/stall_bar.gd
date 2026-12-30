class_name StallBar
extends PanelContainer
## The score on the left and what's left on the right.

var _score := Style.label("", Style.bungee, 30)
var _left := Style.label("", Style.heavy, 25, Style.QUIET)


func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 24, 22, true))
	var row := HBoxContainer.new()
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_score.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_left.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	row.add_child(_score)
	row.add_child(_left)
	add_child(row)


func lay_out(score: String, left: String) -> void:
	_score.text = score
	_left.text = left
	var whole := get_viewport().get_visible_rect().size
	var wide := minf(whole.x, Style.WIDE + 40.0) - Style.EDGE * 2.0
	size = Vector2(wide, 66)
	position = Vector2((whole.x - wide) / 2.0, Style.insets(get_viewport()).x + 12.0)
